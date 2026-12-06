# FOMO design system

How FOMO should look and feel. Read this before changing any UI. (Format idea from awesome-design-md: one plain file an AI agent or a person can follow.)

## 1. Feel
Calm, black and white, one bright accent. A tool for admins and interns, not a marketing site: data first, no decoration that doesn't say something.

## 2. Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| `ink` | #0a0a0a | #ededed | text, primary marks |
| `white` | #ffffff | #141414 | page and card surface |
| `neutral-*` | Tailwind greys | flipped scale (index.css) | borders, muted text |
| `lime` | #c6f432 | same | only the thing to press or look at next (primary button, "waiting for review") |
| `coal` / `snow` | #0a0a0a / #fff | never flip | text on lime, text on red |
| `red-600/700` | Tailwind red | softened in dark | overdue, errors, delete. Nothing else |

Rules: one accent per screen region. Never lime text on white. Status is never colour alone (badge text always says it).

## 3. Type
Geist Variable (self-hosted); the login headline alone uses Mona Sans Variable for its width axis (hover swell). Page title 24px semibold, tracking -0.025em. Body 14-16px. Numbers in stat tiles 30px semibold. No serif, no monospace costume.

## 4. Components
- Buttons: `btnPrimary` (lime, coal border, inverts on hover), `btnGhost` (outlined), `btnDanger` (red text). Radius 6px.
- Cards: white surface, 1px neutral-200 border, radius 6px, lift + lime pointer light on hover (stat tiles only).
- Badges: pill, 12px. Text names the state.
- Modals: native `<dialog>`, radius 6px, one task per modal.
- Header: always black (`theme-fixed`), logo mark = lime dot in a dark tile.

## 5. Layout
Max width 72rem, 16px side padding. Grids, not flex maths. More space above a section than inside it.

## 6. Depth
Borders, not shadows. Shadow only on hover lift and modals.

## 7. Motion
Each effect says something; all of it is off under `prefers-reduced-motion`.
- Intro: logo holds ~1s, dot grows into the page (index.html).
- Page change: one fade-up. Lists: staggered 60ms. Numbers appear as they are (no count-up: it flashed a wrong 0). Chart bars grow from the baseline.
- Theme switch: splash from the toggle with a torn, marbled edge, about 2.4s (theme.js).
- Easing: `cubic-bezier(.16,1,.3,1)` (fast out, soft landing).

## 8. Don'ts
No gradient text, no glass blur, no emoji icons, no coloured side bars on cards, no eyebrow labels above headings, no purple.
