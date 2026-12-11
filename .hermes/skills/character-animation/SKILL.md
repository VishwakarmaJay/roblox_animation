---
name: character-animation
description: Direct character performance with the engine's clip and track system - acting beats, anticipation, holds, reactions, lip sync - and request missing engine features.
version: 1.0.0
metadata:
  hermes:
    tags: [animation, acting, performance, clips, lipsync]
    category: creative-production
---

# Character Animation (performance)

## When to Use

Writing the character tracks of a shot, fixing stiff or floaty motion, or planning new clips or engine features for performance.

## What the engine gives you

- Tracks per character per shot: `place`, `walk`/`run` (`from`, `to`, `start`, `end`, `facing`, `backward`), `jump`, `turn`, `look` (keys `[t, yawDeg, pitchDeg]`), `talk` (lip sync from the voice envelope; placed automatically for dialogue), `react` (brow lift + body hit, decays), `clip`.
- Clips (`renderer/engine/clips.js`): held poses (`sword_ready`, `sword_block`, `sword_raise`, `kneel`, `kneel_defeated`, `meditate`, `crouch`, `point`, `reach`, `hold_token`, `drag_pull`, `dragged`, `look_up`, `lift`, `curious`, `gentle_talk`, …) and actions (`sword_attack`, `sword_slam`, `thrown`, `fall`, `get_up`, `roar_transform`, `summon`, `hit_stagger`, `grab_arm`, `burst_release`). Clip options: `start`, `speed`, `end`, `hold`, `blendIn`, `blendOut`. Root motion persists.
- Faces: eyes, brows and mouth; automatic blink; brows lift on `react`. There is **no expression system yet** (angry, afraid, determined, sad).

## Acting rules

1. **One intention per beat.** Before writing tracks, say what the character wants in this shot.
2. **Anticipation → action → follow-through.** Precede big actions with a 0.15–0.3 s counter-move (crouch before a jump, pull back before a strike); let them settle afterwards (`blendOut` 0.2–0.4 s, a held pose).
3. **Never fully still.** Hold poses with a slow `look` drift or a small turn; a frozen character reads as a bug. Exception: a deliberate freeze for shock (≤0.6 s).
4. **Eyes lead.** A head `look` toward the target 0.1–0.2 s before the body turns or the line starts.
5. **Listeners act.** The person not speaking reacts: `react` on the hit word, a `look` away, a step back.
6. **Weight and scale.** Dantak moves slower with longer holds (speed 0.8–0.9); Ahan fast and direct; Mira precise, hands busy (token, reach).
7. **Lip sync.** Keep the mouth visible on the talker; if the face is turned >60° away, prefer a reaction shot. Talking while walking is fine; while running only for short shouts.
8. **Contact and space.** Check that feet land on the floor, kneels touch, nobody ends inside a wall after root motion (block characters have no knees).

## Engine requests (do not hack per episode)

When a performance needs something missing, write an `engine_requests` entry for the orchestrator, generic and data-driven. Known open request: an **`expression` track** (`neutral, angry, afraid, determined, sad, awed`) that drives brow angle, eye squash and mouth shape, blended over time.

## Verification

Preview the shot, check 3+ frames per shot on the contact sheet: pose reads in silhouette, eyes lead, listener reacts, no frozen holds, no wall clipping. Report what was checked.
