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
- Use: Nightmare mode only, in the mid-lesson scare.

| File | Use |
| --- | --- |
| `hand.webp` | The hand that bursts out of a drawer and slams against the screen |
| `spider.webp` | The spiders that pour out of the drawers |
## Audio

### Horror Scream (sound effect)

- File: `src/ui/audio/shriek.mp3` (about 7.5 seconds, 256 kbps, mono).
- Source: Freesound, <https://freesound.org/people/DavidJohnson2019/sounds/851828/>
- Author: DavidJohnson2019 (Freesound).
- License: Creative Commons 0 (CC0 1.0 Universal, public domain dedication, <https://creativecommons.org/publicdomain/zero/1.0/>). It may be copied, modified and redistributed, even commercially, without permission or attribution; it is credited here anyway.
- Use: Nightmare mode scare sound.
