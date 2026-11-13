import Foundation

struct RhythmReading {
    var active: Bool; var beatAt: Double; var period: Double; var confidence: Double; var energy: Double; var audibleAt: Double
}
/// Streaming onset/tempo estimation. Only 80 energy values and 16 onset times
/// survive a callback; no PCM recording, speech model or song database.
final class RhythmDetector {
    private var low = 0.0, power = 0.0, bass = 0.0, samples = 0
    private var energies = [Double](), rises = [Double](), onsets = [Double]()
    private var previous = 0.0, lastAudible = -Double.infinity
    private var period = 0.5, confidence = 0.0, energy = 0.0
    private var beatAt = 0.0
    private var lastRegular = -Double.infinity, lockedConfidence = 0.0
    func consume(_ sample: Float, at time: Double, rate: Double) -> Bool {
        let value = sample.isFinite ? Double(sample) : 0
        low += (1-exp(-2*Double.pi*180/rate))*(value-low)
        power += value*value; bass += low*low; samples += 1
        if samples < max(1,Int(rate*0.02)) { return false }
        energy = sqrt(power/Double(samples))
        let level = sqrt(bass/Double(samples))*0.75+energy*0.25
        power=0; bass=0; samples=0
        if energy > 0.000015 { lastAudible=time }
        let rise=max(0,level-previous), mean=energies.isEmpty ? 0 : energies.reduce(0,+)/Double(energies.count)
        let noise=rises.isEmpty ? 0 : rises.reduce(0,+)/Double(rises.count)
        previous=level
        energies.append(level); rises.append(rise)
        if energies.count>80 { energies.removeFirst(); rises.removeFirst() }
        guard level>0.000015, level>mean*1.12, rise>max(0.000009,noise*2.4), time-(onsets.last ?? -1000)>0.25 else { return false }
        if let last=onsets.last, time-last>5 { onsets=[];beatAt=0;confidence=0;lastRegular = -Double.infinity;lockedConfidence=0 }
        onsets.append(time); if onsets.count>16 { onsets.removeFirst() }
        let intervals=zip(onsets.dropFirst(),onsets).map { $0.0-$0.1 }.filter { $0>=0.28 && $0<=1.25 }
        if intervals.count>=3 {
            let sorted=intervals.suffix(7).sorted(), median=sorted[sorted.count/2]
            let close=sorted.filter { abs($0-median)<median*0.16 }
            let regularity=Double(close.count)/Double(sorted.count)
            confidence=regularity*min(1,Double(close.count)/4)
            if close.count>=3 {
                let measured=close.reduce(0,+)/Double(close.count),changed=abs(measured-period)>period*0.12
                period=changed ? measured : period+(measured-period)*0.22
                if beatAt==0 || changed { beatAt=time }
            }
        } else { confidence=0 }
        if confidence>=0.7 && beatAt>0 {
            lastRegular=time;lockedConfidence=confidence
            let predicted=beatAt+max(0,( (time-beatAt)/period ).rounded())*period,error=time-predicted
            // Follow measured beats gently. An off-beat transient must not
            // restart the body animation half-way through a dance step.
            if abs(error)<period*0.22 { beatAt=predicted+error*0.22 }
        }
        return true
    }
    func reading(at time: Double) -> RhythmReading {
        let recent=time-(onsets.last ?? -1000)<max(1.8,period*2.5)
        let stable=max(confidence,time-lastRegular<2.2 ? min(0.75,lockedConfidence):0)
        return RhythmReading(active:stable>=0.7 && time-lastAudible<max(0.9,period*1.7) && recent,beatAt:beatAt,period:period,confidence:recent ? stable : 0,energy:min(1,energy*8),audibleAt:lastAudible.isFinite ? lastAudible:0)
    }
}
