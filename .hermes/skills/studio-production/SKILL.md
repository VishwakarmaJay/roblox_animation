---
name: studio-production
description: Produce an episode to production grade with the Node + three.js pipeline, from spec to QA-passed final MP4.
version: 2.0.0
metadata:
  hermes:
    tags: [animation, production, pipeline, threejs, render, qa]
    category: creative-production
---

# Studio Production Workflow

## When to Use

Use when producing, re-rendering, fixing or reviewing an episode, or changing rendering, audio, QC or publishing in this repository. For jobs with several independent parts, combine with `studio-orchestrator`.

## Pipeline facts

- One command builds an episode: `npm run make -- --episode <path> [--profile preview|final] [--shot <id>] [--force]`. Stages: validate → render shots (resumable) → soundtrack → captions → assemble → QA → `report.json`.
- `npm run check -- --episode <path>` validates a spec without rendering.
- Output: `output/<episode-id>/<profile>/` with `work/<shot>.mp4`, `manifest.json`, `report.json`, `<id>_<profile>.mp4`.
- Shots are skipped when their hash (spec, libraries, voice manifest, profile, engine code) is unchanged.
- Review tools: `node tools/contact-sheet.mjs <mp4> <out.png> <cols> <t1,t2,...>`, `npm run sheets`, `npm run locations`, `node tools/anchors.mjs <location>`.
- Metadata: `node tools/description.mjs --episode <path> --profile final` (refuses if QA failed).

## Procedure

1. **Read** `AGENTS.md`, `docs/decisions.md`, the bible and the episode's script section. Note the continuity states for each character in this episode.
2. **Spec**: edit `episodes/<season>/<ep>/generate.mjs`, run it, then `npm run check`. Compute staging maths; place characters by anchor names.
3. **Preview**: `npm run make -- --episode <path>` (preview profile). Only one render job on the GPU at a time.
4. **Look**: build a contact sheet with at least 3 frames per shot, open it, and review it against the production-grade checklist below. Fix specs and re-render only the failing shots with `--shot`.
5. **Final**: `npm run final -- --episode <path>`. It must exit 0 (every QA check PASS).
6. **Report**: from `report.json`, quote QA results, dialogue coverage, shot timings, peak VRAM, GPU temperature and file size. Generate the description (it refuses while scratch voices remain). Do not upload.

## Production-grade checklist

Story and timing
- Runtime 45–60 s (season format; the validator enforces `durationRange`). The first second is the most striking image. Every scene matches the approved script timing.
- Dialogue coverage within the season target (45–60%, printed by `npm run check`); exchanges, not monologues (`shorts-script-writer`, `dialogue-timing`).
- Every line has room: a reaction beat before or after, and no two lines overlapping.
- The final shot lands the cliffhanger and holds for at least 0.5 s.

Framing (9:16)
- No side-by-side two-shots; use over-the-shoulder with a longer lens (~34°).
- Characters at least 4 m from a ~48° lens; nobody runs at or kneels in front of the lens.
- Action moves toward or away from camera, not across it. Key subject in the centre third; captions do not cover faces.
- No character inside a wall after root motion; no z-fighting; no frozen or popping pose at blend boundaries.

Look
- Character states match the bible for this episode (injuries, torn sleeve, mark, flame sword).
- Colour rule: red glow only for corruption, gold only for the divine. Red emissive 1.0–1.8; fire gain 1.2–1.5; no white blow-outs.
- Night scenes still readable: subject separated from background by rim, fire or effect light.

Sound
- Every line ≥10 dB over the bed (measure as in `dialogue-timing`); no clipping, no silent gaps unless intentional.
- Release voices are human takes only (`voice-recording`); `node tools/voice-takes.mjs --status` shows no scratch lines for the episode.
- Every scripted SFX cue present and in sync with its visual hit.
- Every third-party sound logged in `assets/audio/CREDITS.md`; credits appear in the description.

Delivery
- `npm run final` QA: resolution, 9:16, 30 fps, H.264 yuv420p, AAC, duration, frame count, A/V sync, no black segments, audio level, captions in range: all PASS.

## Pitfalls

- Never put episode-specific logic in `renderer/engine/`; add a generic, data-driven feature instead and log it in `docs/decisions.md`.
- Never run two renders, or a render plus image generation, at once.
- Never use `--force` when `--shot` is enough.
- Never claim render speed or quality without a report or contact sheet.
- Never publish or upload without explicit approval.

## Verification

Report the exact commands run, their exit codes, the QA table from `report.json`, the contact-sheet path you reviewed, which checklist items were fixed, and anything left unverified.
