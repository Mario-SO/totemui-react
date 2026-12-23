# TOTEMui

TOTEMui is a UI instrumentation component library for React 19, inspired by air traffic control displays, oscilloscopes and the faders and meters on a mixing console.

TOTEMui is also designed for input from a MIDI controller and the DualSense.

## Optionally Maximal

TOTEMui supports a wide range of ways to display information; it is an opt-in system we call Optionally Maximal (OM). Every OM component lets the UI decide what level of detail a piece of information should have. Besides, who doesn't love a retro-style HUD that's crammed with bits? :)

## Signals and Readouts

TOTEMui splits the library into two high-level categories: Signals (SIG) and Readouts (RO). SIGs are inputs and ROs are outputs. Both SIGs and ROs are OM, which adds UI to a component in the form of other ROs. The additional ROs used with OM are called OMRO (Optionally Maximal Readouts). Each OMRO also exists in the library as a standalone UI element and can be used separately from its parent SIG or RO.

Motion steps at 15 fps, with optional ParallaxContext and Layer wrappers that shift parts by whole pixels.

## Quickstart

Install the package. It needs React 19 or later as a peer dependency.

```sh
npm i totemui-react
```

Import the theme once, at your app's entry. It brings the design tokens and the Departure Mono font.

```js
import 'totemui-react/theme.css'
```

Then import components by name and connect them to your state.

```tsx
import { useState } from 'react'
import { Fader, Meter } from 'totemui-react'

export default function Gain() {
  const [gain, setGain] = useState(70)

  return (
    <>
      <Fader label="GAIN" value={gain} onValueChange={setGain} om={{ label: true, value: true, scale: true }} />
      <Meter value={gain} />
    </>
  )
}
```

## License

The code is MIT licensed. Departure Mono is by Helena Zhang and is licensed under the SIL Open Font License 1.1, included next to the font. DualSense is a trademark of Sony Interactive Entertainment.
