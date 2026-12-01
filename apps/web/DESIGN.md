# DivD design system: Copper

Job: **operate**. People come to run numbers, so inputs stay close to results and nothing decorates.
Style "C · Copper", chosen by the owner on 1 Dec 2026 from the control studies: rust leads for a warm,
friendly feel, navy is the second voice, pill shapes and soft white fields on a sage-mint ground.
Still reviewed against the impeccable.style anti-pattern catalog (no glows, gradient text, nested cards,
bounce easing).

## Type
- **Manrope** (variable) for everything. Headings 800 with -0.02em tracking; labels 600; body 400, 16px, line-height 1.55.
- Numbers: tabular figures everywhere a number can change.
- Highlight one phrase per heading with the navy `.box` (navy text on navy-soft), never more.

## Color (light is the default, dark is opt-in via the header toggle)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| bg | #edf5f2 | #0d1719 | page (sage-mint, from the Wrike reference) |
| surface | #ffffff | #16232a | fields, chips, panels |
| border | #d9e0e7 | #2a3a42 | rules, hover outlines |
| text | #0f1a26 | #e9eff1 | primary text |
| muted | #566372 | #9aa9b3 | labels, secondary text |
| accent (rust) | #8a2d03 | #e8915f | primary buttons, slider fill, selected chips, DRIP result |
| accent-soft | #f6e7dd | #3a241a | secondary buttons, slider track, selected chip fill |
| navy | #043561 | #9cc2ea | secondary emphasis, switches, no-DRIP line, focus ring |
| navy-deep | #022752 | | hover for primary buttons in light |
| navy-soft | #e3ecf5 | #1b2b3d | `.box` highlight |
| danger | #b4232a | #f07178 | price falling (NAV erosion) |

Chart: DRIP = rust, no-DRIP = navy, past = text, money put in = grey dashed, compare = teal / amber / plum.

## Components (globals.css)
- `.btn` pill, 700 weight. `.btn-primary` rust → navy on hover. `.btn-secondary` rust on rust-soft. `.btn-quiet` navy text.
- `.control` soft filled field: white, 14px radius, transparent border until hover; rust border on focus.
- `.chip` white pill; pressed = rust-soft fill, rust border and text.
- `.seg` white pill track; selected segment is solid rust.
- Range: 8px rust-soft track with rust fill (`--p` set inline), 24px rust thumb with a white ring.
- `.switch` navy when on.
- `.panel` one white surface, 24px radius, soft shadow. Panels sit on the page, never inside each other.
- Ad slots: dashed outline, fixed min height so nothing shifts when filled.

## Space and motion
- Related items 8–12px apart, groups 28px, sections 40–64px.
- Color transitions 120ms; switch 150ms; thumb scales 1.12 while dragging. Respects reduced motion.
