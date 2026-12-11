# Ashes of Dharma — Season 1 Script (v2.0, production script)

**Status:** LOCKED. Approved by the creator on 2026-12-11. This is the version production uses.
**Previous versions:** [script-v1.1.md](script-v1.1.md) (30 s episodes, LOCKED 2026-12-01) and the creator's original [script-original.md](script-original.md).
**Why v2:** the review of Episode 1 found too little dialogue (5 lines, 34% of runtime), no character introductions, no back-and-forth, and a weak first second. Episodes are now **45–60 s** (targets 54–58 s), with about **45–60% of the runtime spoken**.
**Kept from v1.1:** premise, world rules, characters, arcs, locations, cultural rules, every scene's purpose and order, all on-screen text and every v1.1 line (two lightly edited, see the checklist at the end). Kalki is named once, in Ahan's closing line of Episode 5.
**Voices:** final audio is human-recorded (see [recording-kit.md](recording-kit.md)). Piper lines are scratch for timing only.
**Dialogue data:** every line id below is an entry in [dialogue.json](dialogue.json).

Format of a line: `id` · CHARACTER *(direction)*: "text".

---

## EPISODE 1 — THE LAST BELL (target 54 s)

**Hook (first second):** the temple bell swinging by itself in smoke, one deep toll.

### Scene 1 – The Burning Village – 0:00–0:07
- **Picture:** 1 s close-up of the bell tolling alone; then the aerial descent over the burning village; soldiers drag villagers.
- **Sound:** single bell toll on the cut, then wind, fire, distant screams (non-verbal).
- **On-screen text:** "THE AGE OF DHARMA IS FALLING..." (0:01–0:06)
- **Dialogue:** none.

### Scene 2 – The Rescue – 0:07–0:17
- **Picture:** Mira helps a fallen villager; the burning beam drops toward her; Ahan sprints in and shoves it aside; both on the ground, coughing; he pulls her up.
- `e1_l01` · AHAN *(sprinting, shouting)*: "Mira! Down!"
- *(beam impact, 1 s of breath)*
- `e1_l02` · MIRA *(shaken, coughing)*: "The village is lost..."
- `e1_l03` · AHAN *(pulling her up, firm)*: "Not while I stand. Stay behind me."

### Scene 3 – The Commander – 0:17–0:30
- **Picture:** soldiers close a ring; Dantak walks out of the smoke (low angle); push in to the chest sigil; reverse on Ahan stepping in front of Mira.
- `e1_l04` · MIRA *(whisper, recognising him)*: "That armour... Dantak. The King's commander."
- `e1_l05` · DANTAK *(slow, a verdict)*: "By order of King Vairaj, this village is erased."
- `e1_l06` · AHAN *(disbelief turning to anger)*: "They're farmers! What did they do?"
- `e1_l07` · DANTAK *(almost bored)*: "They lived on his land. That was enough."
- `e1_l08` · AHAN *(raising his sword)*: "Then erase me first!"

### Scene 4 – The Defeat – 0:30–0:40
- **Picture:** Ahan attacks; Dantak blocks without effort; close on Dantak's eyes; he throws Ahan into the stone wall; Mira runs.
- `e1_l09` · DANTAK *(quiet, close, over locked blades)*: "Anger. How predictable."
- `e1_l10` · MIRA *(scream)*: "Ahan!"

### Scene 5 – The Temple Bell – 0:40–0:54
- **Picture:** the bell rings again by itself; black ash flows upward to the temple; Dantak turns, uneasy; Mira looks up; she hauls the dazed Ahan up the steps behind Dantak's back.
- `e1_l11` · DANTAK *(to himself, uneasy)*: "That bell has been silent for a century..."
- `e1_l12` · MIRA *(awed, half to herself)*: "The temple is calling..."
- `e1_l13` · MIRA *(urgent whisper, pulling him)*: "Get up, Ahan. It's calling us."
- **On-screen text:** "SOMETHING HAS AWAKENED..." (held 2.5 s at the end)

**Cliffhanger:** Why is the temple calling, and what is beneath it?

---

## EPISODE 2 — THE KING'S HARVEST (target 56 s)

**Hook:** 0.5 s flash of Episode 1's last image (bell, ash rising).

### Scene 1 – The Hidden Door – 0:00–0:10
- **Picture:** flash; inside the dark temple, Ahan holds his ribs; Mira kneels at a stone mechanism and lifts her copper token.
- `e2_l01` · AHAN *(wincing)*: "Bells don't ring on their own."
- `e2_l02` · MIRA *(certain)*: "This one does. It rings when the old powers wake."
- *(token into slot, stone grinding, door opens)*
- `e2_l03` · AHAN *(cautious, sword up)*: "What is this place?"
- `e2_l04` · MIRA *(quiet)*: "Something older than this kingdom."

### Scene 2 – Seven Kingdoms – 0:10–0:19
- **Picture:** slow pan across the mural; the golden wheel; black veins over several kingdoms.
- **On-screen text:** "SEVEN KINGDOMS. ONE FALLING WORLD."
- `e2_l05` · MIRA *(tracing the wheel)*: "The Golden Wheel. Seven kingdoms, bound by Dharma."
- `e2_l06` · AHAN: "And the black lines?"
- `e2_l07` · MIRA *(dread)*: "Something is eating it."

### Scene 3 – The King's Harvest – 0:19–0:33
- **Picture:** the floor mechanism wakes; golden motes rise from miniature villages and run through channels into the black crystal, which pulses.
- `e2_l08` · AHAN *(recognising a symbol)*: "That's Vayugram. Our village."
- `e2_l09` · MIRA *(horrified)*: "They're draining the living..."
- `e2_l10` · AHAN *(anger rising)*: "Who would do this?"

### Scene 4 – The Revelation – 0:33–0:43
- **Picture:** a dark line connects the corrupted kingdoms to a royal fortress; close on the royal seal; Ahan's face.
- `e2_l11` · AHAN *(cold realisation)*: "That seal... King Vairaj..."
- `e2_l12` · MIRA: "He isn't protecting us. He's harvesting us."

### Scene 5 – The Commander Returns – 0:43–0:56
- **Picture:** a chain smashes the door; lights flicker; Dantak in the smoke (low angle); Mira's eyes flick to a dark side passage.
- `e2_l13` · DANTAK *(soft, final)*: "You shouldn't have seen this."
- `e2_l14` · MIRA *(barely audible)*: "Ahan... there's another way out."
- **On-screen text:** "THE KING'S SECRET IS NO LONGER HIDDEN."

**Cliffhanger:** Can they escape before Dantak takes them?

---

## EPISODE 3 — THE MARK OF CORRUPTION (target 54 s)

**Hook:** 1 s handheld burst: Ahan and Mira scramble out of a side tunnel and dive behind a broken wall.

### Scene 1 – The Captives – 0:00–0:11
- **Picture:** the burst; from behind the wall, soldiers chain survivors to a cart; close on Ahan's grip.
- `e3_l01` · AHAN *(breathless)*: "We made it out."
- `e3_l02` · MIRA *(pointing, urgent)*: "They're taking the survivors!"
- `e3_l03` · MIRA *(grabbing his arm)*: "Ahan, there are too many."
- `e3_l04` · AHAN *(already moving)*: "Then I'll be quick."

### Scene 2 – The Attack – 0:11–0:21
- **Picture:** Ahan drops from the wall, cuts down the guards' line, splits the chains; Mira waves the captives out.
- `e3_l05` · MIRA *(to the villagers)*: "Everyone, follow me! The river path!"

### Scene 3 – Dantak's Arrival – 0:21–0:34
- **Picture:** Dantak enters the courtyard (low angle); duel; he summons a black chain that strikes Ahan's right arm.
- `e3_l06` · DANTAK *(mocking)*: "The boy from the fire. Still angry?"
- `e3_l07` · AHAN *(through his teeth)*: "Angry enough to end this."
- `e3_l08` · DANTAK *(as the chain lashes out)*: "You cannot fight what you do not understand."

### Scene 4 – The Infection – 0:34–0:44
- **Picture:** Ahan falls; black veins crawl under the skin of his right arm (extreme close-up); Mira drags him into the passage as Dantak approaches.
- `e3_l09` · AHAN *(pain)*: "My arm—!"
- `e3_l10` · MIRA *(hauling him)*: "Ahan! Move!"

### Scene 5 – The Mark – 0:44–0:54
- **Picture:** in the passage, Ahan stares at a black symbol under his skin; cut to Dantak outside, glowing eyes.
- `e3_l11` · AHAN *(afraid)*: "Mira... what did he do to me?"
- `e3_l12` · MIRA *(honest)*: "I don't know. But it's moving."
- `e3_l13` · DANTAK *(calm, carrying)*: "Run. The mark will find you."
- **On-screen text:** "THE ENEMY IS NOW INSIDE HIM."

**Cliffhanger:** Can Ahan survive the corruption inside him?

---

## EPISODE 4 — THE FLAME WITHIN (target 55 s)

**Hook:** extreme close-up of the black veins crawling up Ahan's arm, pulsing red.

### Scene 1 – The Infection Spreads – 0:00–0:09
- **Picture:** the veins; pull back to Ahan against the shrine wall, struggling to breathe; whispers.
- `e4_l01` · AHAN *(gasping)*: "It's in my head... I can hear it."
- `e4_l02` · AHAN *(desperate)*: "What is happening to me?"

### Scene 2 – The Truth – 0:09–0:20
- **Picture:** Mira takes his arm; when he snaps, the veins flare red; she sees it.
- `e4_l03` · MIRA *(gentle)*: "Look at me. Breathe."
- `e4_l04` · AHAN *(snapping)*: "Breathe? He burned our home!"
- `e4_l05` · MIRA *(watching the glow)*: "There. It glows when you're angry. It's feeding on your anger."

### Scene 3 – The Test – 0:20–0:30
- **Picture:** black roots burst through the floor and bind Mira; Ahan hacks at them furiously; they multiply.
- `e4_l06` · AHAN *(furious)*: "I won't lose you too!"
- `e4_l07` · MIRA *(straining)*: "Stop! You're making them stronger!"
- `e4_l08` · MIRA *(scream)*: "AHAN! STOP!"

### Scene 4 – The Awakening – 0:30–0:44
- **Picture:** he drops the sword and kneels; his breathing slows; the bell echoes far away; golden light gathers at his hands, travels to the sword; he rises and releases a wave of golden fire that burns the roots away.
- `e4_l09` · MIRA *(softly, through the roots)*: "Not anger, Ahan. Calm. Like the bell."
- `e4_l10` · AHAN *(eyes closed, a whisper)*: "Calm..."
- *(no dialogue for the golden wave; music and fire carry it)*

### Scene 5 – The Old Flame – 0:44–0:55
- **Picture:** Ahan holds the sword wrapped in faint golden flame; far away, Dantak turns toward the temple.
- `e4_l11` · MIRA *(awed)*: "Golden fire... like the old texts said."
- `e4_l12` · DANTAK *(shaken)*: "The old flame... impossible."
- **On-screen text:** "AGNI ATTUNEMENT AWAKENED."

**Cliffhanger:** What power has woken in Ahan, and why does Dantak fear it?

---

## EPISODE 5 — A WORLD LEFT TO SAVE (target 58 s)

**Hook:** a lightning strike lights Vardhan Fortress for an instant.

### Scene 1 – The Final Gate – 0:00–0:10
- **Picture:** lightning; Ahan and Mira enter the courtyard; Dantak waits before the sealed royal gate in black energy.
- `e5_l01` · MIRA *(quiet)*: "Vardhan Fortress. The King's own walls."
- `e5_l02` · DANTAK *(contempt)*: "You should have stayed in the ashes."
- `e5_l03` · AHAN *(steady)*: "Ashes rise, Dantak."

### Scene 2 – The Transformation – 0:10–0:20
- **Picture:** spikes split from Dantak's armour, his sigil blazes, chains spread across the courtyard; he charges.
- `e5_l04` · DANTAK *(voice breaking into a roar)*: "Then burn with them!"
- `e5_l05` · MIRA *(urgent)*: "Ahan, stay calm!"

### Scene 3 – The Final Strike – 0:20–0:32
- **Picture:** blades lock (close-up); slow-motion golden burst; the chains shatter; Dantak falls to his knees (wide).
- `e5_l06` · DANTAK *(pressing, hissing)*: "Hate me, boy. Let it in."
- `e5_l07` · AHAN *(calm, then rising)*: "No. I will not become like you!"

### Scene 4 – The Greater Threat – 0:32–0:45
- **Picture:** black energy leaves Dantak; 1 s on King Vairaj's silhouette on the distant throne, gone into shadow; the chamber seal glows; Mira's token glows in answer.
- `e5_l08` · DANTAK *(broken, afraid)*: "The King is only the first servant..."
- `e5_l09` · DANTAK *(staring at the seal)*: "Something older is waking."
- `e5_l10` · MIRA *(looking at her token)*: "Ahan... my token. It's answering the seal."

### Scene 5 – The Prophecy – 0:45–0:58
- **Picture:** the token enters the seal; the chamber opens; the mural of seven kingdoms and a divine rider on a white horse; Ahan's face; hard cut to an enormous eye opening in darkness beneath the fortress.
- `e5_l11` · MIRA *(reading the mural)*: "Seven kingdoms... and a rider on a white horse."
- `e5_l12` · AHAN *(resolved)*: "Then this world must survive until Kalki comes."
- **On-screen text:** "THE FIRST BATTLE IS OVER. THE REAL WAR BEGINS." (held 2.5 s)

**Cliffhanger:** What waits beneath the fortress, and what happens when Kalki comes?

---

## Changes approved with v2.0

1. Episode lengths 54 / 56 / 54 / 55 / 58 s. Estimated speech 50–62% of runtime at an acted pace (≈2.5 words/s); the real figure is measured from the recordings (`npm run check` prints it).
2. Every v1.1 line is kept (sometimes with new words around it) except two small edits: Ep 1 "The village is lost!" → "The village is lost..." (shaken, not shouted); Ep 5 Dantak's single line is split in two ("The King is only the first servant..." / "Something older is waking.").
3. New facts introduced: the bell had been silent for a century (Ep 1); the bell rings when the old powers wake (Ep 2); the escape route is set up in Ep 2 S5 and used in Ep 3; Dantak recognises Ahan in Ep 3 ("the boy from the fire").
4. Soldiers, villagers and King Vairaj still have no lines (bible rule). Villager screams stay non-verbal.
5. Applied on approval: `dialogue.json` rebuilt from these ids, scratch voices generated (`npm run voices`), recording kit written (`node tools/voice-takes.mjs --kit`).
