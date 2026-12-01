# Decision log

Decisions that change CLAUDE.md's original plan. Newest first.

## 2026-12-01 — Character asset system
- Characters are fully data-driven: `characters.json` gives the body type, scale, colours, accessories and named story states, and `renderer/engine/accessories.js` holds the 31 reusable parts. Episodes pick a state; they never override a look.
- Handedness: characters face +z, so their own right side is −x. Ahan's corruption mark is on his right arm.
- Red emissive is kept at 1.0–1.8 intensity; brighter values tone-map to orange or white.
- Review tool: `npm run sheets` renders model sheets to `output/model-sheets/<universe>/`.

## 2026-12-01 — Ashes of Dharma locked as Season 1
- The creator's 5 × 30 s script is locked. The bible is in `creative/story-bibles/ashes-of-dharma/`, the season in `creative/seasons/ashes-of-dharma-s01/`.
- All 7 script fixes in `script-notes.md` were approved and applied as `script.md` v1.1 (the production script). `script-original.md` stays as the creator's v1.0.
- Voices locked: Ahan = l2arctic ASI, Mira = l2arctic TNI, Dantak = john, pitched down.

## 2026-12-01 — Voices: Piper TTS (offline)
- Using the standalone Piper Windows build 2023.11.14-2 (MIT) in `vendor/piper/` because Python is not installed. The rhasspy/piper repository is archived; its successor `OHF-Voice/piper1-gpl` (GPL-3.0) needs Python. Voice models are compatible, so we can switch later.
- Voice models live in `vendor/voices/` (not in Git).
- Gotcha: FFmpeg `loudnorm` outputs 192 kHz audio, so always resample to 48 kHz after it.

## 2026-12-01 — Music and SFX: open-licence only, non-commercial channel
- Allowed: CC0, public domain, CC BY 4.0, CC BY-NC 4.0. Every file is logged in `assets/audio/CREDITS.md`.
- CC BY-NC material (including l2arctic voices) must be replaced if the channel is ever monetised.

## 2026-11-30 — Renderer: three.js instead of Blender (for now)
- Proof of concept `poc-001` passed: 1080×1920 in about 35 s on the RTX 3050, with peak VRAM of about 0.8 GB.
- The orchestrator is Node (`npm run make`) because Python is not installed. CLAUDE.md still describes Blender and Python; update it when the creator approves.
