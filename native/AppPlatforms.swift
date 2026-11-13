import Cocoa
import ApplicationServices

private let layoutQueue = DispatchQueue(label: "com.kruemel.app-layout", qos: .utility)
private let panelRoles: Set<String> = ["AXGroup", "AXToolbar", "AXButton", "AXImage", "AXHeading", "AXHorizontalRule", "AXRow", "AXTable"]
private let containerRoles: Set<String> = ["AXWindow", "AXWebArea", "AXScrollArea", "AXSplitGroup", "AXGroup", "AXList", "AXTable", "AXRow", "AXLayoutArea"]

/** Geometry only: never reads labels, values, URLs, titles or document contents. */
func appLayout(_ command: [String: Any], id: String) {
    guard AXIsProcessTrusted(), let pid = command["pid"] as? Int32,
          let windowId = command["windowId"] as? Int, let r = command["bounds"] as? [String: Double],
          let x = r["x"], let y = r["y"], let w = r["width"], let h = r["height"],
          [x,y,w,h].allSatisfy({ $0.isFinite }), w > 80, h > 80 else {
        emit(["type":"response", "id":id, "complete":false, "nodes":[]]); return
    }
    let bounds = CGRect(x:x,y:y,width:w,height:h)
    layoutQueue.async {
        let root = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(AXUIElementCreateSystemWide(), 0.025)
        AXUIElementSetMessagingTimeout(root, 0.025)
        var focused: CFTypeRef?
        guard AXUIElementCopyAttributeValue(root, kAXFocusedWindowAttribute as CFString, &focused) == .success,
              let focused, CFGetTypeID(focused) == AXUIElementGetTypeID() else {
            emit(["type":"response","id":id,"complete":false,"nodes":[]]); return
        }
        let window = unsafeBitCast(focused, to: AXUIElement.self)
        guard let actual = axRect(window), abs(actual.minX-bounds.minX)<8, abs(actual.minY-bounds.minY)<8,
              abs(actual.width-bounds.width)<12, abs(actual.height-bounds.height)<12 else {
            emit(["type":"response","id":id,"complete":false,"nodes":[]]); return
        }
        let started = Date(), deadline = started.addingTimeInterval(0.16)
        var queue: [(AXUIElement, Int, String)] = [(window,0,"w")], cursor=0
        var nodes=[[String:Any]](), complete=true, uncertain=0
        while cursor<queue.count {
            if cursor>=360 || Date()>deadline { complete=false; break }
            let (element,depth,path)=queue[cursor];cursor+=1
            var roleValue: CFTypeRef?
            guard AXUIElementCopyAttributeValue(element,kAXRoleAttribute as CFString,&roleValue) == .success,
                  let role=roleValue as? String else { uncertain+=1;continue }
            let frame=axRect(element)
            if let frame, !frame.intersects(bounds), role != "AXWebArea" { continue }
            var childrenValue: CFTypeRef?
            let status=AXUIElementCopyAttributeValue(element,kAXChildrenAttribute as CFString,&childrenValue)
            let children=(childrenValue as? [AXUIElement]) ?? []
            if status != .success && status != .attributeUnsupported && status != .noValue { uncertain+=1 }
            let hasChildren = !children.isEmpty
            if frame == nil && !hasChildren { uncertain+=1 }
            if let frame, frame.width>1, frame.height>1, role != "AXWindow", role != "AXWebArea", role != "AXScrollArea" {
                // A leaf image/canvas remains an obstacle; its unknown pixels cannot establish empty headroom.
                let solid = !hasChildren || !containerRoles.contains(role)
                nodes.append(["key":path,"role":role,"frame":rectObject(frame.intersection(bounds)),"solid":solid,"platform":panelRoles.contains(role)])
            }
            if hasChildren {
                if depth>=14 || children.count>160 || queue.count+children.count>700 { complete=false;break }
                queue.append(contentsOf:children.enumerated().map { ($0.element,depth+1,path+"."+String($0.offset)) })
            }
        }
        complete = complete && uncertain==0 && nodes.count>2
        let ignored=Set((command["ignorePids"] as? [NSNumber] ?? []).map { $0.int32Value })
        let rows=CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],kCGNullWindowID) as? [[String:Any]] ?? []
        let covers=rows.compactMap { row -> CGRect? in
            let owner=(row[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value ?? -1
            guard !ignored.contains(owner), (row[kCGWindowLayer as String] as? Int ?? 0)>0,
                  (row[kCGWindowAlpha as String] as? Double ?? 1)>0.1,
                  let value=row[kCGWindowBounds as String] as? [String:Any],
                  let r=CGRect(dictionaryRepresentation:value as CFDictionary),r.width>8,r.height>8,r.intersects(bounds) else { return nil }
            return r
        }
        if covers.count>96 { complete=false }

        emit(["type":"response","id":id,"complete":complete,"nodes":complete ? nodes : [],"windowId":windowId,
              "windowFrame":rectObject(bounds),"at":Date().timeIntervalSince1970*1000,"visited":cursor,"occluders":covers.prefix(96).map(rectObject)])
    }
}

private var layoutMonitor: Any?
private var lastLayoutInput = Date.distantPast
func startLayoutMonitor() {
    guard AXIsProcessTrusted(), layoutMonitor == nil else { return }
    // Only announces invalidation. No key, button, scroll delta or text is inspected or retained.
    layoutMonitor = NSEvent.addGlobalMonitorForEvents(matching:[.scrollWheel,.leftMouseDown,.keyDown]) { _ in
        guard AXIsProcessTrusted(), Date().timeIntervalSince(lastLayoutInput) > 0.08 else { return }
        lastLayoutInput=Date();emit(["type":"layout-invalidated"])
    }
}

func stopLayoutMonitor() { if let monitor=layoutMonitor { NSEvent.removeMonitor(monitor);layoutMonitor=nil } }
