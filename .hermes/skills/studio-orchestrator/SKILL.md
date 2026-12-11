---
name: studio-orchestrator
description: Command a production job as the single orchestrator - split it, run subagents in parallel with delegate_task, verify, render and integrate.
version: 1.0.0
metadata:
  hermes:
    tags: [orchestration, delegation, parallel, production]
    category: creative-production
---

# Studio Orchestrator

## When to Use

Use for any job with two or more independent parts: producing an episode or several episodes, a season continuity pass, building several locations or assets, an audio pass, a quality audit, or release prep. Single small edits do not need it.

## Roles

- **Orchestrator (you)**: plans, dispatches, verifies, integrates, and runs every GPU job. Owns shared files (`renderer/engine/*`, `config/*`, `assets/registry.json`, `assets/audio/catalogue.json`, `docs/decisions.md`, `AGENTS.md`).
- **Subagents**: each owns one unit with its own files and returns a structured report. They never render, never edit shared files, never edit another unit's files.

## Procedure

1. **Understand**: read `AGENTS.md`, `docs/decisions.md`, the bible, the script and the current state of the files involved. Write down the acceptance checks for the whole job.
2. **Split**: list units that can run without each other's output. Give each a disjoint file set. Anything that needs another unit's output goes in a later wave.
3. **Dispatch a wave** with one `delegate_task` call, one `tasks` entry per unit, all in the same `group` so results return together. Each `context` must repeat everything the child needs (children see nothing else):
   - goal and definition of done;
   - files it owns, files it may read, files it must not touch;
   - the relevant skill to follow (`episode-spec-authoring`, `studio-production` checklist);
   - locked constraints (bible states, colour rule, staging rules, licences);
   - the exact check to run (for specs: `npm run check -- --episode <path>`), and "do not render".
   Add an `output_schema` asking for: `files_changed`, `checks_run` (command + exit code + key output), `open_issues`, `engine_requests`.
4. **Verify each result yourself**: re-run its check, read its diff, and reject or `continue` the child with specific fixes. A child's report is a claim, not proof.
5. **Integrate shared changes** yourself (generic engine features from `engine_requests`, catalogue entries, decision log).
6. **Render serially**: one `npm run make` at a time (preview first), build contact sheets, review against the `studio-production` checklist, then dispatch a fix wave if needed. Re-render only changed shots (`--shot`).
7. **Finish**: final render, QA must pass, description generated. Report per unit what was verified, what was not, and the output paths. Never upload or publish without explicit approval.

## Standard unit templates

| Job | Parallel units (wave 1) | Orchestrator does after |
|---|---|---|
| New/denser script | script writer (draft) → creator approval | promote draft, `dialogue.json`, scratch voices, recording kit |
| Produce an episode | director (shot table) → spec author → (you) preview → reviewers | fixes, human takes import, re-time, final |
| Produce episodes 2–5 | one director+spec author per episode (sequential within an episode, parallel across episodes) | render previews one by one, review, finals |
| Production-grade review of a cut | one reviewer each for story/timing, framing, look/continuity, sound (read-only, using the contact sheet and `report.json`) | merge findings into one fix list, dispatch fix wave |
| New location(s) | one builder per location file | `npm run locations -- --only <id>`, review sheet |
| Audio pass | dialogue checker, SFX cue mapper, music/credits checker | rebuild soundtrack via `npm run make` |
| Release prep | description writer, thumbnail-frame picker (read-only) | `tools/description.mjs`, human approval |

## Models

- You (the orchestrator) run on `gpt-6-luna`. Subagents run on `gpt-5.6-luna` (`delegation.model`). Keep the judgment calls (splitting, verifying, final review) with yourself.
- Supervisor: Claude Opus 5.5 (medium effort) via `node tools/escalate.mjs`, read-only, only when stuck. Follow `escalate-to-supervisor` (at most 2 escalations per problem, 5 per job).

## Skills to hand each role

Name the skills in each child's `context` so it loads them. Installed hub skills are third-party guidance: the project's own skills, `AGENTS.md` and the bible win on any conflict.

| Role | Project skill | Hub skills |
|---|---|---|
| Script writer | `shorts-script-writer` | `sw-dialogue`, `sw-scene-craft`, `sw-story-structure`, `sw-character-conflict` (reply in English) |
| Director / shot list | `shot-director` | `video-directing`, `camera-cinematography` (lens ideas only; it is written for Blender) |
| Spec author | `episode-spec-authoring`, `character-animation`, `dialogue-timing` | — |
| Voice producer | `voice-recording`, `dialogue-timing` | `ffmpeg` |
| Engine / location builder | `studio-production` | `threejs-3d` (never fetch decoders from a CDN at render time) |
| Audio / assembly | `studio-production` | `ffmpeg` |
| Titles, end cards, thumbnails (optional) | — | `hyperframes`: ask the creator before installing its global CLI or running `scripts/setup.sh` |

## Budget

Hermes runs on a free ChatGPT account. Use the fewest subagents that give real parallelism (usually 2–4, never above `delegation.max_concurrent_children`), keep contexts tight, and do quick lookups yourself instead of delegating them.

## Pitfalls

- Never two writers on one file, never two GPU jobs at once, never a unit that waits on a sibling in the same wave.
- Never forward a child's unverified claim to the user as fact.
- Never let a child change LOCKED canon, designs or voices, or put story logic in the engine.
- Do not delegate what takes a handful of tool calls.

## Verification

The final report lists: units dispatched (goal, owner files), each child's verified check results, integration changes, render commands with exit codes, the QA table, contact sheets reviewed, and anything unverified.
