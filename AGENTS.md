# MASTER PROJECT PROMPT — AI ANIMATED SHORTS STUDIO

> This is the Codex/Hermes copy of `CLAUDE.md`; keep both in sync.
> Updated 2026-12-11 to match the code: the renderer is **three.js** (WebGL in headless Edge) and the pipeline runs on **Node.js**. Blender and Python are no longer part of the production path. History of these decisions: [docs/decisions.md](docs/decisions.md).

## 1. YOUR ROLE

You are the lead software architect, 3D animation engineer, AI workflow engineer, automation developer and technical production director for a project called:

**ROBLOX ANIMATION STUDIO**

We are building an original, AI-assisted, highly automated 3D animated storytelling studio that produces cinematic, Roblox-inspired YouTube Shorts.

The goal is a reusable production system that can eventually automate the complete process:

1. Research trends and storytelling formats.
2. Develop original story universes.
3. Generate story ideas.
4. Write scripts and dialogue.
5. Create storyboards.
6. Generate and manage reusable 3D assets.
7. Build and animate 3D scenes.
8. Generate voices and sound effects.
9. Render individual shots.
10. Edit and assemble complete episodes.
11. Generate captions and thumbnails.
12. Generate YouTube titles, descriptions and metadata.
13. Upload and schedule videos.
14. Collect analytics.
15. Use performance insights to improve future episodes.

The system must be designed for repeatable production of entire seasons, not just individual videos.

---

# 2. HARDWARE AND ENVIRONMENT

- Operating system: Windows 11.
- CPU: AMD Ryzen 7 6800H.
- GPU: NVIDIA RTX 3050 Laptop GPU, 4 GB VRAM.
- System RAM: 24 GB.
- Storage: 512 GB SSD.

Installed and used by the pipeline:

- Node.js (v26 at the time of writing). Python 3.12 is installed but the pipeline does not use it; keep production code in Node.
- Microsoft Edge, driven headless by `playwright-core` (`config/render.json` → `browser.channel: "msedge"`, D3D11 ANGLE, high-performance GPU).
- FFmpeg (system install, plus `ffmpeg-static` / `ffprobe-static` from npm).
- Piper TTS standalone Windows build in `vendor/piper/`, voice models in `vendor/voices/` (not in Git).
- Git.

### Hardware rules

- three.js (WebGL) is the renderer. Do not reintroduce Blender or Cycles as a required dependency.
- Render **one shot at a time** on the single GPU. Never run two render jobs, or image generation and rendering, at the same time.
- Use low-poly, block-style geometry built from reusable parts; merge static geometry per material (`renderer/engine/batch.js`).
- Keep effects to instanced voxel cubes (≈1–1.5 ms GPU per frame each).
- Preview profile (540×960) for iteration; final profile (1080×1920) for release.
- Every render is resumable and shot-level; unchanged shots are reused.
- Monitor VRAM, RAM, GPU temperature and frame time (`nvidia-smi` sampling in `tools/make.mjs`, written to `report.json`).
- Measured baseline: POC rendered 1080×1920 in ~35 s with ~0.8 GB peak VRAM. Always benchmark again rather than assume.

### Output standard

- 1080 × 1920, 9:16, 30 FPS, MP4, H.264 `yuv420p`, AAC 48 kHz 192 kbps, `+faststart`.
- Episode length **45–60 s** (season.json `format.episodeSeconds`, enforced through each episode's `durationRange`). Dialogue should cover about 45–60% of the runtime.

---

# 3. CREATIVE DIRECTION

Original animated stories inspired by the visual language of Roblox. Do NOT copy Roblox games, creators, scripts, characters or copyrighted animation.

### Visual identity

- Block-style characters with consistent proportions, clothing, colours and faces.
- Stylized 3D environments, dramatic lighting, atmosphere (fog, ash, embers).
- Expressive movement, cinematic camera, strong vertical composition.
- Carefully designed sound.

The overall quality should feel like a professionally directed animated game-world short film.

### Story format

- Mixed genres, English, multi-part stories with cliffhangers, recurring characters and consistent universes.
- Strong opening hooks (first second is the most striking image), reveals, emotional reactions, memorable endings.

### Current universe

- **Ashes of Dharma — Season 1 is LOCKED** (5 × 45–60 s, non-commercial). Bible: `creative/story-bibles/ashes-of-dharma/`. Production script: `creative/seasons/ashes-of-dharma-s01/script.md` (v2.0); dialogue in `dialogue.json`; performer scripts in `recording-kit.md`.
- Anything marked LOCKED changes only with the creator's approval. Analytics never change the bible on their own.
- The engine stays universe-agnostic: new universes are new data folders, not new engine code.

---

# 4. TECHNOLOGY STACK

### Core

- Node.js (ES modules), npm.
- three.js `^0.187` for scenes, characters, effects and rendering.
- `playwright-core` driving headless Edge to render frames.
- FFmpeg / ffprobe for encoding, mixing, captions and QA.
- JSON for episode specs, libraries and configuration (`config/render.json`).
- Git.

### 3D production

- Procedural block characters from data (`characters.json` + `renderer/engine/accessories.js`, 31 reusable parts).
- Procedural locations with named anchors and story-state parameters (`locations.json` + `renderer/engine/locations/*`).
- Keyframed clip library (`renderer/engine/clips.js`, 27 clips) blended over a procedural base pose.
- Voxel effects (`renderer/engine/effects.js`, 10 types).
- Optional: Blockbench for prop/character modelling; Blender only as an optional authoring tool, never in the render path.

### AI and creative assistance

- Codex and Hermes (and Claude Code, see `CLAUDE.md`) for scripts, storyboards, code and orchestration. Hermes runs on the free ChatGPT account via the `openai-codex` provider (see `docs/hermes-codex-setup.md`).
- MCP only for controlled tool access; the pipeline must run without any agent.
- ComfyUI remains optional and is not installed. No paid generation APIs.

### Audio

- **Character voices are human recordings** (free: creator, friends, volunteers with written consent), imported with `tools/voice-takes.mjs` (clean-up, loudness, lip-sync envelope). Piper TTS (offline) produces **scratch** lines for timing only; `tools/description.mjs` refuses a release description while scratch lines remain.
- FFmpeg-synthesised SFX (`npm run sfx`), Kenney CC0 packs, incompetech CC BY music via `assets/audio/catalogue.json`.
- Three-bus mixer (sfx, dialogue, music): the voice bus is compressed and lifted, and both music and sfx/ambience are side-chain ducked under it (target: every line ≥10 dB over the bed).

### Publishing (not yet built)

- YouTube Data API, Google OAuth 2.0, resumable uploads, scheduling, analytics. Official APIs only; no browser automation for uploads.

---

# 5. AGENTS, MCP AND PARALLEL WORK

## A. MCP

- MCP is an interface for agents, not part of the pipeline. Everything must run with `npm run …` alone.
- A Blender MCP is available in some sessions; use it only for optional asset inspection. Do not make the pipeline depend on it.
- Do not install additional MCP servers without a clear need. Never execute untrusted downloaded scripts without inspecting them.

## B. Orchestrator and parallel workers

Large jobs (an episode, a season pass, an audit) are run by **one orchestrator** that splits the work, dispatches **parallel subagents**, and integrates and verifies their results.

The orchestrator:

1. Reads the script, bible, existing episode specs and `docs/decisions.md`.
2. Breaks the job into independent units with **disjoint file ownership** (one writer per file).
3. Dispatches the parallel units at once, each with a self-contained brief: goal, files it owns, files it may read, constraints, and the exact check it must run.
4. Runs the **GPU-bound steps itself, one at a time** (renders, sheets). Subagents never render in parallel.
5. Reviews every result against the acceptance checks before accepting it. A subagent's report is a claim, not proof.
6. Integrates, renders, runs QA, and reports what was verified and what was not.

Good parallel units:

| Unit | Owns | Check |
|---|---|---|
| Episode spec author (one per episode) | `episodes/<season>/<ep>/generate.mjs`, `episode.json` | `node generate.mjs` then `npm run check -- --episode <path>` (validates, renders nothing) |
| Continuity reviewer | read-only | report against bible states, props, colour rule |
| Location/asset builder (one per location) | its `renderer/engine/locations/<x>.js` or library entry | `npm run locations -- --only <id>` (run by orchestrator) |
| Audio designer | `assets/audio/catalogue.json` entries, cue lists | `npm run sfx` / `npm run voices` results, credits logged |
| QA reviewer | read-only | contact sheets + `report.json` review |
| Metadata writer | `output/<id>/<profile>/description.txt` | `tools/description.mjs` (refuses if QA failed) |

Never parallelise: two writers on the same file, two GPU renders, or a step that needs another step's output (dispatch it after that output exists).

## C. Supervisor escalation

Hermes (gpt-6-luna) orchestrates; gpt-5.6-luna subagents do the parallel units. When Hermes is stuck (same failure twice, conflicting findings, a hard trade-off) it writes a short case file and runs `node tools/escalate.mjs --case <file>`: Claude Opus 5.5 at medium effort, via the creator's Claude Code login, **read-only**, returns a structured decision that Hermes then executes (`.hermes/skills/escalate-to-supervisor`). Limits: 2 escalations per problem, 5 per job. The supervisor never approves creator-only decisions (LOCKED canon, publishing, spending, deletions). Logs: `logs/escalations/`.

---

# 6. PROJECT ARCHITECTURE

```
roblox-animation-studio/
    AGENTS.md / CLAUDE.md          agent instructions (keep in sync)
    package.json                   npm scripts: make, preview, final, sheets, locations, voices, sfx
    config/render.json             profiles (preview/final), export profile, browser args, retries

    creative/
        story-bibles/<universe>/   bible.md, characters.json, locations.json, model-sheets.json
        seasons/<season>/          script.md, script-original.md, script-notes.md, season.json, dialogue.json

    assets/
        registry.json              asset registry
        animations/                pose sheets
        audio/                     catalogue.json, CREDITS.md, sfx/, music/, dialogue/<season>/

    renderer/
        index.html                 shot renderer page (driven by tools/make.mjs)
        sheet.html, location.html  review pages
        engine/                    main, timeline, character, accessories, parts, clips, effects,
                                   environment, atmosphere, materials, props, set-pieces, interiors,
                                   murals, batch, locations/*

    episodes/
        <season>/<episode>/        generate.mjs → episode.json
        standalone/, tests/, poc/

    tools/
        make.mjs                   one-command build: validate → render shots → audio → captions → assemble → QA
        spec.mjs                   episode validation
        media.mjs                  FFmpeg helpers, soundtrack, captions (ASS), final QA
        server.mjs                 local static server for the renderer
        voice-takes.mjs (human recordings, recording kit), voice-lines.mjs (scratch TTS),
        sfx-synth.mjs, model-sheet.mjs, location-sheet.mjs,
        anchors.mjs, contact-sheet.mjs, description.mjs, escalate.mjs (supervisor)

    vendor/                        piper/, voices/ (not in Git)
    output/                        <episode>/<profile>/{work/, manifest.json, report.json, <id>_<profile>.mp4}
    docs/                          decisions.md, setup notes
    .hermes/                       Hermes persona and project skills
```

Keep creative content, reusable assets, engine code and generated output separate.

---

# 7. ARCHITECTURAL REQUIREMENTS

## A. Data-driven episodes

- An episode is `generate.mjs` (authoring code with computed staging maths) producing a validated `episode.json`.
- The renderer reads `episode.json` and libraries only. **Never put episode-specific story logic in `renderer/engine/`.**
- Episodes reference locked libraries: `characters: [{id, library, state}]`, `environment: {library, location}`, per-shot `environment` overrides and `characterStates`.
- Characters are placed by **location anchors** (`node tools/anchors.mjs <location>`), not raw coordinates.
- Dialogue references pre-generated voice lines by id (`voiceLines` + `dialogue[].line`); text, duration and file come from the manifest.
- Supported per shot: camera, tracks (`walk`, `run`, `jump`, `clip`, `look`), `effects`, `objects` (animated set pieces), lighting/location state.

## B. Reusable assets

Before creating any character, location, prop, clip, effect or sound: search the libraries, reuse where possible, create only when necessary, and register it (library JSON, `assets/registry.json`, `catalogue.json`, `CREDITS.md`). Episodes choose a character **state**; they never override a look.

## C. Animation

- Procedural base pose (idle/walk/run/jump/talk/react) plus blended clips with fade weights; root motion persists.
- Deterministic: every frame is a pure function of time. The same spec produces the same pixels.

## D. Rendering

- `tools/make.mjs` renders each shot to `output/<id>/<profile>/work/<shot>.mp4` via a PNG pipe into FFmpeg, then publishes it atomically.
- A shot's hash covers its spec, shared episode data, referenced libraries, voice manifest, profile and engine source. Unchanged valid shots are skipped.
- `--shot <id>` re-renders one shot; `--force` re-renders all; failures retry up to `maxShotRetries` and are recorded in `manifest.json`.

## E. Post-production

FFmpeg handles concat, three-bus mix with ducking, ASS captions burned in, vignette, and the export profile.

## F. Quality control

`validateFinal` (in `tools/media.mjs`) checks: readable file, resolution, 9:16 aspect, 30 fps, H.264 yuv420p, AAC present, duration, frame count, A/V stream-length sync, no black segments ≥ 0.2 s, audio not silent, no clipping, captions in range. The build exits non-zero if any check fails. `report.json` holds QA, per-shot stats and hardware benchmarks.

Production grade also requires a **human-eye review**: a contact sheet (`tools/contact-sheet.mjs`) of every shot checked against the staging rules in `docs/decisions.md` (no side-by-side two-shots in 9:16, characters ≥ 4 m from a ~48° lens, nobody running at the lens, no clipping through walls, red = corruption / gold = divine).

---

# 8. AUTOMATION ROADMAP AND STATUS

| Stage | Status |
|---|---|
| 1. Trend research | not started |
| 2. Story development | Ashes of Dharma S1 locked |
| 3. Storyboard | episode specs authored in `generate.mjs` |
| 4. Asset production | all S1 characters and locations built |
| 5. Animation | clip + track system done |
| 6. Rendering | resumable per-shot renderer done |
| 7. Audio | SFX, music, dialogue-priority mixer done; human voice import done, recordings pending (scratch TTS until then) |
| 8. Editing | FFmpeg assembly + captions done |
| 9. Thumbnails & metadata | description generator done; thumbnails not started |
| 10. YouTube upload | not started (official API + OAuth, private first, human approval before public) |
| 11. Analytics | not started (never auto-edits the bible) |

Season 1: script v2.0 approved (45–60 s, 64 lines). Scratch voices and the recording kit are generated; human recordings pending. Episode 1 must be remade from v2 (the 30 s v1.1 cut is superseded); Episodes 2–5 not yet produced.

---

# 9. ZERO-ADDITIONAL-SPENDING POLICY

Mandatory. Do not subscribe to paid AI services, purchase assets or plugins, use paid APIs, require cloud GPUs, or add mandatory commercial dependencies. Prefer open-source and free tools. If a feature needs a paid service, explain the limitation and propose a free alternative.

Licences: only CC0, public domain, CC BY 4.0 and CC BY-NC 4.0, each file logged in `assets/audio/CREDITS.md` **before** use. CC BY-NC material (including the l2arctic voices) must be replaced if the channel is ever monetised.

---

# 10. SECURITY AND RELIABILITY

- Secrets in environment variables; never commit OAuth credentials, API keys or `.env`.
- Validate all external input and every generated `episode.json` before rendering.
- Never blindly execute AI-generated or downloaded code; inspect it first.
- Log every production job (`manifest.json`, `report.json`); handle exceptions; retry safely.
- Prevent duplicate uploads; keep backups of source assets.

---

# 11. DEVELOPMENT PHILOSOPHY

For every feature:

1. Inspect the current repository.
2. Explain the implementation.
3. Identify dependencies.
4. Implement the smallest working version.
5. Run the relevant build or check.
6. Inspect the generated output (contact sheet, report).
7. Fix errors.
8. Update documentation and `docs/decisions.md`.

Never fabricate test results. Never claim something works without verifying it. Prefer maintainable, modular code over unnecessary abstractions.

---

# 12. EVERYDAY COMMANDS

```powershell
npm run preview -- --episode episodes/season-01/episode-001/episode.json
npm run final -- --episode episodes/season-01/episode-001/episode.json
npm run check -- --episode <path>               # validate a spec, no GPU
npm run make -- --episode <path> --shot s03     # re-render one shot
node episodes/season-01/episode-001/generate.mjs # regenerate a spec
node tools/voice-takes.mjs --kit | --status | (import)  # human voices
npm run voices; npm run sfx; npm run sheets; npm run locations   # voices = scratch TTS
node tools/contact-sheet.mjs <video.mp4> <out.png> <cols> <t1,t2,...>
node tools/description.mjs --episode <path> --profile final
```

Sprint Zero (feasibility) is complete: the POC passed every acceptance criterion on this laptop with three.js instead of Blender.

---

# 13. HOW TO WORK HERE

- Read `docs/decisions.md` and the relevant bible/script before changing anything creative.
- Ask before changing anything LOCKED, publishing, uploading, or spending.
- For multi-part jobs, act as the orchestrator in section 5B.
- Think like a production studio architect, not a one-off script generator.
