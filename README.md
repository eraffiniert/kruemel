# Krümel 0.15.0

Ein frecher Pixel-Klecks für deinen Mac: Er entdeckt interessante Dinge auf dem sichtbaren Desktop, schaut gezielt hin, spielt mit dir und wohnt mit seinem kleinen Hasen Möhrchen in einem einrichtbaren Haus an der Dock- oder Bildschirmkante. Für Apple-Silicon-Macs ab macOS 14.

[Aus dem Quellcode starten](#entwickeln-und-prüfen) · [Prüfprotokoll für 0.15](docs/Kruemel-0.15-Pruefprotokoll.txt)

## Ein Alltag mit Anfang und Ende in 0.15

Über **ALLTAG** an der Hausansicht lassen sich sechs zusammenhängende Abläufe starten. Krümel kann sie bei ruhigem Hausleben auch selbst wählen. Er läuft zu den wirklichen Gegenständen und durch die Türen zwischen den Räumen, trägt seine Utensilien und beendet jeden Arbeitsschritt am passenden Ort:

- **Tee & Lesezeit:** Wasser holen, Tee aufsetzen, Buch und Tasse zum Sitzplatz tragen, lesen, trinken, Buch zurückbringen und die Tasse spülen.
- **Ein eigenes Bild:** Pinsel holen, ein Motiv in mehreren sichtbaren Schritten malen, das Bild betrachten und die Pinsel auswaschen. Das letzte Bild bleibt an seiner tatsächlichen Staffelei erhalten.
- **Die Pflanzenrunde:** Pflanzen ansehen, die Gießkanne füllen, gießen und zurückstellen. Bei Regen oder Dunkelheit bleibt der Garten ausgelassen.
- **Möhrchens Versorgung:** Futter holen, den Hasen herankommen lassen, füttern, gegebenenfalls Wasser nachfüllen, bürsten, spielen und eine Kuschelpause machen.
- **Ein kleiner Plattenabend:** Platte holen, auflegen, dazu tanzen, herausnehmen und wieder zurückstellen.
- **Die Abendroutine:** aufräumen, Zähne putzen, abtrocknen, Schlafanzug anziehen, im Bett lesen, das Licht ausschalten und schlafen. Beim Aufwachen folgen Strecken, Umziehen, Waschen und ein Blick in den Spiegel. Die gewählte Kleidung bleibt gespeichert.

Auch das Bad bekommt vollständige sichtbare Abläufe. Der kaputte Sichtschutz entfällt. Beim Toilettengang fällt einmal ein kleiner Pixelhaufen in die Schüssel, danach folgen Spülen, Händewaschen und Abtrocknen. Beim Baden füllt sich die Wanne, Krümel steigt hinein und wieder heraus, trocknet sich ab und lässt das Wasser ab. Die Duschvariante zeigt Wasser statt einer Wannenpose. Körper, Wannenrand, Toilette, Wasserhahn und der kleine Waschtritt haben gemeinsame Positionspunkte.

**Die Einrichtung sitzt direkt am sichtbaren Raum**, auch im kleinen Bad und in der Küche. Das Öffnen des Menüs verändert nicht die Raumgröße. Bei maximaler Hausgröße auf einem kleinen Display bleibt das Menü als scrollbarer Bereich über dem oberen Hausabschnitt bedienbar. Möbel sind nach Nutzung gruppiert, Wände und Böden haben eigene illustrierte Materialgruppen. Dazu kommen neun neue Möbelmodelle, insgesamt **79 Designs**, und je **zehn Wand- und Bodenmaterialien**. Design, Farbe und Landhaus-/Skandi-/Arcade-/Waldstil gelten für das ausgewählte einzelne Möbelstück; gemischte Einrichtungen sind möglich. Wände und Böden werden pro Raum gespeichert. Die feste Möbelgrundgröße von 80 %, Duplizieren, Verschieben, Hover-× und Rückgängig bleiben erhalten.

Das Licht arbeitet immer automatisch. Krümel berücksichtigt Tageslicht und Tätigkeit, geht zur Lampe und schaltet sie zum Schlafen aus. Ein direkter Lampenklick bleibt eine vorübergehende Interaktion. Die alten dauerhaften Lichtmodi und der globale Möbelstil-Schalter entfallen; bestehende Stile werden auf die vorhandenen Einzelstücke übertragen.

Mit eingeschalteter KI kann das vorhandene lokale Sprachmodell zwischen den tatsächlich möglichen Abläufen wählen und abgeschlossene Szenen persönlich kommentieren. Es bekommt die vorhandenen Möbel, den laufenden Schritt und passende Erinnerungen als begrenzten Kontext. Es unterbricht keinen bereits laufenden Ablauf. Ohne KI funktionieren dieselben Abläufe mit lokalen Entscheidungen und kurzen Sprüchen. Erst der vollständig ausgeführte Ablauf erzeugt eine Erinnerung und eine passende Pixelpostkarte; abgebrochene Versuche zählen nicht als erledigt. Lieblingsplätze werden behutsam gelernt. Direkte Pflege, Fokus, Einrichtung, Spiele und Systemruhe haben Vorrang.

Es kommen **keine zusätzlichen Modelle oder Abhängigkeiten** hinzu. Weiterhin ist höchstens eines der beiden vorhandenen Modelle geladen. Wege, Animationen, Gegenstände und Bildaufbau laufen ohne Modellaufruf pro Frame. Pläne, Texturen, Erinnerungen und Album bleiben begrenzt; Vorschaubilder werden nur für die geöffnete Gruppe erstellt und beim Schließen freigegeben. [Ressourcenmessung für 0.15](docs/Kruemel-0.15-Ressourcen.txt).

<img src="docs/Kruemel-0.15-Einrichten.png" width="420" alt="Krümel im pixeligen Badezimmer mit dem Einrichtungsmenü direkt darüber">

## Freier tanzen und schöner erinnern in 0.14.3

Der Regen reicht über die ganze offene Gartenszene: links über dem Anbau, oberhalb der Pergola und rechts neben den Pfosten. Auch Schnee, Hagel und Windblätter nutzen den erweiterten Bereich. Hausfassade und massiver Dachbalken bleiben ausgespart. Der vorhandene Partikelspeicher bleibt unverändert begrenzt.

Krümel wählt seinen nächsten Tanzschritt und dessen Dauer selbst. Energie und Stimmung beeinflussen die Auswahl; er wechselt an tatsächlichen Taktschlägen und vermeidet unmittelbare Wiederholungen. Zu Wippen, Shuffle, Twist und Disco kommt ein kantiger **Robotertanz** mit gehaltenen Armgesten. Das funktioniert am Plattenspieler und zur erkannten Desktop-Musik, ohne zusätzliche KI-Aufrufe.

**Einstellungen & KI** nutzt die volle Breite. Direkt nach der gemeinsamen Zugriffseinrichtung folgt das Wetter, danach die Musik. Der sekundäre Chat sitzt kompakt und standardmäßig eingeklappt unter den Einstellungen. Das Gedächtnis ist immer aktiv; Bildschirmbeobachtung und lokale KI bleiben unabhängig ein- und ausschaltbar. Unter **Erlebnisse → Erinnerungen** lassen sich Notizen einzeln oder gesammelt löschen. Im benachbarten **Erlebnisse**-Bereich lassen sich Bilder unabhängig davon entfernen oder das Album leeren. Eine entfernte Notiz wird nicht über ein behaltenes Bild heimlich wieder zum automatischen Gesprächskontext.

Doppelte alte Gedächtnisnotizen werden beim Laden zusammengeführt. Bildschirmthemen erscheinen einmal statt als wiederholte Meldung pro App; unbelegte alte Fehlermutmaßungen entfallen. Persönliche Aussagen behalten ihren Wortlaut und haben beim begrenzten Speicher Vorrang. Eine gelöschte automatische Beobachtung taucht 24 Stunden lang nicht sofort wieder auf.

Das Album sammelt konkrete Momente statt jeder beliebigen Spielrunde: erste Runden und neue persönliche Rekorde, tatsächlich gekochte Gerichte, verschiedene Hasenszenen, echte Einrichtungsänderungen und abgeschlossene Entdeckungen. Wiederkehrende Momente bleiben auch über mehrere Tage eine Karte. Die originalen **192 × 120 Pixelzeichnungen** berücksichtigen das damalige Aussehen, Entwicklungsstufe, Raum, Wetter, Hausstil und passende Gegenstände. Es werden begrenzte Fakten gespeichert, keine Screenshots. Alte Karten bekommen keine erfundenen historischen Details.

**Haus & Alltag** verwendet den ganzen Tab für die Konfiguration. Die große zusätzliche Raumvorschau entfällt; die echte Hausansicht öffnet sich über den kleinen Knopf rechts oben oder das Haus auf dem Desktop.

Unsichtbare Album-Canvases werden freigegeben. Das aufgehängte Bild wird nur bei einer Änderung neu gezeichnet. Größere Pixelbilder werden einmal als Bitmap übertragen, statt Tausende Canvas-Zeichenbefehle zu behalten. Modellsetup und Ein-Modell-Grenze bleiben unverändert. [Messwerte und Grenzen für 0.14.3](docs/Kruemel-0.14.3-Ressourcen.txt).

## Korrigiert und belebt in 0.14.2

Alle gewöhnlichen Innentüren verwenden dieselben Rahmen, Türblätter und acht Öffnungsphasen. Grafik, Klickfläche und Laufziel teilen sich die tatsächliche Türschwelle. Die Rücktüren in Küche und Bad reichen bis zum Wandboden; die alten zusätzlich gezeichneten Türen und die alte dunkle Wandöffnung entfallen.

Teppiche, Picknickdecken und flache Hasenkissen liegen hinter den Bewohnern. Bei festen Möbeln entscheidet der tatsächliche Fußpunkt über davor und dahinter; beim Sitzen zählt die zugehörige Sitzfläche. Krümel kann auf dem Boden weiter nach vorne laufen. Im Garten bleibt er beim Wetterbeobachten auf der Terrasse.

Ein Kühlschrankklick öffnet die untere Tür. Krümel greift hinein, holt einen sichtbaren Keks, geht einen Schritt zur Seite und isst ihn. Erst das abgeschlossene Essen erhöht Nahrung und Mahlzeiten und erzeugt eine tatsächliche Erinnerung. Arbeitsplatte und Herd haben eigene Knet- und Rühranimationen statt der Computerpose. Ein kleiner klappbarer Kochtritt bringt Hände, Brett und Topf auf die echte Arbeitshöhe. Das vollständige Kochprogramm mit Essen am Tisch bleibt erhalten.

Zur bisherigen Tanzbewegung kamen **Shuffle, Twist und Disco**. In 0.14.2 wechselte Krümel alle acht erkannte Schläge; seit 0.14.3 entscheidet er selbst über Schritt und Dauer. Er behält seinen Fußpunkt. Das gilt für Desktop-Musik und den Plattenspieler. Sonnenbrille, Pflegevorrang und die gemeinsame Figurenidentität bleiben erhalten.

Das Gartenwetter bekommt windschräge Tropfen in zwei Tiefen, Aufpraller und Pfützen, unterschiedlich große Schneeflocken mit leichtem Belag, Wolkenzüge und Nebel mit räumlicher Tiefe. Nieselregen, Schauer, gefrierender Niederschlag, Schneeregen, Gewitter und Hagel werden unterschieden. Gewitter zeigen seltene Blitze und ein weich auslaufendes Aufhellen; Hagelkörner springen auf der Terrasse. Innen bleiben Wettereffekte auf den Fensterscheiben. Auf Wunsch laufen leiser Regen- oder Windton und Donner über die vorhandene Geräusch-Einstellung. Wetterbeschreibungen und gemeinsame Erinnerungen benennen den tatsächlichen Wettertyp. Die Zuordnung folgt der [Open-Meteo-Wetterdokumentation](https://open-meteo.com/en/docs#weather_variable_documentation); Windrichtung kommt im vorhandenen Wetterabruf mit.

Die Schindeln der Außenhütte bleiben in der Dachkontur. Seitliche Ranken, Zierdetails und Verandapfosten sind mit dem Gebäude verbunden. Alle sechs Hausstufen, Farben und Hausstile bleiben verfügbar.

Der Wetterpartikelspeicher ist auf 320 Teilchen begrenzt und wird wiederverwendet. Dazu kommt genau eine wiederverwendete 144-KiB-Wetterkarte, neben den beiden vorhandenen Lichtkarten. Keine Wetter-Bildfolgen, zusätzlichen Modelle oder zusätzlichen Wetterabrufe. Die Messung einschließlich Electron und GPU steht unter [Ressourcen für 0.14.2](docs/Kruemel-0.14.2-Ressourcen.txt).

## Korrigiert und verschönert in 0.14.1

Die Nachtbeleuchtung folgt jetzt exakt der gezeichneten Raumform. Transparente Dachschrägen bleiben transparent; ein grauer Balken über dem Garten entfällt. Eine Wohnraumlampe beleuchtet einen großen Teil des Raums mit weich abgestuftem Licht. Die Gartenlaternen sind direkt anklickbar und schalten das Terrassenlicht gemeinsam an oder aus. Der ferne Nachthimmel bleibt dabei dunkel. Große Hausansichten behalten ihre Klickflächen. Türblätter und Durchgänge werden hinter Krümel gezeichnet, sodass kein dunkler Kasten vor ihm erscheint.

Küche und Bad sind deutlich kleinere Nebenräume. Möbel und Bewohner behalten ihre Darstellungsgröße; vorhandene Instanzen werden einmalig in den kleineren Grundriss übertragen. Beim Einrichten erscheint beim Hover ein kleines **×** oben rechts am Möbel. Entfernen ist rückgängig zu machen; ein Bett in der Wohnstube bleibt als Schlafplatz erhalten.

Vorhaben erscheinen nur beim Weg zu einer konkreten Tätigkeit als passendes Pixelbild direkt am Kopf: etwa Pinsel, Buch, Mond, Gießkanne oder Gitarre. Ein Klick zum bloßen Umherlaufen zeigt keine Blase. Wird das große Haus geöffnet, fliegt der draußen stehende Krümel direkt zum sichtbaren Eingang. Beim gewöhnlichen Heimweg zur geschlossenen Hütte bleibt die bekannte Türanimation erhalten.

Alle 70 Möbelvarianten haben einen Material- und Detailpass für Holz, Stoff, Keramik, Metall und Glas. Dazu kommen deutlichere eigene Formen für Retro-Kühlschrank, Kochinsel, Landhausherd, Keramikschüssel, Nostalgie-Toilette, runden Spiegel und Handtuchregal. Garten, Innenwände, Dielen, Türbeschläge und Außenhütte sind überarbeitet. In der Flugschule sitzt derselbe Krümel größer und aufrecht zwischen hinterem Flügel und vorderem Flugzeugrumpf. Die Spielfläche behält beim Ändern der Fensterbreite das Seitenverhältnis 8:5; die Figur wird nicht mehr ungleichmäßig gestaucht.

**Freie Flächen innerhalb von Apps erkunden** nutzt ausschließlich die bereits freigegebene macOS-Bedienungshilfen-Schnittstelle. Aus der aktiven sichtbaren App werden begrenzt Rollen und Rechtecke gelesen, keine Labels, Texte, URLs oder Eingabewerte. Nur bei vollständiger frischer Geometrie und freiem Platz für die gesamte aktuelle Figur entsteht eine Laufkante. Text, Bilder, überlagernde Fenster und Menüs blockieren den nötigen Freiraum. Scrollen, Klicken oder Tippen verwerfen die Geometrie; verschwundene Kanten lassen ihn sicher auf eine Fläche darunter landen. Nicht jede App gibt ihre Struktur ausreichend frei. Dann bleiben die bekannten Fenster- und Dock-Kanten nutzbar. Die Funktion ist unabhängig von Bildschirmaufnahme und KI und unter **Haus & Alltag** abschaltbar. Kein Browser-Plugin, keine zusätzlichen Screenshots, kein zusätzliches Modell und keine dauerhafte Nutzungsgeschichte.

Die Lichtdarstellung verwendet zwei wiederverwendete RGBA-Puffer von zusammen 288 KiB statt einer wachsenden Folge von Canvas-Zeichenlisten. Die Grafik- und Laufweglogik benötigt kein zusätzliches KI-Modell. Die abschließenden Messwerte stehen unter [Ressourcen für 0.14.1](docs/Kruemel-0.14.1-Ressourcen.txt).

## Neu in 0.14

**Ein zusammenhängendes Zuhause mit fünf Räumen.** Wohnstube, Dachstübchen und Garten bekommen eine einrichtbare Küche und ein Wohlfühlbad. Klicke direkt auf eine Tür, die Leiter oder die Bodenluke; Krümel läuft zum Durchgang und kommt am passenden Eingang an. Die Raumtasten bleiben als zusätzliche Navigation erhalten. In der Einrichtung lösen Türen keinen Raumwechsel aus.

**Möbel mit echten Bedienplätzen.** Krümel richtet sich am jeweiligen Gegenstand aus, sitzt auf der tatsächlichen Sitzfläche und beginnt erst nach der Ankunft. Er holt ein Buch, liest am Sitzplatz und bringt es zurück. Ein Computer kann auf einem Schreibtisch stehen und einen benachbarten Stuhl nutzen. Beim Verschieben kommt er mit; entfernst du den Tisch, landet er auf dem Boden. Der Plattenspieler lässt sich ein- und ausschalten; daneben tanzt er. Optional gibt es eine leise eigene Melodie mit bekanntem Takt. Entfernte oder verschobene Ziele werden neu geprüft.

In der **Küche** holt er Vorräte, bereitet Toast, Suppe oder Pfannkuchen zu, isst am Tisch und räumt an der Spüle auf. Bei Hunger geht er selbst dorthin. Im **Bad** gibt es Waschen, Spiegel, Schaumbad und einen seltenen Toilettengang mit Spülen und Händewaschen; seit 0.15 bleibt Krümel dabei sichtbar. Es kommt kein zusätzlicher Pflegebalken hinzu.

**Klarer einrichten.** Katalog und Variante wählen, die halbtransparente Vorschau an einen freien Platz bewegen und klicken. Weitere Klicks platzieren weitere Exemplare; Esc beendet die Platzierung. Ein ausgewähltes Möbel kann benutzt, dupliziert, verschoben, umgestaltet oder entfernt werden. Jede Instanz hat eine eigene ID. Durchgänge bleiben frei; Computer und Teegeschirr können auf geeignete Flächen einrasten. Rückgängig und die feste Möbelgrundgröße von 80 % bleiben erhalten. Seit 0.15 gibt es 79 Möbelvarianten; bis zu 40 Gegenstände pro Raum.

**Wetter und unabhängiges Licht.** Unter **Einstellungen & KI → Wetter vor dem Fenster** eine Stadt suchen oder den groben Mac-Standort ausdrücklich einmal bestimmen. Nur ein auf 0,1 Grad gerundeter Ort bleibt gespeichert, keine Bewegungsprofile. Wetter kommt von [Open-Meteo](https://open-meteo.com/) und wird alle 45 Minuten sowie nach längerem Schlaf erneuert. Ein frischer Cache wird wiederverwendet; bei Ausfall bleibt der letzte Stand mit Zeitangabe sichtbar. Das sind regionale Modelldaten, keine Messstation am Fenster. Die öffentliche Schnittstelle ist in dieser persönlichen Ausgabe für nicht kommerzielle Nutzung vorgesehen.

Regen, Schnee, Wolken und Wind erscheinen im Garten und hinter den Fensterscheiben. Die Sonnenzeiten des gewählten Ortes bestimmen das Außenlicht; ohne Wetter gibt es einen Verlauf nach der Rechnerzeit. Der Schlafplan bleibt davon unabhängig. Das macOS-Oberflächendesign stellt nicht mehr den Tageszustand des Hauses ein. Lampen arbeiten seit 0.15 immer automatisch; einzelne Lampen lassen sich weiterhin direkt anklicken. In der Automatik geht Krümel zur Lampe und macht es sich hell, zum Schlafen wieder dunkel. Möhrchen und Krümel können gemeinsam das Wetter beobachten und sich anschließend einen gemütlichen Platz suchen. Nur eine abgeschlossene Szene wird erinnert.

**Ein Haus, das mitwächst.** Die Außenhütte hat überarbeitete Schindeln, Balken, Fenster, Blumenkästen und sechs Architekturformen passend zu Level 1, 5, 12, 18, 24 und 32: vom kleinen Nest bis zum Klecks-Refugium mit Gaube und besonderen Dachdetails. Cottage, Wald und Stein bleiben erhalten. Hausgröße und Fußpunkt bleiben stabil; Räume und Einrichtung gehen beim Wachsen nicht verloren. Bereits freigeschaltete Formen können unter Haus & Alltag ausgewählt werden. Die neue Stufe bekommt eine kurze Szene und einen eigenen Albumeintrag.

**Aufgeräumtes Programmfenster.** Zuhause zeigt vier große Aktionen: Snack geben, Spielen, Haus öffnen und Fokusmodus. Spielzeuge und Spielgeräte stehen unter Spielplatz; Pflegeaktionen vor allem direkt an Krümel. Ein gemeinsamer Einstieg **Krümel einrichten** führt durch fehlende macOS-Zugriffe und verwendet vorhandene Freigaben weiter. Die einzelnen Systemzustimmungen bleiben technisch getrennt. Eine erteilte Berechtigung schaltet Bildbeobachtung oder Musiktanz nicht selbst ein. Bei ausgeschalteter Bildbeobachtung gibt es weiterhin keine Screenshots, Texterkennung oder Bildmodellaufrufe.

**Krümels Flugschule.** Das dritte Minispiel steuert einen original gezeichneten kleinen Doppeldecker: Klick oder Leertaste geben Auftrieb, freie Lücken bringen Punkte. Sanfter Start, eigener Rekord, schnelle neue Runde, Pause mit P und dieselbe Figur beim Wechsel zwischen Desktop und Spiel. Wetter ist im Spiel eine optische Kulisse. Die KI kann das tatsächliche Ergebnis kommentieren; die Flugphysik läuft ohne Modell.

**Zwei wichtige Korrekturen.** Das Auswahlrad öffnet nur direkt über dem stehenden, sichtbaren Desktop-Krümel. Während der kurzen Hover-Wartezeit bleibt er stehen; beim Laufen, Springen und über dem bewohnten Haus öffnet sich kein Rad. Eine Tanzpassage überbrückt fehlende Beats bis zu etwa fünf Sekunden mit ruhigerem Wippen. Tatsächliche Stille beendet sie nach etwa zwei Sekunden. Ein gemessener Rhythmus ist weiterhin Voraussetzung; reine Sprache startet keinen absichtlich erfundenen Takt.

**KI, Gedächtnis und kleine Vorhaben.** Die vorhandenen lokalen Modelle bekommen strukturierte Fakten zu Raum, wirklichen Gegenständen, Wetter und abgeschlossenen Handlungen. Sie können zulässige Möbel-IDs für kleine eigene Vorhaben wählen; Wege und Aktionen werden lokal überprüft. Kleine Pixelsymbole zeigen anstehende Vorhaben. Häufig benutzte Möbel bekommen begrenzte Vorlieben, solange das Gedächtnis an ist. Wetter, Mahlzeiten, Flugrunden und Hausentwicklung haben eigene Albumseiten. Vergessen löscht auch die gelernten Möbelvorlieben. Es gibt weiterhin nur zwei lokale Modelle und höchstens eines gleichzeitig im Speicher; Wetter, Licht, Musik, Wege und Spiele benötigen kein Modell pro Bild. Nur der sichtbare Raum wird aufwendig gezeichnet. [Messwerte für 0.14](docs/Kruemel-0.14-Ressourcen.txt).

## Neu in 0.13

**Tanzen mit festem Standplatz.** Sobald ein regelmäßiger Beat erkannt wird, beendet Krümel alte Laufziele. Während des Tanzes bleibt er stehen; automatische Erkundungen, Schabernack und KI-Bewegungsimpulse unterbrechen ihn nicht. Deine Aktionen haben weiterhin Vorrang. Der native Beatdetektor hält einen gemessenen Takt stabil, glättet kleine Schwankungen und lässt einzelne Zwischenschläge nicht die Animation neu starten. Die Körperbewegung folgt vollständig diesem Takt. Die schwarze Sonnenbrille ist vorübergehend; dein Hut bleibt erhalten.

Ein sichtbares **Spotify- oder Apple-Music-Fenster** kann seine kleine Bühne werden: Er sucht eine freie, ausreichend breite Oberkante mit Platz über dem Kopf, geht beziehungsweise springt einmal dorthin und tanzt dort. Verschiebst du das Fenster, kommt er mit. Ein maximiertes, verdecktes oder ausgenommenes Musikfenster wird nicht angezielt; dann bleibt er auf seiner bisherigen tragenden Fläche. Verschwindet das Fenster während des Tanzes, landet er sicher auf einer Fläche darunter. Musik muss dafür nicht von einer KI analysiert werden.

**Drei neue Spielplatzgeräte:** Auf der **Schaukel** springt er auf den Sitz, schaukelt mit und hüpft wieder herunter. Auf der **Rutsche** klettert er die Leiter hinauf und saust die Schräge hinunter. Auf dem **Karussell** steigt er auf und dreht sich mit. Alle Geräte bleiben freiwillig: unter Spielplatz oder **Aktionskreis → Spielzeug → Spielplatz** platzieren, auf eine Fenster- oder Dock-Kante ziehen, anklicken und über das kleine Hover-× entfernen. Eigene Spielbewegungen und ein passender Albumeintrag ergänzen die vorhandenen KI-Kommentare. Insgesamt bleiben höchstens acht Geräte gespeichert.

**Besser lesbare Auswahl:** Auswahlfelder, Geräte- und Kleidungsbuttons sowie das Aktionsmenü haben etwas größere Schrift und Klickflächen. Spielzeuge und Spielplatz haben im Aktionsmenü eigene Unterseiten, damit auch mit sechs Geräten alle Tasten oberhalb des Docks passen. Die Energieanzeige heißt jetzt schlicht **Energie**.

**Erholung auch während deiner Abwesenheit.** Nach zehn Minuten ohne Tastatur- oder Mauseingabe zieht Krümel sich von selbst ins Bett zurück. Sobald du wieder aktiv wirst, wacht er auf; eine bewusst gewählte Schlafpause wird durch bloßes Tippen nicht beendet. Ein unbenutztes Minispiel wird für die Schlafpause unterbrochen und kann anschließend fortgesetzt werden. Beim Sperren oder Zuklappen des Macs schläft er ebenfalls und bekommt die verstrichene Ruhezeit beim Zurückkehren gutgeschrieben. Überlappende Sperr- und Schlafereignisse zählen nur einmal.

Auch eine längere Zeit bei geschlossener App lädt seine Energie auf: mit etwa **36 Punkten pro Stunde**, bei zuvor wachem Krümel nach fünf Minuten Einschlafzeit. Nach rund drei Stunden ist er vollständig ausgeruht. Essen, Stimmung, Zuneigung, Hasenwerte, Erfahrung und Einrichtung bekommen dadurch keine nachträglichen Abzüge. Kurze Neustarts erzeugen keinen Sofortbonus. Die Rechnerzeit bestimmt weiterhin seine Nachtruhe. Diese Abläufe sind lokal und brauchen kein weiteres Modell. [Prüfprotokoll](docs/Kruemel-0.15-Pruefprotokoll.txt) · [Ressourcen](docs/Kruemel-0.13-Ressourcen.txt)

## Überarbeitet in 0.12

**Die Lupe gehört jetzt zur Hand.** Glas, Griff und Pfote werden auf demselben Pixelraster wie der Körper gezeichnet. Sie folgen Blickrichtung, Spiegelung und Körperbewegung; das Glas sitzt auf Augenhöhe unter dem Hut. Beim Springen, Fallen, Klettern oder Hängen steckt Krümel die Lupe kurz weg. Beim Notieren erscheint nur das tatsächlich gehaltene Buch.

**Bildschirmkommentare bekommen lesbare Belege.** Das kleine Bildmodell kann Dokumente und Code verwechseln und darf daraus keine Programmfehler mehr erfinden. Eine schnelle lokale macOS-Texterkennung prüft denselben erlaubten, bereits abgedeckten Ausschnitt vor der Verkleinerung. Klar lesbare Meldungen korrigieren eine falsche Bildklassifikation; Beispiele, Tutorials, Code-Variablen und reine Null-Fehler-Anzeigen gelten nicht automatisch als kaputtes Programm. Ein kurzer Textanker unterscheidet Programmtext von Dokumenten und hilft bei passenden individuellen Kommentaren. Rohtexte und Bilder werden nicht als Bildschirmgedächtnis gespeichert; die dauerhaften Beobachtungen verwenden weiterhin neutrale Themen.

Eine Fehlermeldung wird vor dem Kommentar noch einmal auf Aktualität geprüft. Fehlt sie inzwischen, stoppt die Detektivszene. Ein Wechsel des betrachteten Fensters beendet sie ebenfalls. Geänderter lesbarer Text erneuert die Beobachtung auch dann, wenn sich das kleine Vorschaubild kaum unterscheidet. Frühere unbestätigte Fehlermutmaßungen werden nicht mehr als aktuelle Fakten in neue Gespräche übernommen; persönliche Notizen bleiben erhalten. Auch direkte Fragen nach dem Bildschirm werden gegen unbestätigte Fehlerbehauptungen abgesichert. Die kleinen Modelle können weiterhin Inhalte verkennen; die Textprüfung begrenzt insbesondere voreilige Fehlerkommentare.

**Zur Musik tanzen:** Unter **Einstellungen & KI → Ein Klecks. Ziemlich viel Rhythmus.** den Schalter einschalten. Krümel erkennt regelmäßige Beats im Systemton, etwa von Spotify oder Apple Music, setzt vorübergehend eine schwarze Sonnenbrille auf und tanzt dazu. Sein ausgewählter Hut bleibt erhalten. Der Takt folgt tatsächlichen Audio-Anschlägen; nach einem Tempowechsel braucht er einige Schläge zum Einpendeln. Bei Stille endet der Tanz. Er kann auch im Haus tanzen. Pflege, Fokus, Schlaf und Minispiele haben Vorrang; es erscheint keine zweite Figur. Ein gelegentlicher Kommentar läuft über die vorhandene KI, und bei aktivem Gedächtnis kann ein kleines Tanzerlebnis im Album entstehen.

Das Tanzen ist anfangs ausgeschaltet und unabhängig von KI und Bildwahrnehmung. Bei Bedarf über **Krümel einrichten** die macOS-Freigabe erteilen. Es wird kein Mikrofon geöffnet und kein Ton aufgezeichnet oder an ein Modell geschickt. Deine App-Ausnahmen gelten auch für den Ton. Die Beat-Erkennung behält nur kurze Listen von Energie- und Zeitwerten. Sie benötigt kein zusätzliches Ollama-Modell. Die Textprüfung läuft einzeln auf einer Hintergrundwarteschlange mit Zeitlimit. [Ressourcen und Messungen für 0.12](docs/Kruemel-0.12-Ressourcen.txt).

## Überarbeitet in 0.11

Die Innenräume sind von 192 × 112 auf **256 × 144 Pixel** gewachsen: rund 70 % mehr Innenfläche bei weiterhin fest **80 % großen Möbeln**. Bestehende Einrichtungen werden einmalig auf den geräumigeren Grundriss übertragen; Identitäten, Varianten, Farben, Spielwerte und Erinnerungen bleiben erhalten. Tür und Leiter haben freie Bereiche. Die Tür besitzt Rahmen, Fenster, Füllungen, Beschläge und eine Schwelle an der Wand. Krümel läuft beim Raumwechsel tatsächlich bis dorthin, die Tür öffnet sich und er kommt im nächsten Raum an. Zwischen Dachstübchen und Garten führt der Weg über die Wohnstube.

Stühle und Sofas haben eigene Sitzpunkte auf ihrer tatsächlichen Sitzfläche. Auch beim Lesen im Sessel sitzt Krümel mittig; auf der Ruheliege lehnt er sich gemütlich zurück. Ein Buch wird gehalten und bleibt erst nach der Lektüre im Raum liegen.

Laufen, Winken, Tanzen, Landen, Fallen, Lesen, Trinken und Tippen nutzen überarbeitete Bewegungen und bis zu acht Pixelphasen. Sanftes Atmen und an den Füßen verankertes Stauchen und Strecken ergänzen die Bewegung. Beim Essen greift Krümel den Keks, hebt ihn zum Mund, beißt sichtbare Stücke ab, kaut, schluckt und freut sich. Mahlzeit und Erfahrung werden erst danach gezählt.

**Ball, Frisbee und Papierflieger kommen zurück:** Wirf sie auf eine Fensterkante. Krümel fliegt hinauf, holt dasselbe Spielzeug, spielt kurz damit und wirft es mit sichtbarem Ausholen wieder nach unten. Du kannst es erneut greifen und werfen; ein neuer Wurf hebt die automatische Spielpause des Gegenstands auf. Plüschstern und Aufziehmaus behalten ihre passenden Kuschel- und Spielaktionen. Eine Rückgabe kann als gemeinsames Spielerlebnis im Album landen. Bei aktiver KI wird auch die Einladung zum Fangen vom vorhandenen Sprachmodell formuliert.

Die Sprechblase enthält nur noch den Satz, gegebenenfalls kleine Wunsch-Aktionen und die beiden dezenten **+ / −** für „Mehr davon“ und „Zu albern“. Die Namens- und Modellkopfzeile entfällt. Die Symbole haben erklärende Tooltips; die vollständigen Humor-Einstellungen stehen weiterhin unter **Einstellungen & KI**.

Ein behobener Spielabbruch betraf müde Figuren: Die automatische Schlafregel konnte Krümel bereits während des Sprungs in den Wolkenhüpfer zurückholen. Bewusst gestartete Spiele und die eingestellte Wach-Ausnahme haben jetzt Vorrang. Beide Spiele wurden mit sehr wenig Energie einschließlich Start, tatsächlichem Spielfortschritt, Pause und Fortsetzen geprüft.

Die vorhandenen KI-Modelle und das Laden höchstens eines Modells gleichzeitig bleiben erhalten. Neue Bewegungen, Türwege, Bisse und Spielzeugwürfe laufen lokal ohne KI pro Frame. [Prüfprotokoll](docs/Kruemel-0.15-Pruefprotokoll.txt)

## Ein gemeinsamer Alltag

Die sieben Erweiterungen verbinden Bildschirmbeobachtung, Körpersprache und kleine Erinnerungen:

1. **Kleine Geschichten:** Eine erkannte Fehlermeldung kann Krümel zum Detektiv machen: Er setzt seine Detektivmütze auf, schaut mit der Lupe hin, macht Notizen und beobachtet weiter. Wird im selben Programm später ein Erfolg erkannt, freut er sich und erinnert sich an euren Fortschritt. Kunst und Pflanzen können ihn zum Malen im Dachstübchen oder zum Gießen im Garten inspirieren. Es läuft höchstens eine Geschichte für bis zu drei Minuten. Direkte Interaktion hat Vorrang. Eigene KI-Vorhaben und Geschichten lassen sich getrennt ausschalten.
2. **Körpersprache und Schabernack:** Beim Streicheln lehnt er sich in die Hand. Gelegentlich rutscht der Hut, ein Fuß quietscht und er schaut nach unten; vor einer Erkundung streckt er sich übertrieben. Die kleinen Animationsscherze sind unter **Einstellungen & KI** abschaltbar. Geräusche bleiben zusätzlich separat steuerbar.
3. **Dein freiwilliger Desktop-Parcours:** Unter **Zuhause** oder im Aktionskreis lassen sich Trampolin, Wippe und Sprungreifen platzieren. Ziehe sie auf eine Fenster- oder Dock-Kante und klicke sie an, damit Krümel sie ausprobiert. Sie folgen ihrer tragenden Kante; verschwindet das Fenster, kehren sie sicher nach unten zurück. Beim Darüberfahren erscheint oben rechts ein kleines **×** zum einzelnen Entfernen. Auch die fünf Spielzeuge haben jetzt ein eigenes Hover-×. Es werden keine Geräte automatisch aufgebaut; maximal acht werden samt Platz gespeichert.
4. **Drei belebte Räume:** Von der Wohnstube führt die Leiter ins Dachstübchen und die Tür in den kleinen Garten. Krümel läuft zum Übergang und kommt im anderen Raum an. Jeder Raum hat eine eigene Einrichtung; alle Möbel bleiben bei 80 %. Staub im Licht, bewegte Vorhänge, Teedampf, nachgebende Sitzkissen, ein liegen gebliebenes Buch und unterschiedliche leise Schrittgeräusche ergänzen den Alltag. Nach längerer ruhiger Zeit erkundet er auch selbst einen anderen Raum. Zum Schlafen kehrt er in sein tatsächliches Bett in der Wohnstube zurück.
5. **Möhrchen macht mit:** Beide kuscheln, spielen Fangen oder verhandeln um einen gemopsten Hausschuh, Pinsel oder besetzten Lieblingsplatz. Eine Karotte hilft beim Tauschen. Die gemeinsamen Szenen respektieren Schlaf, Einrichtung und deine direkten Aktionen.
6. **Erlebnisalbum:** Im Tab **Erlebnisse** entstehen eigene Pixelpostkarten zu Spielen, Entdeckungen, Raum- und Hasenerlebnissen sowie persönlichen Notizen. „Erzähl mal“ lässt die KI genau dieses Erlebnis aufgreifen; ohne KI spricht Krümel einen kurzen gespeicherten Satz. Ein Lieblingsbild kann an seiner Wohnstubenwand hängen. Seit 0.14.3 lassen sich Bilder und Gedächtnisnotizen getrennt entfernen. Das Album bleibt auf **24 Einträge** begrenzt; wiederkehrende Momente werden auch über Tage zusammengefasst.
7. **Euer Humor:** Wähle trocken und warmherzig, sanft und liebevoll oder verspielt und absurd. Mit **Mehr davon** und **Zu albern** bewertest du den letzten KI-Spruch, auch direkt an seiner Sprechblase. Bei aktivem Gedächtnis bleiben diese Vorlieben nach einem Neustart erhalten. Eine neue manuelle Stilwahl setzt das bisherige Stilfeedback zurück. Das ist begrenzter gespeicherter Kontext, kein Training der Modellgewichte.

Diese Abläufe verwenden weiterhin dieselben beiden lokalen Modelle mit nur **einem gleichzeitig geladenen Modell**. Animation, Raumleben, Hasenszenen und Parcours laufen ohne zusätzliche KI-Aufrufe. Album, Rückmeldungen, Notizen und Texturcache sind begrenzt. Die [Ressourcenmessungen für 0.13](docs/Kruemel-0.13-Ressourcen.txt) und das [Prüfprotokoll](docs/Kruemel-0.15-Pruefprotokoll.txt) beschreiben die tatsächlichen Tests.

## Das Mac-Paket installieren oder aktualisieren

Wenn du das fertige Mac-Paket vorliegen hast, kannst du es so installieren. Die Anleitung zum lokalen Bau steht unter [Entwickeln und prüfen](#entwickeln-und-prüfen).

1. Eine laufende ältere Krümel-Version zuerst über das Menüleistensymbol beenden.
2. **Kruemel-mac-arm64.zip** entpacken, **Kruemel.app** nach „Programme“ ziehen und öffnen.
3. Bei Bedarf **Krümel einrichten** öffnen. Der gemeinsame Ablauf prüft vorhandene Zugriffe und führt durch fehlende Freigaben. Für die genaue Dock-Geometrie Krümel unter **Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen** erlauben. Falls macOS es verlangt, danach die App neu öffnen.

Die fertige App enthält Electron, den nativen macOS-Helfer, Ollama sowie die lokalen Bild- und Sprachmodelle. Node.js, Terminal, ein API-Schlüssel und ein gesonderter Modelldownload sind zum Spielen nicht nötig. Deshalb ist das Archiv mehrere GB groß. Bestehende Spielstände werden automatisch übernommen; neue Funktionen ergänzen die gespeicherten Werte.

Modellcache und KI-Metadaten liegen im beschreibbaren Anwendungsdatenordner. Das signierte App-Paket bleibt auch nach der KI-Nutzung unverändert. Beim ersten Einschalten werden die gebündelten Modelle lokal bereitgestellt; auf APFS werden ihre unveränderten Datenblöcke geteilt.

Dies ist eine lokal ad hoc signierte Entwicklungsfassung, noch ohne Apple-Developer-Zertifikat und Notarisierung. Falls macOS die bekannte lokale App zurückhält, lässt sie sich über „Dennoch öffnen“ unter „Datenschutz & Sicherheit“ freigeben. Nach einem Update kann macOS erneut eine Freigabe verlangen.

Das Menüleistensymbol öffnet die Steuerung wieder, wenn du das Zuhause-Fenster schließt. Beenden stoppt auch den nativen Helfer und eine von Krümel selbst gestartete KI-Laufzeit.

## Krümel auf dem Desktop

- **Streicheln:** Die Maus sanft über Krümel bewegen. Er freut sich, zeigt Herzen und wendet sich dir wieder zu.
- **Tragen:** Krümel ziehen und loslassen. Bei kleinen Stürzen rudert er mit den Armen. Bei längeren Abstiegen öffnet er einen kleinen Fallschirm, steuert auf eine tragende Kante zu und sinkt langsamer. Auch neben oder unter einem schmalen Dock sucht er einen sicheren Landeplatz; nötigenfalls hilft ein kurzer Jetpack-Schub über die Dock-Kante.
- **Hoch hinaus:** Für größere Höhenunterschiede zündet er sein Pixel-Jetpack. Flackernde Flammen begleiten den tatsächlichen Aufwärtsschub; kleine Sprünge bleiben normale Hüpfer.
- **Anstupsen:** Anklicken für einen kleinen Hüpfer. Doppelklick auf die Figur öffnet die Steuerung, Rechtsklick das Menü.
- **Kanten erkunden:** Krümel springt zwischen Dock und sichtbaren Fensterkanten, klettert an erreichbaren Seiten oder läuft selbstständig spazieren.
- **Dranhängen:** Bei seinen Erkundungen kann er sich an erreichbare Fensterunterkanten hängen. Seine Hände halten die Kante; bewegt sich das Fenster, kommt er mit. Beim Loslassen nimmt er mit einer Hand Schwung und springt gezielt auf die nächste geeignete Fläche unter sich. Bei großer Fallhöhe hilft der Fallschirm.
- **Aktionen direkt an Krümel:** Die Maus etwa eine Dreiviertelsekunde auf dem stehenden Desktop-Krümel ruhen lassen. Er bleibt währenddessen stehen. Rund um ihn erscheinen Streicheln, Kitzeln, Pieksen, Trösten, Versöhnen, Spielzeuge, Keks und Nach Hause. Über dem Haus oder einer laufenden Figur öffnet sich kein Rad. Am Dock bilden die kompakten Tasten einen Halbkreis vollständig oberhalb der Kante; auf ausreichend hohen Fensterkanten einen Kreis. Auch die Spielzeugauswahl bleibt direkt auf dem Desktop und öffnet kein Programmfenster. Wegbewegen oder × schließt das Menü.
- **Rufen:** „Zu mir rufen“ setzt ihn sicher neben seinem Zuhause ab.
- **Ruhe:** Fokusmodus unterdrückt selbstständige Kommentare und Erkundungen. „Auszeit“ blendet ihn aus und pausiert Bedürfnisse und Bewegung.

Seine Füße bleiben an die jeweilige Oberfläche gebunden. Bewegte Fenster nehmen ihn mit; verschwindet seine Kante, fällt er. Verdeckte Kanten und maximierte Fenster ohne Platz über der Oberkante werden nicht als Laufwege benutzt. Wenn er sich auf eine Kante setzt und die Beine baumeln lässt, liegt sein Körper auf der Kante auf. Der Hüttenplatz bleibt beim Vergrößern der Dock-Icons durch Darüberfahren stabil; eine geänderte Display- oder Dock-Konfiguration wird weiterhin berücksichtigt.

Die genaue Dock-Kante kommt aus den macOS-Bedienungshilfen oder einer geeigneten Dock-Fenstergeometrie. Fehlen diese Daten, verwendet die App die verfügbare untere Arbeitskante. Befindet sich das Dock auf einem anderen Monitor, stehen Haus und Figur am tatsächlichen unteren Rand des Hauptbildschirms. Eine grüne Hilfslinie erscheint ausschließlich mit eingeschaltetem „Kanten hervorheben“ unter „Krümels Kopf“.

## Werfen, Fangen und Abholen

„Keks geben“ lässt einen Pixel-Keks an einer zufälligen freien Stelle über der Dock-Kante fallen. Er prallt kurz ab und bleibt liegen. Krümel kommt gegebenenfalls aus seinem Haus oder springt vom Fenster herunter, läuft zum Keks und isst ihn mit kleinen Krümeln und einer Kauanimation.

Du kannst einen fallenden oder liegenden Keks **anklicken, ziehen und mit Schwung loslassen**. Er prallt ab und landet auf der ersten Fenster- oder Dock-Kante darunter. Krümel verfolgt ihn mit den Augen, springt hinterher und sammelt ihn dort ein. Bewegte Fenster nehmen den Keks mit; verschwindet seine Kante, fällt er weiter.

Sättigung, Mahlzeitenzähler und Erfahrung ändern sich **nach dem tatsächlichen Essen**. Bis zu drei Kekse können unterwegs sein. Mit eingeschalteter KI formuliert das lokale Modell den Kommentar zum Snack. Ohne KI gibt es kurze Kleckssprüche.

Unter **Zuhause → Spielzeuge für den Desktop** oder im Aktionskreis findest du fünf wiederverwendbare Spielzeuge:

- **Flummiball:** Springt mehrmals von Kanten ab.
- **Sternenfrisbee:** Fliegt mit Schwung und wird freudig herumgewirbelt.
- **Papierflieger:** Gleitet mit geringerem Sinktempo.
- **Plüschstern:** Landet weich und wird gekuschelt.
- **Aufziehmaus:** Saust auf ihrer tragenden Fläche herum.

Alle lassen sich greifen und mit Schwung auf eine andere Kante werfen, auch wenn Krümel sie gerade in den Händen hält. Er holt sie und spielt damit; Ball, Frisbee und Papierflieger wirft er anschließend zu dir zurück. Eine kurze automatische Spielpause verhindert endlose Selbstwürfe. Sobald du ein Spielzeug wieder greifst, ist es sofort für euren nächsten gemeinsamen Wurf bereit. Spielzeuge erhöhen seine Spiellaune und zählen nicht als Mahlzeit. Bis zu fünf können gleichzeitig auf dem Desktop liegen; ein Hover-× entfernt ein einzelnes Spielzeug und „Spielzeuge aufräumen“ alle gemeinsam.

## Ein Krümel, mehrere Orte

Im Zuhause-Fenster ist sein Haus als Übersicht zu sehen. Die Figur selbst bleibt auf dem Desktop. Öffnest du den Kleiderschrank oder startest ein Spiel, springt **derselbe Krümel** sichtbar in die entsprechende Ansicht; draußen gibt es dann keine zweite Figur. Danach kommt er wieder heraus und landet auf einer echten Desktop-Kante.

Ein Tabwechsel pausiert eine angefangene Spielrunde und schickt ihn zurück auf den Desktop. Mit „Weiterspielen“ holst du ihn in dieselbe Runde zurück; Punkte und Restzeit bleiben erhalten. Beim Schließen des Fensters kehrt er zurück und die Runde endet. Die Navigationsleiste bleibt beim Scrollen oben sichtbar. Kleidungsstücke folgen seiner Körperkontur und tragen Schattierungen, Nähte und passende Rückseiten. Die Kopfbedeckungen folgen ebenfalls seiner tatsächlichen Kopfform, auch beim Stauchen und Strecken. Die Baskenmütze hat eine gewölbte, schattierte Krone.

## Sein Haus und die Inneneinrichtung

Ein **Doppelklick auf die Hütte auf dem Desktop** klappt sie zu einer größeren Innenansicht auf. Die Ansicht bleibt Teil derselben transparenten Desktop-Ebene. Du kannst sie auch über „Haus betreten“ oder unter **Haus & Alltag → Haus auf dem Desktop öffnen** aufklappen.

Krümel läuft automatisch hinein. Im Inneren beschäftigt er sich selbst: Er liest mit einem sichtbar geöffneten Buch vor dem Bauch, gießt Pflanzen, sitzt auf dem Sofa, trinkt Tee, tippt am Schreibtisch, schaut fern, spielt Gitarre, hört Musik, wärmt sich am Kamin oder füttert die Fische. Neue Varianten laden zum Malen an der Staffelei, Turnen auf der Matte und Spielen mit Bauklötzen oder am Spieletisch ein. Ein Klick auf einen passenden Gegenstand lädt ihn zu dieser Beschäftigung ein. Im Bett sieht man sein schlafendes Gesicht und kleine Zs.

Die Leiste über dem Haus enthält:

- **Einrichten:** Klappt die zunächst geschlossene Konfiguration mit dem Möbelkatalog auf. Möbel, Wände und Böden sind in illustrierten Gruppen geordnet. Auch im Programmfenster ist die Hauskonfiguration standardmäßig eingeklappt.
- **Möbel hinzufügen:** Eine Möbelart und darunter ihr Design wählen. Anschließend das neue Möbel im Raum an den gewünschten Platz ziehen. Ein ausgewähltes Möbel kann sein Design wechseln und behält dabei seine gespeicherte Identität.
- **Farbe wechseln:** Für das ausgewählte Möbelstück zwischen drei Varianten wechseln.
- **Entfernen:** Entfernt das ausgewählte Möbelstück. Mindestens ein Bett bleibt erhalten; ein zusätzliches Bett erlaubt auch den Austausch des ersten.
- **Zurück:** Macht die letzte Einrichtungsänderung rückgängig.
- **Stil für dieses Möbel:** Landhaus, Skandi, Arcade oder Wald; gilt für das ausgewählte Einzelstück. Alle Möbel werden fest mit **80 %** dargestellt. Unterschiedliche Designs haben eigene Abmessungen, etwa Feldbett und Himmelbett, Hocker und Schaukelstuhl oder kleines Schreibpult und Malerstaffelei.
- **Möhrchen:** Den kleinen Hausbewohner füttern oder mit ihm spielen.
- **Wände und Boden:** Je zehn Materialien in Gruppen; die Auswahl gilt nur für den aktuellen Raum.
- **ALLTAG:** Startet einen von sechs passenden Abläufen; ein laufender Ablauf lässt sich abbrechen.
- **Ins Bett:** Startet die vollständige Abendroutine. Ein Klick auf das belegte Bett weckt ihn innerhalb des Hauses.
- **Rausgehen:** Holt ihn ausdrücklich wieder nach draußen.
- **×:** Klappt die Hausansicht zu. Krümel bleibt zunächst im Haus und entscheidet später selbst, ob er noch bleiben oder herauskommen möchte.

Es gibt **79 Designs** und Platz für **40 Gegenstände je Raum**: neben den bisherigen Möbeln unter anderem Sofa, Schreibtisch, Fernseher, Plattenspieler, Kamin, Teeset, Gitarre, Spielzeugkiste und Hasenzubehör. Alle Möbel, ihre Designs und Positionen werden lokal gespeichert. Die gemütlichen Pixelgrafiken sind eigene Zeichnungen; es werden keine Stardew-Valley-Grafiken verwendet.

Beim Zuklappen läuft sein tatsächliches Raumleben weiter. Durch die Tür der kleinen Hütte sieht man ihn dezent umherlaufen oder seiner Beschäftigung nachgehen. Das schlafende Gesicht und Zs erscheinen ausschließlich, wenn er wirklich im Bett schläft.

Unter **Haus & Alltag** wählst du Landhäuschen, Waldversteck oder Steinhäuschen, die Dachfarbe und eine Hausgröße von 65–150 %. Krümels Darstellungsgröße ist unabhängig davon unter **Kleiderschrank** einstellbar. Dort findest du auch den Hüttenplatz auf der Dock-Kante, Körperfarben sowie **zwölf Kopfbedeckungen und sieben Kleidungsoptionen**, darunter Cowboyhut, Froschhut, Detektivmütze, Regenmantel und Schlafanzug. Die Rückenansicht hat ein dezentes kleines Klecks-Popo-Detail.

### Möhrchen wohnt mit

Der winzige Hase aus dem Wandbild lebt jetzt in der Wohnung. Er hüpft selbst herum und hat eigene Werte für Hunger, Spielfreude und Bindung. Krümel gibt ihm Futter und spielt mit ihm, gelegentlich von selbst und auf Wunsch über die Haussteuerung. Seine Pflege wird gespeichert; eine geschlossene App erzeugt keine Hasen-Pflegeschulden.

## Rechnerzeit, Nacht und Aufwachen

Krümel orientiert sich an der **lokalen Uhrzeit des Macs**. Standardmäßig ist zwischen **23:00 und 07:00 Uhr** Nachtruhe. Dann geht er in sein Haus und ins Bett; tagsüber wird er wieder aktiv. Die Zeiten und der automatische Rhythmus sind unter **Haus & Alltag** einstellbar.

Über „Noch eine Stunde mit mir wach bleiben“ kannst du eine Nachtschicht einlegen. Auch direkte Interaktionen wie ein Hausbesuch oder ein Keks geben ihm kurz Zeit mit dir. Die Oberfläche zeigt bei einer nächtlichen Ausnahme, bis wann er wach bleibt.

Wenn der laufende Mac aus dem Ruhezustand zurückkommt und entsperrt ist, kommt Krümel aus dem Haus und begrüßt dich. Zusammengehörige Aufwach- und Entsperrereignisse lösen eine gemeinsame Begrüßung aus. Nachts begrüßt er dich kurz und kuschelt sich anschließend wieder ein. Eine ausdrücklich gewählte Auszeit wird respektiert.

Geschlossene App, gesperrter Mac und Ruhezustand erzeugen keine Pflegeschulden und zählen inzwischen als Erholung. Schlaf füllt Energie auf; auch eine längere App-Pause lädt sie anhand der verstrichenen Zeit auf. Die Uhr in der Wohnung richtet sich ebenfalls nach der Rechnerzeit. Außenlicht und Fenster folgen dem Tagesverlauf und optional den Sonnenzeiten und dem Wetter des gewählten Ortes. Die Lampen bleiben pro Raum unabhängig steuerbar. Das funktioniert auch bei ausgeschaltetem Schlafrhythmus; der Dark-Modus von macOS bestimmt die Tageszeit im Haus nicht mehr.

## Seine Bildschirmaufmerksamkeit und KI

KI und Bildwahrnehmung sind anfangs ausgeschaltet. Bewegung und Pflege funktionieren weiterhin ohne Modell. **Qwen3-VL 2B Instruct Q4_K_M** liefert die Bildwahrnehmung; **Llama 3.2 3B Instruct Q4_K_M** übernimmt Gespräche, Kommentare und kleine Vorhaben. Beide laufen über eine lokale Ollama-Laufzeit auf `127.0.0.1:11438`; Cloud-Funktionen sind deaktiviert. **Built with Llama.**

1. Unter **Einstellungen & KI** die lokale KI einschalten. Das Sprachmodell wird dabei vorgeladen.
2. Zusätzlich die Bildwahrnehmung aktivieren und macOS die Bildschirmaufnahme erlauben.
3. Der **gesamte sichtbare Desktop des Hauptbildschirms** wird betrachtet. In der App-Liste kannst du einzelne Anwendungen **ausschließen**. Eine Freigabe pro Fenster oder eine manuelle Bereichsauswahl ist nicht mehr nötig.
4. Krümel schaut automatisch nach interessanten Motiven; **Umschauen** fordert einen sofortigen Blick an.

Beim App-Wechsel richtet er seine Aufmerksamkeit schon vor dem Modellergebnis neu aus. Das Bildmodell sucht selbst einen interessanten sichtbaren Punkt und beschreibt das Motiv. Anschließend formuliert das Sprachmodell den passenden Kommentar und wählt Stimmung und Vorhaben. Sitzt oder hängt Krümel an einem Fenster oder steht in seiner Nähe, betrachtet er abwechselnd dessen sichtbaren Inhalt genauer und den gesamten Desktop. Er kann sich einer Entdeckung nähern, neugierig hinschauen und gelegentlich eine Frage dazu stellen. Seine Kommentare beziehen sich auf die tatsächliche Tätigkeit: etwa Fehlersuche, Bilder oder Musik. Augen, Körperdrehung und ein gelegentlicher Blick über die Schulter machen sein Interesse sichtbar. Die Figur hat eigene Vorder-, Dreiviertel-, Seiten- und Rückenansichten.

Wenn „KI darf kleine eigene Vorhaben wählen“ aktiv ist, können daraus Näherkommen, Beobachten, Hinsetzen, ein kleiner Freudentanz oder der Rückzug ins Haus werden. Die vorhandene Kantenphysik führt die Bewegung aus. Viele Reaktionen bleiben stumm.

**KI eingeschaltet:** Jede neu geäußerte Unterhaltung wird vom lokalen Modell formuliert, auch Wünsche, Streicheln, Kitzeln, Versöhnung, Essen, Spielzeuge und Spielabschlüsse. Der Anlass wird als konkrete Tatsache übergeben. Schnelle gleichartige Interaktionen werden zusammengefasst, damit keine Warteschlange voller identischer Kommentare entsteht. Das Modell erhält klare Anweisungen für kurze natürliche Sprache; Ausgabe und gespeicherte Kleckssätze werden von Code-Markierungen, Regieanweisungen und Formatzeichen bereinigt. Ist das Modell vorübergehend nicht erreichbar, wartet die Sprache auf einen neuen Anlass; die Pflege funktioniert weiter. **KI ausgeschaltet:** Kurze geskriptete Kleckssprüche übernehmen diese Reaktionen. Menütexte und Spielregeln bleiben feste Oberflächentexte.

Du kannst einstellen:

- **Kommentarabstand:** 15–900 Sekunden; „Gemütlich“ entspricht ungefähr 90 Sekunden.
- **Bildschirm prüfen:** 8–120 Sekunden; standardmäßig 25 Sekunden. Ein neues freigegebenes Fenster wird nach einer kurzen Beruhigungsphase betrachtet.
- **Bilddetails & Tempo:** Flott, ausgewogen oder mehr Details.
- **Fokusmodus, eigene Vorhaben und Bildwahrnehmung:** Getrennt steuerbar.

Bei unverändertem Bild verwendet er den vorhandenen visuellen Kontext für neue kurze Gedanken, statt das Bild erneut durch das Modell zu schicken. Ein gezielt angeforderter Blick kann sofort kommentiert werden; automatische Kommentare halten den gewählten Abstand ein.

Vor jedem Modellwechsel werden die bisherigen Gewichte ausdrücklich entladen; zusätzlich erlaubt die Laufzeit nur ein geladenes Modell. Der vollständige Produktionstest lag bei maximal rund **2,39 GiB gemeldeter Ollama-Modellbelegung**, gegenüber **3,46 GiB** beim bisherigen 4B-Modell, etwa **31 % weniger**. Der getrennt gemessene macOS Physical Footprint der KI-Prozesse sank im Testszenario von etwa **5,52 auf 1,71 GiB**. Diese Messgrößen werden nicht addiert; sie beschreiben nicht den gesamten Speicherbedarf der App und variieren mit Nutzung und Betriebssystem. Kleinere Einmodell-Kandidaten wurden wegen schwächerer deutscher Sprache oder ungenauer Bildpunkte verworfen. Die Messmethode und Ergebnisse stehen im [Modellvergleich](docs/Kruemel-Modellvergleich.txt).

Die vollständige Bildreaktion benötigt wegen der Bildauswertung und der Modellwechsel weiterhin mehrere Sekunden. Kurze Textreaktionen mit warmem Sprachmodell lagen im direkten Vergleich ungefähr bei einer halben bis gut einer Sekunde. Die Oberfläche zeigt die zuletzt gemessene Bildreaktionszeit. Drehen, Laufen, Streicheln und die Einrichtung warten nicht auf die KI. Nach ungefähr **45 Sekunden** ohne Anfrage werden die Modellgewichte entladen; Fokusmodus, Auszeit, Schlaf im Bett und gesperrter Mac geben sie nach Abschluss einer laufenden Anfrage früher frei. „KI ausschalten“ beendet eine von der App gestartete Laufzeit sofort. Das Paket braucht wegen zweier mitgelieferter Modelle mehr Festplattenspeicher als eine Einmodell-Lösung.

## Gedächtnis und Charakter

Krümel kann kurze Erinnerungen dauerhaft behalten: gemeinsame Entdeckungen, kleine Fortschritte und Vorlieben, die du ihm erzählst. Zum Beispiel: **„Merke dir, ich mag Katzen und arbeite an einem Gartenprojekt.“** Er kann solche Informationen nach einem Neustart wieder aufgreifen. Wiederkehrende Entdeckungen lassen seine Interessen wachsen und können kleine Souvenirs im Haus hinterlassen.

Für Bildschirm-Erinnerungen speichert die App kurze neutrale Kategorien wie „Fehlersuche“ oder „Pflanzen & Natur“. Rohbilder und abgeschriebene Dokumente gehören nicht zu seinem Langzeitgedächtnis. Stimmung, Pflege, Entwicklungsstufe, Kleidung, Einrichtung, Rechnerzeit und Erinnerungen prägen die Anweisungen für seine Antworten. Das Modell wird dabei nicht neu trainiert.

Unter **Erlebnisse → Erinnerungen**, erreichbar auch über **Einstellungen & KI → Mit Krümel plaudern → Erinnerungen**, kannst du Notizen und Interessen anschauen sowie einzelne oder alle Notizen vergessen. Das Gedächtnis ist standardmäßig immer aktiv. Beim Vergessen wird auch der frühere Gesprächskontext für neue Modellaufrufe zurückgesetzt. Erlebnisbilder werden davon unabhängig im benachbarten Album gelöscht. Der sichtbare Chatverlauf lässt sich zusätzlich über „Verlauf leeren“ entfernen. „Vergiss alles“ im Chat löscht ausdrücklich Notizen und Album zusammen.

Das Modell bekommt bei einem Aufruf begrenzten Kontext. Es hat keinen durchgehend laufenden inneren Monolog und kann Bildinhalte falsch einordnen. Bei Unsicherheit bleibt Krümel zurückhaltend. Seine Vorhaben verändern nur sein eigenes Verhalten innerhalb der App.

## Stimmung und Zuneigung

Krümel zeigt unter anderem Neugier, Freude, Zuneigung, Traurigkeit, Ärger und Rückzug. Streicheln, Spielen, Trösten und Versöhnen beeinflussen diese Zustände. Nach ungefähr **einer aktiven Stunde ohne Streicheln** wird er traurig und bekommt große glänzende Augen. Gemeinsames Spielen hilft ebenfalls. Zeiten bei geschlossener App, im Ruhezustand und am gesperrten Mac werden nicht als Vernachlässigung gewertet.

Über „Kitzeln“ und „Frech pieksen“ kannst du ihn etwas ärgern. Wiederholtes absichtliches Ärgern lässt ihn die Augenbrauen senken und sich zurückziehen. Ein seltenes trotziges Missgeschick kann dann auf einer Fenster- oder Dock-Kante liegen bleiben. Ziehe es in den **kleinen Mülleimer neben seiner Hütte**. Das passiert nur nach wiederholtem aktuellem Ärgern, höchstens einmal gleichzeitig und mit mindestens **30 Minuten Abstand**; bloße Abwesenheit löst es nicht aus.

## Pflege, Spiel und Wachstum

Sättigung, Spiellaune und Energie ändern sich langsam. Kekse, Streicheln, Spielen und gemeinsame Zeit bringen Erfahrung. Im **Keks-Fänger** spielt ihr 25-Sekunden-Runden mit Maus oder Pfeiltasten: goldene Beute und Edelsteine bringen Zusatzpunkte, Uhren verlängern die Zeit, Herzen geben ein Leben und Magnete helfen beim Sammeln. Schoten und Bomben kosten Leben, Eis kostet Zeit.

Im neuen **Wolkenhüpfer** springt Krümel automatisch nach oben. Mit Maus oder Pfeiltasten steuerst du seitwärts über normale, bewegte, brüchige und federnde Plattformen. Sterne, Schilde und Uhren helfen; Geistern weichst du aus. Die Runde dauert höchstens 90 Sekunden plus begrenzten Zeitboni. Beide Spiele verwenden eigene Pixelgrafiken und speichern getrennte Rekorde und Erfahrung. Ein Tabwechsel oder das Verlassen des Fensters pausiert die Runde.

Krümel wächst mit seinen Leveln und verändert seine Gestalt:

| Form | Ab Level |
| --- | --- |
| Knirps | 1 |
| Streuner | 5 |
| Gefährte | 12 |
| Abenteurer | 18 |
| Entdecker | 24 |
| Hüter | 32 |

Damit gibt es insgesamt sechs Formen. Die beiden letzten Formen aus 0.8 sind entfernt. Bereits gesammelte Erfahrung und Level bleiben erhalten; höhere Level verwenden die Form Hüter. Neue Büschel, Ohren und Zeichnungen zeigen die Entwicklung. Spätere Formen lassen sich im Kleiderschrank anschauen, ohne Fortschritt zu überspringen. Farbe, Größe und Accessoires bleiben bei einer Entwicklung erhalten; das Größenwachstum bleibt begrenzt.

## Geräusche

Unter **Haus & Alltag** kannst du leise, eigens erzeugte Arcade-Geräusche für Interaktionen, Animationen und Spiele einschalten, ihre Lautstärke einstellen und sie probehören. Sie sind standardmäßig ausgeschaltet.

## Datenschutz und aktuelle Grenzen

Analysiert wird der sichtbare Bereich des Hauptbildschirms unterhalb der Menüleiste. Ausgeschlossene Apps werden vor der Modellauswertung aus der Aufnahme entfernt und ihre sichtbaren Flächen zusätzlich neutral abgedeckt. Krümels eigene Oberfläche wird ausgeblendet. Vollständig abgedeckte Ansichten werden ohne Bildmodell übersprungen. Auch ein automatischer genauerer Blick auf ein nahes Fenster stammt aus den sichtbaren Desktop-Pixeln und respektiert die Ausnahmen. Bilder werden im Arbeitsspeicher verarbeitet und nicht als Dateien gespeichert. Die Analyse verwendet verkleinerte Vorschaubilder. Passwortmanager und einige sensible Systemanwendungen sind zusätzlich ausgeschlossen.

Fensterpositionen und App-Namen werden lokal für die Laufwege gelesen; Fenstertitel werden nicht ausgelesen. Bei gesperrtem Bildschirm und im Ruhezustand gibt es keine Analyse. Automatische Bildaufrufe pausieren außerdem beim Schlafen, im Fokusmodus und während einer Auszeit.

Diese Fassung bewegt Krümel auf dem **Hauptbildschirm**. Einzelne Finder- und Dock-Icons sind keine eigenen Kletterobjekte; monitorübergreifende Wege und Vollbild-Spaces sind noch nicht ausgearbeitet. Liegt das Dock auf einem anderen Bildschirm, nutzt die Hütte den unteren Bildschirmrand. Diese Geometrie ist mit kontrollierten Mehrmonitor-Daten geprüft. Die genaue Dock-Auslese nach einer persönlichen Bedienungshilfen-Freigabe benötigt weiterhin einen Gerätetest mit dieser Freigabe; hier stand für die Entwicklung keine erteilte AX-Freigabe zur Verfügung.

## Entwickeln und prüfen

Voraussetzung: Apple-Silicon-Mac, macOS 14 oder neuer, Xcode Command Line Tools, Node.js 24 oder neuer und pnpm 11. Führe die Befehle im geklonten Repository aus. Die Abhängigkeiten sind im Lockfile festgeschrieben.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm start -- --home
```

Zum Spielen reicht der Startbefehl. Für die optionale lokale KI beendest du Krümel zuerst und führst einmal `pnpm setup:ai` aus. Das lädt die geprüfte Ollama-Laufzeit und die beiden Modelle. Anschließend kann `pnpm package:mac` das vollständige, lokal signierte `Kruemel-mac-arm64.zip` eine Ebene oberhalb des Repositorys ablegen.

`Starten.command` öffnet die Entwicklungsfassung mit der auf diesem Mac verfügbaren Node-Laufzeit. Entwicklungsdaten liegen relativ zur Repository-Wurzel unter `../../work/kruemel-data`; die fertige App nutzt ihren macOS-Anwendungsdatenordner. `KRUEMEL_DATA_DIR` erlaubt einen isolierten Testspielstand.

Die **216 gezielten automatischen Prüfungen** decken unter anderem Migration, Pflege, alle sechs Entwicklungen, Jetpack- und Fallschirmphysik, schwierige Dock-Landungen, Schwung mit echter Handverankerung, Mehrmonitor-Kanten, Kleidung, passende Kopfbedeckungen, Spielzeuge, alleinige Figurenpräsenz, Sprachbereinigung, KI-Warteschlangen und Modellwechsel, Raumleben, Möbelvarianten, Gedächtnis, Rechnerzeit und Aufnahmeabbrüche ab. Hinzu kommen Parcours, Geschichten, unabhängige Räume, Hasen-Tausch, begrenztes Humorlernen, Raum-Migration, Sitzpunkte, Bodenhaftung aller acht Animationsphasen, echte Essensdauer und Rückwurf-Physik. Neue Prüfungen betreffen belegte Bildschirmmeldungen, veraltete Fehlermutmaßungen, Textänderungen im Bildcache, Zubehör am Körper und den tatsächlichen Swift-Beatdetektor mit synthetischen Audiodaten bei 90, 120 und 150 BPM einschließlich Schwankungen und Zwischenschlag. Weitere Prüfungen sichern Tanzplätze, neue Gerätetrajektorien, Ruhegutschriften und rasches erneutes Aufwachen ab.

Die echte Electron-Oberfläche wird zusätzlich mit kontrollierten Fenstergeometrien und ausschließlich eigenen Testfenstern durchlaufen. Für 0.12 wurden native Aufnahme einschließlich Farben und Ausrichtung, Textprüfung, App-Ausnahmen, Abdeckungen und die tatsächlichen lokalen Modelle erneut geprüft. Ein vollständiger App-Durchlauf in 0.12 erfasst Dokument, echte Fehlermeldung und deren Verschwinden. Reales Systemaudio aus einem eigenen Metronomfenster prüft Tempowechsel, Sonnenbrille, Taktbindung, Pflege- und Spielprioritäten, Haus und Neustart. Für 0.13 kamen feste Tanzplätze, sichere Musikfenster, die drei neuen Geräte, Zeitgutschriften sowie Idle-/Sperr-/Aufwachabläufe einschließlich fortsetzbarer Spielrunde hinzu. Die native Aufnahme und der reale Systemton wurden erneut geprüft. Dafür wurden weder private Fenster noch Musik aus einem persönlichen Streamingkonto aufgenommen. Die Details und Grenzen stehen im [Prüfprotokoll](docs/Kruemel-0.15-Pruefprotokoll.txt).

Die Quellbereiche sind `src/core` für Spielregeln, Gedächtnis und Physik, `src/services` für macOS und KI, `src/shared` für Typen und originale Pixelgrafik, `src/renderer` für die Oberfläche sowie `native/KruemelBridge.swift` für macOS-Fensterdaten und ScreenCaptureKit. Build- und Paketwerkzeuge liegen in `scripts`, gezielte Prüfungen in `tests`. Lizenzen stehen unter `assets/licenses` und in den Laufzeitverzeichnissen.
