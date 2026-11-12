# Krümel 0.5

Ein frecher Pixel-Klecks, der auf deinem Mac wohnt, Fensterkanten erkundet und abends in seine kleine Hütte kriecht. Für Apple-Silicon-Macs ab macOS 14; entwickelt auf einem MacBook Pro mit M1 Pro und 16 GB RAM.

## Starten

1. **Kruemel-mac-arm64.zip** im übergeordneten Ordner entpacken und **Kruemel.app** in „Programme“ ziehen.
2. Die App öffnen. Beim ersten Start erscheint Krümels Zuhause mit einer kurzen Hilfe zur Dock-Freigabe.
3. Für die genaue Dock-Geometrie „Dock freigeben“ wählen und Krümel unter **Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen** erlauben. Bei Bedarf die App danach neu öffnen.

Die fertige App enthält Electron, den nativen macOS-Helfer, Ollama und das lokale Bildmodell. Node.js, ein Terminal, ein API-Schlüssel oder ein gesonderter Modelldownload sind zum Spielen nicht nötig. Das große Archiv enthält rund 3,3 GB Modellgewichte.

Dies ist eine lokal ad hoc signierte Entwicklungsfassung. Sie ist noch nicht mit einem Apple-Developer-Zertifikat signiert oder notarisiert. Falls macOS sie zurückhält, die bekannte lokale App über „Dennoch öffnen“ in „Datenschutz & Sicherheit“ freigeben. Eine spätere neu signierte Entwicklungsfassung kann eine erneute Freigabe benötigen.

Das Menüleistensymbol öffnet die Steuerung wieder, wenn du das Zuhause-Fenster schließt. „Krümel beenden“ beendet auch den nativen Helfer und eine von dieser App gestartete KI-Laufzeit.

## Auf dem Desktop

- **Streicheln:** Die Maus sanft über Krümel bewegen. Herzen und zufriedene Gesichter reagieren sofort.
- **Tragen:** Krümel ziehen und loslassen. Er rudert mit den Armen, fällt mit Schwerkraft und landet auf der ersten begehbaren Kante darunter.
- **Anstupsen:** Anklicken für einen kleinen Hüpfer. Doppelklick öffnet sein Zuhause, Rechtsklick sein Menü.
- **Erkunden:** „Kanten erkunden“ lässt ihn eine passende sichtbare Fensterkante oder die Dock-Kante anspringen. Er entscheidet auch selbst, wann er spaziert, springt oder einen Trick zeigt.
- **Schlafen:** Die Hütte anklicken oder „Ab in die Hütte“ wählen. Krümel nimmt den Weg zurück zur Dock-Kante und läuft in sein Haus. Sein Gesicht schaut aus der Tür; kleine Zs steigen auf. Anklicken weckt ihn wieder.
- **Rufen:** „Zu mir rufen“ setzt ihn sicher neben sein Zuhause zurück.
- **Ruhe:** Fokusmodus unterdrückt selbstständigen Unfug und Kommentare. „Auszeit“ blendet ihn aus und pausiert seine Bedürfnisse.

Seine Füße sind fest an die jeweilige Oberfläche gebunden. Bewegte Fenster nehmen ihn mit; verschwindet seine Kante, fällt er. Vordergrundfenster verdecken dahinterliegende Kanten. Ein maximiertes Fenster ohne Platz über der Oberkante ist kein Laufweg.

Die exakte Dock-Kante wird aus den macOS-Bedienungshilfen oder einer geeigneten Dock-Fenstergeometrie gelesen. Bis macOS diese Daten bereitstellt, gibt es einen **sichtbaren kleinen Steg** am unteren Dock-Bereich. Auch bei einem versteckten oder seitlichen Dock bleibt diese Ersatzfläche unten sichtbar. So stehen Krümel und seine Hütte immer auf einer erkennbaren Fläche. Mit „Begehbare Kanten hervorheben“ kannst du die erkannten Laufwege ansehen.

## Pflege, Persönlichkeit und Entwicklung

Sättigung, Spiellaune und Energie ändern sich langsam. Kekse, Streicheln, Spielen und gemeinsame Zeit geben Erfahrung. Schlaf in der Hütte füllt Energie auf. Geschlossene App, gesperrter Mac und Ruhezustand erzeugen keine Pflegeschulden.

Krümel äußert gelegentlich einen Wunsch nach Essen, Spielen, Schlaf oder Gesellschaft. Die Sprechblase hat passende Antwortknöpfe und lässt sich schließen. Unter „Krümels Kopf“ sind die Abstände einstellbar: leise etwa 15 Minuten, gemütlich 5–6 Minuten, gesprächig 2–3 Minuten. Direkte Antworten auf deine Aktionen kommen sofort.

Er wächst mit seinen Leveln und entwickelt sich zweimal sichtbar weiter:

| Form | Ab Level | Veränderung |
| --- | --- | --- |
| Knirps | 1 | Kleiner neugieriger Klecks |
| Streuner | 5 | Größer, mit weiteren Körperdetails |
| Gefährte | 12 | Erwachsenere Gesichtszüge und eigene Markierungen |

Im Kleiderschrank kannst du fünf Körperfarben, Blättchen, Cowboyhut, Mütze, Krone oder keinen Hut wählen. Drei Hüttenfarben, der feste Hüttenplatz auf der Dock-Kante und die Darstellungsgröße sind einstellbar. Spätere Formen lassen sich anschauen, ohne den echten Fortschritt zu verändern.

Mehr als zwanzig Animationszustände zeigen unter anderem Laufen, Springen, Klettern, Fallen, Landen, Essen, Schmollen, Winken, Tanzen, Rollen, Niesen, Strecken, Grübeln und stolzes Posieren. Die Grafik wird aus originalen Pixelrastern mit scharfen Kanten gezeichnet.

Im **Keks-Fänger** spielt ihr eine echte 25-Sekunden-Runde: Maus oder Pfeiltasten bewegen Krümel, Kekse bringen Punkte, rote Schoten kosten Leben. Rekord und Erfahrung werden gespeichert. Die Runde pausiert beim Wechseln des Tabs oder Verlassen des Fensters.

## Lokale KI und Bildwahrnehmung

Beides ist anfangs ausgeschaltet. Die kurzen vorgegebenen Klecksantworten funktionieren auch ohne KI.

1. Unter **Krümels Kopf** „Lokale KI einschalten“ wählen. Damit antwortet das gebündelte **Qwen3-VL-4B-Instruct, Q4_K_M** auf deine Nachrichten.
2. Für Bildschirmkommentare zusätzlich „Bildwahrnehmung aktivieren“ und die macOS-Bildschirmaufnahme erlauben.
3. Aus der App-Liste ausdrücklich auswählen, welche geöffneten Anwendungen Krümel betrachten darf.
4. Zur ausgewählten Anwendung wechseln. „Schau mal“ betrachtet ihr zuletzt benutztes freigegebenes Fenster auch vom Zuhause-Fenster aus.

Krümel analysiert ein einzelnes freigegebenes Fenster, keinen vollständigen Desktop. Der native Helfer verkleinert es auf höchstens 640 Pixel an der längsten Seite. Bilder werden im Arbeitsspeicher verarbeitet und nicht als Dateien gespeichert. Eine kleine Bildsignatur verhindert erneute Modellaufrufe bei praktisch unverändertem Inhalt. Automatische Prüfungen laufen höchstens alle 45 Sekunden; Kommentare folgen den deutlich längeren Gesellschaftsabständen. Beim Schlafen, im Fokusmodus, bei Auszeit und bei gesperrtem Bildschirm gibt es keine automatische Bildanalyse.

Die Verarbeitung erfolgt auf diesem Mac über eine lokale Ollama-Laufzeit auf `127.0.0.1:11438`, mit deaktivierter Cloud. Passwortmanager und einige sensible Systemanwendungen werden zusätzlich von der App-Auswahl ausgeschlossen. Die App liest für die Laufwege Fensterpositionen und App-Namen, keine Fenstertitel. Dialogtext und Fortschritt werden lokal gespeichert; der Verlauf lässt sich leeren.

Das Bildmodell ordnet zunächst die sichtbare Tätigkeit ein. Ein zweiter kurzer Aufruf formuliert daraus einen deutschen Kommentar mit Krümels Stimmung, Lebensphase und Charakter. Antworten können sich irren. Bei geringer Sicherheit gibt Krümel das zu erkennen.

Die ursprüngliche Annahme „eine halbe Sekunde pro Bild“ hat sich hier nicht bestätigt. Im Test auf diesem M1 Pro dauerte eine vollständige Bildreaktion mit dem gewählten Modell rund 5–12 Sekunden; kurze Textantworten waren deutlich schneller. Das erste Laden braucht zusätzlich Zeit. Animationen und Physik warten auf keinen Modellaufruf. Das Modell benötigt mehrere GB Arbeitsspeicher und wird nach ungefähr zwei Minuten ohne Anfrage entladen. Du kannst die KI jederzeit ausschalten.

## Aktuelle Grenzen und Prüfung

Diese Fassung nutzt den **Hauptbildschirm** und sichtbare normale Fenster. Einzelne Finder- oder Dock-Icons sind noch keine eigenen Kletterobjekte; bildschirmübergreifende Wege und Vollbild-Spaces sind noch nicht ausgearbeitet. Die Hütte bleibt an der unteren Dock-Fläche.

Automatisch geprüft sind Spielstandmigration aus 0.1, Pflege, Erfahrung und beide Entwicklungen, Pixel-Fußpunkte, Oberflächenverdeckung, ballistische Sprünge, Loslassen und Landen, bewegte/geschlossene Fenster, Hüttenwege, Minispiel, Screenshot-Freigaben und KI-Abbruchfälle. Zusätzlich wurde die echte Electron-Oberfläche mit Ziehen, Hüttenschlaf, Kleiderschrank, einer gespielten Minispielrunde, Entwicklung und lokalem KI-Chat durchlaufen. ScreenCaptureKit hat ausschließlich unser eigenes App-Fenster aufgenommen und das lokale Modell hat dieses Bild sowie einen selbst erstellten Code-Editor-Test eingeordnet.

Die echten Fenster-Metadaten wurden auf diesem Mac gelesen. Die exakte Dock-Auslese mit erteilter Bedienungshilfen-Freigabe steht als manueller Gerätetest aus; diese Freigabe war hier nicht erteilt. Die Wege zwischen Dock und Fenstern wurden mit kontrollierten Fenstergeometrien und im Physiktest geprüft. Die ausgepackte App hat zusätzlich Signaturprüfung, Start, den lokalen KI-Chat mit eigener gebündelter Laufzeit, Neustart und das vollständige Beenden ihrer Hilfsprozesse bestanden.

## Weiterentwickeln

Voraussetzung: Apple-Silicon-Mac, macOS 14 oder neuer, Xcode Command Line Tools, Node.js 24 oder neuer und pnpm. Abhängigkeiten sind exakt versioniert.

```sh
pnpm install
pnpm check
pnpm test
pnpm start -- --home
```

Für KI aus dem Quellprojekt die laufende Krümel-App zuerst schließen und einmal `pnpm setup:ai` ausführen. Das lädt die geprüfte Ollama-Laufzeit und das gewählte Modell. `pnpm package:mac` baut anschließend das vollständige signierte ZIP im übergeordneten Ordner. Der Release-Build enthält nur das ausgewählte Modell und dessen Lizenzdateien, keine weiteren Benchmark-Modelle.

`Starten.command` öffnet die Entwicklungsfassung mit der auf diesem Mac verfügbaren Node-Laufzeit. Entwicklungsdaten liegen in `work/kruemel-data`; die fertige App nutzt ihren macOS-Anwendungsdatenordner. Mit `KRUEMEL_DATA_DIR` lässt sich für Tests ein isolierter Datenordner angeben. Alte Spielstände werden migriert; beschädigte Spielstände werden vor einem Neustart gesichert.

| Bereich | Dateien |
| --- | --- |
| App, sichere Oberfläche und lokaler Spielstand | `src/main.ts`, `src/preload.ts` |
| Bedürfnisse, Dialog, Erfahrung und Minispiel | `src/core/state.ts`, `src/core/catch-game.ts` |
| Begehbare Flächen und Physik | `src/core/platforms.ts`, `src/core/motion.ts` |
| macOS-Metadaten und Fensteraufnahme | `native/KruemelBridge.swift`, `src/services/native.ts` |
| Lokale KI und Freigaben | `src/services/ollama.ts`, `src/core/privacy.ts`, `src/core/personality.ts` |
| Pixelgrafik und Desktop-Darstellung | `src/shared/art.ts`, `src/renderer/sprite.ts`, `src/renderer/pet.ts` |
| Zuhause, Kleiderschrank und Chat | `src/renderer/home.*` |
| Builds, signiertes App-Paket und Modellkopie | `scripts/` |
| Gezielte automatische Prüfungen | `tests/` |

Die Lizenzen der gebündelten Komponenten liegen unter `assets/licenses` und in den jeweiligen Laufzeitverzeichnissen.
