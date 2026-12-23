# Companion (buddy) update report — 2026-12-23 23:49

- **Baseline:** saved baseline (accepted November export incl. preview (Backup/Data_old_with_preview))
- **Current:** `import/MHO_companions.json` (47 companions, 1 debug)
- **SQL:** `supabase/migrations/20261223000011_update_mho_companions.sql`

## Summary

| | Count |
|---|---:|
| New companions | 0 |
| Removed (will be hidden) | 0 |
| Changed (DB fields) | 7 |
| Changed skills | 44 |
| Display-only changes (not stored in DB) | 0 |
| Display order changed | 0 |

## Changed companions

### Icarus (`320001`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Lido (`320002`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. | The Trillan restores 2 points of  Health for all surrounding adventurers  for 10s. |

### Aku (`320003`)

| Field | Old | New | |
|---|---|---|---|
| description | These Rutacoes lived on this island long before the arrival of adventurers. They've witnessed vast history and possess unique Disruptor hunting abilities. | These Rutacos lived on this island long before the arrival of adventurers. They've witnessed vast history and possess unique Disruptor hunting abilities. | DB |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |
| Rutaco's Barrage Cannon (other) | changed | The Rutaco builds an auto-firing turret. After every 2 common shots, it fires 1 additional enhanced shot. Common shots deal damage equal to 1.7% attack, while enhanced shots deal damage equal to 5.1% attack. Landing a shot extends the monster's suppress duration by up to 1.2s. | The Rutaco builds an auto-firing turret. Shell hits extend the duration monsters are controlled by up to 1.2s. |

### Aloo (`320004`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |

### Shadow (`320005`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Wolfe (`320006`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |

### Viper (`320007`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |

### Pupo (`320008`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Barrage Cannon (other) | changed | The Rutaco builds an auto-firing turret. After every 2 common shots, it fires 1 additional enhanced shot. Common shots deal damage equal to 1.7% attack, while enhanced shots deal damage equal to 5.1% attack. Landing a shot extends the monster's suppress duration by up to 1.2s. | The Rutaco builds an auto-firing turret. Shell hits extend the duration monsters are controlled by up to 1.2s. |

### Boomie (`320009`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Rutaco's Shackling Turret (other) | changed | The Rutaco builds an auto-turret that automatically aims and fires a paralyzing shot to attack the monster. It deals damage equal to 25.7% attack and applies paralysis. | The Rutaco builds an auto-turret that automatically aims and fires a shackling shot to attack the monster. On hit, it inflicts paralysis on the monster. |

### Alon (`320012`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Horn (`320013`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Baptismal Hymn (other) | changed | The Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. | The Trillan dispels effective ailments from adventurers within range and reduces damage taken by adventurers by 8%, decreasing ailment buildup by 8% per second for 10s. |

### Wrench (`320014`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |

### Ron (`320116`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Mac (`320117`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |

### Tuva (`320118`)

| Field | Old | New | |
|---|---|---|---|
| name | TBA | Tuva | DB |
| core_passive | 's Aid: | Tuva's Aid: All adventurers in the squad deal 0.6% / 0.8% / 1% more damage. | DB |
| status | not_in_game | in_game | DB |
| status_reason | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | — | DB |
| is_spoiler | True | False | DB |
| how_to_obtain | Comes with Yumia (default buddy) | Comes with Yumia (default buddy); Recruitment – Blight of Thorns banner (2026-12-24 to 2027-01-22) | info |
| game_status | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | In game | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Felyne's Unrivaled Boomerang (other) | added | — | The Felyne hurls a giant spinning boomerang at the monster, dealing damage multiple times. Each hit deals 19.3% attack damage, up to 10 hits in total. |

### Stina (`320119`)

| Field | Old | New | |
|---|---|---|---|
| name | TBA | Stina | DB |
| core_passive | 's Aid: | Stina's Aid: All adventurers in the squad deal 0.6% / 0.8% / 1% more damage. | DB |
| status | not_in_game | in_game | DB |
| status_reason | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | — | DB |
| is_spoiler | True | False | DB |
| how_to_obtain | Comes with Vitrana (default buddy) | Comes with Vitrana (default buddy); Recruitment – Frostwind Oath banner (2027-01-22 to 2027-02-18) | info |
| game_status | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | In game | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Felyne's Unrivaled Boomerang (other) | added | — | The Felyne hurls a giant spinning boomerang at the monster, dealing damage multiple times. Each hit deals 19.3% attack damage, up to 10 hits in total. |

### Bladey (`320126`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. | The Trillan restores 2 points of  Health for all surrounding adventurers  for 10s. |

### Mith (`320127`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |

### Lynn (`320128`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. | The Trillan restores 2 points of  Health for all surrounding adventurers  for 10s. |

### Falee Hendsom (`320027`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |

### Fortie (`320023`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Barim (`320028`)

| Field | Old | New | |
|---|---|---|---|
| core_passive | Barim's Aid: When any adventurer in the squad suppresses a monster, that suppression duration is extended by 5% / 10% / 15%. | Barim's Aid: When any adventurer in the squad uses an ultimate to suppress a monster, the duration of that suppression is extended by 5% / 10% / 15%. | DB |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Rutaco's Barrage Cannon (other) | changed | The Rutaco builds an auto-firing turret. After every 2 common shots, it fires 1 additional enhanced shot. Common shots deal damage equal to 1.7% attack, while enhanced shots deal damage equal to 5.1% attack. Landing a shot extends the monster's suppress duration by up to 1.2s. | The Rutaco builds an auto-firing turret. Shell hits extend the duration monsters are controlled by up to 1.2s. |

### Ravinge (`320033`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |

### Kojiro (`320037`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Shadow of the Blossom Samurai (other) | changed | When the skill is cast, Kojiro enters a Stealth state. While in this state, each time the adventurer deals sever damage to the monster, Kojiro triggers a Synergy Strike, dealing damage equal to 6.4% attack.  When the adventurer successfully parries, Kojiro triggers a Powerful Strike, dealing damage equal to 25.8% attack. | Upon activation, Kojiro enters Stealth. In this state, when the adventurer deals severing damage to monsters 2 times, Kojiro launches 1 coordinated attack, dealing damage equal to 6.4% attack power.  When the adventurer successfully executes a parry, Kojiro launches 1 powerful attack, dealing damage equal to 25.8% attack power. |

### Hoppy (`320039`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Plonk! Mystery Box! (other) | changed | Hoppy summons a toy box near the target, deploying an inflatable Paolumu decoy to taunt the monster. The decoy explodes after 10s or when damaged, dealing damage equal to 8% attack and causing the monster to stagger. Explosions triggered by damage cause greater stagger and deal double damage. | Hoppy summons a toy box near the target, deploying an inflatable Paolumu doll to taunt. The doll explodes upon taking damage or after 10s. The explosion staggers monsters on hit, with the explosion caused by taking damage inflicting a greater stagger. |

### Devu (`320040`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Push Robot (other) | changed | Devu summons a launcher that locks onto the monster and fires a spring-loaded palm strike, dealing damage equal to 25.7% attack and causing it to stagger, while increasing the target's damage taken by 15% for 20s. | Devu summons a launcher that locks onto the monster and fires a spring-loaded palm strike, causing it to stagger, while increasing subsequent damage taken by the target by 15% for 20s. |

### Daisho (`320041`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Nailu (`320042`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |

### Aryo (`320043`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Wind Rider (other) | changed | Aryo leaps onto an aircraft and hurls a custom barrel at the monster. The explosion deals damage equal to 25.7% attack, and the bubbles that follow inflict sleep on the monster for 20s. | Aryo leaps onto the plane and tosses a special barrel at monsters. The barrel explodes, creating bubbles that put monsters to sleep. |

### Ro (`320044`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Thornwind (`320045`)

| Field | Old | New | |
|---|---|---|---|
| name | TBA | Thornwind | DB |
| core_passive | 's Aid: | Thornwind's Aid: When an adventurer carrying this Buddy equips a charge blade and consumes phials, their dragon damage increases by 25% / 32% / 40% for 10s.   Damage dealt by all adventurers increases by 2% / 3.5% / 5%. | DB |
| status | not_in_game | in_game | DB |
| status_reason | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | — | DB |
| is_spoiler | True | False | DB |
| game_status | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | In game | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Thornfall Rain (other) | added | — | Thornwind leaps into the air and flings a barrage of claw shots at the target monster, each dealing damage equal to 13.8% of Attack. |
| TBA (other) | removed | TBA | — |

### Aesko (`320046`)

| Field | Old | New | |
|---|---|---|---|
| name | TBA | Aesko | DB |
| core_passive | 's Aid: | Aesko's Aid: When the adventurer carrying this Buddy hits with an Airborne skill, their ice damage dealt increases by 15% / 20% / 25% for 15s.   Damage dealt by all adventurers increases by 2% / 3.5% / 5%. | DB |
| status | not_in_game | in_game | DB |
| status_reason | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | — | DB |
| is_spoiler | True | False | DB |
| game_status | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | In game | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |
| Myriad Phenomena (other) | added | — | Aesko jumps high into the air and continuously shoots whirlwind boomerangs in all directions, dealing damage equal to 13.8% attack power upon hitting monsters. |
| TBA (other) | removed | TBA | — |

### Blademaster (`320053`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. | The Trillan restores 2 points of  Health for all surrounding adventurers  for 10s. |

### Pheasant (`320054`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |

### Elwin (`320055`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |

### Banako (`320080`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Nako (`320081`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Turret (passive) | changed | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a ball launcher that adventurers can control. The ball launcher fires balloon cannonballs that deal damage equal to 39.6% of attack to the monster. On hit, it makes monsters flinch. After the flinching, the monster enter an enraged state. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Shackling Turret (other) | changed | The Rutaco builds an auto-turret that automatically aims and fires a paralyzing shot to attack the monster. It deals damage equal to 25.7% attack and applies paralysis. | The Rutaco builds an auto-turret that automatically aims and fires a shackling shot to attack the monster. On hit, it inflicts paralysis on the monster. |

### Ario (`320082`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. | The Trillan restores 2 points of  Health for all surrounding adventurers  for 10s. |

### Tidal Claw (`320087`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Sand Velvet (`320088`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | After unleashing a thrust attack, the Felyne performs a spinning blade dance that deals multiple hits to the monster, with each hit dealing 5.4% attack damage. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne becomes airborne and performs a spinning bludgeon attack, dealing 16.2% attack damage to monsters. Cooldown: 45s. |

### Reefcore (`320089`)

| Field | Old | New | |
|---|---|---|---|
| core_passive | Reefcore's Aid: When any adventurer in the squad suppresses a monster, all adventurers in the squad recover 5 / 10 / 15 stamina. | Reefcore's Aid: When any adventurer in the squad uses an ultimate to suppress a monster, all adventurers in the squad recover 5 / 10 / 15 stamina. | DB |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Recoil Wall (passive) | changed | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco creates a large barricade that blocks monster movement. When the monster attack the barricade, it breaks and suppresses monsters. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |
| Rutaco's Barrage Cannon (other) | changed | The Rutaco builds an auto-firing turret. After every 2 common shots, it fires 1 additional enhanced shot. Common shots deal damage equal to 1.7% attack, while enhanced shots deal damage equal to 5.1% attack. Landing a shot extends the monster's suppress duration by up to 1.2s. | The Rutaco builds an auto-firing turret. Shell hits extend the duration monsters are controlled by up to 1.2s. |

### Sand Echo (`320090`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Handheld Cannon (skill) | changed | Rutaco fires its handheld cannon at the monster, dealing 1% attack damage. Cooldown: 8s. | The Rutaco fires a handheld cannon at the monster, dealing damage equal to 1% attack. Cooldown: 8s. |
| Rutaco's Binding Net (passive) | changed | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a restraining net launcher that adventurers can control. When the fired net hits the monster, it puts them into restrained status for 4s. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets a poison gas mine. When monsters pass by, it explodes and causes the monster to accumulate Poison buildup. Once the buildup is full, monsters enter the Poisoned status. Cooldown: 180s. |

### Tidal Sound (`320091`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Healing Bug (passive) | changed | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan flies toward the adventurer with a Vigorwasp, then restores 30 points of  Health to surrounding players. Cooldown: 90s. |
| Trillan's Baptismal Hymn (other) | changed | The Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. | The Trillan dispels effective ailments from adventurers within range and reduces damage taken by adventurers by 8%, decreasing ailment buildup by 8% per second for 10s. |

### Golden Bell (`320092`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan hurls a dart at the monster, dealing damage equal to 0.5% attack. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to attack the monster with wind edge, dealing damage equal to 0.2% attack. Cooldown: 6s. |
| Trillan's Encouraging Dust (passive) | changed | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies toward the adventurer and scatters Demon Powder over them, increasing attack of all adventurers within range by 3% for 20s. Cooldown: 90s. |

## Next steps

1. Review this report and the generated SQL.
2. Run the SQL in the Supabase SQL editor.
3. Run the script with `--accept` so the next run only reports newer changes.
