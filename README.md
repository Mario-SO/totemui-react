# TOTEMui for React

[![npm version](https://img.shields.io/npm/v/totemui-react?style=flat-square&labelColor=101015&color=3ee0a8)](https://www.npmjs.com/package/totemui-react)
[![React 19](https://img.shields.io/badge/React-19-7aa8ff?style=flat-square&labelColor=101015)](https://react.dev/)
[![TypeScript declarations included](https://img.shields.io/badge/TypeScript-included-7aa8ff?style=flat-square&labelColor=101015)](https://github.com/Mario-SO/totemui-react/blob/main/src/lib/index.ts)
[![MIT license](https://img.shields.io/badge/License-MIT-ecebe6?style=flat-square&labelColor=101015)](https://github.com/Mario-SO/totemui-react/blob/main/LICENSE)
[![Original project by Iltimas Doha](https://img.shields.io/badge/Original-TOTEMui-f08ccc?style=flat-square&labelColor=101015)](https://github.com/iltimasd/totemui)

Build a mixing desk, track a flight, or give one very important number its own little console. **13 Signals** take input. **31 Readouts** show what changed.

**[TOTEMui](https://github.com/iltimasd/totemui) is the work of Iltimas Doha**, who created the concept, design and components for Svelte 5. This is an unofficial community port for React 19.

![The React demo in motion with a sweeping radar, a running sequence, four mixer channels and an XY trail](https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/hero.gif)

[Quickstart](#quickstart) · [Components](#components) · [React examples](#consoles) · [Original Svelte demo](https://totem.iltim.as) · [Figma library](https://www.figma.com/design/tuosG9NRmJjFBGFJ4oTAMQ)

## Quickstart

Install in a project with React 19 and React DOM 19.

```sh
npm install totemui-react
```

Import the theme once at your app’s entry point. It includes the component styles, design tokens and Departure Mono.

```tsx
import 'totemui-react/theme.css'
```

Give a Fader and a Meter the same number. Drag the diamond or focus it and use the arrow keys.

```tsx
import { useState } from 'react'
import { Fader, Meter } from 'totemui-react'

export function Channel() {
  const [gain, setGain] = useState(70)

  return (
    <div style={{ background: 'var(--tt-ink)', padding: 16 }}>
      <Fader
        label="GAIN"
        value={gain}
        onValueChange={setGain}
        om={{ label: true, value: true, scale: true }}
      />
      <Meter value={gain} />
    </div>
  )
}
```

The Fader is a **Signal**. It sends each edit to `setGain`. The Meter is a **Readout**. It draws whatever value you give it. Feed that same state to a dozen meters if you like.

### Who owns the value?

- **Controlled** — Pass `value` and `onValueChange` together. Your state decides where the Fader lands.
- **Uncontrolled** — Pass `<Fader label="GAIN" value={70} />`. The Fader keeps its own edits and follows `value` when that prop changes.
- **On commit** — Use `onCommit={(value, edit) => …}` for work that should happen once when a gesture ends with a changed value. The Fader reports `edit.source` as `'pointer'` or `'keyboard'`.

## Optionally Maximal

<img align="right" width="196" src="https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/fader.gif" alt="The same gain Fader being dragged in minimal, standard and maximal modes">

Start with a bare rail. Add a scale for precision. Add history when you care how you got here. That’s **Optionally Maximal** (`om`).

A Fader always needs a `label` for its accessible name. `om.label` decides whether you see it. Use `true` when the parent supplies everything a part needs, or pass props to configure the Readout inside it.

The scale, value and history are also available on their own as `Scale`, `Value` and `Sparkline`.

<br clear="right">

```tsx
import { Fader } from 'totemui-react'

export function Trim() {
  return (
    <Fader
      label="TRIM"
      value={64}
      om={{
        label: true,
        value: { om: { unit: '%' } },
        scale: true,
      }}
    />
  )
}
```

### Custom regions

Use `above`, `below`, `leading` or `trailing` to place your own content around an instrument. Each render function receives a live, typed reading. You can also replace a part directly, as with `om.value` here.

```tsx
import { Fader, Label } from 'totemui-react'

export function Send() {
  return (
    <Fader
      label="SEND"
      value={50}
      om={{ label: true, value: ({ value }) => <Label text={value + '%'} /> }}
      below={({ active, value }) =>
        value === 0 ? <Label text="MUTED" tone="red" /> :
        active ? <Label text="ADJUSTING" tone="green" /> : null
      }
    />
  )
}
```

### Two axes, one point

<p align="center">
  <img width="220" src="https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/pad.gif" alt="A drag traces a figure eight on an XYPad with a fading MovementTrail">
  <img width="220" src="https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/scope.gif" alt="A Scope sweeps clockwise past four colored blips">
</p>

An `XYPad` gives you a point. Keep recent points for a movement trail, or send the latest one straight to a `Scope`.

```tsx
import { useState } from 'react'
import { Scope, XYPad, type Point } from 'totemui-react'

export function Tracker() {
  const [points, setPoints] = useState<Point[]>([{ x: 0, y: 0 }])
  const point = points[points.length - 1]!

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <XYPad
        label="Position"
        value={point}
        onValueChange={next => setPoints(prev => [...prev.slice(-23), next])}
        om={{ trail: { points, path: 'fading' } }}
      />
      <Scope blips={[{ id: 'target', point, kind: 'diamond' }]} />
    </div>
  )
}
```

### Clock and parallax

<p align="center">
  <img width="624" src="https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/parallax.gif" alt="A channel strip shifts in whole pixels against its grid as the pointer moves">
</p>

Share a clock across an instrument. `createClock()` defaults to 15 fps for motion and ticks its `readout` channel four times a second. `useClockFps(clock)` follows changes to `clock.fps`.

`ParallaxContext` moves layers in whole pixels and respects reduced motion. Give each layer a depth `d` and mark layers containing controls or accessible content `interactive`. Decorative layers are hidden from assistive technology.

```tsx
import { useState } from 'react'
import { createClock, Fader, Layer, ParallaxContext } from 'totemui-react'

export function FloatingChannel() {
  const [clock] = useState(() => createClock(15))

  return (
    <ParallaxContext clock={clock} travel={4}>
      <Layer d={1} interactive>
        <Fader label="GAIN" value={70} om={{ label: true, scale: true }} />
      </Layer>
    </ParallaxContext>
  )
}
```

## Components

### Signals · 13

| Signal | Input |
| --- | --- |
| `Button` | Fire an action |
| `Switch` | Toggle a setting |
| `Fader` | Slide along a horizontal or vertical rail |
| `Encoder` | Turn a rotary control |
| `Stepper` | Increment or decrement a number |
| `XYPad` | Move a point on two axes |
| `TriggerPad` | Capture a hit and release |
| `Selector` | Pick one option from a set |
| `OptionRow` | Toggle a row’s selection |
| `TextInput` | Edit a line of text |
| `Scrubber` | Seek along a timeline |
| `RangeSelector` | Set the start and end of an interval |
| `Transport` | Issue playback commands |

### Readouts · 31

| Readout | Output |
| --- | --- |
| `Label` | Short caption |
| `Value` | Number or text with optional units |
| `Meter` | Level along a rail |
| `Scale` | Tick marks and graduations |
| `Delta` | Change from a baseline |
| `Sparkline` | Recent samples in a compact plot |
| `Counter` | Current count against a total |
| `StateLamp` | Status light |
| `Live` | Live, held or idle indicator |
| `Time` | UTC clock or formatted duration |
| `TimeAxis` | Timeline graduations |
| `Playhead` | Current position marker |
| `EventLanes` | Events arranged by track |
| `Grid` | Cartesian or polar reference grid |
| `MovementTrail` | Path through recent points |
| `Scope` | Radar sweep and targets |
| `Blip` | Single target symbol |
| `DataTag` | Target name and reading |
| `FrequencyTag` | Frequency and tuning state |
| `Marker` | Geometric accent or pointer |
| `Binding` | Assigned input shortcut |
| `FaceKeys` | Color-coded key legend |
| `Controls` | Palette, motion and variant settings |
| `WheelSlot` | One labeled position on a wheel |
| `IdeaWheel` | Radial arrangement of choices |
| `Chip` | Compact label and value |
| `Status` | Group of status chips |
| `Header` | Instrument title |
| `Panel` | Titled frame for child content |
| `Callout` | Multiline annotation |
| `ChatOutput` | Message display |

## Consoles

These recordings come from the React demo. Run `npm run dev` and scroll down the landing page to play with all three.

**01 / RF intercept** — Tune the receiver and watch the spectrum, bearing and signal level together.

![An RF receiver with a changing spectrum, rotating bearing line and signal meters](https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/intercept.gif)

**02 / Sector traffic** — Select a flight and drag the sector cursor to give it a vector.

![A selected aircraft follows the vector from its track to the moving sector cursor](https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/traffic.gif)

**03 / Sequencer** — Edit the pattern while the playhead makes its rounds.

![A five-track pattern playing with a moving playhead, meters and an orbit display](https://raw.githubusercontent.com/Mario-SO/totemui-react/main/docs/media/sequencer.gif)

## Coming from Svelte

| TOTEMui for Svelte 5 | React 19 |
| --- | --- |
| `@totemui/svelte/theme.css` | `totemui-react/theme.css` |
| `bind:value={gain}` | `value={gain} onValueChange={setGain}` |
| `bind:checked={on}` | `checked={on} onCheckedChange={setOn}` |
| `bind:selected={picked}` | `selected={picked} onSelectedChange={setPicked}` |
| `oncommit={save}` | `onCommit={save}` |
| `class` and inline style text | `className` and a `style` object |
| Region snippet | Render function returning `ReactNode` |
| Children snippet | `children` as `ReactNode` |
| `getParallax()` | `useParallax()` |
| `clock.fps` in markup | `useClockFps(clock)` in render |

### SSR and Next.js

The built JavaScript modules carry the `'use client'` directive. In the Next.js App Router, put state, event handlers and region functions in a Client Component. Import the theme once in your root layout. Keep props crossing from the server serializable.

### How the 1:1 port is checked

The [parity suite](https://github.com/Mario-SO/totemui-react/blob/main/tests/parity.mjs) opens both implementations in Chromium, controls time and randomness, and compares DOM trees and screenshot pixels. It covers routes, catalog variants, option toggles, motion and scripted interactions. The comparison accounts for framework-specific copy and links, code examples and the port’s credit line.

## Development

Use Node.js 20.19 or later. Run each command from the repository root.

```sh
npm ci
npx playwright install chromium
npm run dev         # Demo and catalog at http://localhost:8824
npm run check       # TypeScript
npm run build       # Package and declarations in dist/
npm run build:demo  # Static demo in build/
npm test            # Build, browser tests and packed-package consumer
```

For parity checks, install dependencies in a separate checkout of the [original repository](https://github.com/iltimasd/totemui), then point to its root.

```sh
TOTEMUI_UPSTREAM=/path/to/totemui npm run parity
```

## Credits and license

**Iltimas Doha** created the [original TOTEMui](https://github.com/iltimasd/totemui), including the design, components and Optionally Maximal concept. Explore the [Svelte catalog](https://totem.iltim.as/#catalog) and [Figma library](https://www.figma.com/design/tuosG9NRmJjFBGFJ4oTAMQ).

[Mario-SO](https://github.com/Mario-SO) maintains this unofficial React port independently. The code is [MIT licensed](https://github.com/Mario-SO/totemui-react/blob/main/LICENSE).

The theme uses Departure Mono by Helena Zhang. The repository also includes DotGothic16 by the DotGothic16 Project Authors and IBM Plex Mono by IBM. All three fonts use the [SIL Open Font License 1.1](https://github.com/Mario-SO/totemui-react/tree/main/public/licenses).
