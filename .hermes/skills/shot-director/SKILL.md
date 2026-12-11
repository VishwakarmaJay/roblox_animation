---
name: shot-director
description: Turn an approved script into a directed 9:16 shot list - coverage, blocking, lenses, camera moves, cutting rhythm - ready for episode-spec-authoring.
version: 1.0.0
metadata:
  hermes:
    tags: [directing, storyboard, cinematography, blocking, editing]
    category: creative-production
---

# Shot Director

## When to Use

After a script is approved and before `generate.mjs` is written; or when a review says a scene is static, confusing or flat.

## Inputs

- The approved script section, the bible, location anchors (`node tools/anchors.mjs <location>`), the clip list (`renderer/engine/clips.js`), and the staging rules in `docs/decisions.md`.
- Third-party craft references: `video-directing`, `camera-cinematography` (lens ideas only; it is written for Blender).

## Procedure

1. **Beat the scene.** For each line or action, name the beat (want, obstacle, turn) and whose scene it is.
2. **Choose coverage.** One establishing image per location, then mostly singles and over-the-shoulders. Shot length: 1.2–3.5 s typical; one long shot per episode at most (≤6 s) and it must move.
3. **Block in depth.** Stage toward or away from the camera, never across a 9:16 frame. No side-by-side two-shots; use OTS with ~34° fov from further back. Keep characters ≥4 m from a ~48° lens. Place everyone by anchors.
4. **Lens and move per shot.** Wide 55–70° for geography, 40–48° for singles, 30–36° for tension and OTS. Every shot either moves (push, drift, orbit, track) or holds on purpose. Motivate moves by character motion or a reveal.
5. **Reaction first.** Show the face reacting before (or instead of) what they react to. Give every important line a listener shot or a held reaction ≥0.4 s.
6. **Cut on action and on sound.** Use L/J cuts: let a line start over the previous shot's end or carry over the next one (`dialogue-timing`).
7. **Composition.** Subject's eyes in the upper third; keep the lower 25% clear for captions; one point of light on the subject (rim, fire, effect) so night scenes read.
8. **Colour logic.** Red glow = corruption, gold = divine (bible). Use gold to mark sacred beats, even as a small light.
9. **End frame.** The cliffhanger image holds ≥2 s, captions readable.

## Output

A shot table per scene: id, duration, location/anchor, lens (fov), camera start→end, characters and their actions (clips/tracks), line ids and offsets, effects, sound cues, intent (one phrase). Hand it to the `episode-spec-authoring` subagent.

## Pitfalls

- Static medium shots while someone talks for 4 s.
- Fights where the hit happens off-axis or in the dark. Each strike needs a readable silhouette and a sound.
- Crossing the line: keep screen direction consistent within a scene.
- Characters reduced to specks in wides; use a closer wide or a foreground element.

## Verification

Check the table: total = target length, every line has a shot, no two-shots side by side, every shot has an intent and a lens, the hook and end frame are named. After the preview render, check the contact sheet against this table.
