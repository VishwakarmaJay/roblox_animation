---
name: episode-spec-authoring
description: Create and validate data-driven episode shot specifications.
version: 1.0.0
metadata:
  hermes:
    tags: [story, storyboard, json, continuity]
    category: creative-production
---

# Episode Specification Authoring

## When to Use

Use when creating or editing an episode JSON, storyboard, shot list, dialogue timing, captions, transitions, or continuity notes.

## Procedure

1. Inspect existing schemas, sample episodes, asset registries, and story bible. Ask for essential creative decisions only when they cannot be inferred; otherwise leave the universe and identity open.
2. Express story intent as data, not renderer-specific code. Include required episode identifiers, duration, characters, environments, props, scenes, shots, camera presets, actions, dialogue, audio cues, captions, transitions, and timing where supported by the schema.
3. Keep time units explicit and deterministic. Ensure shot ranges, dialogue, audio cues, captions, and transitions fit within the episode and do not conflict.
4. Reference registered assets by stable IDs. Avoid inventing asset IDs that are absent from the registry.
5. Preserve continuity and originality. Flag uncertain canon instead of silently making it permanent.
6. Validate against the existing project schema or validator. If there is no validator, describe the gap instead of claiming validation passed.

## Pitfalls

- Do not put narrative decisions into engine conditionals.
- Do not duplicate dialogue in multiple timing sources without a clear authority.
- Do not silently replace prior canon or working edits.
- Do not borrow scripts, characters, designs, or signature scenes from existing works.

## Verification

Check required fields, asset references, timing bounds, ordering, and schema validity. Report the exact validator or check used.
