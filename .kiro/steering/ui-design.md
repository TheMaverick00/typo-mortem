---
inclusion: fileMatch
fileMatchPattern: "src/ui/**"
---
# UI design
Use CSS variables only:
| Variable | Value |
| --- | --- |
| `--bg` | `#0E0A18` |
| `--surface` | `#1B1530` |
| `--text` | `#EEE9FF` |
| `--muted` | `#A79FC4` |
| `--accent` | `#A598FF` |
| `--good` | `#5CE6B0` |
| `--error` | `#FF6B8A` |
| `--warn` | `#FFC857` |
| `--paper` | `#E9E2D0` |
| `--ink` | `#1B1530` |
| `--cold-light` | `#CFE8F0` |
| `--shadow` | `#05030A` |
| `--blood` | `#6B0F1A` |

`--paper` and `--ink` are for the Coroner's report surface only: `--ink` text on a `--paper` background.

`--cold-light` is for light only (the overhead cone and the open drawer), always at low opacity, never as a text colour.

`--shadow` is for the vignette edges only, including Nightmare mode's creeping darkness, never stronger than `--vignette-edge`.

`--blood` is for Nightmare mode blood decoration only (see scare-safety.md), never as a text or status colour.

Heatmap is a one-hue scale with a number label on every key. Never rely on red versus green alone.

## Direction
A haunted morgue: polished and eerie, never gory.

Atmosphere comes from texture, typography, glow and slow motion.

Every spooky element must explain or support a function:
| Spooky element | Function |
| --- | --- |
| Autopsy report | Session summary |
| Toe tags | Stage cards |
| Glowing keys | Weakness heatmap |
| The Coroner | Coach |
| Blood (Nightmare mode) | Marks a failed case (session) |
| The scare (Nightmare mode) | Announces a failed case (session) |

### Motion
- Motion is slow: 1 second or longer.
- Nothing flashes or flickers faster than once per second.
- All motion stops under `prefers-reduced-motion`.

### Typography
- Headings may use one self-hosted display font under the SIL Open Font License, recorded in `CREDITS.md`.
  The display font is IM Fell English, used for the Home wordmark and h2 headings only, with system serif as fallback.
- Body text uses system fonts.
- A heading with a themed term shows the themed name large and the plain term as a small caption directly below it, not in brackets.
  Screen readers still hear "Themed (plain)".
- Body text and button labels keep the plain term in brackets, for example "Back to the Morgue (home)".
