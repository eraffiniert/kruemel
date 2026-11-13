import Cocoa
import ApplicationServices
import ScreenCaptureKit

let outputLock = NSLock()
func captureTrace(_ stage:String) { if ProcessInfo.processInfo.environment["KRUEMEL_CAPTURE_TRACE"]=="1" { fputs("capture:"+stage+"\n",stderr) } }
func emit(_ value: [String: Any]) {
    guard let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]), let string = String(data: data, encoding: .utf8) else { return }
    outputLock.lock(); print(string); fflush(stdout); outputLock.unlock()
}
func rectObject(_ r: CGRect) -> [String: Double] { ["x": r.minX, "y": r.minY, "width": r.width, "height": r.height] }
func quartzRect(_ r: CGRect) -> CGRect {
    let height = NSScreen.screens.first?.frame.maxY ?? 0
    return CGRect(x: r.minX, y: height - r.maxY, width: r.width, height: r.height)
}
func axRect(_ element: AXUIElement) -> CGRect? {
    var p: CFTypeRef?, s: CFTypeRef?
    guard AXUIElementCopyAttributeValue(element, kAXPositionAttribute as CFString, &p) == .success,
          AXUIElementCopyAttributeValue(element, kAXSizeAttribute as CFString, &s) == .success,
          let p, let s, CFGetTypeID(p) == AXValueGetTypeID(), CFGetTypeID(s) == AXValueGetTypeID() else { return nil }
    var point = CGPoint.zero, size = CGSize.zero
    guard AXValueGetValue(p as! AXValue, .cgPoint, &point), AXValueGetValue(s as! AXValue, .cgSize, &size), size.width > 0, size.height > 0 else { return nil }
    return CGRect(origin: point, size: size)
}
func accessibleDock(_ frame: CGRect) -> CGRect? {
    guard AXIsProcessTrusted(), let dock = NSRunningApplication.runningApplications(withBundleIdentifier: "com.apple.dock").first else { return nil }
    let root = AXUIElementCreateApplication(dock.processIdentifier)
    AXUIElementSetMessagingTimeout(root, 0.15)
    var queue: [(AXUIElement, Int)] = [(root, 0)]
    while !queue.isEmpty {
        let (element, depth) = queue.removeFirst()
        var role: CFTypeRef?
        AXUIElementCopyAttributeValue(element, kAXRoleAttribute as CFString, &role)
        if role as? String == "AXList", let r = axRect(element), r.intersects(frame), r.width > 60, r.height > 15,
           (r.height < 250 || r.width < 250), r.width < frame.width * 0.97 || r.height < frame.height * 0.97 { return r }
        if depth < 2 {
            var children: CFTypeRef?
            if AXUIElementCopyAttributeValue(element, kAXChildrenAttribute as CFString, &children) == .success, let list = children as? [AXUIElement] {
                queue.append(contentsOf: list.prefix(120).map { ($0, depth + 1) })
            }
        }
    }
    return nil
}
var previous = "", lastEmitted = Date.distantPast
func snapshot(force: Bool = false) {
    Task { @MainActor in await MusicCapture.shared.refresh() }
    let screens: [[String: Any]] = NSScreen.screens.map { screen in
        ["id": (screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.uint32Value ?? 0,
         "frame": rectObject(quartzRect(screen.frame)), "visible": rectObject(quartzRect(screen.visibleFrame)), "scaleFactor": screen.backingScaleFactor]
    }
    let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    var windows = [[String: Any]](), dockCandidates = [CGRect]()
    for row in all {
        guard let dictionary = row[kCGWindowBounds as String] as? [String: Any], let r = CGRect(dictionaryRepresentation: dictionary as CFDictionary),
              r.width > 25, r.height > 15, (row[kCGWindowAlpha as String] as? Double ?? 1) > 0.05 else { continue }
        let pid = row[kCGWindowOwnerPID as String] as? Int32 ?? 0
        let owner = row[kCGWindowOwnerName as String] as? String ?? ""
        let layer = row[kCGWindowLayer as String] as? Int ?? -1
        if owner == "Dock", (r.height < 250 || r.width < 250), r.width > 60, r.height > 20 { dockCandidates.append(r) }
        guard layer == 0, r.width > 100, r.height > 60 else { continue }
        let running = NSRunningApplication(processIdentifier: pid)
        windows.append(["id": row[kCGWindowNumber as String] as? Int ?? 0, "pid": pid, "app": running?.localizedName ?? owner,
                        "bundle": running?.bundleIdentifier ?? "", "frame": rectObject(r)])
    }
    var dockInfo: Any = NSNull()
    if let screen = NSScreen.screens.first {
        let f = quartzRect(screen.frame), v = quartzRect(screen.visibleFrame)
        let orientation = UserDefaults(suiteName: "com.apple.dock")?.string(forKey: "orientation") ?? "bottom"
        // The live Dock can be on a different monitor than the menu bar. Keep
        // its actual global frame instead of inventing a Dock on the primary.
        let actualDock = NSScreen.screens.compactMap { accessibleDock(quartzRect($0.frame)) }.first
        if let dock = actualDock {
            dockInfo = ["frame": rectObject(dock), "source": "accessibility", "orientation": orientation]
        } else if let dock = dockCandidates.first(where: { r in NSScreen.screens.contains { screen in let s=quartzRect(screen.frame); return r.intersects(s) && (r.maxY > s.maxY - 220 || r.minX < s.minX + 180 || r.maxX > s.maxX - 180) } }) {
            dockInfo = ["frame": rectObject(dock), "source": "window", "orientation": orientation]
        } else {
            let bottom = max(0, f.maxY - v.maxY)
            let r = CGRect(x: f.minX, y: bottom > 12 ? v.maxY : f.maxY - 10, width: f.width, height: max(10, bottom))
            dockInfo = ["frame": rectObject(r), "source": bottom > 12 && orientation == "bottom" ? "reserved" : "hidden", "orientation": orientation]
        }
    }
    let active = NSWorkspace.shared.frontmostApplication
    var result: [String: Any] = ["screens": screens, "windows": windows, "dock": dockInfo,
        "activeApp": ["name": active?.localizedName ?? "", "bundle": active?.bundleIdentifier ?? ""],
        "permissions": ["accessibility": AXIsProcessTrusted(), "capture": CGPreflightScreenCaptureAccess()]]
    let compare = (try? JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])).flatMap { String(data: $0, encoding: .utf8) } ?? ""
    if force || compare != previous || Date().timeIntervalSince(lastEmitted) > 2 {
        previous = compare; lastEmitted = Date(); result["timestamp"] = Date().timeIntervalSince1970 * 1000
        emit(["type": "world", "frame": result])
    }
}
@available(macOS 14.0, *)
func capture(_ command: [String: Any], id: String) async {
    captureTrace("window.start")
    guard CGPreflightScreenCaptureAccess() else { emit(["type": "response", "id": id, "error": "permission"]); return }
    guard NSWorkspace.shared.frontmostApplication?.bundleIdentifier != "com.apple.loginwindow" else { emit(["type": "response", "id": id, "error": "locked"]); return }
    do {
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
        captureTrace("window.content")
        let windowId = command["windowId"] as? UInt32 ?? 0
        guard let window = content.windows.first(where: { $0.windowID == windowId }) else { emit(["type": "response", "id": id, "error": "window-unavailable"]); return }
        if let expected = command["expectedBundle"] as? String, window.owningApplication?.bundleIdentifier != expected { emit(["type": "response", "id": id, "error": "window-changed"]); return }
        let filter = SCContentFilter(desktopIndependentWindow: window)
        let config = SCStreamConfiguration()
        let maxEdge = min(1024.0, max(384.0, command["maxEdge"] as? Double ?? 512))
        var region = CGRect(x: 0, y: 0, width: 1, height: 1)
        if let r = command["region"] as? [String: Double], let x = r["x"], let y = r["y"], let w = r["width"], let h = r["height"],
           [x, y, w, h].allSatisfy({ $0.isFinite }), x >= 0, y >= 0, w >= 0.015, h >= 0.015, x + w <= 1.001, y + h <= 1.001 {
            region = CGRect(x: x, y: y, width: min(w, 1 - x), height: min(h, 1 - y))
        }
        let selectedEdge = max(window.frame.width * region.width, window.frame.height * region.height)
        let withEvidence = command["withEvidence"] as? Bool ?? false
        let ratio = min(2, (withEvidence ? max(1600,maxEdge) : maxEdge) / max(1, selectedEdge), 2048 / max(window.frame.width, window.frame.height))
        config.width = max(64, Int(window.frame.width * ratio)); config.height = max(64, Int(window.frame.height * ratio))
        config.showsCursor = false; config.capturesAudio = false
        config.ignoreShadowsSingleWindow = true
        let fullImage = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: config)
        captureTrace("window.image")
        let crop = CGRect(x: region.minX * Double(fullImage.width), y: region.minY * Double(fullImage.height), width: region.width * Double(fullImage.width), height: region.height * Double(fullImage.height)).integral
        let selected = fullImage.cropping(to: crop) ?? fullImage
        let evidence = await screenTextEvidence(selected,enabled:withEvidence)
        captureTrace("window.evidence")
        let image = reducedImage(selected,maxEdge:maxEdge)
        let bitmap = NSBitmapImageRep(cgImage: image)
        guard let jpeg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.65]) else { throw NSError(domain: "encode", code: 1) }
        var gray = [UInt8](repeating: 0, count: 256)
        gray.withUnsafeMutableBytes { bytes in
            if let ctx = CGContext(data: bytes.baseAddress, width: 16, height: 16, bitsPerComponent: 8, bytesPerRow: 16, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) {
                ctx.draw(image, in: CGRect(x: 0, y: 0, width: 16, height: 16))
            }
        }
        emit(["type": "response", "id": id, "image": jpeg.base64EncodedString(), "fingerprint": Data(gray).base64EncodedString(), "windowId": windowId, "bundle": window.owningApplication?.bundleIdentifier ?? "", "width": image.width, "height": image.height, "textEvidence": evidence])
    } catch { emit(["type": "response", "id": id, "error": "capture-failed", "message": error.localizedDescription]) }
}
@available(macOS 14.0, *)
func visibleMasks(_ windows: [SCWindow], blocked: Set<String>, extra: Set<UInt32>, ownPids: Set<Int32>, scope: [Int32]?) -> [CGRect] {
    func subtract(_ r: CGRect, _ cover: CGRect) -> [CGRect] {
        let i = r.intersection(cover)
        if i.isNull { return [r] }
        return [CGRect(x:r.minX,y:r.minY,width:r.width,height:i.minY-r.minY), CGRect(x:r.minX,y:i.maxY,width:r.width,height:r.maxY-i.maxY), CGRect(x:r.minX,y:i.minY,width:i.minX-r.minX,height:i.height), CGRect(x:i.maxX,y:i.minY,width:r.maxX-i.maxX,height:i.height)].filter { $0.width > 0 && $0.height > 0 }
    }
    let byId = Dictionary(windows.map { ($0.windowID, $0) }, uniquingKeysWith: { first, _ in first })
    let rows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String:Any]] ?? []
    var front = [CGRect](), masks = [CGRect](), seen = Set<UInt32>()
    for row in rows {
        guard let id = (row[kCGWindowNumber as String] as? NSNumber)?.uint32Value, let window = byId[id] else { continue }
        seen.insert(id)
        let pid = window.owningApplication?.processID ?? -1
        let hidden = blocked.contains(window.owningApplication?.bundleIdentifier ?? "") || extra.contains(id)
        if hidden {
            var parts = [window.frame]
            for cover in front { parts = parts.flatMap { subtract($0,cover) }; if parts.isEmpty { break } }
            masks.append(contentsOf:parts)
        }
        // Ignore our transparent full-display pet panel as an occluder. Normal
        // opaque application windows hide the excluded windows behind them.
        let layer = row[kCGWindowLayer as String] as? Int ?? -1
        let alpha = row[kCGWindowAlpha as String] as? Double ?? 1
        if !ownPids.contains(pid) && alpha > 0.95 && (layer == 0 || scope?.contains(pid) == true) { front.append(window.frame) }
    }
    // Keep a conservative mask if a window vanished between the two metadata
    // snapshots; excluded applications are already removed by ScreenCaptureKit.
    masks.append(contentsOf: windows.filter { !seen.contains($0.windowID) && (blocked.contains($0.owningApplication?.bundleIdentifier ?? "") || extra.contains($0.windowID)) }.map { $0.frame })
    return masks
}
@available(macOS 14.0, *)
func captureDisplay(_ command: [String: Any], id: String) async {
    captureTrace("display.start")
    guard CGPreflightScreenCaptureAccess() else { emit(["type": "response", "id": id, "error": "permission"]); return }
    guard NSWorkspace.shared.frontmostApplication?.bundleIdentifier != "com.apple.loginwindow" else { emit(["type": "response", "id": id, "error": "locked"]); return }
    do {
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
        let displayId = command["displayId"] as? UInt32 ?? CGMainDisplayID()
        guard let display = content.displays.first(where: { $0.displayID == displayId }) else { emit(["type": "response", "id": id, "error": "display-unavailable"]); return }
        var blocked = Set(command["excludeBundles"] as? [String] ?? [])
        for app in content.applications where app.bundleIdentifier.range(of: "dashlane|1password|bitwarden|keychain|systempreferences|loginwindow", options: [.regularExpression, .caseInsensitive]) != nil { blocked.insert(app.bundleIdentifier) }
        let ownPids = Set((command["excludePids"] as? [NSNumber] ?? []).map { $0.int32Value })
        // An optional restriction is used by the own-fixture native tests. It
        // can only remove more applications from a capture, never grant access.
        let includePids = (command["includePids"] as? [NSNumber])?.map { $0.int32Value }
        let excludedApps = content.applications.filter { blocked.contains($0.bundleIdentifier) || ownPids.contains($0.processID) || (includePids != nil && !includePids!.contains($0.processID)) }
        let filter = SCContentFilter(display: display, excludingApplications: excludedApps, exceptingWindows: [])
        var bounds = display.frame
        if let b = command["bounds"] as? [String: Double], let x = b["x"], let y = b["y"], let w = b["width"], let h = b["height"], [x,y,w,h].allSatisfy({ $0.isFinite }), w > 1, h > 1 {
            bounds = CGRect(x: x, y: y, width: w, height: h).intersection(display.frame)
        }
        guard !bounds.isNull, bounds.width > 1, bounds.height > 1 else { emit(["type": "response", "id": id, "error": "invalid-bounds"]); return }
        var region = CGRect(x: 0, y: 0, width: 1, height: 1)
        if let r = command["region"] as? [String: Double], let x = r["x"], let y = r["y"], let w = r["width"], let h = r["height"], [x,y,w,h].allSatisfy({ $0.isFinite }), x >= 0, y >= 0, w >= 0.015, h >= 0.015, x + w <= 1.001, y + h <= 1.001 {
            region = CGRect(x: x, y: y, width: min(w, 1-x), height: min(h, 1-y))
        }
        let selected = CGRect(x: bounds.minX + bounds.width * region.minX, y: bounds.minY + bounds.height * region.minY, width: bounds.width * region.width, height: bounds.height * region.height)
        let maxEdge = min(1024.0, max(384.0, command["maxEdge"] as? Double ?? 640))
        let withEvidence = command["withEvidence"] as? Bool ?? false
        let ratio = min(2, (withEvidence ? max(1600,maxEdge) : maxEdge) / max(selected.width, selected.height), 2048 / max(display.frame.width, display.frame.height))
        let config = SCStreamConfiguration()
        config.width = max(64, Int(display.frame.width * ratio)); config.height = max(64, Int(display.frame.height * ratio))
        config.showsCursor = false; config.capturesAudio = false
        let original = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: config)
        captureTrace("display.image")
        guard let ctx = CGContext(data: nil, width: original.width, height: original.height, bitsPerComponent: 8, bytesPerRow: original.width * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { throw NSError(domain: "bitmap", code: 1) }
        let sx = Double(original.width) / display.frame.width, sy = Double(original.height) / display.frame.height
        let ownedWindows = content.windows.filter { includePids?.contains($0.owningApplication?.processID ?? -1) == true && !blocked.contains($0.owningApplication?.bundleIdentifier ?? "") }
        if includePids != nil {
            // Test restrictions cover even wallpaper outside the owned fixture
            // windows, in addition to excluding all other application pixels.
            ctx.setFillColor(CGColor(red: 0.12, green: 0.14, blue: 0.15, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: original.width, height: original.height))
            if !ownedWindows.isEmpty {
                ctx.saveGState()
                ctx.addRects(ownedWindows.map { w in let r = w.frame; return CGRect(x: (r.minX - display.frame.minX) * sx, y: Double(original.height) - (r.maxY - display.frame.minY) * sy, width: r.width * sx, height: r.height * sy) })
                ctx.clip(); ctx.draw(original, in: CGRect(x: 0, y: 0, width: original.width, height: original.height)); ctx.restoreGState()
            }
        } else { ctx.draw(original, in: CGRect(x: 0, y: 0, width: original.width, height: original.height)) }
        let extraMasks = Set((command["redactWindowIds"] as? [NSNumber] ?? []).map { $0.uint32Value })
        let hiddenWindows = content.windows.filter { blocked.contains($0.owningApplication?.bundleIdentifier ?? "") || extraMasks.contains($0.windowID) }
        let masks = visibleMasks(content.windows, blocked: blocked, extra: extraMasks, ownPids: ownPids, scope: includePids)
        // Exclusion can reveal windows underneath. Cover the excluded frames
        // as well, so neither their pixels nor previously hidden content leak.
        ctx.setFillColor(CGColor(red: 0.12, green: 0.14, blue: 0.15, alpha: 1))
        for mask in masks {
            let r = mask.intersection(display.frame)
            if !r.isNull { ctx.fill(CGRect(x: (r.minX - display.frame.minX) * sx, y: Double(original.height) - (r.maxY - display.frame.minY) * sy, width: r.width * sx, height: r.height * sy).insetBy(dx: -2, dy: -2)) }
        }
        guard let masked = ctx.makeImage() else { throw NSError(domain: "mask", code: 1) }
        let rect = CGRect(x: (selected.minX - display.frame.minX) * sx, y: (selected.minY - display.frame.minY) * sy, width: selected.width * sx, height: selected.height * sy).integral.intersection(CGRect(x: 0, y: 0, width: masked.width, height: masked.height))
        guard let cropped = masked.cropping(to: rect) else { throw NSError(domain: "crop", code: 1) }
        let evidence = await screenTextEvidence(cropped,enabled:withEvidence)
        captureTrace("display.evidence")
        let image = reducedImage(cropped,maxEdge:maxEdge)
        guard let jpeg = NSBitmapImageRep(cgImage: image).representation(using: .jpeg, properties: [.compressionFactor: 0.7]) else { throw NSError(domain: "encode", code: 1) }
        var gray = [UInt8](repeating: 0, count: 256)
        gray.withUnsafeMutableBytes { bytes in if let small = CGContext(data: bytes.baseAddress, width: 16, height: 16, bitsPerComponent: 8, bytesPerRow: 16, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) { small.draw(image, in: CGRect(x: 0, y: 0, width: 16, height: 16)) } }
        let covered = masks.map { $0.intersection(selected) }.filter { !$0.isNull && $0.width > 0 && $0.height > 0 }
        let edges = Array(Set(covered.flatMap { [$0.minX, $0.maxX] })).sorted()
        var area = 0.0
        if edges.count > 1 { for i in 0..<(edges.count - 1) {
            let x = (edges[i] + edges[i + 1]) / 2
            let spans = covered.filter { $0.minX <= x && $0.maxX >= x }.map { ($0.minY, $0.maxY) }.sorted { $0.0 < $1.0 }
            var end = -Double.infinity, height = 0.0
            for (start, bottom) in spans { height += max(0, bottom - max(start, end)); end = max(end, bottom) }
            area += (edges[i + 1] - edges[i]) * height
        } }
        emit(["type": "response", "id": id, "image": jpeg.base64EncodedString(), "fingerprint": Data(gray).base64EncodedString(), "bundle": "desktop", "displayId": displayId, "width": image.width, "height": image.height, "redactedWindows": hiddenWindows.count, "maskedFraction": includePids != nil && ownedWindows.isEmpty ? 1 : min(1, area / (selected.width * selected.height)), "textEvidence": evidence])
    } catch { emit(["type": "response", "id": id, "error": "capture-failed", "message": error.localizedDescription]) }
}
func handle(_ command: [String: Any]) {
    let id = command["id"] as? String ?? ""
    switch command["command"] as? String {
    case "accessibility":
        let prompt = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        let granted = AXIsProcessTrustedWithOptions(prompt)
        emit(["type": "response", "id": id, "granted": granted]); snapshot(force: true)
    case "capture-permission":
        let granted = CGPreflightScreenCaptureAccess() || CGRequestScreenCaptureAccess()
        emit(["type": "response", "id": id, "granted": granted]); snapshot(force: true)
    case "capture":
        if #available(macOS 14.0, *) { Task { await capture(command, id: id) } }
        else { emit(["type": "response", "id": id, "error": "macos-version"] ) }
    case "capture-display":
        if #available(macOS 14.0, *) { Task { await captureDisplay(command, id: id) } }
        else { emit(["type": "response", "id": id, "error": "macos-version"] ) }
    case "app-layout": startLayoutMonitor();appLayout(command,id:id)
    case "app-layout-stop": stopLayoutMonitor();emit(["type":"response","id":id,"ok":true])
    case "location":
        WeatherLocation.shared.request { result in var response=result;response["type"]="response";response["id"]=id;emit(response) }
    case "music":
        Task { @MainActor in await MusicCapture.shared.configure(command);emit(["type":"response","id":id,"ok":true]) }
    case "refresh": snapshot(force: true); emit(["type": "response", "id": id, "ok": true])
    default: emit(["type": "response", "id": id, "error": "unknown-command"])
    }
}
let application = NSApplication.shared
application.setActivationPolicy(.prohibited)
if CommandLine.arguments.contains("--once") { snapshot(force: true); exit(0) }
DispatchQueue.global(qos: .utility).async {
    while let line = readLine(), line.utf8.count < 1_000_000 {
        guard let data = line.data(using: .utf8), let value = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }
        DispatchQueue.main.async { handle(value) }
    }
    DispatchQueue.main.async { exit(0) }
}
let timer = Timer.scheduledTimer(withTimeInterval: 0.35, repeats: true) { _ in snapshot() }
RunLoop.main.add(timer, forMode: .common)
snapshot(force: true)
application.run()
