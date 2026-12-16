# GP01 detailed block sprite production — V2.1

Approved visual direction: detailed block-style 2.5D, target fixed 35-degree orthographic camera, transparent PNG. Direction order: N NE E SE S SW W NW. Target frames per direction: idle 4, walk 8, run 8, fire 6, reload 6, hit 4, death 6. Two armies: blue-gray and khaki.

## Status
- Blue-gray: 8 walking direction drafts, 7 passed initial technical review, SE background requires cleanup. Running sheet variants require rework (grid boundaries, missing frames, or background).
- Khaki: idle, walk, run, fire, reload, and death source drafts preserved in separate local archive folders. Grid extraction, alpha cleanup, and animation review pending. Hit reaction not yet separate.
- No new PNG binaries are included in this commit. Local archive: GENERAL_PLAY_GP01_Blok_V2_Atlas_Arsivi.zip; contains source PNGs and manifest with checksums. Upload pending.
- No game code changes or runtime integration. Preserve previous assets.

Next: produce individual directional sheets in batches, verify character identity, alpha, frame counts, camera and pivot, then preview and integrate after approval.
