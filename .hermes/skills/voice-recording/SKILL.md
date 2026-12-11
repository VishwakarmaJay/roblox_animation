---
name: voice-recording
description: Get natural human character voices for free - casting, consent, recording direction, importing takes - and keep AI voices out of releases.
version: 1.0.0
metadata:
  hermes:
    tags: [voice, recording, casting, audio, dialogue]
    category: creative-production
---

# Voice Recording (human, free)

## Policy

- Released episodes use **human recordings only**. Piper TTS lines are labelled `scratch-tts` and exist for timing and animatics. `tools/description.mjs` refuses to write a release description while any used line is scratch.
- Every performer gives written consent for use in the series before their takes are imported (`release: true` in `assets/audio/takes/<season>/actors.json`). `tools/voice-takes.mjs` refuses otherwise.
- Free only: the creator, friends and family, or volunteer voice actors who agree to credit-only terms. Never pay, never scrape voices, never clone a real person's voice.

## Procedure

1. **Kit:** `node tools/voice-takes.mjs --kit` writes `creative/seasons/<season>/recording-kit.md` (per character: file name, line, direction, max seconds, recording instructions). Send each performer only their section.
2. **Casting notes:** add `voice.human.casting` per character in the universe's `characters.json` (age, energy, accent and texture), e.g. Ahan: young adult, warm, clipped under stress; Mira: young, clear, quick and observant; Dantak: deep, slow, controlled, never shouts until Ep 5.
3. **Recording:** quiet soft room, phone/USB mic 15–20 cm, 2–3 takes per line, ~0.5 s silence around, no effects.
4. **Import:** files into `assets/audio/takes/<season>/` named `<line-id>.wav` (alternates `<line-id>_t2.wav`, pick in `select.json`), then `node tools/voice-takes.mjs`. It cleans (high-pass, denoise, de-ess, trim, -16 LUFS) and writes lip-sync envelopes. Optional character processing (e.g. a slight pitch-down for Dantak) goes in `voice.human.filters`.
5. **Status:** `node tools/voice-takes.mjs --status` shows human / scratch / missing per line.
6. **Re-time:** after import, follow `dialogue-timing` (durations change), then preview, mix check, final.
7. **Credits:** actors' `credit` strings are added to the description automatically.

## Pitfalls

- Takes longer than the line's max seconds: ask for a tighter take rather than speeding audio up.
- Room echo and fan noise: the denoiser helps a little; re-record if the noise is audible under the voice.
- Consent from minors needs a parent or guardian.

## Verification

`--status` shows every line of the episode as human; the build report lists no scratch lines; description generation succeeds without `--allow-scratch-voices`.
