---
name: Calm utility
source: spec 0002 (docs/specs/0002-app-shell-safety-notices.md)
tokens: src/theme/tokens.ts
---

# garicheck design: Calm utility

## Character

Calm, plain, and trustworthy. garicheck talks to everyday Ugandan drivers, often outside in strong sunlight, about something that can feel worrying (a warning light). The look stays quiet so the message is the loudest thing on screen: soft neutral backgrounds, white cards, one confident blue for the action, and colored cards only where safety or urgency needs them. No decoration for its own sake.

## Build mandate

- One clear primary action per screen, in the filled accent button (Scan is 56 dp tall, others 48 dp).
- Safety comes first and never hides. The parked notice sits above the Scan button; the coverage, read only, and "not a diagnosis" notices follow it. No dismiss, no stored flag.
- Simulated data is always labelled: `SimulatedBadge` sits in the header (`headerRight`) of every route. A new route outside `(tabs)` must set it too.
- Plain words. All notice wording lives in `src/content/notices.ts`, never inline in a screen.
- Every value the car does not report reads "not available on this car", never blank or zero.
- Light and dark both work, following the phone setting. Body text is at least 4.5:1 against its background.

## Tokens

Values live only in [`src/theme/tokens.ts`](src/theme/tokens.ts). Read them with `useTheme()` from `@/theme`. Never write a color literal in `src/app/` or `src/components/`.

- Surfaces: `background` (screen), `surface` (cards, header, tab bar), `border`.
- Text: `text` (body), `muted` (secondary).
- Action: `accent` (button fill), `onAccent` (its label), `accentText` (links, selected radio, active tab).
- Status pairs, foreground on its `Bg`: `danger` (Stop now, errors), `warning` (Check soon, parked notice), `info` (Keep an eye on it, info notices), `ok` (looks normal).
- Badge: `simText`, `simBg`, `simBorder`.
- Spacing `space` 4, 8, 12, 16, 24. Radius `radius.card` 10, `radius.pill` 999. System font; body 15 to 16, secondary 13, screen title 22 bold, Scan label 17 semibold.

## Component rules

- `Notice` (`src/components/Notice.tsx`): a tinted card with a 4 dp left stripe and a leading icon in the tone color. `warning` for the parked notice, `info` for the rest. Title optional, body always in `text`.
- `NotDiagnosisNote`: drop it under every results view (features 5 to 8).
- `Button`: filled accent, `size="large"` for the screen's main action, optional leading icon.
- `ComingLater`: placeholder card for tabs whose feature ships later.
- Icons: always use `Icon` (`src/components/Icon.tsx`), never `SymbolView` directly. It takes `name={{ ios, android }}` (SF Symbol / Material name), hides the icon from screen readers, and scales its box with the system font size so the Android glyph never clips.
- Screens scroll (`ScrollView`) so nothing clips at the largest font size. Touch targets are at least 48 dp.
