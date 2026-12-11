# Ashes of Dharma — Story Bible

**Status:** LOCKED as Season 1 (approved by the creator on 2026-12-01).
**Production script:** [script.md](../../seasons/ashes-of-dharma-s01/script.md) (v2.0, approved 2026-12-11). Earlier: [script-v1.1.md](../../seasons/ashes-of-dharma-s01/script-v1.1.md) and the creator's original [script-original.md](../../seasons/ashes-of-dharma-s01/script-original.md).
**Format:** 5 episodes × 45–60 s (changed from 30 s on 2026-12-11), vertical 9:16 Shorts, English, block-style 3D.
**Use:** non-commercial. This matters for licensing (see [Audio and voice sources](#audio-and-voice-sources)).

Changing anything marked **LOCKED** needs the creator's approval. Analytics alone must never change this bible.

---

## 1. Premise

The seven kingdoms were once bound together by the golden wheel of Dharma. Now King Vairaj secretly drains life from his own villages to feed black crystals. His commander Dantak erases any village that resists. Ahan, a stubborn village warrior, and Mira, a temple-wise young woman, uncover the "King's Harvest". Ahan is marked by the corruption and learns that anger feeds it. He awakens an ancient divine fire (Agni Attunement) through discipline instead. Defeating Dantak reveals that the king is only the first servant of something far older waking beneath the fortress.

**Theme:** strength through discipline, not rage. Corruption feeds on anger; divine fire answers calm.

## 2. World rules (LOCKED)

| Rule | Meaning | Visual language |
|---|---|---|
| The Golden Wheel | The seven kingdoms are spiritually linked by Dharma. | Gold (#ffb52e) circular motifs, mural art |
| Corruption | Spreads as black veins through land, kingdoms and bodies. | Black lines with a dull red pulse (#ff2a1a) |
| The King's Harvest | Life energy is pulled from villages into black crystals. | Small golden motes flowing into black crystal |
| The Mark | Corruption inside a person grows brighter with anger. | Black veins on Ahan's right arm, from wrist toward elbow |
| Agni Attunement | Ancient divine fire awakened by calm and discipline. | Warm golden flame, never red |
| The temple bell | Rings by itself when divine power stirs. | Bronze bell, deep tone, ash flowing upward |
| Ash direction | Falling ash = corruption winning. Rising ash = the divine calling. | Black particles; direction carries meaning |
| The Old One | Something ancient beneath Vardhan Fortress; the king serves it. | Only ever an enormous eye in darkness (Season 1) |

**Colour rule:** red glow belongs only to corruption, gold only to the divine. Never mix them on one character, except Ahan's arm in Eps 4–5, where the conflict is the point.

## 3. Characters (LOCKED designs)

Exact colours and proportions live in [characters.json](characters.json), which the engine reads. Designs translate the script's descriptions into block style.

### Ahan, hero (~25)
- **Look:** warm brown skin; black hair tied back in a short block ponytail; dark indigo tunic; brown leather chest plate and shoulder pads; dark trousers; worn boots; leather wrist guards; plain steel sword.
- **Personality:** brave, protective, stubborn; quick to anger (this is his flaw).
- **Arc:** rage → defeat → corruption → discipline → controlled power.
- **Continuity states:**
  - Ep 1: clean.
  - Ep 2: light injuries.
  - Ep 3: damaged armour, then the mark appears.
  - Ep 4: right sleeve torn, mark from wrist toward elbow.
  - Ep 5: mark visible, sword wrapped in golden flame.

### Mira, deuteragonist (~19)
- **Look:** brown skin; long black hair in a block braid; cream traditional clothing; maroon shawl; copper jewellery; copper temple token (her key prop).
- **Personality:** intelligent, observant, courageous; knows the old temples.
- **Arc:** reads the signs and finds the truth. She is the one who understands what is happening.
- **Prop rule:** the copper token is always on her.

### Dantak, antagonist commander
- **Look:** ~1.2× hero height, bulky; black iron armour with bronze trim; dark helmet; glowing red eyes; black corruption symbol on the chest (red rim when active); heavy dark sword.
- **Personality:** cruel, controlled, certain of victory. Becomes desperate in Ep 5.
- **Variant (Ep 5):** "transformed" adds black spikes from the armour, a brighter chest symbol and chains.
- **Season end:** defeated, corruption leaves him, and he is afraid of what is waking.

### Corrupted soldiers (shared template)
- One design, reused everywhere: dark armour, black helmet with no visible face, red glowing eyes, sword or spear. Never named, never individual.

### Villagers (background)
- 4 recolour variants of one simple body in earthy cloth colours. Non-speaking; they only scream.

### King Vairaj
- **Season 1:** silhouette only, never lit, never speaks. Crown outline readable.

## 4. Locations

| ID | Name | Episodes | Notes |
|---|---|---|---|
| `vayugram_village` | Vayugram village | 1, 3 | Burning houses, carts, broken walls, falling ash. Ep 3 reuses it as ruined and smouldering. |
| `vayugram_temple` | Ancient stone temple + bell | 1, 2, 3 | Sandstone; the bell tower is the key landmark. |
| `temple_chamber` | Hidden underground chamber | 2 | Stone door with token slot, seven-kingdom mural, black crystal, floor channels. |
| `escape_passage` | Underground passage | 3, 4 | Narrow stone tunnel. |
| `forgotten_shrine` | Forgotten shrine | 4 | Broken shrine, glowing carvings, corruption roots. |
| `vardhan_fortress` | Fortress courtyard + throne | 5 | Black clouds, banners, sealed royal gate. |
| `prophecy_chamber` | Prophecy chamber | 5 | Mural of seven kingdoms and a divine rider on a white horse. |
| `the_deep` | Darkness beneath the fortress | 5 | Pure darkness and one enormous eye. |

All place names are fictional. No real temple, kingdom or dynasty is depicted.

## 5. Cultural and religious guidelines (LOCKED)

- Dharma, Agni and Kalki are real religious concepts. They are treated with respect, as mythology that inspires the world, never as jokes or villains.
- Kalki appears only as mural art and is named in one closing line. He is never animated, voiced or shown fighting in Season 1.
- Temples are sacred places of power. No destruction of deity imagery on screen.
- No real-world religious or political group is portrayed as the corruption.

## 6. Voices

**Releases use human recordings** (creator decision, 2026-12-11): free performers with written consent, imported with `tools/voice-takes.mjs`. Casting notes are in `voice.human` in [characters.json](characters.json).

The Piper voices below were LOCKED on 2026-12-01 and are now **scratch voices** for timing and animatics only.

| Character | Voice | Processing |
|---|---|---|
| Ahan | l2arctic speaker **ASI** (Hindi-L1 male) | none |
| Mira | l2arctic speaker **TNI** (Hindi-L1 female) | none |
| Dantak | **john** (public domain), slowed 15% | pitch −3.4 semitones, low boost, short echo |
| Soldiers, villagers, King Vairaj | no lines in Season 1 | — |

## 7. Audio and voice sources

Only these sources, with every file logged in `assets/audio/CREDITS.md` (source URL, author, licence):

| Source | Licence | Use for |
|---|---|---|
| Piper voice **l2arctic** | CC BY-NC 4.0 (non-commercial, credit required) | Ahan, Mira |
| Piper voices **john**, **norman** | Public domain | Dantak |
| Kenney.nl audio packs (RPG Audio, Impact Sounds) | CC0 | Sword clashes, impacts, footsteps, chains |
| incompetech.com (Kevin MacLeod) | CC BY 4.0, credit required | Orchestral / dark music |
| FreePD.com | Public domain | Music beds |
| OpenGameArt.org | Per-asset (CC0 / CC-BY only) | Extra SFX/music; check each file |
| Freesound.org | Per-sound (CC0 / CC-BY / CC-BY-NC) | Screams, fire, bell; needs the creator's own free account to download |
| FFmpeg-synthesised | Ours | Wind, drones, rumbles, stings |

**Credit rule:** every episode description must include the credits its audio requires (CC BY, CC BY-NC).
**Non-commercial rule:** l2arctic voices and any CC-BY-NC sound would have to be replaced before the channel is ever monetised.
