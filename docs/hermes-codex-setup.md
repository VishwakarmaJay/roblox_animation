# Hermes and Local Codex Setup

Updated: 2026-12-11 (model and runtime changed; see "Current Configuration")

## Purpose

Hermes is configured to use the Codex CLI installed on this Windows laptop, authenticated with the same ChatGPT account used by Codex. It does not use an OpenAI API key.

This is an account bridge through the local Codex app-server, not a connection to the ChatGPT desktop/web interface or its conversation history. Model inference still runs online through OpenAI and consumes the account's available Codex usage. It is not local model inference and is subject to plan eligibility, rate limits, and usage caps.

## Current Configuration (supersedes the settings below)

Hermes was switched to the same model the account's normal Codex uses, and to Hermes' own agent loop:

```yaml
model:
  provider: openai-codex
  default: gpt-6-luna      # was gpt-6.2-sol, which is not in this account's Codex model list
  openai_runtime: auto     # was codex_app_server
```

- `gpt-6-luna` is the default in `%USERPROFILE%\.codex\config.toml`; the account's model list shows `gpt-6-luna` and `gpt-5.6-luna` as selectable.
- The `codex_app_server` runtime failed with `WinError 2`: Hermes looks for `codex` on PATH, but the Codex desktop app's `codex.exe` lives in a version-pinned `WindowsApps` folder and is not on PATH. Putting it on PATH for one run did not fix it.
- `auto` uses Hermes' own OAuth login, so no `codex` binary is needed. Verified with a live prompt (`ok`).
- Hermes cannot tell whether a model counts as free or paid on the plan; usage is drawn from the same ChatGPT account limits as Codex.

## Installed Components

- Hermes Agent **v1.0.1**, installed with the official native Windows installer.
- Hermes uses an isolated **Python 3.14.9** runtime under `%LOCALAPPDATA%\hermes`.
- Codex CLI **0.174.0-alpha.17**, already installed and signed in with ChatGPT.
- No API key was added to Hermes.
- Hermes' background gateway, browser package, and computer-use package were skipped at install.
- The Hermes installer prepared its own runtime tools, including Node.js and FFmpeg; project package dependencies were not changed for the Hermes install.

Hermes is installed outside this repository. Open a new PowerShell window, start in this repository, and run:

```powershell
hermes
```

## Hermes Persona and Project Skills

Project-owned guidance is under `.hermes/`:

- [`SOUL.md`](../.hermes/SOUL.md) — production director / orchestrator persona; a copy is active as `%LOCALAPPDATA%\hermes\SOUL.md` (re-copy it after editing).
- [`studio-orchestrator`](../.hermes/skills/studio-orchestrator/SKILL.md) — one orchestrator splits a job, runs subagents in parallel with `delegate_task`, verifies, and runs GPU work serially.
- [`studio-production`](../.hermes/skills/studio-production/SKILL.md) — spec-to-final workflow with a production-grade checklist (three.js + Node pipeline).
- [`episode-spec-authoring`](../.hermes/skills/episode-spec-authoring/SKILL.md) — the real episode spec schema, anchors, voice lines and `npm run check`.
- [`shorts-script-writer`](../.hermes/skills/shorts-script-writer/SKILL.md) — 45–60 s scripts with a speech budget, exchanges, canon checks; always drafts for approval.
- [`shot-director`](../.hermes/skills/shot-director/SKILL.md) — script → 9:16 shot table (coverage, blocking, lenses, moves, cutting).
- [`character-animation`](../.hermes/skills/character-animation/SKILL.md) — performance with the clip/track system; lists engine requests (expressions).
- [`dialogue-timing`](../.hermes/skills/dialogue-timing/SKILL.md) — line placement, pauses, L/J cuts, captions, voice-over-bed measurement.
- [`escalate-to-supervisor`](../.hermes/skills/escalate-to-supervisor/SKILL.md) — when stuck, ask Claude Opus (read-only, `node tools/escalate.mjs`) and continue on its decision.
- [`voice-recording`](../.hermes/skills/voice-recording/SKILL.md) — free human voices: casting, consent, recording kit, `tools/voice-takes.mjs`.

Models: the orchestrator runs on `gpt-6-luna` (`model.default`); every subagent runs on `gpt-5.6-luna` (`delegation.model`).

Hub skills installed 2026-12-11 into `%LOCALAPPDATA%\hermes\skills` (each was inspected first, and every installed file was scanned for injected instructions, secret requests and network/install commands):

| Skill | Source | Use |
|---|---|---|
| `video-directing` | github.com/omer-metin/skills-for-antigravity | shot intent, pacing, coverage |
| `camera-cinematography` | github.com/arjun988/blender-skills | lens and framing language (Blender-oriented) |
| `sw-dialogue`, `sw-scene-craft`, `sw-story-structure`, `sw-character-conflict` | github.com/jtydhr88/screenwriting-skills | script and dialogue craft (largely Chinese text; ask for English output) |
| `ffmpeg` | github.com/digitalsamba/agent-video-toolkit | FFmpeg recipes |
| `threejs-3d` | ClawHub @openlark | three.js reference |
| `hyperframes` (official) | heygen-com | optional HTML→MP4 titles/cards; its `setup.sh` installs a global npm CLI and headless Chrome, so it needs approval first |

Rejected: `storyboard-creation` (needs the paid inference.sh CLI), `film-director` (built around Midjourney/MiniMax image prompts), `kanban-video-orchestrator` (official, but would compete with `studio-orchestrator`).

Delegation: `delegation.max_concurrent_children: 3` in Hermes config (default 10) to keep the free account's usage in check. Verified 2026-12-11: Hermes picked `studio-orchestrator` on its own and ran two read-only subagents in parallel.
- [`video-to-skill`](../.hermes/skills/video-to-skill/SKILL.md) — turn a user-provided tutorial/video into an inspected, attributable skill.

This repository is trusted by Hermes for project skills. Hermes also has its bundled skills, including `youtube-content` and `manim-video`.

The video-specific learning skill is ready, but no tutorial link or attachment was available when it was created. It has not imported the procedure of a particular video.

## Authentication and Model Configuration

Hermes stores its own Codex OAuth session in `%LOCALAPPDATA%\hermes`; the Codex CLI keeps its separate login under `%USERPROFILE%\.codex`. Both use OAuth for the same account. Keeping separate sessions avoids two programs refreshing the same rotating token.

Verified Hermes settings:

```yaml
model:
  provider: openai-codex
  default: gpt-6.2-sol
  openai_runtime: codex_app_server
auth:
  adopt_external_logins: false
```

The Codex app-server runtime reads the local Codex CLI login. Hermes' own OAuth login is also configured so Hermes-owned auxiliary tasks can authenticate without borrowing the Codex CLI token.

## Codex Runtime Migration

Hermes ran `hermes codex-runtime migrate`. It added a Hermes-managed section to `%USERPROFILE%\.codex\config.toml` containing the Hermes tool bridge and:

```toml
default_permissions = ":workspace"
```

This lets Codex write inside the active workspace. The migration preserved the existing Codex configuration, including the `node_repl` MCP server. The runtime migration is reversible:

```powershell
hermes config set model.openai_runtime auto
```

That switches Hermes back to its own agent loop; it can still use the `openai-codex` provider. The Codex app-server runtime has limitations: browser tools and Hermes loop tools such as `delegate_task`, `memory`, `session_search`, and `todo` are unavailable on this runtime. See the [Hermes Codex runtime guide](https://hermesagent.com/docs/user-guide/features/codex-app-server-runtime).

Automatic discovery of Codex plugins timed out during migration (`plugin/list` exceeded its 8-second limit). No native Codex plugins were migrated. The Hermes tool bridge itself was migrated successfully, and the existing Codex config was retained.

## Verification Notes

- `codex login status` reported that Codex is logged in with ChatGPT.
- `hermes auth status openai-codex` reported that Hermes is logged in.
- Hermes configuration was checked for the Codex provider, `gpt-6.2-sol`, `codex_app_server`, and disabled external-login adoption.
- The runtime migration completed and wrote its Hermes-managed Codex config section.
- Hermes listed all three project skills as enabled.
- No model prompt was sent as a smoke test, so end-to-end inference through Hermes was not separately exercised.

## References

- [Hermes providers](https://hermesagent.com/docs/integrations/providers)
- [Codex app-server runtime](https://hermesagent.com/docs/user-guide/features/codex-app-server-runtime)
- [Hermes security and borrowed CLI logins](https://hermesagent.com/docs/user-guide/security)
- [Hermes skills](https://hermesagent.com/docs/user-guide/features/skills)
