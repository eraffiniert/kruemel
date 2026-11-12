import Cocoa
import ApplicationServices
import ScreenCaptureKit

let outputLock = NSLock()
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
        if let dock = accessibleDock(f) {
            dockInfo = ["frame": rectObject(dock), "source": "accessibility", "orientation": orientation]
        } else if let dock = dockCandidates.first(where: { $0.intersects(f) && ($0.maxY > f.maxY - 220 || $0.minX < f.minX + 180 || $0.maxX > f.maxX - 180) }) {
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
    guard CGPreflightScreenCaptureAccess() else { emit(["type": "response", "id": id, "error": "permission"]); return }
    do {
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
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
        let ratio = min(2, maxEdge / max(1, selectedEdge), 2048 / max(window.frame.width, window.frame.height))
        config.width = max(64, Int(window.frame.width * ratio)); config.height = max(64, Int(window.frame.height * ratio))
        config.showsCursor = false; config.capturesAudio = false
        config.ignoreShadowsSingleWindow = true
        let fullImage = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: config)
        let crop = CGRect(x: region.minX * Double(fullImage.width), y: region.minY * Double(fullImage.height), width: region.width * Double(fullImage.width), height: region.height * Double(fullImage.height)).integral
        let image = fullImage.cropping(to: crop) ?? fullImage
        let bitmap = NSBitmapImageRep(cgImage: image)
        guard let jpeg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.65]) else { throw NSError(domain: "encode", code: 1) }
        var gray = [UInt8](repeating: 0, count: 256)
        gray.withUnsafeMutableBytes { bytes in
            if let ctx = CGContext(data: bytes.baseAddress, width: 16, height: 16, bitsPerComponent: 8, bytesPerRow: 16, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue) {
                ctx.draw(image, in: CGRect(x: 0, y: 0, width: 16, height: 16))
            }
        }
        emit(["type": "response", "id": id, "image": jpeg.base64EncodedString(), "fingerprint": Data(gray).base64EncodedString(), "windowId": windowId, "bundle": window.owningApplication?.bundleIdentifier ?? "", "width": image.width, "height": image.height])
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
