---
name: episode-spec-authoring
description: Author and validate data-driven episode specs (generate.mjs → episode.json) for the three.js renderer.
version: 2.0.0
metadata:
  hermes:
    tags: [story, storyboard, json, continuity, staging]
    category: creative-production
---

# Episode Specification Authoring

## When to Use

Use when creating or editing an episode's `generate.mjs` / `episode.json`, shot list, staging, dialogue timing, captions, audio cues or continuity. A subagent given one episode by `studio-orchestrator` uses this skill.

## Where things are

- Reference episode: `episodes/season-01/episode-001/generate.mjs` (copy its structure, not its story).
- Script: `creative/seasons/<season>/script.md`. Bible and libraries: `creative/story-bibles/<universe>/` (`characters.json`, `locations.json`).
- Voice lines: `creative/seasons/<season>/dialogue.json` → generated manifest at `assets/audio/dialogue/<season>/manifest.json`.
- Sound purposes: `assets/audio/catalogue.json`. Clips: `renderer/engine/clips.js`. Effects: `renderer/engine/effects.js`.
- Validator: `tools/spec.mjs`, run with `npm run check -- --episode <path>`.

## Spec essentials (enforced by the validator)

- Top level: `id` (lowercase-dashed), `title`, `fps: 30`, `durationRange` copied from season.json `format.episodeSeconds` (currently `[45, 60]`; the validator enforces it), arrays `characters`, `props`, `shots`, `dialogue`, `captions`, `audio`; `environment` as `{library, location}` (or a `preset`).
- Characters from the locked library: `{id, library, state}`. Never override a look; pick the bible's state for this episode.
- Shot: unique `id`, `duration` (0–30 s, total 1–60 s), `camera.keys[] {t, pos, look}`, `camera.fov` 10–100.
- Character tracks: `place`, `walk`, `run`, `jump` (need `from`, `to`, `start < end`), `clip` (known clip name + `start`), `turn`, `talk`, `look`, `react`. Nothing may end after the shot.
- Effects: `fire, smoke, flow, stream, burst, aura, chain, sparks, debris, lightning`, placed `at` or `attach: {character, part}`.
- Dialogue: `{shot, line, start}` referencing a voice-line id; duration, text and file come from the manifest. Place lines with the `dialogue-timing` skill; `npm run check` prints coverage (season target 45–60%).
- Captions: style `hook`, `dialogue` or `endcard`. Audio types: `wind, footsteps, electric_crackle, sting, drone, sample, music, sfx` (ask for catalogue purposes, not files).

## Procedure

1. Read the episode's script section, the `shot-director` shot table for it, the bible's continuity states and `docs/decisions.md` staging rules. Follow `character-animation` for tracks.
2. Get anchors for each location used: `node tools/anchors.mjs <location-id>`. Place characters by anchor, then offset.
3. Write `generate.mjs` so staging is computed (facing angles, distances to camera, pivot arcs), not guessed. Keep scene timings equal to the script.
4. Run `node <generate.mjs>` then `npm run check -- --episode <episode.json>`. Fix every error.
5. Self-review staging numerically: camera-to-subject distance ≥ 4 m at ~48° fov, no side-by-side two-shots, action along the camera axis, a reaction beat around every line, first second is the hook image.
6. Hand back to the orchestrator for rendering. Do not render yourself when working as a subagent.

## Pitfalls

- Do not put story logic in `renderer/engine/`. If a feature is missing, report it to the orchestrator as a generic engine request.
- Do not invent asset, clip, anchor or voice-line ids. List the real ones first.
- Do not duplicate timing: dialogue timing comes only from the voice manifest.
- Do not change LOCKED script, designs or voices.
- Do not edit files outside the episode folder you were assigned.

## Verification

Report the `npm run check` output and exit code, total duration, shot count, and every staging rule you checked with its numbers. State anything not verified (anything visual is unverified until rendered).
