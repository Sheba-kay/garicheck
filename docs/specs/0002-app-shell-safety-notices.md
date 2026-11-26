# 0002. Tabbed app shell with a shared theme and always visible safety notices

**Date**: 2026-11-26
**Status**: Accepted

## Summary

This spec sets how the app looks and how you move around it. The app opens to a Home tab that shows the safety notices and a big Scan button, with History and Reminders tabs that say "coming later" for now. One shared set of light and dark colors (tokens) replaces the colors each screen hard codes today. The "Simulated adapter" badge sits in the top right of every screen. Until feature 4 lands, Scan opens the existing adapter check screen.

## Context

The app has no shell yet: one temporary adapter check screen at `/` (from spec 0001) and two components. Each hard codes its own light and dark colors, and they already disagree (the dark accent is `#2563EB` in one file and `#93C5FD` in another). `SimulatedBadge` has no dark variant. There is no `design.md`, so every Release 1 screen (features 4 to 8) would invent its own look.

The proposal and the scope's ground rules require four messages: a parked only warning, engine and emissions only coverage, read only (never clears codes), and "information, not a diagnosis". Simulated data must always be labelled. The users are everyday Ugandan drivers, often outdoors, so text must be plain and readable in sunlight.

The demo is tonight on a Pixel 8 emulator in Expo Go, so anything that needs a development build is out. Features 4 to 8 build on whatever this sets, so a weak shell now means rework later.

## Requirements

**User stories**:
- As a driver, I want to open the app and see one clear Scan button, so I know what to do.
- As a driver, I want to be told to park first, and what the app can and can't see, so I scan safely and don't over trust the result.
- As anyone watching the demo, I want to always see when the data is simulated, so I never mistake it for a real car.

**Acceptance criteria**:
- **AC-1**: The app opens to the Home tab. From top to bottom it shows the app name with its tagline, the parked notice, the Scan button, then the coverage, read only, and "not a diagnosis" notices. At the default font size on a Pixel 8, the Scan button is visible without scrolling.
- **AC-2**: A bottom tab bar shows Home, History, and Reminders, each with an icon and a label. History and Reminders each show their "coming in a later release" text (see Copy).
- **AC-3**: Tapping Scan opens `/scan` as a full screen above the tabs (no tab bar), with a back arrow that returns to Home. `/scan` holds the adapter check (Connect or Disconnect, Read all, Starting check, and the rows), the `ScenarioPicker`, and, right above Connect, the one line parked reminder and the coverage notice (the proposal requires the scan screen to state the coverage).
- **AC-4**: While `useObd().isSimulated` is true, the "Simulated adapter" badge shows on the right side of the header on every screen (Home, History, Reminders, Scan). When it is false, the badge is absent.
- **AC-5**: The notice text matches the Copy table exactly.
- **AC-6**: A shared `NotDiagnosisNote` component shows the "not a diagnosis" text. It is used on Home and below the results on `/scan`, and is exported so the features 5 to 8 results screens can drop it in.
- **AC-7**: All colors come from one shared token module with a light and a dark set. Which set applies follows the phone's setting. No screen or component in `src/app/` or `src/components/` hard codes a color, and this includes `SimulatedBadge` and `ScenarioPicker`. Body text meets a contrast ratio of at least 4.5:1 on its background in both sets.
- **AC-8**: A `design.md` at the repo root records the character, the build mandate, and component rules for the Calm utility direction, and points to the token module for values.
- **AC-9**: Every button and tab has at least a 48 dp touch target and an accessibility role and label. At the largest system font size, no notice text is clipped; Home scrolls instead.

## Options considered

### Option 1: Single stack, notices on Home
Home → Scan → Results with a back arrow, and no tab bar until Release 3.

**Pros**: fewest files; there are no empty tabs.
**Cons**: History and Reminders need a navigation rework in Release 3, and the app feels thinner in the demo.

### Option 2: Bottom tabs (JavaScript `Tabs`), Scan pushed above them
The root `Stack` holds a `(tabs)` group (Home, History, Reminders) and a `scan` route. Header comes from the navigator, so the badge goes in `headerRight`.

**Pros**: Release 3 features slot into tabs that already exist; one header option puts the badge on every screen; works in Expo Go; looks the same on Android and iOS.
**Cons**: two tabs are placeholders tonight; the JavaScript tab bar is not the platform's native Material bar.

### Option 3: Native tabs (`NativeTabs` from `expo-router/native-tabs`)
The real platform bottom bar, with Material icons via `md`.

**Pros**: native look and feel, and it's included in Expo Go.
**Cons**: no header of its own, so each tab needs a nested `Stack` just to show the badge; more files and more layout edge cases for a same night demo.

## Decision

**Chosen option**: Option 2: Bottom tabs (JavaScript `Tabs`), Scan pushed above them.

The app uses a root `Stack` around a `(tabs)` group (Home, History, Reminders) and a full screen `scan` route. A shared Calm utility theme drives every color, and the safety notices are always visible on Home.

## Rationale

You chose tabs now so Release 3 doesn't rework navigation. Given that, JavaScript `Tabs` beats native tabs because the simulated badge rule (every screen, never missed) is one `headerRight` option instead of a nested stack per tab, and tonight's deadline punishes extra layout surface. Notices are always visible rather than a confirm step: nothing has to be stored on the phone (no storage decision exists yet), and they can't be skipped by accident. Scan opens the existing adapter check so the demo works end to end tonight, and feature 4 replaces that screen behind the same `/scan` URL. Calm utility matches what the screens already lean toward and stays readable outdoors.

## Feature design

**Data model sketch**: none. Nothing is persisted. The theme follows the system setting and is read live, and the notices are constants.

**State transitions**: none new. Connection status stays owned by `useObd()` (spec 0001).

**Interface surface** (routes and shared modules, no network API):

| Item | Kind | Key inputs | Key outputs | Notes |
|---|---|---|---|---|
| `src/app/_layout.tsx` | root `Stack` inside `ObdProvider` | none | `(tabs)` with `headerShown: false`; `scan` with title "Scan" and `headerRight: SimulatedBadge` | Also sets `StatusBar style="auto"` and the themed header and background colors |
| `src/app/(tabs)/_layout.tsx` | `Tabs` from `expo-router` | none | three tabs, `headerRight: SimulatedBadge`, themed tab bar | Icons via `SymbolView` from `expo-symbols` (Android Material name and iOS SF name) |
| `src/app/(tabs)/index.tsx` | Home screen | none | the AC-1 layout; Scan calls `router.push('/scan')` | `ScrollView` |
| `src/app/(tabs)/history.tsx`, `reminders.tsx` | placeholder screens | none | Copy table text | Replaced by features 10 and 11 |
| `src/app/scan.tsx` | the current `src/app/index.tsx` check screen, moved | none | AC-3 contents | Remove its in content `SimulatedBadge` (now in the header). Title "Scan". Feature 4 replaces it |
| `src/theme/tokens.ts` | token module | none | `light` and `dark` token objects (table below) | Values live only here |
| `src/theme/useTheme.ts` | hook | `useColorScheme()` | the active token set | Tokens for `dark` when the scheme is `dark`, else `light` |
| `src/content/notices.ts` | copy constants | none | Copy table strings | One place for wording |
| `src/components/Notice.tsx` | component | `tone: 'warning' \| 'info'`, `title`, `body` | a themed card with `accessibilityRole="text"` | Used for the four notices |
| `src/components/NotDiagnosisNote.tsx` | component | none | the "not a diagnosis" notice | Reused by features 5 to 8 |
| `src/components/SimulatedBadge.tsx` | existing, restyled | `useObd().isSimulated` | a compact badge sized for the header, themed | Behavior unchanged |

**Copy** (exact text):

| Key | Text |
|---|---|
| App name | garicheck |
| Tagline | See what your car is reporting, in plain words. |
| Parked (title / body) | Park before you scan / Park in a safe place with the handbrake on before you scan. Never use the app while driving. |
| Coverage | garicheck reads engine and emissions faults only. It can't see airbags, ABS, gearbox, or other systems. |
| Read only | garicheck only reads your car. It never clears codes or changes anything. |
| Not a diagnosis | This is information, not a diagnosis. A fault code points to a system, not to one failed part. For anything marked Stop now or Check soon, see a mechanic. |
| Scan button | Scan my car |
| Scan screen parked reminder | Parked with the handbrake on? |
| History placeholder | Scan history is coming in a later release. Your past scans will be saved here, on this phone. |
| Reminders placeholder | Maintenance reminders are coming in a later release. |
| Tab labels | Home · History · Reminders |
| Tab icons (Android / iOS) | `home` / `house` · `history` / `clock.arrow.circlepath` · `notifications` / `bell` |

**Tokens** (Calm utility; the build writes these to `src/theme/tokens.ts`):

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F6F7F9` | `#0B0F17` | screen background |
| `surface` | `#FFFFFF` | `#151B26` | cards, header, tab bar |
| `text` | `#111827` | `#F9FAFB` | body text |
| `muted` | `#4B5563` | `#C2C8D2` | secondary text |
| `border` | `#E5E7EB` | `#2D3748` | dividers, card borders |
| `accent` | `#1D4ED8` | `#3B82F6` | primary button background, active tab |
| `onAccent` | `#FFFFFF` | `#FFFFFF` | text on accent |
| `accentText` | `#1D4ED8` | `#93C5FD` | links, selected radio |
| `danger` / `dangerBg` | `#B91C1C` / `#FEE2E2` | `#FCA5A5` / `#3B0D0D` | Stop now, errors |
| `warning` / `warningBg` | `#92400E` / `#FEF3C7` | `#FCD34D` / `#3A2606` | Check soon, the parked notice |
| `info` / `infoBg` | `#1E40AF` / `#DBEAFE` | `#93C5FD` / `#14213D` | Keep an eye on it, the info notices |
| `ok` / `okBg` | `#166534` / `#DCFCE7` | `#86EFAC` / `#0B2A17` | looks normal |
| `simText` / `simBg` / `simBorder` | `#78350F` / `#FDE68A` / `#B45309` | `#FDE68A` / `#3A2606` / `#D97706` | simulated badge |

Spacing scale is 4, 8, 12, 16, 24. Corner radius is 10 for cards and buttons and 999 for the badge. Use the system font. Body is 15 or 16, secondary is 13, the screen title is 22 bold, and the Scan button label is 17 semibold on a button at least 56 dp tall.

**Value sourcing**:

| Action | Value displayed | Source |
|---|---|---|
| Any screen render | every color | `useTheme()` → `src/theme/tokens.ts` (this spec) |
| Any screen render | light or dark set | `useColorScheme()` (the phone setting; `app.json` already has `userInterfaceStyle: automatic`) |
| Header render | badge shown or hidden | `useObd().isSimulated` (spec 0001) |
| Home, Scan, placeholders | all wording | `src/content/notices.ts` (the Copy table above) |
| Tab render | icon names | Copy table above |
| `/scan` | connection status, readings, scenarios | `useObd()` (spec 0001), unchanged from the current check screen |

**Key invariants**:
- `SimulatedBadge` is in the header of every route while `isSimulated` is true. A new route outside `(tabs)` must set `headerRight` too.
- Color literals live only in `src/theme/tokens.ts`.
- Notice wording lives only in `src/content/notices.ts`.
- Home never hides the parked or coverage notice (no dismiss, no stored flag).

**Security model**: not applicable. There's no data, no accounts, and nothing leaves the phone. The read only rule stays enforced by the allow list in `obdService.ts` (spec 0001). This feature only states it to the user.

**Configuration required**: none. No new dependencies are needed (`expo-router` and `expo-symbols` are already installed).

**Critical test scenarios**:
- Happy path: launch → Home shows the notices in order, Scan visible → tap Scan → `/scan` without a tab bar, badge top right → back returns to Home. Verifies **AC-1**, **AC-3**, **AC-4**.
- Tabs: switch to History and Reminders → placeholder text, badge still top right. Verifies **AC-2**, **AC-4**.
- Theme: switch the emulator to dark mode → every screen, the badge, and the scenario picker repaint with no hard coded light colors left. Verifies **AC-7**.
- Large font: set system font to largest → Home scrolls, nothing clipped, Scan reachable. Verifies **AC-9**.
- Real adapter path: with `ADAPTER_KIND` set to a non simulated kind (or `isSimulated` forced false), no badge shows anywhere. Verifies **AC-4**.

## Build plan

The build is Skateboard: a usable shell first, then the polish that completes it.

1. Add `src/theme/tokens.ts` and `src/theme/useTheme.ts` with the token table, and write root `design.md` (Calm utility character, build mandate, component rules, pointer to `src/theme/`). Satisfies **AC-7**, **AC-8**.
2. Build the shell. Root `Stack` in `_layout.tsx`, the `(tabs)` layout with three tabs, `SymbolView` icons and `headerRight: SimulatedBadge`, and the History and Reminders placeholders. Move `src/app/index.tsx` to `src/app/scan.tsx` (drop its in content badge, title "Scan"). Make the badge compact for the header. Satisfies **AC-2**, **AC-3**, **AC-4**.
3. Build Home: `src/content/notices.ts`, `Notice`, `NotDiagnosisNote`, and the Home screen in the AC-1 order with the Scan button. Satisfies **AC-1**, **AC-5**, **AC-6**, **AC-9**.
4. Bring `/scan` onto the theme. Swap its local colors, `ScenarioPicker`, and `SimulatedBadge` to `useTheme()`, add the parked reminder line and the coverage `Notice` above Connect, and `NotDiagnosisNote` below the rows. Check dark mode and largest font on the emulator, then run lint and typecheck. Satisfies **AC-3**, **AC-6**, **AC-7**, **AC-9**.

## Consequences

**Positive**:
- Features 4 to 8 build on shared tokens, `Notice`, and `NotDiagnosisNote` instead of inventing their own.
- The simulated label can't scroll away or be forgotten on a new tab.
- Release 3 slots into tabs that already exist.

**Negative / tradeoffs**:
- Two of the three tabs are empty tonight, which can read as unfinished in the demo.
- The JavaScript tab bar is not the native Material bar. Moving to `NativeTabs` later means adding a nested stack per tab.
- Leaving `/scan` with the back arrow keeps the adapter connected, because the provider sits at the root. That's fine tonight, but feature 4 must decide disconnect on leave.
- Home is long with four notices. On small phones, the coverage, read only, and diagnosis notes sit below the fold.

**Neutral**:
- `/` stops being the check screen; that screen moves to `/scan` until feature 4 replaces it.
- Typed routes (`experiments.typedRoutes`) will regenerate for the new paths.

## Follow-up

- [ ] Feature 4 (connect & scan flow) replaces `src/app/scan.tsx` and decides whether leaving Scan disconnects.
- [ ] Features 5 to 8 place `NotDiagnosisNote` on their results, and feature 5 also places the coverage note (scope requirement).
- [ ] Confirm the SDK 58 `SymbolView` prop shape for Android Material names at build time (the docs were checked for tabs, not for `expo-symbols`).
- [ ] Feature 4's real scan screen keeps the coverage notice (proposal: "the scan screen also states that the app covers engine and emissions faults only").
