# Changelog

All notable changes to totemui-react are recorded here. Versions follow [Semantic Versioning](https://semver.org); while the package is at 0.x, a minor bump may include breaking changes.

## Unreleased

The Svelte version was the starting point. From here the React package goes its own way.

### Added

- `StepGrid`, `WheelSelector` and `Dropdown` Signals.
- `Spectrum`, `Log` and `Table` Readouts.
- `Tabs`, `Tree`, `Envelope`, `CommandMenu` and `Piano` Signals.
- `Chart`, `Waveform`, `Heatmap`, `Alert` and `Dialog` Readouts.
- `Globe` Readout: a pixel globe or flat map with blips, great-circle routes, countries to pick and a dial to turn through them. `countries` lists the ISO codes it knows.
- Templates on the demo site: a service monitor, a synth, an agent console and launch control, with source to copy.
- `useBindings` for keyboard shortcuts.
- Shift for fine drags on `Fader`, `Encoder` and `XYPad`. Double-click or Delete returns to `defaultValue`.
- `curve="log"` on `Fader`, `Encoder` and `Scale`, and opt-in `wheel` on `Fader` and `Encoder`.
- `length` on `Fader`, `Meter`, `Scale`, `Scrubber`, `RangeSelector`, `TimeAxis` and `EventLanes`; `size` on `Grid`, `MovementTrail`, `XYPad` and `Scope`; `width` and `height` on `Sparkline`.
- `name` and `form` on `Switch`, `Encoder`, `Selector`, `Stepper` and `WheelSelector`, with support for form reset.
- `Scope` can select blips, draw an `overlay`, configure its grid and turn its sweep `'off'`.

### Changed

- All artwork is drawn from the `--tt-*` tokens, so a custom theme reaches every part.
- `IdeaWheel` spaces any number of items evenly.
- Class names inside components start with `tt--`, so an app's own `.row` or `.hidden` cannot restyle them. Target `data-totem` and `data-part` from your CSS.
- `Edit['source']` can be `'wheel'`.

## 0.1.0

First public release: a React port of [@totemui/svelte](https://github.com/iltimasd/totemui) 0.1.0.

- 13 Signals: Button, Switch, Fader, Encoder, XYPad, TextInput, Selector, TriggerPad, Stepper, OptionRow, Scrubber, RangeSelector and Transport.
- 31 Readouts, including Meter, Scope, IdeaWheel, EventLanes, ChatOutput, Sparkline and Header.
- Optionally Maximal (`om`) detail on every component.
- `createClock` for shared 15 fps motion, plus `ParallaxContext` and `Layer` helpers.
- `totemui-react/theme.css` with design tokens, component styles and the Departure Mono font (SIL OFL 1.1).
- Requires React 19.
