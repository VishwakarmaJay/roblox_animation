---
name: dialogue-timing
description: Place dialogue lines in shots with natural pacing - pauses, reactions, overlaps, L/J cuts, captions - and verify the mix keeps every line intelligible.
version: 1.0.0
metadata:
  hermes:
    tags: [dialogue, timing, editing, captions, mix, lipsync]
    category: creative-production
---

# Dialogue Timing

## When to Use

Placing `dialogue` entries in an episode spec, after recording new takes, or when lines feel rushed, buried or out of sync.

## Facts

- Line durations come only from `assets/audio/dialogue/<season>/manifest.json` (human takes via `node tools/voice-takes.mjs`, scratch via `npm run voices`). A dialogue entry is `{shot, line, start}`; the end is computed.
- `npm run check -- --episode <path>` prints lines, spoken seconds and coverage. The build report stores them under `dialogue`.
- The mixer ducks music and the sfx/ambience bus under the voice bus (`tools/media.mjs`).

## Rules

1. **Breath between speakers:** 0.25–0.5 s for an exchange, 0.6–1.0 s when a line lands hard, 0.1–0.2 s (or a small overlap) for interruptions and panic.
2. **Reaction holds:** after a reveal or threat, hold the listener 0.5–1.0 s before they answer.
3. **Never start a line on the cut frame.** Start ≥0.12 s into a shot, or use a J-cut (line begins in the previous shot's last 0.2–0.5 s) / L-cut (line finishes over the next shot).
4. **Big action and big lines don't share the same 0.3 s.** Offset the hit and the word.
5. **Re-time after every new recording.** Human takes change durations; shift the following lines, never squeeze a take.
6. **Captions:** dialogue captions follow the line; style `hook` for the opening, `endcard` ≥2 s at the end; keep the lower 25% clear of faces.

## Mix check (after each preview)

Measure each line against its background: the line window in the full mix vs a mix without dialogue (or with only dialogue), in dB. Target: voice ≥10 dB over the bed, no line under 8 dB; no clipping (QA). Fix in this order: cue gain in the spec → line `gain` in `dialogue.json` → mixer settings (orchestrator only, logged in `docs/decisions.md`).

## Verification

Report a per-line table: line id, shot, start (episode time), duration, gap to previous line, voice-over-bed dB. Plus total coverage vs the season target.
