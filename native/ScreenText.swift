import Cocoa
import Vision

private let screenTextQueue=DispatchQueue(label:"com.kruemel.screen-text",qos:.utility)
private let screenTextLock=NSLock()
private var screenTextBusy=false
// All mutable job state is protected by its lock, including the continuation.
private final class ScreenTextJob: @unchecked Sendable {
    private let lock=NSLock()
    private var continuation:CheckedContinuation<[String:Any],Never>?,request:VNRequest?
    init(_ continuation:CheckedContinuation<[String:Any],Never>) { self.continuation=continuation }
    func begin(_ request:VNRequest)->Bool { lock.lock();defer { lock.unlock() };guard continuation != nil else { return false };self.request=request;return true }
    func finish(_ value:[String:Any]) { lock.lock();let callback=continuation;continuation=nil;request=nil;lock.unlock();callback?.resume(returning:value) }
    func expire() { lock.lock();let current=request;lock.unlock();finish(["checked":false,"lines":[]]);current?.cancel() }
}
// One bounded job on a utility queue. A slow OS recognizer cannot accumulate
// images, block desktop metadata/audio, or turn a guess into a claimed error.
func screenTextEvidence(_ image:CGImage,enabled:Bool=true) async -> [String:Any] {
    guard enabled else { return ["checked":false,"lines":[]] }
    return await withCheckedContinuation { continuation in
        screenTextLock.lock()
        if screenTextBusy { screenTextLock.unlock();continuation.resume(returning:["checked":false,"lines":[]]);return }
        screenTextBusy=true;screenTextLock.unlock()
        let job=ScreenTextJob(continuation)
        screenTextQueue.async {
            defer { screenTextLock.lock();screenTextBusy=false;screenTextLock.unlock() }
            autoreleasepool {
                let request=VNRecognizeTextRequest();guard job.begin(request) else { return }
                job.finish(recognizeScreenText(image,request:request))
            }
        }
        DispatchQueue.global(qos:.utility).asyncAfter(deadline:.now()+2.5) { job.expire() }
    }
}
// Recognition sees only the final permitted crop, after all privacy masks.
// Fast OCR is enough to corroborate an explicit banner; the accurate neural
// recognizer is intentionally avoided for latency and memory on older Macs.
private func recognizeScreenText(_ image: CGImage,request:VNRecognizeTextRequest) -> [String: Any] {
    request.recognitionLevel = .fast
    request.recognitionLanguages = ["en-US", "de-DE"]
    request.usesLanguageCorrection = false
    request.minimumTextHeight = 0.006
    do {
        try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
        if ProcessInfo.processInfo.environment["KRUEMEL_CAPTURE_TRACE"]=="1" { let scores=(request.results ?? []).prefix(12).compactMap { $0.topCandidates(1).first?.confidence }.map { String(format:"%.2f",$0) };fputs("capture:ocr confidence "+scores.joined(separator:",")+"\n",stderr) }
        let readable=(request.results ?? []).compactMap { observation -> (VNRecognizedTextObservation,VNRecognizedText)? in
            guard let candidate=observation.topCandidates(1).first,candidate.confidence>=0.45 else { return nil };return (observation,candidate)
        }
        let snippets=readable.map { String($0.1.string.prefix(240)) },plain=snippets.joined(separator:"\n")
        let codeLines=snippets.filter { $0.range(of:"^(function|func|def|class|import|const|let|return)[ ]|[{}]",options:[.regularExpression,.caseInsensitive]) != nil }.count
        let kind=codeLines>=2 ? "coding" : readable.count>=3 && plain.count>=110 ? "document" : "other"
        let reference=plain.range(of:"example[ ]*:|beispiel[ ]*:|tutorial|documentation|dokumentation",options:[.regularExpression,.caseInsensitive]) != nil
        let title=readable.max { $0.0.boundingBox.height < $1.0.boundingBox.height },heading=title?.0.boundingBox ?? CGRect(x:0.45,y:0.45,width:0.1,height:0.1)
        let lines: [[String: Any]] = readable.compactMap { observation,candidate in
            let text = String(candidate.string.prefix(240))
            guard text.range(of: "error|fehler|failed|failure|exception|traceback|successful|succeeded|passed|bestanden|schiefgelaufen|went wrong", options: [.regularExpression, .caseInsensitive]) != nil else { return nil }
            let b = observation.boundingBox
            return ["text": text, "confidence": candidate.confidence, "box": ["x": b.minX, "y": 1-b.maxY, "width": b.width, "height": b.height]]
        }
        return ["checked": true, "lines": Array(lines.prefix(48)),"textKind":kind,"preview":String(plain.prefix(420)),"heading":String((title?.1.string ?? "").prefix(100)),"referenceContext":reference,"textFocus":["x":heading.midX,"y":1-heading.midY]]
    } catch { return ["checked": false, "lines": []] }
}
func reducedImage(_ image: CGImage, maxEdge: Double) -> CGImage {
    let ratio = min(1, maxEdge/Double(max(image.width,image.height)))
    if ratio >= 1 { return image }
    let w = max(1,Int(Double(image.width)*ratio)), h = max(1,Int(Double(image.height)*ratio))
    guard let ctx = CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:w*4,space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue) else { return image }
    ctx.interpolationQuality = .high; ctx.draw(image,in:CGRect(x:0,y:0,width:w,height:h))
    return ctx.makeImage() ?? image
}
