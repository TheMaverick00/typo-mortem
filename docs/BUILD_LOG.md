# Build log

Short notes on how Typo Mortem was built with Kiro. Newest at the bottom.

## Phase 0 and 1: steering and scaffold

- Wrote 8 steering files in .kiro/steering (product, tech, structure, quality, branding-and-ip, coach-voice, ui-design, scare-safety).
- Kiro showed a plan before scaffolding and asked before adding build tooling as dev dependencies, which matched the rule in tech.md.
- Deployed an empty page to Vercel.
- Credits used: about 1.6. Model: (AUTO)

## Phase 2: typing-engine spec (requirements)

- Kiro wrote requirements R1 to R7 from my EARS draft and asked 7 open questions instead of inventing rules.
- I asked Kiro to review the requirements for gaps. It found 17, including empty text, Unicode and zero elapsed time.
- Decisions I made: ASCII-only targets, accuracy over attempted positions, clock starts at the first keystroke, latency between correct keystrokes only.
- A gap I found myself: the autopsy needs errors per 5-second bucket, so I added an errorTimeline requirement.
- Credits used so far: about 2.4 in total. Model: (Claude Opus 5.5)
