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

`--shadow` is for the vignette edges, including Nightmare mode's creeping darkness, never stronger than `--vignette-edge` there. It may also draw small dark details in Nightmare decoration: pupils, key cracks and the Coroner's hollow eyes.

`--blood` is for Nightmare mode decoration only (see scare-safety.md), never as a status colour. Its one text use is rotting typed text, where it is mixed into `--error` at `--rot-blood` and every step keeps 4.5:1 on `--surface`.

Heatmap is a one-hue scale with a number label on every key. Never rely on red versus green alone.

## Direction
A haunted morgue: polished and eerie. Haunted mode is never gory. Nightmare mode may be genuinely scary, with stylized blood, decay and horror figures (see scare-safety.md), but never wounds, body parts or realistic gore.

Atmosphere comes from texture, typography, glow and slow motion.

Every spooky element must explain or support a function:
| Spooky element | Function |
| --- | --- |
| Autopsy report | Session summary |
| Toe tags | Stage cards |
| Glowing keys | Weakness heatmap |
| The Coroner | Coach |
| Blood (Nightmare mode) | Marks a failed case (session), and the keys missed during a lesson |
| Creeping darkness and eyes in the dark (Nightmare mode) | Errors building up during a lesson |
| Rotting text (Nightmare mode) | How far behind the cursor a typed letter is |
| Cracked, bleeding keys (Nightmare mode) | Keys missed this case (session) |
| The Coroner's decay (Nightmare mode) | Live accuracy dropping |
| Whispers, creaks and the heartbeat (Nightmare mode) | A new error, and live accuracy |
| The end-of-case scare (Nightmare mode) | Announces a failed case (session) |
| Mid-lesson pop-ups (Nightmare mode) | More likely after recent errors: slow down |
| Peek-ins (Nightmare mode) | Atmosphere while typing; more likely after an error |

### Motion
- Motion is slow: 1 second or longer. Slow creeping effects may last as long as they like.
- One exception: in Nightmare mode the scares may move fast (the scare face's lunge, the pop-ups' burst and slam, the spiders' skitter) with a short screen shake, as long as nothing flashes.
- Nothing flashes or strobes: no more than 3 flashes in any second, and no rapid light/dark alternation.
- Under `prefers-reduced-motion` all motion stops, but every effect still appears at its final state.

### Typography
- Headings may use one self-hosted display font under the SIL Open Font License, recorded in `CREDITS.md`.
  The display font is IM Fell English, used for the Home wordmark and h2 headings only, with system serif as fallback.
- Body text uses system fonts.
- A heading with a themed term shows the themed name large and the plain term as a small caption directly below it, not in brackets.
  Screen readers still hear "Themed (plain)".
- Body text and button labels keep the plain term in brackets, for example "Back to the Morgue (home)".
