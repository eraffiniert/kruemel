import Foundation
import CoreLocation

/// Explicit one-shot coarse weather location. Never start continuous updates.
final class WeatherLocation: NSObject, CLLocationManagerDelegate {
    static let shared = WeatherLocation()
    private let manager = CLLocationManager()
    private var completion: (([String: Any]) -> Void)?
    private var timeout: DispatchWorkItem?
    func request(_ done: @escaping ([String: Any]) -> Void) {
        guard completion == nil else { done(["error":"location-busy"]); return }
        completion=done; manager.delegate=self; manager.desiredAccuracy=kCLLocationAccuracyThreeKilometers
        let timeout=DispatchWorkItem { [weak self] in self?.finish(["error":"location-timeout","message":"Standort nicht verfügbar. Bitte eine Stadt auswählen."]) }
        self.timeout=timeout; DispatchQueue.main.asyncAfter(deadline:.now()+22,execute:timeout)
        if manager.authorizationStatus == .notDetermined { manager.requestWhenInUseAuthorization() }
        else { locate() }
    }
    private func locate() {
        guard completion != nil else { return }
        switch manager.authorizationStatus {
        case .authorized, .authorizedAlways, .authorizedWhenInUse: manager.requestLocation()
        case .denied, .restricted: finish(["error":"location-denied","message":"Standort nicht freigegeben. Eine Stadt funktioniert ohne Standortzugriff."])
        default: break
        }
    }
    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) { locate() }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let location=locations.last, location.horizontalAccuracy>=0, abs(location.timestamp.timeIntervalSinceNow)<600 else { return }
        finish(["latitude":(location.coordinate.latitude*10).rounded()/10,"longitude":(location.coordinate.longitude*10).rounded()/10])
    }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { finish(["error":"location-unavailable","message":"Standort nicht verfügbar. Bitte eine Stadt auswählen."]) }
    private func finish(_ result: [String: Any]) { timeout?.cancel();timeout=nil;let done=completion;completion=nil;done?(result) }
}
