# Companion (buddy) update report — 2026-12-17 20:50

- **Baseline:** git `HEAD~1`
- **Current:** `import/MHO_companions.json` (47 companions, 1 debug)
- **SQL:** `supabase/migrations/20261217000004_update_mho_companions.sql`

## Summary

| | Count |
|---|---:|
| New companions | 4 |
| Removed (will be hidden) | 0 |
| Changed (DB fields) | 1 |
| Changed skills | 42 |
| Display-only changes (not stored in DB) | 0 |
| Display order changed | 28 |

## ⚠️ Warnings

- No image public/images/buddies/320118.webp for new companion TBA (make a 256px WebP from `MHMobile/Content/UI/Dynamic/PetBust/PetBust_PCat23.png`)
- No image public/images/buddies/320119.webp for new companion TBA (make a 256px WebP from `MHMobile/Content/UI/Dynamic/PetBust/PetBust_PCat24.png`)
- No image public/images/buddies/320045.webp for new companion TBA (make a 256px WebP from `MHMobile/Content/UI/Dynamic/PetBust/PetBust_PCat26.png`)
- No image public/images/buddies/320046.webp for new companion TBA (make a 256px WebP from `MHMobile/Content/UI/Dynamic/PetBust/PetBust_PCat13.png`)

## New companions

| ID | Name | Species | Tier | Role | Status | Core passive | Default of |
|---|---|---|---|---|---|---|---|
| 320118 | TBA | Felyne | R | Assault | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | 's Aid: | Yumia |
| 320119 | TBA | Felyne | R | Assault | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | 's Aid: | Vitrana |
| 320045 | TBA | Felyne | SSR | Assault | Spoiler – Yumia's buddy, featured banner from 2026-12-24 20:00 UTC | 's Aid: | — |
| 320046 | TBA | Felyne | SSR | Assault | Spoiler – Vitrana's buddy, featured banner from 2027-01-22 03:00 UTC | 's Aid: | — |

## Changed companions

### Icarus (`320001`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |
| Felyne's Claw Frenzy (other) | changed | Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. | The Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. |

### Lido (`320002`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides health recovery 2 to surrounding adventurers each second for 10s. | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. |

### Aku (`320003`)

| Field | Old | New | |
|---|---|---|---|
| core_passive | Akumu's Aid: All Adventurers in the squad deal 0.6% / 0.8% / 1% more damage. | Aku's Aid: All Adventurers in the squad deal 0.6% / 0.8% / 1% more damage. | DB |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |

### Aloo (`320004`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne's Whirlwind Claw (other) | changed | Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. | The Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. |

### Shadow (`320005`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |
| Felyne's Whirlwind Claw (other) | changed | Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. | The Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. |

### Wolfe (`320006`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |
| Rutaco's Rocket Plan (other) | changed | Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. | The Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. |

### Viper (`320007`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Inspiring Song (other) | changed | Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. | The Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. |

### Pupo (`320008`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |

### Boomie (`320009`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |

### Zira (`320011`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |
| Felyne's Claw Frenzy (other) | changed | Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. | The Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. |

### Alon (`320012`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne Prospecting (other) | changed | Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. | The Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. |

### Horn (`320013`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Baptismal Hymn (other) | changed | Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. | The Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. |

### Wrench (`320014`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Rocket Plan (other) | changed | Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. | The Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. |

### Ron (`320116`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne Prospecting (other) | changed | Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. | The Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. |

### Mac (`320117`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Rocket Plan (other) | changed | Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. | The Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. |

### Bladey (`320126`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides health recovery 2 to surrounding adventurers each second for 10s. | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. |

### Mith (`320127`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Inspiring Song (other) | changed | Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. | The Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. |

### Lynn (`320128`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides health recovery 2 to surrounding adventurers each second for 10s. | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. |

### Falee Hendsom (`320027`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Rocket Plan (other) | changed | Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. | The Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. |

### Fortie (`320023`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Claw Frenzy (other) | changed | Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. | The Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. |

### Barim (`320028`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |

### Ravinge (`320033`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Inspiring Song (other) | changed | Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. | The Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. |

### Kojiro (`320037`)

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |

### Pipa (`320038`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |
| Felyne's Thunderclaw (other) | changed | Pipa focuses and charges, quickly delivering three rising strikes into the air before slamming down with a powerful chop, dealing damage equal to 77.1% attack in total. | Pipa focuses and charges, quickly delivering three rising strikes into the air before slamming down with a powerful chop, dealing damage equal to 77.2% attack in total. |

### Hoppy (`320039`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |

### Devu (`320040`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |

### Daisho (`320041`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |

### Nailu (`320042`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |

### Aryo (`320043`)

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |

### Ro (`320044`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced | Standard Recruitment pool; Rumbling Furnace Exchange; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |

### Blademaster (`320053`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides health recovery 2 to surrounding adventurers each second for 10s. | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. |

### Pheasant (`320054`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Crimson Fang Resonance (other) | changed | Pheasant soars into the sky and chants, granting all adventurers Paralytic Edge for 10s. While Paralytic Edge is active, hitting a monster builds up 1.2% extra paralysis value; once the paralysis value is filled, the monster is inflicted with paralysis. | Pheasant soars into the sky and chants, granting all adventurers Paralytic Edge for 10s. While Paralytic Edge is active, hitting a monster builds up paralysis equal to 1.2% of the target's current paralysis cap; once the paralysis is filled up, the monster is paralyzed. |

### Elwin (`320055`)

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |

### Banako (`320080`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Transformation (passive) | changed | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 60s. | The Felyne enters Radiant Rage, increasing its own attack by 40% for 10s. Cooldown: 100s. |
| Felyne's Claw Frenzy (other) | changed | Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. | The Felyne enters a Flurry, continuously tracking and clawing at the monster, dealing damage equal to 8.6% attack, with the final hit dealing damage equal to 17.1% attack. |

### Nako (`320081`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Turret (passive) | changed | Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 19.8% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. | The Rutaco builds a large turret that lasts for 10s, which adventurers can operate to fire up to 3 balloon shells, each dealing damage equal to 9.9% attack, with the final shell dealing damage equal to 39.6% attack. On hit, it causes the monster to stagger, and the monster will enter an enraged state after the stagger ends. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |

### Ario (`320082`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Soothing Song (other) | changed | The Trillan provides health recovery 2 to surrounding adventurers each second for 10s. | The Trillan provides 2 health recovery to surrounding adventurers each second for 10s. |

### Tidal Claw (`320087`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne's Whirlwind Claw (other) | changed | Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. | The Felyne curves toward the monster while attacking, dealing multiple hits of damage. Deals damage equal to 1.8% attack per hit for 4s, with the final hit dealing damage equal to 3.5% attack. |

### Sand Velvet (`320088`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Felyne Rush Frenzy (passive) | changed | Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. | The Felyne unleashes a Thrust attack followed by a Spinning Flurry against the monster, dealing multiple hits of damage. Each hit deals damage equal to 5.4% attack. Cooldown: 45s. |
| Felyne Wheel Rush (passive) | changed | Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. | The Felyne leaps airborne and unleashes a Spinning Bludgeon, dealing damage equal to 16.2% attack. Cooldown: 45s. |
| Felyne Prospecting (other) | changed | Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. | The Felyne burrows underground, digging up debris to throw in a multi-hit attack. Each hit deals damage equal to 9.6% attack, with the final hit dealing damage equal to 19.3% attack. |

### Reefcore (`320089`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Recoil Wall (passive) | changed | Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. | The Rutaco builds a large barricade that obstructs monster movement. When a monster attacks the barricade, it shatters and suppresses the monster. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |

### Sand Echo (`320090`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Rutaco's Binding Net (passive) | changed | Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. | The Rutaco builds a net launcher that can be operated by the adventurer. When the fired net hits the monster, it puts the monster into a bind state for 4s. Cooldown: 180s. |
| Rutaco's Poison Mine (passive) | changed | Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. | The Rutaco sets up a poison gas mine that explodes when a monster passes by, causing the monster to build up poison value. Once fully built up, the monster is inflicted with the poisoned status. Cooldown: 180s. |
| Rutaco's Rocket Plan (other) | changed | Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. | The Rutaco mounts a rocket and flies toward the monster, circling before exploding to inflict dazed status on the monster. |

### Tidal Sound (`320091`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Healing Bug (passive) | changed | Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. | The Trillan grabs a Vigorwasp and flies to the player, then provides recovery of 30 health to surrounding players. Cooldown: 90s. |
| Trillan's Baptismal Hymn (other) | changed | Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. | The Trillan continuously clears the current ailment for adventurers within range and reduces damage taken by adventurers by 8% for 10s. |

### Golden Bell (`320092`)

| Field | Old | New | |
|---|---|---|---|
| how_to_obtain | Beginner's Recruitment pool; Standard Recruitment pool; Advanced | Beginner's Recruitment pool; Standard Recruitment pool; Advanced Exchange | info |

| Skill | Change | Old | New |
|---|---|---|---|
| Trillan's Tempest Assault (skill) | changed | Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. | The Trillan flies to the monster and pecks it, dealing a total of 0.5% attack damage. Cooldown: 6s. |
| Trillan's Gale Strike (skill) | changed | Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. | The Trillan flaps its wings to create wind blades that strike the monster, dealing 0.2% attack damage. Cooldown: 3s. |
| Trillan's Encouraging Dust (passive) | changed | Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. | The Trillan flies to the adventurer and scatters Demon Powder around them, increasing surrounding adventurers' attack by 3% for 20s. Cooldown: 90s. |
| Trillan's Inspiring Song (other) | changed | Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. | The Trillan increases surrounding adventurers' elemental damage by 8% and affinity by 2.8% for 10s. |

## Display order

Order in the export changed for: Bladey (16→18), Mith (17→19), Lynn (18→20), Falee Hendsom (19→21), Fortie (20→22), Barim (21→23), Ravinge (22→24), Kojiro (23→25), Pipa (24→26), Hoppy (25→27), Devu (26→28), Daisho (27→29), Nailu (28→30), Aryo (29→31), Ro (30→32), Blademaster (31→35), Pheasant (32→36), Elwin (33→37), Banako (34→38), Nako (35→39), Ario (36→40), Tidal Claw (37→41), Sand Velvet (38→42), Reefcore (39→43), Sand Echo (40→44), Tidal Sound (41→45), Golden Bell (42→46), Furencio (43→47)

## Next steps

1. Review this report and the generated SQL.
2. Run the SQL in the Supabase SQL editor.
3. Run the script with `--accept` so the next run only reports newer changes.
