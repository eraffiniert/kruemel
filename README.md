# Krümel 0.6.1

Ein frecher Pixel-Klecks für deinen Mac: Er beobachtet freigegebene Fenster, dreht sich neugierig zum Bildschirm, holt sich Kekse und wohnt in einem kleinen einrichtbaren Haus direkt an der Dock-Kante. Für Apple-Silicon-Macs ab macOS 14.

## Starten und aktualisieren

1. Eine laufende ältere Krümel-Version zuerst über das Menüleistensymbol beenden.
2. **Kruemel-mac-arm64.zip** im übergeordneten Ordner entpacken, **Kruemel.app** nach „Programme“ ziehen und öffnen.
3. Für die genaue Dock-Geometrie „Dock freigeben“ wählen und Krümel unter **Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen** erlauben. Falls macOS es verlangt, danach die App neu öffnen.

Die fertige App enthält Electron, den nativen macOS-Helfer, Ollama und das lokale Bildmodell. Node.js, Terminal, ein API-Schlüssel und ein gesonderter Modelldownload sind zum Spielen nicht nötig. Deshalb ist das Archiv mehrere GB groß. Bestehende Spielstände aus 0.1 und 0.5 werden automatisch übernommen; neue Funktionen ergänzen die gespeicherten Werte.

Seit 0.6.1 liegen Modellcache und KI-Metadaten im beschreibbaren Anwendungsdatenordner. Das signierte App-Paket bleibt auch nach der KI-Nutzung unverändert. Beim ersten Einschalten wird das gebündelte Modell lokal bereitgestellt; auf APFS werden seine unveränderten Datenblöcke geteilt.

Dies ist eine lokal ad hoc signierte Entwicklungsfassung, noch ohne Apple-Developer-Zertifikat und Notarisierung. Falls macOS die bekannte lokale App zurückhält, lässt sie sich über „Dennoch öffnen“ unter „Datenschutz & Sicherheit“ freigeben. Nach einem Update kann macOS erneut eine Freigabe verlangen.

Das Menüleistensymbol öffnet die Steuerung wieder, wenn du das Zuhause-Fenster schließt. Beenden stoppt auch den nativen Helfer und eine von Krümel selbst gestartete KI-Laufzeit.

## Krümel auf dem Desktop

- **Streicheln:** Die Maus sanft über Krümel bewegen. Er freut sich, zeigt Herzen und wendet sich dir wieder zu.
- **Tragen:** Krümel ziehen und loslassen. Er rudert mit den Armen, fällt und landet auf der ersten begehbaren Kante darunter.
- **Anstupsen:** Anklicken für einen kleinen Hüpfer. Doppelklick auf die Figur öffnet die Steuerung, Rechtsklick das Menü.
- **Kanten erkunden:** Krümel springt zwischen Dock und sichtbaren Fensterkanten, klettert an erreichbaren Seiten oder läuft selbstständig spazieren.
- **Rufen:** „Zu mir rufen“ setzt ihn sicher neben seinem Zuhause ab.
- **Ruhe:** Fokusmodus unterdrückt selbstständige Kommentare und Erkundungen. „Auszeit“ blendet ihn aus und pausiert Bedürfnisse und Bewegung.

Seine Füße bleiben an die jeweilige Oberfläche gebunden. Bewegte Fenster nehmen ihn mit; verschwindet seine Kante, fällt er. Verdeckte Kanten und maximierte Fenster ohne Platz über der Oberkante werden nicht als Laufwege benutzt. Wenn er sich auf eine Kante setzt und die Beine baumeln lässt, liegt sein Körper auf der Kante auf.

Die genaue Dock-Kante kommt aus den macOS-Bedienungshilfen oder einer geeigneten Dock-Fenstergeometrie. Solange diese Daten fehlen, steht ein **sichtbarer kleiner Steg** am unteren Dock-Bereich zur Verfügung. Auch bei einem seitlichen oder versteckten Dock bleibt diese Ersatzfläche unten. Unter „Krümels Kopf“ lassen sich die erkannten Kanten hervorheben.

## Ein Keks zum Abholen

„Keks geben“ lässt einen Pixel-Keks an einer zufälligen freien Stelle über der Dock-Kante fallen. Er prallt kurz ab und bleibt liegen. Krümel kommt gegebenenfalls aus seinem Haus oder springt vom Fenster herunter, läuft zum Keks und isst ihn mit kleinen Krümeln und einer Kauanimation.

Sättigung, Mahlzeitenzähler und Erfahrung ändern sich **nach dem tatsächlichen Essen**. Bis zu drei Kekse können unterwegs sein. Mit eingeschalteter KI kann der Kommentar zum Snack vom lokalen Modell stammen. Ohne KI gibt es die vertrauten kurzen Kleckssprüche.

## Sein Haus und die Inneneinrichtung

Ein **Doppelklick auf die Hütte auf dem Desktop** klappt sie zu einer größeren Innenansicht auf. Die Ansicht bleibt Teil derselben transparenten Desktop-Ebene. Du kannst sie auch über „Haus betreten“ oder unter **Haus & Alltag → Haus auf dem Desktop öffnen** aufklappen.

Krümel läuft automatisch hinein. Im Inneren beschäftigt er sich selbst: Er läuft herum, betrachtet Bilder, liest ein kleines Buch oder kümmert sich um seine Pflanze. Im Bett sieht man sein schlafendes Gesicht und kleine Zs.

Die Leiste über dem Haus enthält:

- **Einrichten:** Öffnet den Möbelkatalog. Seitlich scrollen zeigt weitere Gegenstände.
- **Möbel hinzufügen:** Ein Möbelstück im Katalog wählen und anschließend im Raum an den gewünschten Platz ziehen.
- **Farbe wechseln:** Für das ausgewählte Möbelstück zwischen drei Varianten wechseln.
- **Entfernen:** Entfernt das ausgewählte Möbelstück. Mindestens ein Bett bleibt erhalten; ein zusätzliches Bett erlaubt auch den Austausch des ersten.
- **Zurück:** Macht die letzte Einrichtungsänderung rückgängig.
- **Wände und Boden:** Drei Wand- und drei Bodenvarianten stehen zur Wahl.
- **Ins Bett:** Krümel läuft zu seinem Bett und legt sich hinein. Ein Klick auf das belegte Bett weckt ihn innerhalb des Hauses.
- **Rausgehen:** Holt ihn ausdrücklich wieder nach draußen.
- **×:** Klappt die Hausansicht zu. Krümel bleibt zunächst im Haus und entscheidet später selbst, ob er noch bleiben oder herauskommen möchte.

Es gibt Bett, Tisch, Stuhl, Bücherregal, Pflanze, Lampe, Teppich, Wandbild, Aquarium, Keksdose, Pilzhocker und Wanduhr. Alle Möbel und ihre Positionen werden lokal gespeichert. Die gemütlichen Pixelgrafiken sind eigene Zeichnungen; es werden keine Stardew-Valley-Grafiken verwendet.

Unter **Haus & Alltag** wählst du Landhäuschen, Waldversteck oder Steinhäuschen, die Dachfarbe und eine Hausgröße von 65–150 %. Krümels Darstellungsgröße ist unabhängig davon unter **Kleiderschrank** einstellbar. Dort findest du auch den Hüttenplatz auf der Dock-Kante, Körperfarben und Accessoires wie den Cowboyhut.

## Rechnerzeit, Nacht und Aufwachen

Krümel orientiert sich an der **lokalen Uhrzeit des Macs**. Standardmäßig ist zwischen **23:00 und 07:00 Uhr** Nachtruhe. Dann geht er in sein Haus und ins Bett; tagsüber wird er wieder aktiv. Die Zeiten und der automatische Rhythmus sind unter **Haus & Alltag** einstellbar.

Über „Noch eine Stunde mit mir wach bleiben“ kannst du eine Nachtschicht einlegen. Auch direkte Interaktionen wie ein Hausbesuch oder ein Keks geben ihm kurz Zeit mit dir. Die Oberfläche zeigt bei einer nächtlichen Ausnahme, bis wann er wach bleibt.

Wenn der laufende Mac aus dem Ruhezustand zurückkommt und entsperrt ist, kommt Krümel aus dem Haus und begrüßt dich. Zusammengehörige Aufwach- und Entsperrereignisse lösen eine gemeinsame Begrüßung aus. Nachts begrüßt er dich kurz und kuschelt sich anschließend wieder ein. Eine ausdrücklich gewählte Auszeit wird respektiert.

Geschlossene App, gesperrter Mac und Ruhezustand erzeugen keine Pflegeschulden. Schlaf füllt Energie auf. Die Uhr in der Wohnung und das kleine Fenster richten sich ebenfalls nach der Rechnerzeit.

## Seine Bildschirmaufmerksamkeit und KI

KI und Bildwahrnehmung sind anfangs ausgeschaltet. Bewegung und Pflege funktionieren weiterhin ohne Modell. Das gebündelte **Qwen3-VL-4B-Instruct, Q4_K_M** läuft über eine lokale Ollama-Laufzeit auf `127.0.0.1:11438`; Cloud-Funktionen sind deaktiviert.

1. Unter **Krümels Kopf** die lokale KI einschalten. Das Modell wird dabei vorgeladen.
2. Zusätzlich die Bildwahrnehmung aktivieren und macOS die Bildschirmaufnahme erlauben.
3. In der App-Liste ausdrücklich auswählen, welche Anwendungen Krümel betrachten darf.
4. Zu einer freigegebenen App wechseln oder **Umschauen** drücken. **Schau hierhin** lässt dich einen bestimmten Bereich ihres Fensters markieren. Dafür verschwindet die Steuerung vorübergehend, damit du den Inhalt sehen kannst. Escape bricht die Auswahl ab.

Beim Wechsel zu einem freigegebenen Fenster richtet er seinen Blick schon vor dem Modellergebnis dorthin. Das Modell liefert dann Tätigkeit, einen interessanten Bildpunkt, eine kurze Beschreibung, Stimmung, Vorhaben und Kommentar. Augen, Körperdrehung und ein gelegentlicher Blick über die Schulter machen sein Interesse sichtbar. Die Figur hat eigene Vorder-, Dreiviertel-, Seiten- und Rückenansichten.

Wenn „KI darf kleine eigene Vorhaben wählen“ aktiv ist, können daraus Näherkommen, Beobachten, Hinsetzen, ein kleiner Freudentanz oder der Rückzug ins Haus werden. Die vorhandene Kantenphysik führt die Bewegung aus. Viele Reaktionen bleiben stumm. Chat, Beobachtungen und einige Kommentare zu Interaktionen werden vom Modell formuliert; kurze feste Spieltexte gibt es weiterhin.

Du kannst einstellen:

- **Kommentarabstand:** 15–900 Sekunden; „Gemütlich“ entspricht ungefähr 90 Sekunden.
- **Bildschirm prüfen:** 8–120 Sekunden; standardmäßig 25 Sekunden. Ein neues freigegebenes Fenster wird nach einer kurzen Beruhigungsphase betrachtet.
- **Bilddetails & Tempo:** Flott, ausgewogen oder mehr Details.
- **Fokusmodus, eigene Vorhaben und Bildwahrnehmung:** Getrennt steuerbar.

Bei unverändertem Bild verwendet er den vorhandenen visuellen Kontext für neue kurze Gedanken, statt das Bild erneut durch das Modell zu schicken. Ein gezielt angeforderter Blick kann sofort kommentiert werden; automatische Kommentare halten den gewählten Abstand ein.

Die lokale Bildanalyse braucht auf diesem M1-Pro-Testsystem weiterhin mehrere Sekunden. Erste vollständige Reaktionen der neuen Fassung lagen ungefähr bei sechs bis acht Sekunden; Textreaktionen mit vorhandenem Kontext sind schneller. Die Oberfläche zeigt die zuletzt gemessene Bildreaktionszeit. Drehen, Laufen, Streicheln und die Einrichtung warten nicht auf das Modell. Nach ungefähr fünf Minuten ohne Anfrage werden die Modellgewichte entladen; „KI ausschalten“ beendet eine von der App gestartete Laufzeit sofort.

## Gedächtnis und Charakter

Krümel kann kurze Erinnerungen dauerhaft behalten: gemeinsame Entdeckungen, kleine Fortschritte und Vorlieben, die du ihm erzählst. Zum Beispiel: **„Merke dir, ich mag Katzen und arbeite an einem Gartenprojekt.“** Er kann solche Informationen nach einem Neustart wieder aufgreifen. Wiederkehrende Entdeckungen lassen seine Interessen wachsen und können kleine Souvenirs im Haus hinterlassen.

Für Bildschirm-Erinnerungen speichert die App kurze neutrale Kategorien wie „Fehlersuche“ oder „Pflanzen & Natur“. Rohbilder und abgeschriebene Dokumente gehören nicht zu seinem Langzeitgedächtnis. Stimmung, Pflege, Entwicklungsstufe, Kleidung, Einrichtung, Rechnerzeit und Erinnerungen prägen die Anweisungen für seine Antworten. Das Modell wird dabei nicht neu trainiert.

Über **Krümels Kopf → Erinnerungen** kannst du die Notizen und Interessen anschauen, einzelne Erinnerungen entfernen, alle vergessen oder das Lernen pausieren. Beim Vergessen wird auch der frühere Gesprächskontext für neue Modellaufrufe zurückgesetzt. Der sichtbare Chatverlauf lässt sich unabhängig davon über „Verlauf leeren“ entfernen.

Das Modell bekommt bei einem Aufruf begrenzten Kontext. Es hat keinen durchgehend laufenden inneren Monolog und kann Bildinhalte falsch einordnen. Bei Unsicherheit bleibt Krümel zurückhaltend. Seine Vorhaben verändern nur sein eigenes Verhalten innerhalb der App.

## Pflege, Spiel und Wachstum

Sättigung, Spiellaune und Energie ändern sich langsam. Kekse, Streicheln, Spielen und gemeinsame Zeit bringen Erfahrung. Im **Keks-Fänger** spielt ihr echte 25-Sekunden-Runden mit Maus oder Pfeiltasten. Kekse bringen Punkte, rote Schoten kosten Leben; Rekord und Erfahrung werden gespeichert. Ein Tabwechsel oder das Verlassen des Fensters pausiert die Runde.

Krümel wächst mit seinen Leveln und verändert seine Gestalt:

| Form | Ab Level |
| --- | --- |
| Knirps | 1 |
| Streuner | 5 |
| Gefährte | 12 |

Spätere Formen lassen sich im Kleiderschrank anschauen, ohne Fortschritt zu überspringen. Farbe, Größe und Accessoires bleiben bei einer Entwicklung erhalten.

## Datenschutz und aktuelle Grenzen

Aufgenommen wird nur ein freigegebenes Fenster oder ein daraus ausgewählter Ausschnitt. Bilder werden im Arbeitsspeicher verarbeitet und nicht als Dateien gespeichert. Die normale schnelle Analyse verwendet kleine Vorschaubilder; bei einer bewussten Bereichsauswahl kann die App den Ausschnitt genauer aufnehmen. Passwortmanager und einige sensible Systemanwendungen sind zusätzlich ausgeschlossen.

Fensterpositionen und App-Namen werden lokal für die Laufwege gelesen; Fenstertitel werden nicht ausgelesen. Bei gesperrtem Bildschirm und im Ruhezustand gibt es keine Analyse. Automatische Bildaufrufe pausieren außerdem beim Schlafen, im Fokusmodus und während einer Auszeit.

Diese Fassung bewegt Krümel auf dem **Hauptbildschirm**. Einzelne Finder- und Dock-Icons sind keine eigenen Kletterobjekte; monitorübergreifende Wege und Vollbild-Spaces sind noch nicht ausgearbeitet. Die Hütte bleibt an der unteren Dock-Fläche. Die genaue Dock-Auslese nach einer persönlichen Bedienungshilfen-Freigabe benötigt einen Gerätetest mit dieser Freigabe; hier stand für die Entwicklung keine erteilte AX-Freigabe zur Verfügung. Es gibt deshalb zusätzlich die sichtbare Ersatzfläche.

## Entwickeln und prüfen

Voraussetzung: Apple-Silicon-Mac, macOS 14 oder neuer, Xcode Command Line Tools, Node.js 24 oder neuer und pnpm. Abhängigkeiten sind exakt versioniert.

```sh
pnpm install
pnpm check
pnpm test
pnpm start -- --home
```

Für KI aus dem Quellprojekt eine laufende Krümel-App zuerst schließen und einmal `pnpm setup:ai` ausführen. Das lädt die geprüfte Laufzeit und das gewählte Modell. `pnpm package:mac` baut das vollständige lokal signierte ZIP im übergeordneten Ordner. Es enthält nur das gewählte Modell und die zugehörigen Lizenzdateien.

`Starten.command` öffnet die Entwicklungsfassung mit der auf diesem Mac verfügbaren Node-Laufzeit. Entwicklungsdaten liegen in `work/kruemel-data`; die fertige App nutzt ihren macOS-Anwendungsdatenordner. `KRUEMEL_DATA_DIR` erlaubt einen isolierten Testspielstand.

Die gezielten automatischen Prüfungen decken unter anderem Migration, Pflege, Entwicklungen, Oberflächenphysik, Drehansichten, sitzende Kontaktpunkte, Keksphysik, Raumleben, Einrichtungsdaten, Gedächtnis, Vergessen, Rechnerzeit, Aufwachereignisse, Bildfreigaben und KI-Abbruchfälle ab. Die echte Electron-Oberfläche wird zusätzlich mit kontrollierten Fenstergeometrien und ausschließlich eigenen Testfenstern durchlaufen. So lassen sich auch die native Fensteraufnahme, Bereichsauswahl und das tatsächliche lokale Modell prüfen, ohne fremde Bildschirminhalte aufzunehmen.

Die Quellbereiche sind `src/core` für Spielregeln, Gedächtnis und Physik, `src/services` für macOS und KI, `src/shared` für Typen und originale Pixelgrafik, `src/renderer` für die Oberfläche sowie `native/KruemelBridge.swift` für macOS-Fensterdaten und ScreenCaptureKit. Build- und Paketwerkzeuge liegen in `scripts`, gezielte Prüfungen in `tests`. Lizenzen stehen unter `assets/licenses` und in den Laufzeitverzeichnissen.
