# Decision log

Decisions that change CLAUDE.md's original plan. Newest first.

## 2026-12-11 — Claude as read-only supervisor for Hermes
- Creator idea: combine Claude Code with Hermes. Chosen shape: Hermes (gpt-6-luna) stays the orchestrator and gpt-5.6-luna the workers; Claude Opus 5.5 (medium effort) is a **supervisor called only when Hermes is stuck**, so Claude usage stays small. Making Opus the full orchestrator was rejected because it would spend Claude usage on every turn.
- Bridge: `tools/escalate.mjs` runs the Claude Code CLI headless (`claude -p`, the creator's claude.ai login, no API key) with only Read/Grep/Glob, a JSON schema for the answer, no saved session. Decisions: proceed / retry_differently / fresh_session / ask_creator / stop. Logged to `logs/escalations/` (git-ignored).
- Hermes skill `escalate-to-supervisor` defines "stuck", the case-file format, auto-continue per decision, limits (2 per problem, 5 per job) and the creator-only list the supervisor can never approve.
- Not built: pooling two ChatGPT accounts' free quotas (likely against OpenAI's terms on multiple accounts to evade limits); the ChatGPT desktop app cannot be driven by Hermes.
- Test: a sample case (remaking Ep 1 from v2) got a `proceed` decision with three concrete steps in 18.5 s.

## 2026-12-11 — Script v2.0 approved
- The creator approved v2.0; it is now `script.md` (LOCKED). v1.1 is kept as `script-v1.1.md` (superseded).
- `dialogue.json` rebuilt from v2 ids (`e1_l01`…`e5_l12`, 64 lines: Ahan 23, Mira 27, Dantak 14) with acting directions. Old v1.1 lines (`e1_l1`…) remain in the voice manifest so the 30 s cut still builds.
- Scratch voices generated for all 64 lines; measured speech per episode with them: 54 / 50 / 46 / 46 / 50% of the 54 / 56 / 54 / 55 / 58 s targets.
- New pronunciation respellings for scratch TTS (need the creator's ear): Dantak → "Dun-tuck", Vayugram → "Vaa-yoo-grum", Vardhan → "Vur-dhun".
- `recording-kit.md` generated for performers. Episode 1 must be remade from v2.

## 2026-12-11 — 45–60 s episodes, human voices, dialogue-priority mix
- Creator decision: episodes are 45–60 s. `season.json` `format.episodeSeconds: [45, 60]`; episodes copy it to `durationRange`, which `tools/spec.mjs` enforces. `npm run check` and `report.json` now show dialogue coverage (target 45–60%).
- Review of Ep 1 (30 s): 5 lines = 34% of runtime, no introductions, weak hook. Script v2.0 drafted (`script-v2.md`, 54–58 s episodes, 12–14 lines each, ~52–59% speech estimated); v1.1 stays LOCKED until approval.
- Voices were present but buried: measured voice-over-bed was 0.6 dB (Dantak) to 6.4 dB, because only music was ducked. The mixer now compresses and lifts the voice bus and side-chain ducks both music and the sfx/ambience bus. Re-measured on Ep 1: 13–16 dB over the bed, same overall loudness (-17.9 dB mean, -3.0 dB peak).
- Creator decision: no AI voices in releases. `tools/voice-takes.mjs` imports human takes (consent-gated via `actors.json`), writes a recording kit and status; Piper lines are labelled scratch and are never overwritten over a human take; `tools/description.mjs` refuses a release description while scratch lines remain and credits actors.
- Hermes skills added: `shorts-script-writer`, `shot-director`, `character-animation`, `dialogue-timing`, `voice-recording`. Known engine gap for performance: no facial expression track yet.
- Editing `characters.json` (casting notes) changes every Ep 1 shot hash, so the next Ep 1 build re-renders all shots; it is being remade for 45–60 s anyway.

## 2026-12-11 — Hermes models and hub skills
- Orchestrator on `gpt-6-luna`, subagents on `gpt-5.6-luna` (free ChatGPT account).
- 9 third-party skills installed after inspection (directing, cinematography, screenwriting, FFmpeg, three.js, optional HyperFrames); 3 rejected for paid dependencies or overlap. List and reasons: `docs/hermes-codex-setup.md`. Project skills and the bible override them.

## 2026-12-11 — Docs match the real stack; orchestrator + parallel subagents
- `CLAUDE.md` and `AGENTS.md` rewritten for three.js + Node (Blender/Python removed from the production path); `AGENTS.md` is the Codex/Hermes copy and must be kept in sync.
- New `npm run check -- --episode <path>`: validates a spec without touching the GPU, so parallel workers can verify their work while only the orchestrator renders.
- Work model: one orchestrator splits a job into units with disjoint file ownership, runs them as parallel subagents, verifies every result, and runs all GPU jobs serially itself.
- Hermes: new `studio-orchestrator` skill (uses `delegate_task`); `studio-production` v2 adds a production-grade checklist; `episode-spec-authoring` v2 documents the real spec schema. `delegation.max_concurrent_children` set to 3 to protect the free ChatGPT account's usage.

## 2026-12-02 — Episode 1 produced
- `episodes/season-01/episode-001/generate.mjs` → `episode.json`: 10 shots, 30 s. Staging maths (beam pivot, facing angles) is computed, not guessed.
- New engine features: animated set objects per shot (`shot.objects`, e.g. the falling beam and the bell pivot), location anchors for fires, `tools/anchors.mjs`, `tools/contact-sheet.mjs` (frame review) and `tools/description.mjs` (YouTube description with credits taken from the mix; refuses if QA failed).
- Vertical-frame staging rules learned (apply to every episode):
  - No side-by-side two-shots; use over-the-shoulder with a longer lens (≈34°) from further back.
  - Keep characters at least 4 m from a ~48° lens, or they fill the frame.
  - Route entrances so nobody runs at or kneels in front of the lens.
  - Check that root motion doesn't land a character inside a wall.
- Non-helmeted eyes are matte (glossy eyes caught firelight as glowing slits).
- The final render was interrupted mid-shot once; it resumed with completed shots reused, which validated the resumability design.

## 2026-12-01 — Audio system
- All 23 Season 1 lines are pre-generated with Piper in the locked voices (`npm run voices`), with pronunciation respellings (Vairaj → "Vy-raaj", Ahan → "Uh-hun", Kalki → "Kal-kee") that need the creator's ear to confirm. A line is regenerated only when its text, voice or settings change.
- Lip sync comes from each line's real loudness envelope (30 fps). Episodes place a line (`{shot, line, start}`), and the renderer animates that speaker's mouth automatically. Duration and captions come from the manifest.
- There are 25 sound effects synthesised in FFmpeg (`npm run sfx`) — all our own work, with no licences to track.
- The mixer has three buses (sfx, dialogue, music), and music is side-chain ducked under dialogue.
- Kenney's download endpoint requires a browser session, so those packs need the creator's approval and a browser download (not scripted around).
- After approval: 5 incompetech tracks (CC BY 4.0) and Kenney RPG Audio + Impact Sounds (181 CC0 files) were added. Both zips were inspected first: only audio and licence files were extracted, and the `.url` shortcuts were skipped.
- `assets/audio/catalogue.json` maps purposes (`sword_clash`, `stone_hit`, `footsteps_stone`, music `battle`/`dread`/…) to files, with optional synth layers. Episodes ask for a purpose, not a file. Music credit lines flow into each episode's report.

## 2026-12-01 — Animation system
- `renderer/engine/clips.js`: 27 clips (17 held poses, 10 actions) as keyframed joint poses with optional root motion. The engine builds a procedural base pose (idle/walk/run/jump/talk/react) and blends clips over it with fade-in/out weights. Still a pure function of time.
- Pose channels are side-mirrored (`out`, `tw`), so one clip works for either arm. Root motion is authored in the local frame (+z forward) and persists after the clip, so a character thrown backward stays where it landed.
- Track types: `walk`/`run` (with `backward`, `facing`), `jump` (ballistic arc), `clip` (`start`, `speed`, `end`, `hold`, `blendIn`, `blendOut`), and `look` with an optional pitch.
- Block characters have no knees, so kneel/crouch/sit poses are tuned so the leg ends rest on the floor.
- Staging lessons from the showcase:
  - 9:16 frames are narrow, so stage action toward or away from the camera, not across it.
  - Keep burst radius smaller than the camera distance.
  - Spark and burst lights are brief flashes, or they white out close-ups.

## 2026-12-01 — Effects system
- `renderer/engine/effects.js`: 10 effect types (fire, smoke, flow, stream, burst, aura, chain, sparks, debris, lightning). Each is a pure function of shot time built from instanced voxel cubes: deterministic, block-styled, and about 1–1.5 ms of GPU time per frame.
- Episodes declare effects per shot (`shot.effects`), placed in the world (`at`) or attached to a character part (`attach: {character, part}`, e.g. Ahan's `weapon`), with start/end fade windows. The `lightning` effect drives the location's flash.
- Episodes can now reference the locked libraries: `characters: [{id, library, state}]`, `environment: {library, location}`, plus per-shot `environment` overrides (which may switch location) and `characterStates`.
- Bug found by the showcase and fixed: a shot switching location kept the episode's default location builder.
- The shot-change detector now also hashes the referenced library files, so editing a locked design re-renders affected shots.
- Lesson learned: dark effects at night need an emissive or light component (the aura carries red embers and a red light); keep fire gain around 1.2–1.5 or it tone-maps to white.

## 2026-12-01 — Remaining Season 1 locations
- Underground sets (`temple_chamber`, `escape_passage`, `forgotten_shrine`) share masonry parts from `interiors.js`. Vardhan Fortress and the prophecy chamber are **one map**, so Ep 5 S4–S5 can move continuously from the courtyard through the sealed door. `the_deep` is a separate void.
- Story states are location parameters (door open, mural variant, root growth, seal glow, lightning, eye open), so an episode drives them over time instead of swapping sets.
- Murals are original pixel art painted in code (`murals.js`). The prophecy rider was redrawn after review because the raised sword read as a unicorn horn, which would be disrespectful for a Kalki mural.
- Lessons learned: keep panels at least 10 cm off any coplanar surface (z-fighting stripes); keep emissive below ~1 for saturated colours; large outdoor maps need a lighter fog colour, or everything crushes to black.

## 2026-12-01 — Location system (Vayugram)
- The village and temple are one connected map, because Ep 1 S5 needs the square, steps and bell in one continuous space. Variants: `burning` (Ep 1) and `ruined` (Ep 3), defined in `locations.json`.
- Locations expose named anchors (for example `temple_steps_base`, `stone_wall_hide`, `beam_house_front`) so episodes place characters by name, not raw coordinates.
- Static geometry is merged per material (`batch.js`): about 1,100 meshes become about 50 draw calls, and a 540×960 view renders in 1–6 ms. Dynamic parts (the bell pivot and the falling beam) stay separate.
- Review tool: `npm run locations` renders a layout overview plus vertical 9:16 views to `output/location-sheets/<universe>/`.
- Fire, smoke and ash are basic placeholders (emissive embers, flickering lights, particle points); the effects stage replaces them with proper effects.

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
