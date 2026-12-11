---
name: shorts-script-writer
description: Write or revise episode scripts and dialogue for 45-60 s vertical Shorts in this studio's format, voices and canon.
version: 1.0.0
metadata:
  hermes:
    tags: [script, dialogue, story, shorts, screenwriting]
    category: creative-production
---

# Shorts Script Writer

## When to Use

Writing a new episode, revising dialogue, densifying a thin episode, or drafting the next season. Hand-off target: `shot-director` and `episode-spec-authoring`.

## Inputs to read first

- Bible: `creative/story-bibles/<universe>/bible.md` (world rules, character voices, cultural rules, LOCKED items).
- Season: `creative/seasons/<season>/season.json` (`format.episodeSeconds`, `format.dialogueCoverage`), the current script and its notes.
- Previous episode's last 10 s and next episode's first beat (continuity in and out).
- Craft references (optional, third-party): `sw-dialogue`, `sw-scene-craft`, `sw-story-structure`, `sw-character-conflict`, `video-directing`. Answer in English; the project's rules win.

## Format rules

- Runtime 45–60 s (from season.json). Five scenes is the default shape: hook, inciting beat, confrontation, turn, cliffhanger.
- Speech budget: about 2.5 words per second of acted speech plus ~0.25 s breath per line. Aim for the season's `dialogueCoverage` (default 45–60% of runtime). Leave fights, reveals and the final image room to play without words.
- Line length: 2–10 words; one thought per line. Villains may be slower and shorter; panic is short.
- Every line is an action (threat, plea, accusation, deflection), not a description of what we can see.
- Prefer exchanges: line → reaction → response. No more than two consecutive lines from one character without a reaction.
- Name characters naturally in their first episode (someone says the name in a moment that needs it).
- The first second is the most striking image or sound; the last line or image is the cliffhanger and holds ≥2 s with its on-screen text.
- Plant and pay off: every new fact must matter within the season (write the payoff in the notes).
- Respect the bible: who may speak (e.g. soldiers/villagers/King silent in S1), religious and cultural rules, the colour language. Never put a real religious figure in a joke or a villain's mouth.

## Output (always a draft)

1. `creative/seasons/<season>/script-vN.md` with, per episode: target length, hook, scenes with time ranges, picture, sound, on-screen text, and lines written as `` `eX_lNN` · CHARACTER *(direction)*: "text" ``.
2. A short approval checklist: lengths, estimated coverage per episode (show the arithmetic), every changed LOCKED line, every new fact.
3. Never overwrite the LOCKED script or `dialogue.json`. After the creator approves: promote the draft, rebuild `dialogue.json` from the ids (add `direction`, and `maxSeconds` when timing is tight), add pronunciation respellings for scratch TTS, then `npm run voices` (scratch) and `node tools/voice-takes.mjs --kit` (recording kit).

## Pitfalls

- Exposition dumps ("As you know, the king…"). Show it, or make it a fight.
- Every character sounding the same. Read each character's lines alone: are they distinct in vocabulary and rhythm?
- Filling silence that the picture should own.
- Inventing canon silently. List it.

## Verification

Report per episode: line count, words, estimated spoken seconds and coverage, the exchanges count, and the LOCKED items touched. Coverage is confirmed later from real recordings by `npm run check`.
