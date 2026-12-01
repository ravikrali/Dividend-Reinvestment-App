# DivD design system

Job: **operate**. People come to run numbers, so inputs stay close to results and nothing decorates.
Reviewed against the impeccable.style anti-pattern catalog (no glows, gradient text, nested cards,
eyebrow labels, hero metrics, bounce easing or Inter/Geist-everywhere).

## Type
- UI and body: **Instrument Sans** (variable), 16px base, line-height 1.5, prose capped at 60–65ch.
- Display: **Newsreader** (variable, optical sizing), upright, weight 450, for headings and the result sentence.
- Numbers: tabular figures everywhere a number can change.

## Color (light is the default, dark is opt-in)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| bg | #fbfbfa | #0f1114 | page |
| surface | #ffffff | #16191d | inputs, popovers |
| border | #e3e5e8 | #2a2e35 | rules and control outlines |
| text | #15181d | #eceef1 | primary text, selected controls |
| muted | #59606b | #9ca3ae | labels, secondary text (≥ 4.5:1 on bg) |
| accent | #0d6b4e | #5cc49c | the DRIP result only, focus rings |
| danger | #b4232a | #f07178 | price falling (NAV erosion) |
| chart | drip = accent, no-DRIP #4655a8, past = text, put-in #9aa1ab dashed, compare amber / magenta / teal | | |

## Shape and space
- Radius: 8px controls and popovers, pills only for chips. No card containers; sections are separated by 1px rules and space.
- Spacing: related items 8–12px apart, groups 28px, sections 40–56px.

## Motion
- Color transitions 120ms. Tax tip fades and rises 12px over 200ms, ease-out. No springs, no hover lifts. Respects reduced motion.
