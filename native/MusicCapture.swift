import Cocoa
import ScreenCaptureKit
import CoreMedia
import CoreAudio

final class RhythmOutput: NSObject, SCStreamOutput {
    private let lock=NSLock(), detector=RhythmDetector()
    private var valid=true, lastEmit=0.0, wallOffset:Double?
    private let receive: ([String:Any])->Void
    init(receive:@escaping ([String:Any])->Void) { self.receive=receive }
    func invalidate() { lock.lock(); valid=false; lock.unlock() }
    func heartbeat() {
        lock.lock();defer { lock.unlock() };let now=Date().timeIntervalSince1970
        if valid && now-lastEmit>0.35 { send(at:now) }
    }
    private func send(at now:Double) {
        lastEmit=now;let r=detector.reading(at:now)
        receive(["phase":r.active ? "playing":"listening","at":now*1000,"beatAt":r.beatAt*1000,"period":r.period*1000,"confidence":r.confidence,"energy":r.energy,"audibleAt":r.audibleAt*1000,"source":"Systemton"])
    }
    func stream(_ stream:SCStream,didOutputSampleBuffer sampleBuffer:CMSampleBuffer,of type:SCStreamOutputType) {
        guard type == .audio, sampleBuffer.isValid,
              let format=sampleBuffer.formatDescription,
              let asbd=CMAudioFormatDescriptionGetStreamBasicDescription(format)?.pointee,
              asbd.mFormatID==kAudioFormatLinearPCM, asbd.mFormatFlags & kAudioFormatFlagIsFloat != 0,
              asbd.mBitsPerChannel==32, asbd.mChannelsPerFrame==1 else { return }
        lock.lock(); defer { lock.unlock() }; guard valid else { return }
        let now=Date().timeIntervalSince1970, rate=asbd.mSampleRate
        let pts=CMTimeGetSeconds(sampleBuffer.presentationTimeStamp)
        var onset=false
        try? sampleBuffer.withAudioBufferList { buffers, _ in
            guard let buffer=buffers.first,let data=buffer.mData else { return }
            let count=Int(buffer.mDataByteSize)/MemoryLayout<Float>.size
            let duration=Double(count)/rate
            if pts.isFinite && (wallOffset==nil || abs(now-(pts+wallOffset!+duration))>1) { wallOffset=now-pts-duration }
            let start=pts.isFinite ? pts+(wallOffset ?? 0) : now-duration
            let values=UnsafeBufferPointer(start:data.assumingMemoryBound(to:Float.self),count:count)
            for (i,value) in values.enumerated() { onset=detector.consume(value,at:start+Double(i)/rate,rate:rate)||onset }
        }
        if onset || now-lastEmit>0.35 {
            send(at:now)
        }
    }
}
@MainActor final class MusicCapture: NSObject, SCStreamDelegate {
    static let shared=MusicCapture()
    private var stream:SCStream?, sink:RhythmOutput?, enabled=false, key="", starting=false
    private var excluded=Set<String>(), ownPids=Set<Int32>(), onlyPids:Set<Int32>?
    private let queue=DispatchQueue(label:"com.kruemel.rhythm",qos:.utility)
    private var generation=0, failedAt=Date.distantPast, lastStatus=""
    private func status(_ phase:String) { guard phase != lastStatus else { return };lastStatus=phase;emit(["type":"music","frame":["phase":phase,"at":Date().timeIntervalSince1970*1000,"beatAt":0,"period":500,"confidence":0,"energy":0,"source":"Systemton"]]) }
    func configure(_ command:[String:Any]) async {
        let oldEnabled=enabled, oldExcluded=excluded, oldOwn=ownPids, oldOnly=onlyPids
        enabled=command["enabled"] as? Bool ?? false
        excluded=Set(command["excludeBundles"] as? [String] ?? [])
        ownPids=Set((command["excludePids"] as? [NSNumber] ?? []).map { $0.int32Value })
        onlyPids=(command["includePids"] as? [NSNumber]).map { Set($0.map { $0.int32Value }) }
        if oldEnabled != enabled || oldExcluded != excluded || oldOwn != ownPids || oldOnly != onlyPids { await stop() }
        if !enabled { status("off");return }
        await refresh()
    }
    func refresh() async {
        guard !starting else { return }
        if !enabled || NSWorkspace.shared.frontmostApplication?.bundleIdentifier=="com.apple.loginwindow" {
            if stream != nil { await stop() };status(enabled ? "paused":"off");return
        }
        guard CGPreflightScreenCaptureAccess() else { await stop();status("permission");return }
        let next=excluded.sorted().joined(separator:",")+":"+ownPids.sorted().map(String.init).joined(separator:",")+":"+(onlyPids?.sorted().map(String.init).joined(separator:",") ?? "system")
        if stream != nil && key==next { sink?.heartbeat();return }
        if Date().timeIntervalSince(failedAt)<10 { return }
        starting=true;defer { starting=false };await stop()
        let ticket=generation
        do {
            let content=try await SCShareableContent.excludingDesktopWindows(false,onScreenWindowsOnly:false)
            guard enabled,ticket==generation,let display=content.displays.first else { return }
            let blocked=content.applications.filter { app in
                ownPids.contains(app.processID)||excluded.contains(app.bundleIdentifier)||(onlyPids != nil && !onlyPids!.contains(app.processID))||app.bundleIdentifier.range(of:"dashlane|1password|bitwarden|keychain|systempreferences|loginwindow",options:[.regularExpression,.caseInsensitive]) != nil
            }
            let filter=SCContentFilter(display:display,excludingApplications:blocked,exceptingWindows:[])
            let config=SCStreamConfiguration()
            config.width=2;config.height=2;config.minimumFrameInterval=CMTime(value:1,timescale:1);config.queueDepth=3
            config.showsCursor=false;config.capturesAudio=true;config.sampleRate=16000;config.channelCount=1;config.excludesCurrentProcessAudio=true
            // Only audio output is delivered. No microphone or image sink and
            // no audio samples are passed to JavaScript or written to disk.
            let output=RhythmOutput { frame in emit(["type":"music","frame":frame]) }
            let capture=SCStream(filter:filter,configuration:config,delegate:self)
            try capture.addStreamOutput(output,type:.audio,sampleHandlerQueue:queue)
            stream=capture;sink=output;key=next
            try await capture.startCapture()
            if !enabled || ticket != generation { if stream===capture { await stop() } else { output.invalidate();try? await capture.stopCapture() };return }
            status("listening")
        } catch { failedAt=Date();await stop();status("unavailable") }
    }
    private func stop() async {
        generation+=1;sink?.invalidate();sink=nil
        let previous=stream;stream=nil;key=""
        if let previous { try? await previous.stopCapture() }
    }
    nonisolated func stream(_ stream:SCStream,didStopWithError error:Error) {
        Task { @MainActor [weak self] in guard let self,self.stream===stream else { return };self.failedAt=Date();await self.stop();self.status("unavailable") }
    }
}
