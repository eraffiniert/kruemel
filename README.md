<p align="center">
  <img src="docs/readme/hero.png" width="100%" alt="Krümel in pixel lettering with a jetpacking Krümel, Möhrchen the rabbit, and a tiny cabin at dusk">
</p>

<h1 align="center">Your desktop has a new roommate.</h1>

<p align="center">Meet <strong>Krümel</strong>, a mischievous pixel pet for macOS. He hops across your windows, fetches toys, and curls up in his cottage by the Dock.</p>

<p align="center"><a href="#run-locally"><strong>Run Krümel locally ↓</strong></a></p>

> **In active development.** The app is currently in German. An English version is planned.

## A day with Krümel

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/desktop.gif" alt="Pixel animation of Krümel using a jetpack to reach a window and parachuting back to the Dock" width="100%"><br>
      <strong>Window hopping</strong><br>
      Toss a toy onto a window and see how he gets it back.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/home.webp" alt="In-game scenes of Krümel reading in his cottage and sitting in his garden in the rain" width="100%"><br>
      <strong>Home with Möhrchen</strong><br>
      Decorate his rooms and watch him make tea, paint, and look after his rabbit.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/arcade.webp" alt="Gameplay from the cloud jumper and flight school minigames" width="100%"><br>
      <strong>A little arcade</strong><br>
      Catch cookies, hop through the clouds, or pilot a tiny propeller plane.
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/journal.webp" alt="Three illustrated in-game postcards of painting, rabbit care, and a record night" width="100%"><br>
      <strong>Memories in pixels</strong><br>
      Shared moments become illustrated postcards. Optional local AI lets him comment on what he sees on your screen.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/wardrobe.webp" width="100%" alt="Six Krümel looks with a leaf, cowboy hat, frog hat, beret, wizard hat, and headphones"><br>
  <em>Pick a hat, outfit, and color. Krümel and his cottage evolve as he levels up.</em>
</p>

## Run locally

Apple Silicon Mac · macOS 14+ · Node.js 24+ · pnpm 11 · Xcode Command Line Tools

From the cloned repository:

```sh
pnpm install --frozen-lockfile
pnpm start -- --home
```

[Setup and controls (German)](docs/guide-de.md) · [Testing](docs/Kruemel-0.15-Pruefprotokoll.txt) · [Performance](docs/Kruemel-0.15-Ressourcen.txt)

## Development & versions

**Current version · `0.15.0`**

Six daily routines, a redesigned room editor, and new bath and shower animations.

Krümel is in the `0.x` development series. Larger feature updates change the middle number, as in `0.14.3` → `0.15.0`. Fixes and smaller improvements change the last number, as in `0.14.2` → `0.14.3`.

[Follow development on `main`](https://github.com/eraffiniert/kruemel/commits/main/) · [Version history (German)](docs/guide-de.md)
