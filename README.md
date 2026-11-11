# Krümel

Ein kleiner, frecher Pixel-Klecks für den Mac-Desktop. Persönlicher Prototyp, Version 0.1.0.

## Einfach starten

Im übergeordneten Ordner liegt **Kruemel-mac-arm64.zip**. Das Archiv per Doppelklick entpacken und **Kruemel.app** öffnen. Du kannst die App auch in deinen Programme-Ordner ziehen. Node.js und ein Terminal sind für diese App nicht nötig. Die App wird lokal ad hoc signiert; eine öffentliche Veröffentlichung und Apple-Notarisierung sind noch nicht Teil dieses Prototyps.

Beim ersten Start öffnet sich Krümels Zuhause. Zusätzlich erscheint Krümel am unteren Rand des Hauptbildschirms, oberhalb des reservierten Dock-Bereichs. Wenn du das Zuhause-Fenster schließt, bleibt Krümel auf dem Desktop. Sein Symbol in der macOS-Menüleiste öffnet die Steuerung erneut. Über dieses Menü oder „Beenden“ lässt sich die App vollständig schließen.

## Bedienung

- **Streicheln:** Den Mauszeiger sanft über die Figur bewegen.
- **Umsetzen:** Die Figur mit gedrückter linker Maustaste ziehen. Nach dem Loslassen fällt sie wieder auf ihren Boden.
- **Anstupsen:** Einmal anklicken; Krümel hüpft kurz.
- **Zuhause:** Doppelklick auf die Figur oder Menüleistensymbol.
- **Versorgen:** Rechtsklick auf die Figur oder die Aktionen im Zuhause-Fenster.
- **Fokusmodus:** Krümel bleibt ruhig an seinem Platz. Direkte Interaktionen funktionieren weiterhin.
- **Auszeit:** Die Desktop-Figur wird ausgeblendet und Bedürfnisse pausieren.
- **Zu mir rufen:** Holt Krümel zurück an seinen Startplatz auf dem Hauptbildschirm.

Sättigung, Spiellaune und Energie verändern sich langsam. Schlaf füllt Energie auf. Der Spielstand wird lokal gespeichert. Die Zeit bei geschlossener App erzeugt keine Pflegeschulden.

## Enthalten

- Originale 32 × 32 Pixelgrafik mit fester Palette und harten Pixelkanten.
- Laufen, Blinzeln, Hüpfen, Essen, Schlafen, Streicheln und Ziehen.
- Transparente Desktop-Ebene mit begrenzter interaktiver Fläche um die Figur.
- Menüleistenmenü, Zuhause-Fenster, drei Bedürfnisse und lokaler Spielstand.
- Grundlegende Behandlung von Ruhezustand und Änderungen des Hauptbildschirms.

**Noch offen:** Klettern an fremden Fenstern, einzelne Dock-/Finder-Icons, monitorübergreifende Wege, Minispiele, langfristige Entwicklung und lokale Bildwahrnehmung. Diese Version erstellt keine Screenshots, liest keine Fenstertitel und nutzt kein KI-Modell.

## Projektstruktur

```text
src/main.ts            Electron-Fenster, Menüleiste, Eingaben, Spielstand
src/preload.ts         Kleine, isolierte Schnittstelle zur Oberfläche
src/core/state.ts      Bedürfnisse, Pflege und Wiederherstellung
src/shared/pixels.ts   Originale Pixelgrafik und Animationsvarianten
src/shared/geometry.ts Prüfung der interaktiven Desktop-Fläche
src/renderer/pet.ts    Bewegung und Interaktionen auf dem Desktop
src/renderer/home.ts   Zuhause und Pflegeaktionen
scripts/               Build, Pixel-Assets und macOS-App-Paket
tests/                 Spielstand, Bedürfnisse und Eingabegrenzen
```

## Entwickeln

Voraussetzung: Node.js 24 oder neuer und pnpm. Abhängigkeiten sind exakt versioniert; die Lockdatei gehört zum Projekt.

```sh
pnpm install
pnpm exec install-electron
pnpm check
pnpm test
pnpm start
pnpm package:mac
```

Alternativ öffnet `Starten.command` diese Entwicklungsfassung mit der auf diesem Mac vorhandenen Codex-Node-Laufzeit. Die normale App braucht diese Laufzeit nicht.

Der macOS-Build erzeugt das ZIP-Archiv im übergeordneten Ordner. Das Archiv verhindert, dass Finder-Metadaten aus einem synchronisierten Dokumente-Ordner die lokale Signatur beim Verpacken beeinflussen.

Entwicklungsdaten liegen im Arbeitsordner `work/kruemel-data`, außerhalb der Quellen. Die gepackte App nutzt ihren eigenen macOS-Anwendungsdatenordner. Mit `KRUEMEL_DATA_DIR` kann für Tests ein isolierter Datenordner angegeben werden.

## Nächster Entwicklungsschritt

Ein kleiner Swift-Helfer soll nach ausdrücklicher Aktivierung die Position des Vordergrundfensters liefern. Daraus entsteht eine erste begehbare Fensterkante. Zuerst werden Berechtigungen, Fensterbewegung, Minimieren und Schließen geprüft. Die Bildwahrnehmung folgt danach als separates, abschaltbares Modul.
