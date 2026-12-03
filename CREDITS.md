# Credits

Third-party assets used by Typo Mortem.

## Fonts

### IM Fell English (regular)

- File: `src/ui/fonts/IMFeENrm28P.ttf`
- Designer: Igino Marini. Copyright (c) 2010, Igino Marini.
- Source: <https://github.com/google/fonts/tree/main/ofl/imfellenglish>
- License: SIL Open Font License, Version 1.1. The full text is in `src/ui/fonts/OFL.txt`.
- Use: the Home wordmark and h2 headings. Self-hosted and bundled with the app; no runtime requests.

## Images

### Nightmare mode artwork

- Author: Joshua Onoja. Generated with Google Gemini.
- Folder: `src/ui/images/nightmare/`. The app bundles the `.webp` files, converted from the author's PNG originals (the ghost face is scaled from 1024 to 768 pixels).
- Use: Nightmare mode only. The blood images are shown through an SVG filter that makes them look illustrated.

| File | Use |
| --- | --- |
| `01_ghost_face.webp` | The scare on a failed case (session) |
| `02_blood_drip_strip.webp` | Drips above the Autopsy heading |
| `03_blood_splatter_1_impact.webp` | Splatter on a toe tag (stage card) |
| `04_blood_splatter_2_arc.webp` | Splatter at a corner of the autopsy report (summary) |
| `05_blood_splatter_3_diagonal.webp` | Splatter in the report's punched margin |
| `06_blood_splatter_4_tendrils.webp` | Splatter behind the scare |
| `10_cracked_glass_overlay.webp` | Cracked lenses over the scare |
| `11_smoke_wisps_tileable.webp` | Nightmare fog on Home and while a lesson is paused |
| `13_smear_streak_isolated.webp` | Smears on the report edge and a drawer front |

### Mid-lesson scare artwork
- Author: Joshua Onoja. Generated with Google Gemini.
- Folder: `src/ui/assets/`. Converted to `.webp` from the author's 1024-pixel originals: the hand scaled to 640 pixels with its black background faded to transparent, the spider cropped and scaled to 256 pixels.
- The pop-up and peek-in images were converted to `.webp` from the author's originals (1024 pixels, or 1376 by 768 for the drawer), scaled to 480 to 768 pixels with their edges faded to black so they blend in with `mix-blend-mode: screen`. The decayed face was cropped out of its white frame, and the corpse scene was darkened.
- Use: Nightmare mode only, in the mid-lesson pop-ups and peek-ins.

| File | Use |
| --- | --- |
| `hand.webp` | Pop-up: the hand that bursts out of a drawer and slams against the screen |
| `spider.webp` | Pop-up: the spiders that pour out of the drawers |
| `pop-corpse.webp` | Pop-up: a corpse sitting up under a sheet on a morgue slab |
| `pop-glass.webp` | Pop-up: a face screaming with its hands on the glass |
| `pop-crawler.webp` | Pop-up: a long-haired figure crawling down a rock face |
| `pop-mannequin.webp` | Pop-up: a cracked doll face |
| `peek-face.webp` | Peek-in: a decayed face |
| `peek-drawer.webp` | Peek-in: fingers curling out of a morgue drawer |
## Audio

### Horror Scream (sound effect)

- File: `src/ui/audio/shriek.mp3` (about 7.5 seconds, 256 kbps, mono).
- Source: Freesound, <https://freesound.org/people/DavidJohnson2019/sounds/851828/>
- Author: DavidJohnson2019 (Freesound).
- License: Creative Commons 0 (CC0 1.0 Universal, public domain dedication, <https://creativecommons.org/publicdomain/zero/1.0/>). It may be copied, modified and redistributed, even commercially, without permission or attribution; it is credited here anyway.
- Use: Nightmare mode scare sound.

### Breath human Sci2.wav (sound effect)

- File: `src/ui/audio/breathe.wav` (about 3 seconds, 48 kHz, stereo, unmodified).
- Source: Freesound, <https://freesound.org/people/cidchili/sounds/54962/>
- Author: cidchili (Freesound).
- License: Creative Commons 0 (CC0 1.0 Universal, public domain dedication, <https://creativecommons.org/publicdomain/zero/1.0/>).
- Use: Nightmare mode peek-ins.

### Door slam (sound effect)

- File: `src/ui/audio/slam.wav` (about 2.75 seconds, 48 kHz, stereo, unmodified).
- Source: Freesound, <https://freesound.org/people/saha213131/sounds/724123/>
- Author: saha213131 (Freesound).
- License: Creative Commons 0 (CC0 1.0 Universal, public domain dedication, <https://creativecommons.org/publicdomain/zero/1.0/>).
- Use: Nightmare mode mid-lesson pop-ups, with the shriek.
