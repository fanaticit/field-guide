# Weapon update report — 2026-12-23 23:22

- **Baseline:** saved baseline (accepted November export incl. preview (Backup/Data_old_with_preview), checked against Supabase on 2026-12-23)
- **Current:** `import/MHO_weapons.json` (505 entries, 462 importable, 43 debug) + `MHO_weapon_upgrades.json` (462 weapons)
- **SQL:** `supabase/migrations/20261223000006_update_mho_weapons_part1of3.sql`, `supabase/migrations/20261223000007_update_mho_weapons_part2of3.sql`, `supabase/migrations/20261223000008_update_mho_weapons_part3of3.sql` — run all 3 parts in order

## Summary

| | Count |
|---|---:|
| New weapons | 127 |
| Removed / now debug (will be hidden) | 0 |
| Changed weapons | 333 |
| Changed upgrade paths | 243 |
| Display order changed | 44 |

## New weapons

| ID | Name (max) | Type | Monster | Rarity | Attack | Element | Status |
|---|---|---|---|---|---|---|---|
| 191082511 | Guild Crimson Crest Long Sword (Water) I (Guild Arena Long Sword (Water)) | long_sword | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082512 | Guild Crimson Crest Bow (Water) I (Guild Arena Bow (Water)) | bow | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082513 | Guild Crimson Crest Great Sword (Water) I (Guild Arena Great Sword (Water)) | great_sword | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082514 | Guild Crimson Crest Dual Blades (Water) I (Guild Arena Dual Blades (Water)) | dual_blades | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082515 | Guild Crimson Crest Heavy Bowgun (Water) I (Guild Arena Heavy Bowgun (Water)) | heavy_bowgun | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082516 | Guild Crimson Crest Lance (Water) I (Guild Arena Lance (Water)) | lance | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082520 | Guild Crimson Crest Hammer (Water) I (Guild Arena Hammer (Water)) | hammer | — | 1→1 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082611 | Guild Crimson Crest Long Sword (Fire) I (Guild Arena Long Sword (Fire)) | long_sword | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082612 | Guild Crimson Crest Bow (Fire) I (Guild Arena Bow (Fire)) | bow | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082613 | Guild Crimson Crest Great Sword (Fire) I (Guild Arena Great Sword (Fire)) | great_sword | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082614 | Guild Crimson Crest Dual Blades (Fire) I (Guild Arena Dual Blades (Fire)) | dual_blades | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082615 | Guild Crimson Crest Heavy Bowgun (Fire) I (Guild Arena Heavy Bowgun (Fire)) | heavy_bowgun | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082616 | Guild Crimson Crest Lance (Fire) I (Guild Arena Lance (Fire)) | lance | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082620 | Guild Crimson Crest Hammer (Fire) I (Guild Arena Hammer (Fire)) | hammer | — | 1→1 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082711 | Guild Crimson Crest Long Sword (Ice) I (Guild Arena Long Sword (Ice)) | long_sword | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082712 | Guild Crimson Crest Bow (Ice) I (Guild Arena Bow (Ice)) | bow | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082713 | Guild Crimson Crest Great Sword (Ice) I (Guild Arena Great Sword (Ice)) | great_sword | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082714 | Guild Crimson Crest Dual Blades (Ice) I (Guild Arena Dual Blades (Ice)) | dual_blades | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082715 | Guild Crimson Crest Heavy Bowgun (Ice) I (Guild Arena Heavy Bowgun (Ice)) | heavy_bowgun | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082716 | Guild Crimson Crest Lance (Ice) I (Guild Arena Lance (Ice)) | lance | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082720 | Guild Crimson Crest Hammer (Ice) I (Guild Arena Hammer (Ice)) | hammer | — | 1→1 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082811 | Guild Crimson Crest Long Sword (Thunder) I (Guild Arena Long Sword (Thunder)) | long_sword | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082812 | Guild Crimson Crest Bow (Thunder) I (Guild Arena Bow (Thunder)) | bow | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082813 | Guild Crimson Crest Great Sword (Thunder) I (Guild Arena Great Sword (Thunder)) | great_sword | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082814 | Guild Crimson Crest Dual Blades (Thunder) I (Guild Arena Dual Blades (Thunder)) | dual_blades | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082815 | Guild Crimson Crest Heavy Bowgun (Thunder) I (Guild Arena Heavy Bowgun (Thunder)) | heavy_bowgun | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082816 | Guild Crimson Crest Lance (Thunder) I (Guild Arena Lance (Thunder)) | lance | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082820 | Guild Crimson Crest Hammer (Thunder) I (Guild Arena Hammer (Thunder)) | hammer | — | 1→1 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082911 | Guild Crimson Crest Long Sword (Dragon) I (Guild Arena Long Sword (Dragon)) | long_sword | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082912 | Guild Crimson Crest Bow (Dragon) I (Guild Arena Bow (Dragon)) | bow | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082913 | Guild Crimson Crest Great Sword (Dragon) I (Guild Arena Great Sword (Dragon)) | great_sword | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082914 | Guild Crimson Crest Dual Blades (Dragon) I (Guild Arena Dual Blades (Dragon)) | dual_blades | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082915 | Guild Crimson Crest Heavy Bowgun (Dragon) I (Guild Arena Heavy Bowgun (Dragon)) | heavy_bowgun | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082916 | Guild Crimson Crest Lance (Dragon) I (Guild Arena Lance (Dragon)) | lance | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082920 | Guild Crimson Crest Hammer (Dragon) I (Guild Arena Hammer (Dragon)) | hammer | — | 1→1 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 191082517 | Guild Crimson Crest Charge Blade (Water) I (Guild Crimson Crest Charge Blade (Water) I) | charge_blade | — | 1→17 | 407.0 | water 203.0 | Not released (no source in the game data) |
| 191082617 | Guild Crimson Crest Charge Blade (Fire) I (Guild Crimson Crest Charge Blade (Fire) I) | charge_blade | — | 1→17 | 407.0 | fire 203.0 | Not released (no source in the game data) |
| 191082717 | Guild Crimson Crest Charge Blade (Ice) I (Guild Crimson Crest Charge Blade (Ice) I) | charge_blade | — | 1→17 | 407.0 | ice 203.0 | Not released (no source in the game data) |
| 191082817 | Guild Crimson Crest Charge Blade (Thunder) I (Guild Crimson Crest Charge Blade (Thunder) I) | charge_blade | — | 1→17 | 407.0 | thunder 203.0 | Not released (no source in the game data) |
| 191082917 | Guild Crimson Crest Charge Blade (Dragon) I (Guild Crimson Crest Charge Blade (Dragon) I) | charge_blade | — | 1→17 | 407.0 | dragon 203.0 | Not released (no source in the game data) |
| 101002316 | Gama Pilebunker VI (Gama Pilebunker VI) | lance | Dodogama | 14→17 | 1452.0 | blast 726.0 | In game |
| 101002317 | Gama Silt VI (Gama Silt VI) | charge_blade | Dodogama | 14→17 | 1452.0 | blast 726.0 | In game |
| 101002315 | Gama Cannon VI (Gama Cannon VI) | heavy_bowgun | Dodogama | 14→17 | 1452.0 | blast 726.0 | In game |
| 101002611 | Brazenridge VI (Brazenridge VI) | long_sword | Uragaan | 14→17 | 1078.0 | fire 539.0 | In game |
| 101002620 | Brass Breaker VI (Brass Breaker VI) | hammer | Uragaan | 14→17 | 1019.0 | fire 510.0 | In game |
| 101002612 | Brazencord VI (Brazencord VI) | bow | Uragaan | 14→17 | 1019.0 | fire 510.0 | In game |
| 101002413 | Lava Blaze VI (Lava Blaze VI) | great_sword | Lavasioth | 14→17 | 1019.0 | fire 510.0 | In game |
| 101002414 | Lava Cyclone VI (Lava Cyclone VI) | dual_blades | Lavasioth | 14→17 | 1019.0 | fire 510.0 | In game |
| 101002713 | Blue Wing VI (Blue Wing VI) | great_sword | Azure Rathalos | 14→17 | 997.0 | fire 498.0 | In game |
| 101002711 | Wyvern Blade "Azure" VI (Wyvern Blade "Azure" VI) | long_sword | Azure Rathalos | 14→17 | 997.0 | fire 498.0 | In game |
| 101002716 | Blue Tail VI (Blue Tail VI) | lance | Azure Rathalos | 14→17 | 997.0 | fire 498.0 | In game |
| 101002717 | Halberion Blade VI (Halberion Blade VI) | charge_blade | Azure Rathalos | 14→17 | 997.0 | fire 498.0 | In game |
| 101002712 | Azure Mightbow VI (Azure Mightbow VI) | bow | Azure Rathalos | 14→17 | 997.0 | fire 498.0 | In game |
| 101002813 | Berserker Sword VI (Berserker Sword VI) | great_sword | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002814 | Wrath & Rancor VI (Wrath & Rancor VI) | dual_blades | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002811 | Reaver "Cruelty" VI (Reaver "Cruelty" VI) | long_sword | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002820 | Devil's Due VI (Devil's Due VI) | hammer | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002816 | Grief Lance VI (Grief Lance VI) | lance | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002817 | Tyrant's Charge Blade VI (Tyrant's Charge Blade VI) | charge_blade | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002812 | Insurgent's Bow VI (Insurgent's Bow VI) | bow | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002815 | Gluttonous Cannon VI (Gluttonous Cannon VI) | heavy_bowgun | Deviljho | 14→17 | 1078.0 | dragon 539.0 | In game |
| 101002513 | Severing Bolt VI (Severing Bolt VI) | great_sword | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002514 | Usurper's Fulgur VI (Usurper's Fulgur VI) | dual_blades | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002511 | Usurper's Boltslicer VI (Usurper's Boltslicer VI) | long_sword | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002520 | Usurper's Thunder VI (Usurper's Thunder VI) | hammer | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002516 | Thunderpierce VI (Thunderpierce VI) | lance | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002517 | Usurper's Lightning VI (Usurper's Lightning VI) | charge_blade | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002512 | Usurper's Rumble VI (Usurper's Rumble VI) | bow | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101002515 | Mightning VI (Mightning VI) | heavy_bowgun | Zinogre | 14→17 | 1019.0 | thunder 510.0 | In game |
| 101012316 | Radiant Gama Pilebunker VI (Radiant Gama Pilebunker VI) | lance | Radiant Dodogama | 14→17 | 1452.0 | blast 726.0 | Coming 2027-01-03 21:00 UTC |
| 101012317 | Radiant Gama Silt VI (Radiant Gama Silt VI) | charge_blade | Radiant Dodogama | 14→17 | 1452.0 | blast 726.0 | Coming 2027-01-03 21:00 UTC |
| 101012315 | Radiant Gama Cannon VI (Radiant Gama Cannon VI) | heavy_bowgun | Radiant Dodogama | 14→17 | 1019.0 | fire 510.0 | Coming 2027-01-03 21:00 UTC |
| 101012713 | Radiant Blue Wing VI (Radiant Blue Wing VI) | great_sword | Radiant Azure Rathalos | 14→17 | 997.0 | fire 498.0 | Coming 2027-01-14 21:00 UTC |
| 101012711 | Radiant Wyvern Blade "Azure" VI (Radiant Wyvern Blade "Azure" VI) | long_sword | Radiant Azure Rathalos | 14→17 | 997.0 | fire 498.0 | Coming 2027-01-14 21:00 UTC |
| 101012716 | Radiant Blue Tail VI (Radiant Blue Tail VI) | lance | Radiant Azure Rathalos | 14→17 | 997.0 | fire 498.0 | Coming 2027-01-14 21:00 UTC |
| 101012717 | Radiant Halberion Blade VI (Radiant Halberion Blade VI) | charge_blade | Radiant Azure Rathalos | 14→17 | 997.0 | fire 498.0 | Coming 2027-01-14 21:00 UTC |
| 101012712 | Radiant Azure Mightbow VI (Radiant Azure Mightbow VI) | bow | Radiant Azure Rathalos | 14→17 | 997.0 | fire 498.0 | Coming 2027-01-14 21:00 UTC |
| 101012413 | Radiant Lava Blaze VI (Radiant Lava Blaze VI) | great_sword | Radiant Lavasioth | 14→17 | 1019.0 | fire 510.0 | Coming 2027-01-10 21:00 UTC |
| 101012414 | Radiant Lava Cyclone VI (Radiant Lava Cyclone VI) | dual_blades | Radiant Lavasioth | 14→17 | 1019.0 | fire 510.0 | Coming 2027-01-10 21:00 UTC |
| 101091311 | Manic Précieuse - Accursed (Manic Précieuse - Accursed) | long_sword | — | 14→17 | 1560.0 | raw | In game |
| 101091312 | Insensate Rabicano - Accursed (Insensate Rabicano - Accursed) | bow | — | 14→17 | 1560.0 | raw | In game |
| 101091313 | Delirant Murgleys - Accursed (Delirant Murgleys - Accursed) | great_sword | — | 14→17 | 1560.0 | raw | In game |
| 101091314 | Unhinged Balisarda - Accursed (Unhinged Balisarda - Accursed) | dual_blades | — | 14→17 | 1560.0 | raw | In game |
| 101091315 | Tormented Agramante - Accursed (Tormented Agramante - Accursed) | heavy_bowgun | — | 14→17 | 1560.0 | raw | In game |
| 101091316 | Phrenetic Rodomonte - Accursed (Phrenetic Rodomonte - Accursed) | lance | — | 14→17 | 1560.0 | raw | In game |
| 101091320 | Irascible Termagant - Accursed (Irascible Termagant - Accursed) | hammer | — | 14→17 | 1560.0 | raw | In game |
| 101091317 | Haunted Roncevaux - Accursed (Haunted Roncevaux - Accursed) | charge_blade | — | 14→17 | 1560.0 | raw | In game |
| 101091411 | Manic Précieuse - Accursed (Water) (Manic Précieuse - Accursed (Water)) | long_sword | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091412 | Insensate Rabicano - Accursed (Water) (Insensate Rabicano - Accursed (Water)) | bow | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091413 | Delirant Murgleys - Accursed (Water) (Delirant Murgleys - Accursed (Water)) | great_sword | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091414 | Unhinged Balisarda - Accursed (Water) (Unhinged Balisarda - Accursed (Water)) | dual_blades | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091415 | Tormented Agramante - Accursed (Water) (Tormented Agramante - Accursed (Water)) | heavy_bowgun | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091416 | Phrenetic Rodomonte - Accursed (Water) (Phrenetic Rodomonte - Accursed (Water)) | lance | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091420 | Irascible Termagant - Accursed (Water) (Irascible Termagant - Accursed (Water)) | hammer | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091417 | Haunted Roncevaux - Accursed (Water) (Haunted Roncevaux - Accursed (Water)) | charge_blade | — | 14→17 | 1040.0 | water 520.0 | In game |
| 101091511 | Manic Précieuse - Accursed (Fire) (Manic Précieuse - Accursed (Fire)) | long_sword | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091512 | Insensate Rabicano - Accursed (Fire) (Insensate Rabicano - Accursed (Fire)) | bow | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091513 | Delirant Murgleys - Accursed (Fire) (Delirant Murgleys - Accursed (Fire)) | great_sword | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091514 | Unhinged Balisarda - Accursed (Fire) (Unhinged Balisarda - Accursed (Fire)) | dual_blades | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091515 | Tormented Agramante - Accursed (Fire) (Tormented Agramante - Accursed (Fire)) | heavy_bowgun | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091516 | Phrenetic Rodomonte - Accursed (Fire) (Phrenetic Rodomonte - Accursed (Fire)) | lance | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091520 | Irascible Termagant - Accursed (Fire) (Irascible Termagant - Accursed (Fire)) | hammer | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091517 | Haunted Roncevaux - Accursed (Fire) (Haunted Roncevaux - Accursed (Fire)) | charge_blade | — | 14→17 | 1040.0 | fire 520.0 | In game |
| 101091611 | Manic Précieuse - Accursed (Ice) (Manic Précieuse - Accursed (Ice)) | long_sword | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091612 | Insensate Rabicano - Accursed (Ice) (Insensate Rabicano - Accursed (Ice)) | bow | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091613 | Delirant Murgleys - Accursed (Ice) (Delirant Murgleys - Accursed (Ice)) | great_sword | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091614 | Unhinged Balisarda - Accursed (Ice) (Unhinged Balisarda - Accursed (Ice)) | dual_blades | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091615 | Tormented Agramante - Accursed (Ice) (Tormented Agramante - Accursed (Ice)) | heavy_bowgun | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091616 | Phrenetic Rodomonte - Accursed (Ice) (Phrenetic Rodomonte - Accursed (Ice)) | lance | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091620 | Irascible Termagant - Accursed (Ice) (Irascible Termagant - Accursed (Ice)) | hammer | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091617 | Haunted Roncevaux - Accursed (Ice) (Haunted Roncevaux - Accursed (Ice)) | charge_blade | — | 14→17 | 1040.0 | ice 520.0 | In game |
| 101091711 | Manic Précieuse - Accursed (Thunder) (Manic Précieuse - Accursed (Thunder)) | long_sword | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091712 | Insensate Rabicano - Accursed (Thunder) (Insensate Rabicano - Accursed (Thunder)) | bow | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091713 | Delirant Murgleys - Accursed (Thunder) (Delirant Murgleys - Accursed (Thunder)) | great_sword | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091714 | Unhinged Balisarda - Accursed (Thunder) (Unhinged Balisarda - Accursed (Thunder)) | dual_blades | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091715 | Tormented Agramante - Accursed (Thunder) (Tormented Agramante - Accursed (Thunder)) | heavy_bowgun | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091716 | Phrenetic Rodomonte - Accursed (Thunder) (Phrenetic Rodomonte - Accursed (Thunder)) | lance | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091720 | Irascible Termagant - Accursed (Thunder) (Irascible Termagant - Accursed (Thunder)) | hammer | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091717 | Haunted Roncevaux - Accursed (Thunder) (Haunted Roncevaux - Accursed (Thunder)) | charge_blade | — | 14→17 | 1040.0 | thunder 520.0 | In game |
| 101091811 | Manic Précieuse - Accursed (Dragon) (Manic Précieuse - Accursed (Dragon)) | long_sword | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091812 | Insensate Rabicano - Accursed (Dragon) (Insensate Rabicano - Accursed (Dragon)) | bow | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091813 | Delirant Murgleys - Accursed (Dragon) (Delirant Murgleys - Accursed (Dragon)) | great_sword | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091814 | Unhinged Balisarda - Accursed (Dragon) (Unhinged Balisarda - Accursed (Dragon)) | dual_blades | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091815 | Tormented Agramante - Accursed (Dragon) (Tormented Agramante - Accursed (Dragon)) | heavy_bowgun | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091816 | Phrenetic Rodomonte - Accursed (Dragon) (Phrenetic Rodomonte - Accursed (Dragon)) | lance | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091820 | Irascible Termagant - Accursed (Dragon) (Irascible Termagant - Accursed (Dragon)) | hammer | — | 14→17 | 1040.0 | dragon 520.0 | In game |
| 101091817 | Haunted Roncevaux - Accursed (Dragon) (Haunted Roncevaux - Accursed (Dragon)) | charge_blade | — | 14→17 | 1040.0 | dragon 520.0 | In game |

## Changed weapons

### Bow

**Kulu Arrow I** (`101000212`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Kulu Arrow I", "2": "Kulu Arrow I", "3": "Kulu Arrow I", "4": "Kulu Arrow I", "5": "Kulu Arrow II", "6": "Kulu Arrow II", "7": "Archer's Dance III", "8": "Archer's Dance III", "9": "Archer's Dance IV", "10": "Archer's Dance IV", "11": "Archer's Dance V", "12": "Archer's Dance V", "13": "Archer's Dance VI", "14": "Archer's Dance VI"} | {"1": "Kulu Arrow I", "2": "Kulu Arrow I", "3": "Kulu Arrow I", "4": "Kulu Arrow I", "5": "Kulu Arrow II", "6": "Kulu Arrow II", "7": "Archer's Dance III", "8": "Archer's Dance III", "9": "Archer's Dance IV", "10": "Archer's Dance IV", "11": "Archer's Dance V", "12": "Archer's Dance V", "13": "Archer's Dance VI", "14": "Archer's Dance VI", "15": "Kulu Arrow I", "16": "Kulu Arrow I", "17": "Archer's Dance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blooming Arch I** (`101000312`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Blooming Arch I", "2": "Blooming Arch I", "3": "Blooming Arch I", "4": "Blooming Arch I", "5": "Blooming Arch II", "6": "Blooming Arch II", "7": "Datura String III", "8": "Datura String III", "9": "Datura String IV", "10": "Datura String IV", "11": "Datura String V", "12": "Datura String V", "13": "Datura String VI", "14": "Datura String VI"} | {"1": "Blooming Arch I", "2": "Blooming Arch I", "3": "Blooming Arch I", "4": "Blooming Arch I", "5": "Blooming Arch II", "6": "Blooming Arch II", "7": "Datura String III", "8": "Datura String III", "9": "Datura String IV", "10": "Datura String IV", "11": "Datura String V", "12": "Datura String V", "13": "Datura String VI", "14": "Datura String VI", "15": "Blooming Arch I", "16": "Blooming Arch I", "17": "Datura String VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Iron Bow I** (`101080612`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Iron Bow I", "2": "Iron Bow I", "3": "Iron Bow I", "4": "Iron Bow I", "5": "Steel Bow II", "6": "Steel Bow II", "7": "Alloy Bow III", "8": "Alloy Bow III", "9": "Alloy Bow IV", "10": "Alloy Bow IV", "11": "Alloy Bow V", "12": "Alloy Bow V", "13": "Alloy Bow VI", "14": "Alloy Bow VI"} | {"1": "Iron Bow I", "2": "Iron Bow I", "3": "Iron Bow I", "4": "Iron Bow I", "5": "Steel Bow II", "6": "Steel Bow II", "7": "Alloy Bow III", "8": "Alloy Bow III", "9": "Alloy Bow IV", "10": "Alloy Bow IV", "11": "Alloy Bow V", "12": "Alloy Bow V", "13": "Alloy Bow VI", "14": "Alloy Bow VI", "15": "Iron Bow I", "16": "Iron Bow I", "17": "Alloy Bow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow I** (`101082012`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow VI | Guild Crimson Crest Bow I |
| rarity_names | {"1": "Guild Crimson Crest Bow I", "2": "Guild Crimson Crest Bow I", "3": "Guild Crimson Crest Bow I", "4": "Guild Crimson Crest Bow I", "5": "Guild Crimson Crest Bow II", "6": "Guild Crimson Crest Bow II", "7": "Guild Crimson Crest Bow III", "8": "Guild Crimson Crest Bow III", "9": "Guild Crimson Crest Bow IV", "10": "Guild Crimson Crest Bow IV", "11": "Guild Crimson Crest Bow V", "12": "Guild Crimson Crest Bow V", "13": "Guild Crimson Crest Bow VI", "14": "Guild Crimson Crest Bow VI"} | {"1": "Guild Crimson Crest Bow I", "2": "Guild Crimson Crest Bow I", "3": "Guild Crimson Crest Bow I", "4": "Guild Crimson Crest Bow I", "5": "Guild Crimson Crest Bow II", "6": "Guild Crimson Crest Bow II", "7": "Guild Crimson Crest Bow III", "8": "Guild Crimson Crest Bow III", "9": "Guild Crimson Crest Bow IV", "10": "Guild Crimson Crest Bow IV", "11": "Guild Crimson Crest Bow V", "12": "Guild Crimson Crest Bow V", "13": "Guild Crimson Crest Bow VI", "14": "Guild Crimson Crest Bow VI", "15": "Guild Crimson Crest Bow I", "16": "Guild Crimson Crest Bow I", "17": "Guild Crimson Crest Bow I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Hunter's Bow I** (`101082112`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Hunter's Bow I", "4": "Hunter's Bow I", "5": "Hunter's Bow I", "6": "Hunter's Stoutbow II", "7": "Hunter's Stoutbow II", "8": "Hunter's Proudbow III", "9": "Hunter's Proudbow III", "10": "Hunter's Proudbow IV", "11": "Hunter's Proudbow IV", "12": "Hunter's Proudbow V", "13": "Hunter's Proudbow V", "14": "Hunter's Proudbow VI"} | {"3": "Hunter's Bow I", "4": "Hunter's Bow I", "5": "Hunter's Bow I", "6": "Hunter's Stoutbow II", "7": "Hunter's Stoutbow II", "8": "Hunter's Proudbow III", "9": "Hunter's Proudbow III", "10": "Hunter's Proudbow IV", "11": "Hunter's Proudbow IV", "12": "Hunter's Proudbow V", "13": "Hunter's Proudbow V", "14": "Hunter's Proudbow VI", "15": "Hunter's Bow I", "16": "Hunter's Bow I", "17": "Hunter's Proudbow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Bow II** (`101082212`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Bow II", "7": "Blacksteel Bow II", "8": "Blacksteel Bow III", "9": "Blacksteel Bow III", "10": "Blacksteel Bow IV", "11": "Blacksteel Bow IV", "12": "Blacksteel Bow V", "13": "Blacksteel Bow V", "14": "Blacksteel Bow VI"} | {"6": "Blacksteel Bow II", "7": "Blacksteel Bow II", "8": "Blacksteel Bow III", "9": "Blacksteel Bow III", "10": "Blacksteel Bow IV", "11": "Blacksteel Bow IV", "12": "Blacksteel Bow V", "13": "Blacksteel Bow V", "14": "Blacksteel Bow VI", "15": "Blacksteel Bow II", "16": "Blacksteel Bow II", "17": "Blacksteel Bow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Bow I** (`101082312`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Bow I", "5": "Dragonbone Bow I", "6": "Dragonbone Bow II", "7": "Dragonbone Bow II", "8": "Dragonbone Bow III", "9": "Dragonbone Bow III", "10": "Dragonbone Bow IV", "11": "Dragonbone Bow IV", "12": "Dragonbone Bow V", "13": "Dragonbone Bow V", "14": "Dragonbone Bow VI"} | {"4": "Dragonbone Bow I", "5": "Dragonbone Bow I", "6": "Dragonbone Bow II", "7": "Dragonbone Bow II", "8": "Dragonbone Bow III", "9": "Dragonbone Bow III", "10": "Dragonbone Bow IV", "11": "Dragonbone Bow IV", "12": "Dragonbone Bow V", "13": "Dragonbone Bow V", "14": "Dragonbone Bow VI", "15": "Dragonbone Bow I", "16": "Dragonbone Bow I", "17": "Dragonbone Bow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow (Water) I** (`101082512`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow (Water) VI | Guild Crimson Crest Bow (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Bow (Water) I", "2": "Guild Crimson Crest Bow (Water) I", "3": "Guild Crimson Crest Bow (Water) I", "4": "Guild Crimson Crest Bow (Water) I", "5": "Guild Crimson Crest Bow (Water) II", "6": "Guild Crimson Crest Bow (Water) II", "7": "Guild Crimson Crest Bow (Water) III", "8": "Guild Crimson Crest Bow (Water) III", "9": "Guild Crimson Crest Bow (Water) IV", "10": "Guild Crimson Crest Bow (Water) IV", "11": "Guild Crimson Crest Bow (Water) V", "12": "Guild Crimson Crest Bow (Water) V", "13": "Guild Crimson Crest Bow (Water) VI", "14": "Guild Crimson Crest Bow (Water) VI"} | {"1": "Guild Crimson Crest Bow (Water) I", "2": "Guild Crimson Crest Bow (Water) I", "3": "Guild Crimson Crest Bow (Water) I", "4": "Guild Crimson Crest Bow (Water) I", "5": "Guild Crimson Crest Bow (Water) II", "6": "Guild Crimson Crest Bow (Water) II", "7": "Guild Crimson Crest Bow (Water) III", "8": "Guild Crimson Crest Bow (Water) III", "9": "Guild Crimson Crest Bow (Water) IV", "10": "Guild Crimson Crest Bow (Water) IV", "11": "Guild Crimson Crest Bow (Water) V", "12": "Guild Crimson Crest Bow (Water) V", "13": "Guild Crimson Crest Bow (Water) VI", "14": "Guild Crimson Crest Bow (Water) VI", "15": "Guild Crimson Crest Bow (Water) I", "16": "Guild Crimson Crest Bow (Water) I", "17": "Guild Crimson Crest Bow (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow (Fire) I** (`101082612`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow (Fire) VI | Guild Crimson Crest Bow (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Bow (Fire) I", "2": "Guild Crimson Crest Bow (Fire) I", "3": "Guild Crimson Crest Bow (Fire) I", "4": "Guild Crimson Crest Bow (Fire) I", "5": "Guild Crimson Crest Bow (Fire) II", "6": "Guild Crimson Crest Bow (Fire) II", "7": "Guild Crimson Crest Bow (Fire) III", "8": "Guild Crimson Crest Bow (Fire) III", "9": "Guild Crimson Crest Bow (Fire) IV", "10": "Guild Crimson Crest Bow (Fire) IV", "11": "Guild Crimson Crest Bow (Fire) V", "12": "Guild Crimson Crest Bow (Fire) V", "13": "Guild Crimson Crest Bow (Fire) VI", "14": "Guild Crimson Crest Bow (Fire) VI"} | {"1": "Guild Crimson Crest Bow (Fire) I", "2": "Guild Crimson Crest Bow (Fire) I", "3": "Guild Crimson Crest Bow (Fire) I", "4": "Guild Crimson Crest Bow (Fire) I", "5": "Guild Crimson Crest Bow (Fire) II", "6": "Guild Crimson Crest Bow (Fire) II", "7": "Guild Crimson Crest Bow (Fire) III", "8": "Guild Crimson Crest Bow (Fire) III", "9": "Guild Crimson Crest Bow (Fire) IV", "10": "Guild Crimson Crest Bow (Fire) IV", "11": "Guild Crimson Crest Bow (Fire) V", "12": "Guild Crimson Crest Bow (Fire) V", "13": "Guild Crimson Crest Bow (Fire) VI", "14": "Guild Crimson Crest Bow (Fire) VI", "15": "Guild Crimson Crest Bow (Fire) I", "16": "Guild Crimson Crest Bow (Fire) I", "17": "Guild Crimson Crest Bow (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow (Ice) I** (`101082712`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow (Ice) VI | Guild Crimson Crest Bow (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Bow (Ice) I", "2": "Guild Crimson Crest Bow (Ice) I", "3": "Guild Crimson Crest Bow (Ice) I", "4": "Guild Crimson Crest Bow (Ice) I", "5": "Guild Crimson Crest Bow (Ice) II", "6": "Guild Crimson Crest Bow (Ice) II", "7": "Guild Crimson Crest Bow (Ice) III", "8": "Guild Crimson Crest Bow (Ice) III", "9": "Guild Crimson Crest Bow (Ice) IV", "10": "Guild Crimson Crest Bow (Ice) IV", "11": "Guild Crimson Crest Bow (Ice) V", "12": "Guild Crimson Crest Bow (Ice) V", "13": "Guild Crimson Crest Bow (Ice) VI", "14": "Guild Crimson Crest Bow (Ice) VI"} | {"1": "Guild Crimson Crest Bow (Ice) I", "2": "Guild Crimson Crest Bow (Ice) I", "3": "Guild Crimson Crest Bow (Ice) I", "4": "Guild Crimson Crest Bow (Ice) I", "5": "Guild Crimson Crest Bow (Ice) II", "6": "Guild Crimson Crest Bow (Ice) II", "7": "Guild Crimson Crest Bow (Ice) III", "8": "Guild Crimson Crest Bow (Ice) III", "9": "Guild Crimson Crest Bow (Ice) IV", "10": "Guild Crimson Crest Bow (Ice) IV", "11": "Guild Crimson Crest Bow (Ice) V", "12": "Guild Crimson Crest Bow (Ice) V", "13": "Guild Crimson Crest Bow (Ice) VI", "14": "Guild Crimson Crest Bow (Ice) VI", "15": "Guild Crimson Crest Bow (Ice) I", "16": "Guild Crimson Crest Bow (Ice) I", "17": "Guild Crimson Crest Bow (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow (Thunder) I** (`101082812`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow (Thunder) VI | Guild Crimson Crest Bow (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Bow (Thunder) I", "2": "Guild Crimson Crest Bow (Thunder) I", "3": "Guild Crimson Crest Bow (Thunder) I", "4": "Guild Crimson Crest Bow (Thunder) I", "5": "Guild Crimson Crest Bow (Thunder) II", "6": "Guild Crimson Crest Bow (Thunder) II", "7": "Guild Crimson Crest Bow (Thunder) III", "8": "Guild Crimson Crest Bow (Thunder) III", "9": "Guild Crimson Crest Bow (Thunder) IV", "10": "Guild Crimson Crest Bow (Thunder) IV", "11": "Guild Crimson Crest Bow (Thunder) V", "12": "Guild Crimson Crest Bow (Thunder) V", "13": "Guild Crimson Crest Bow (Thunder) VI", "14": "Guild Crimson Crest Bow (Thunder) VI"} | {"1": "Guild Crimson Crest Bow (Thunder) I", "2": "Guild Crimson Crest Bow (Thunder) I", "3": "Guild Crimson Crest Bow (Thunder) I", "4": "Guild Crimson Crest Bow (Thunder) I", "5": "Guild Crimson Crest Bow (Thunder) II", "6": "Guild Crimson Crest Bow (Thunder) II", "7": "Guild Crimson Crest Bow (Thunder) III", "8": "Guild Crimson Crest Bow (Thunder) III", "9": "Guild Crimson Crest Bow (Thunder) IV", "10": "Guild Crimson Crest Bow (Thunder) IV", "11": "Guild Crimson Crest Bow (Thunder) V", "12": "Guild Crimson Crest Bow (Thunder) V", "13": "Guild Crimson Crest Bow (Thunder) VI", "14": "Guild Crimson Crest Bow (Thunder) VI", "15": "Guild Crimson Crest Bow (Thunder) I", "16": "Guild Crimson Crest Bow (Thunder) I", "17": "Guild Crimson Crest Bow (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Bow (Dragon) I** (`101082912`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Bow (Dragon) VI | Guild Crimson Crest Bow (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Bow (Dragon) I", "2": "Guild Crimson Crest Bow (Dragon) I", "3": "Guild Crimson Crest Bow (Dragon) I", "4": "Guild Crimson Crest Bow (Dragon) I", "5": "Guild Crimson Crest Bow (Dragon) II", "6": "Guild Crimson Crest Bow (Dragon) II", "7": "Guild Crimson Crest Bow (Dragon) III", "8": "Guild Crimson Crest Bow (Dragon) III", "9": "Guild Crimson Crest Bow (Dragon) IV", "10": "Guild Crimson Crest Bow (Dragon) IV", "11": "Guild Crimson Crest Bow (Dragon) V", "12": "Guild Crimson Crest Bow (Dragon) V", "13": "Guild Crimson Crest Bow (Dragon) VI", "14": "Guild Crimson Crest Bow (Dragon) VI"} | {"1": "Guild Crimson Crest Bow (Dragon) I", "2": "Guild Crimson Crest Bow (Dragon) I", "3": "Guild Crimson Crest Bow (Dragon) I", "4": "Guild Crimson Crest Bow (Dragon) I", "5": "Guild Crimson Crest Bow (Dragon) II", "6": "Guild Crimson Crest Bow (Dragon) II", "7": "Guild Crimson Crest Bow (Dragon) III", "8": "Guild Crimson Crest Bow (Dragon) III", "9": "Guild Crimson Crest Bow (Dragon) IV", "10": "Guild Crimson Crest Bow (Dragon) IV", "11": "Guild Crimson Crest Bow (Dragon) V", "12": "Guild Crimson Crest Bow (Dragon) V", "13": "Guild Crimson Crest Bow (Dragon) VI", "14": "Guild Crimson Crest Bow (Dragon) VI", "15": "Guild Crimson Crest Bow (Dragon) I", "16": "Guild Crimson Crest Bow (Dragon) I", "17": "Guild Crimson Crest Bow (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Aqua Arrow I** (`102000512`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Aqua Arrow I", "3": "Aqua Arrow I", "4": "Aqua Arrow I", "5": "Aqua Arrow II", "6": "Aqua Arrow II", "7": "Water Shot III", "8": "Water Shot III", "9": "Water Shot IV", "10": "Water Shot IV", "11": "Water Shot V", "12": "Water Shot V", "13": "Water Shot VI", "14": "Water Shot VI"} | {"2": "Aqua Arrow I", "3": "Aqua Arrow I", "4": "Aqua Arrow I", "5": "Aqua Arrow II", "6": "Aqua Arrow II", "7": "Water Shot III", "8": "Water Shot III", "9": "Water Shot IV", "10": "Water Shot IV", "11": "Water Shot V", "12": "Water Shot V", "13": "Water Shot VI", "14": "Water Shot VI", "15": "Aqua Arrow I", "16": "Aqua Arrow I", "17": "Water Shot VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blazing Bow I** (`103000712`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Blazing Bow I", "4": "Blazing Bow I", "5": "Blazing Bow I", "6": "Blazing Bow II", "7": "Blazing Bow II", "8": "Anja Arch III", "9": "Anja Arch III", "10": "Anja Arch IV", "11": "Anja Arch IV", "12": "Anja Arch V", "13": "Anja Arch V", "14": "Anja Arch VI"} | {"3": "Blazing Bow I", "4": "Blazing Bow I", "5": "Blazing Bow I", "6": "Blazing Bow II", "7": "Blazing Bow II", "8": "Anja Arch III", "9": "Anja Arch III", "10": "Anja Arch IV", "11": "Anja Arch IV", "12": "Anja Arch V", "13": "Anja Arch V", "14": "Anja Arch VI", "15": "Blazing Bow I", "16": "Blazing Bow I", "17": "Anja Arch VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blooming Arch I** (`103010312`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Blooming Arch I", "5": "Radiant Blooming Arch II", "6": "Radiant Blooming Arch II", "7": "Radiant Datura String III", "8": "Radiant Datura String III", "9": "Radiant Datura String IV", "10": "Radiant Datura String IV", "11": "Radiant Datura String V", "12": "Radiant Datura String V", "13": "Radiant Datura String VI", "14": "Radiant Datura String VI"} | {"4": "Radiant Blooming Arch I", "5": "Radiant Blooming Arch II", "6": "Radiant Blooming Arch II", "7": "Radiant Datura String III", "8": "Radiant Datura String III", "9": "Radiant Datura String IV", "10": "Radiant Datura String IV", "11": "Radiant Datura String V", "12": "Radiant Datura String V", "13": "Radiant Datura String VI", "14": "Radiant Datura String VI", "15": "Radiant Blooming Arch I", "16": "Radiant Blooming Arch I", "17": "Radiant Datura String VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Princess Arrow I** (`103010812`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Radiant Princess Arrow I", "4": "Radiant Princess Arrow I", "5": "Radiant Princess Arrow I", "6": "Radiant Princess Arrow II", "7": "Radiant Princess Arrow II", "8": "Radiant Princess Arrow III", "9": "Radiant Princess Arrow III", "10": "Radiant Princess Arrow IV", "11": "Radiant Princess Arrow IV", "12": "Radiant Princess Arrow V", "13": "Radiant Princess Arrow V", "14": "Radiant Princess Arrow VI"} | {"3": "Radiant Princess Arrow I", "4": "Radiant Princess Arrow I", "5": "Radiant Princess Arrow I", "6": "Radiant Princess Arrow II", "7": "Radiant Princess Arrow II", "8": "Radiant Princess Arrow III", "9": "Radiant Princess Arrow III", "10": "Radiant Princess Arrow IV", "11": "Radiant Princess Arrow IV", "12": "Radiant Princess Arrow V", "13": "Radiant Princess Arrow V", "14": "Radiant Princess Arrow VI", "15": "Radiant Princess Arrow I", "16": "Radiant Princess Arrow I", "17": "Radiant Princess Arrow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Pulsar Bow I** (`104000612`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Pulsar Bow II", "6": "Pulsar Bow II", "7": "Kadachi Strikebow III", "8": "Kadachi Strikebow III", "9": "Kadachi Strikebow IV", "10": "Kadachi Strikebow IV", "11": "Kadachi Strikebow V", "12": "Kadachi Strikebow V", "13": "Kadachi Strikebow VI", "14": "Kadachi Strikebow VI"} | {"5": "Pulsar Bow II", "6": "Pulsar Bow II", "7": "Kadachi Strikebow III", "8": "Kadachi Strikebow III", "9": "Kadachi Strikebow IV", "10": "Kadachi Strikebow IV", "11": "Kadachi Strikebow V", "12": "Kadachi Strikebow V", "13": "Kadachi Strikebow VI", "14": "Kadachi Strikebow VI", "15": "Pulsar Bow I", "16": "Pulsar Bow I", "17": "Kadachi Strikebow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Pulsar Bow II** (`104010612`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Kadachi Strikebow III", "8": "Radiant Kadachi Strikebow III", "9": "Radiant Kadachi Strikebow III", "10": "Radiant Kadachi Strikebow IV", "11": "Radiant Kadachi Strikebow IV", "12": "Radiant Kadachi Strikebow V", "13": "Radiant Kadachi Strikebow V", "14": "Radiant Kadachi Strikebow VI"} | {"7": "Radiant Kadachi Strikebow III", "8": "Radiant Kadachi Strikebow III", "9": "Radiant Kadachi Strikebow III", "10": "Radiant Kadachi Strikebow IV", "11": "Radiant Kadachi Strikebow IV", "12": "Radiant Kadachi Strikebow V", "13": "Radiant Kadachi Strikebow V", "14": "Radiant Kadachi Strikebow VI", "15": "Radiant Pulsar Bow II", "16": "Radiant Pulsar Bow II", "17": "Radiant Kadachi Strikebow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blazing Bow I** (`104010712`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Blazing Bow II", "6": "Radiant Blazing Bow II", "7": "Radiant Blazing Bow II", "8": "Radiant Anja Arch III", "9": "Radiant Anja Arch III", "10": "Radiant Anja Arch IV", "11": "Radiant Anja Arch IV", "12": "Radiant Anja Arch V", "13": "Radiant Anja Arch V", "14": "Radiant Anja Arch VI"} | {"5": "Radiant Blazing Bow II", "6": "Radiant Blazing Bow II", "7": "Radiant Blazing Bow II", "8": "Radiant Anja Arch III", "9": "Radiant Anja Arch III", "10": "Radiant Anja Arch IV", "11": "Radiant Anja Arch IV", "12": "Radiant Anja Arch V", "13": "Radiant Anja Arch V", "14": "Radiant Anja Arch VI", "15": "Radiant Blazing Bow I", "16": "Radiant Blazing Bow I", "17": "Radiant Anja Arch VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Kulu Arrow II** (`105010212`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Kulu Arrow II", "6": "Radiant Kulu Arrow II", "7": "Radiant Archer's Dance III", "8": "Radiant Archer's Dance III", "9": "Radiant Archer's Dance IV", "10": "Radiant Archer's Dance IV", "11": "Radiant Archer's Dance V", "12": "Radiant Archer's Dance V", "13": "Radiant Archer's Dance VI", "14": "Radiant Archer's Dance VI"} | {"5": "Radiant Kulu Arrow II", "6": "Radiant Kulu Arrow II", "7": "Radiant Archer's Dance III", "8": "Radiant Archer's Dance III", "9": "Radiant Archer's Dance IV", "10": "Radiant Archer's Dance IV", "11": "Radiant Archer's Dance V", "12": "Radiant Archer's Dance V", "13": "Radiant Archer's Dance VI", "14": "Radiant Archer's Dance VI", "15": "Radiant Kulu Arrow II", "16": "Radiant Kulu Arrow II", "17": "Radiant Archer's Dance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Aqua Arrow II** (`106010512`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Aqua Arrow II", "7": "Radiant Aqua Arrow II", "8": "Radiant Water Shot III", "9": "Radiant Water Shot III", "10": "Radiant Water Shot IV", "11": "Radiant Water Shot IV", "12": "Radiant Water Shot V", "13": "Radiant Water Shot V", "14": "Radiant Water Shot VI"} | {"6": "Radiant Aqua Arrow II", "7": "Radiant Aqua Arrow II", "8": "Radiant Water Shot III", "9": "Radiant Water Shot III", "10": "Radiant Water Shot IV", "11": "Radiant Water Shot IV", "12": "Radiant Water Shot V", "13": "Radiant Water Shot V", "14": "Radiant Water Shot VI", "15": "Radiant Aqua Arrow II", "16": "Radiant Aqua Arrow II", "17": "Radiant Water Shot VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Princess Arrow II** (`107000812`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Princess Arrow II", "7": "Princess Arrow II", "8": "Princess Arrow III", "9": "Princess Arrow III", "10": "Princess Arrow IV", "11": "Princess Arrow IV", "12": "Princess Arrow V", "13": "Princess Arrow V", "14": "Princess Arrow VI"} | {"6": "Princess Arrow II", "7": "Princess Arrow II", "8": "Princess Arrow III", "9": "Princess Arrow III", "10": "Princess Arrow IV", "11": "Princess Arrow IV", "12": "Princess Arrow V", "13": "Princess Arrow V", "14": "Princess Arrow VI", "15": "Princess Arrow II", "16": "Princess Arrow II", "17": "Princess Arrow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Rathslinger II** (`108001512`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Rathslinger II", "7": "Rathslinger II", "8": "Rathslinger III", "9": "Rathslinger III", "10": "Rathslinger IV", "11": "Rathslinger IV", "12": "Rathslinger V", "13": "Rathslinger V", "14": "Rathslinger VI"} | {"6": "Rathslinger II", "7": "Rathslinger II", "8": "Rathslinger III", "9": "Rathslinger III", "10": "Rathslinger IV", "11": "Rathslinger IV", "12": "Rathslinger V", "13": "Rathslinger V", "14": "Rathslinger VI", "15": "Rathslinger II", "16": "Rathslinger II", "17": "Rathslinger VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Bow II** (`108001612`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Diablos Coilbender III", "8": "Diablos Coilbender III", "9": "Diablos Coilbender III", "10": "Diablos Coilbender IV", "11": "Diablos Coilbender IV", "12": "Diablos Coilbender V", "13": "Diablos Coilbender V", "14": "Diablos Coilbender VI"} | {"7": "Diablos Coilbender III", "8": "Diablos Coilbender III", "9": "Diablos Coilbender III", "10": "Diablos Coilbender IV", "11": "Diablos Coilbender IV", "12": "Diablos Coilbender V", "13": "Diablos Coilbender V", "14": "Diablos Coilbender VI", "15": "Diablos Bow II", "16": "Diablos Bow II", "17": "Diablos Coilbender VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Glacial Arrow III** (`110001312`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Glacial Arrow III", "9": "Glacial Arrow III", "10": "Snowfletcher IV", "11": "Snowfletcher IV", "12": "Snowfletcher V", "13": "Snowfletcher V", "14": "Snowfletcher VI"} | {"8": "Glacial Arrow III", "9": "Glacial Arrow III", "10": "Snowfletcher IV", "11": "Snowfletcher IV", "12": "Snowfletcher V", "13": "Snowfletcher V", "14": "Snowfletcher VI", "15": "Glacial Arrow III", "16": "Glacial Arrow III", "17": "Snowfletcher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Glacial Arrow III** (`110011312`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Snowfletcher V", "12": "Radiant Snowfletcher V", "13": "Radiant Snowfletcher V", "14": "Radiant Snowfletcher VI"} | {"11": "Radiant Snowfletcher V", "12": "Radiant Snowfletcher V", "13": "Radiant Snowfletcher V", "14": "Radiant Snowfletcher VI", "15": "Radiant Glacial Arrow III", "16": "Radiant Glacial Arrow III", "17": "Radiant Snowfletcher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Cera Coilbender IV** (`112001812`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"13": "Cera Coilbender VI", "14": "Cera Coilbender VI"} | {"13": "Cera Coilbender VI", "14": "Cera Coilbender VI", "15": "Cera Coilbender IV", "16": "Cera Coilbender IV", "17": "Cera Coilbender VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Rathslinger III** (`112011512`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Rathslinger V", "12": "Radiant Rathslinger V", "13": "Radiant Rathslinger V", "14": "Radiant Rathslinger VI"} | {"11": "Radiant Rathslinger V", "12": "Radiant Rathslinger V", "13": "Radiant Rathslinger V", "14": "Radiant Rathslinger VI", "15": "Radiant Rathslinger III", "16": "Radiant Rathslinger III", "17": "Radiant Rathslinger VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Bow III** (`112011612`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Diablos Coilbender V", "12": "Radiant Diablos Coilbender V", "13": "Radiant Diablos Coilbender V", "14": "Radiant Diablos Coilbender VI"} | {"11": "Radiant Diablos Coilbender V", "12": "Radiant Diablos Coilbender V", "13": "Radiant Diablos Coilbender V", "14": "Radiant Diablos Coilbender VI", "15": "Radiant Diablos Bow III", "16": "Radiant Diablos Bow III", "17": "Radiant Diablos Coilbender VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Cera Coilbender IV** (`112011812`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"14": "Radiant Cera Coilbender VI"} | {"14": "Radiant Cera Coilbender VI", "15": "Radiant Cera Coilbender IV", "16": "Radiant Cera Coilbender IV", "17": "Radiant Cera Coilbender VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R15: step added
- R16: step added
- R17: step added

**Rosen Arrow III** (`111001912`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"9": "Rosen Arrow IV", "10": "Rosen Arrow IV", "11": "Rosen Arrow IV", "12": "Rosen Arrow V", "13": "Rosen Arrow V", "14": "Rosen Arrow VI"} | {"9": "Rosen Arrow IV", "10": "Rosen Arrow IV", "11": "Rosen Arrow IV", "12": "Rosen Arrow V", "13": "Rosen Arrow V", "14": "Rosen Arrow VI", "15": "Rosen Arrow III", "16": "Rosen Arrow III", "17": "Rosen Arrow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Rosen Arrow IV** (`111011912`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Rosen Arrow V", "13": "Radiant Rosen Arrow V", "14": "Radiant Rosen Arrow VI"} | {"12": "Radiant Rosen Arrow V", "13": "Radiant Rosen Arrow V", "14": "Radiant Rosen Arrow VI", "15": "Radiant Rosen Arrow IV", "16": "Radiant Rosen Arrow IV", "17": "Radiant Rosen Arrow VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Brilliant Hippogriff** (`101090712`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Brilliant Hippogriff (Water)** (`101090812`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Brilliant Hippogriff (Fire)** (`101090912`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Brilliant Hippogriff (Ice)** (`101091012`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Brilliant Hippogriff (Thunder)** (`101091112`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Brilliant Hippogriff (Dragon)** (`101091212`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |

**Crimson Crest Bow - Whitestorm** (`101090112`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Bow - Azurestorm** (`101090212`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Bow - Blazestorm** (`101090312`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Bow - Frigidstorm** (`101090412`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Bow - Thunderstorm** (`101090512`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Bow - Scarletstorm** (`101090612`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Bow Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. Each time bow energy is consumed, additional damage dealt to radiant monsters increases by 1% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} | {"name": "Bow Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Each time Energy is consumed, increases the damage dealt to Radiant monsters by an additional 1%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Bow_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Charge Blade

**Jagras Strongarm I** (`101000117`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Jagras Strongarm I", "2": "Jagras Strongarm I", "3": "Jagras Strongarm I", "4": "Jagras Strongarm I", "5": "Jagras Strongarm II", "6": "Jagras Strongarm II", "7": "Jagras Escudo III", "8": "Jagras Escudo III", "9": "Jagras Escudo IV", "10": "Jagras Escudo IV", "11": "Jagras Escudo V", "12": "Jagras Escudo V", "13": "Jagras Escudo VI", "14": "Jagras Escudo VI"} | {"1": "Jagras Strongarm I", "2": "Jagras Strongarm I", "3": "Jagras Strongarm I", "4": "Jagras Strongarm I", "5": "Jagras Strongarm II", "6": "Jagras Strongarm II", "7": "Jagras Escudo III", "8": "Jagras Escudo III", "9": "Jagras Escudo IV", "10": "Jagras Escudo IV", "11": "Jagras Escudo V", "12": "Jagras Escudo V", "13": "Jagras Escudo VI", "14": "Jagras Escudo VI", "15": "Jagras Strongarm I", "16": "Jagras Strongarm I", "17": "Jagras Escudo VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Girros Strongarm I** (`101001117`)

| Field | Old | New |
|---|---|---|
| max_name | Girros Nadja VI | Girros Charge Blade VI |
| rarity_names | {"2": "Girros Strongarm I", "3": "Girros Strongarm I", "4": "Girros Strongarm I", "5": "Girros Strongarm II", "6": "Girros Strongarm II", "7": "Girros Nadja III", "8": "Girros Nadja III", "9": "Girros Nadja IV", "10": "Girros Nadja IV", "11": "Girros Nadja V", "12": "Girros Nadja V", "13": "Girros Nadja VI", "14": "Girros Nadja VI"} | {"2": "Girros Strongarm I", "3": "Girros Strongarm I", "4": "Girros Strongarm I", "5": "Girros Strongarm II", "6": "Girros Strongarm II", "7": "Girros Charge Blade III", "8": "Girros Charge Blade III", "9": "Girros Charge Blade IV", "10": "Girros Charge Blade IV", "11": "Girros Charge Blade V", "12": "Girros Charge Blade V", "13": "Girros Charge Blade VI", "14": "Girros Charge Blade VI", "15": "Girros Strongarm I", "16": "Girros Strongarm I", "17": "Girros Charge Blade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R7: name Girros Nadja III → Girros Charge Blade III
- R8: name Girros Nadja III → Girros Charge Blade III
- R9: name Girros Nadja IV → Girros Charge Blade IV
- R10: name Girros Nadja IV → Girros Charge Blade IV
- R11: name Girros Nadja V → Girros Charge Blade V
- R12: name Girros Nadja V → Girros Charge Blade V; materials order changed
- R13: name Girros Nadja VI → Girros Charge Blade VI; materials order changed
- R14: name Girros Nadja VI → Girros Charge Blade VI; materials order changed
- R15: step added
- R16: step added
- R17: step added

**Mudslide Blade I** (`102000517`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Mudslide Blade I", "3": "Mudslide Blade I", "4": "Mudslide Blade I", "5": "Mudslide Blade II", "6": "Mudslide Blade II", "7": "Jyura Depth III", "8": "Jyura Depth III", "9": "Jyura Depth IV", "10": "Jyura Depth IV", "11": "Jyura Depth V", "12": "Jyura Depth V", "13": "Jyura Depth VI", "14": "Jyura Depth VI"} | {"2": "Mudslide Blade I", "3": "Mudslide Blade I", "4": "Mudslide Blade I", "5": "Mudslide Blade II", "6": "Mudslide Blade II", "7": "Jyura Depth III", "8": "Jyura Depth III", "9": "Jyura Depth IV", "10": "Jyura Depth IV", "11": "Jyura Depth V", "12": "Jyura Depth V", "13": "Jyura Depth VI", "14": "Jyura Depth VI", "15": "Mudslide Blade I", "16": "Mudslide Blade I", "17": "Jyura Depth VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Dear Lutemis I** (`103010817`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Radiant Dear Lutemis I", "4": "Radiant Dear Lutemis I", "5": "Radiant Dear Lutemis I", "6": "Radiant Dear Lutemis II", "7": "Radiant Dear Lutemis II", "8": "Radiant Dear Lutemia III", "9": "Radiant Dear Lutemia III", "10": "Radiant Dear Lutemia IV", "11": "Radiant Dear Lutemia IV", "12": "Radiant Dear Lutemia V", "13": "Radiant Dear Lutemia V", "14": "Radiant Dear Lutemia VI"} | {"3": "Radiant Dear Lutemis I", "4": "Radiant Dear Lutemis I", "5": "Radiant Dear Lutemis I", "6": "Radiant Dear Lutemis II", "7": "Radiant Dear Lutemis II", "8": "Radiant Dear Lutemia III", "9": "Radiant Dear Lutemia III", "10": "Radiant Dear Lutemia IV", "11": "Radiant Dear Lutemia IV", "12": "Radiant Dear Lutemia V", "13": "Radiant Dear Lutemia V", "14": "Radiant Dear Lutemia VI", "15": "Radiant Dear Lutemis I", "16": "Radiant Dear Lutemis I", "17": "Radiant Dear Lutemia VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Jagras Strongarm I** (`103010117`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Jagras Strongarm I", "5": "Radiant Jagras Strongarm II", "6": "Radiant Jagras Strongarm II", "7": "Radiant Jagras Escudo III", "8": "Radiant Jagras Escudo III", "9": "Radiant Jagras Escudo IV", "10": "Radiant Jagras Escudo IV", "11": "Radiant Jagras Escudo V", "12": "Radiant Jagras Escudo V", "13": "Radiant Jagras Escudo VI", "14": "Radiant Jagras Escudo VI"} | {"4": "Radiant Jagras Strongarm I", "5": "Radiant Jagras Strongarm II", "6": "Radiant Jagras Strongarm II", "7": "Radiant Jagras Escudo III", "8": "Radiant Jagras Escudo III", "9": "Radiant Jagras Escudo IV", "10": "Radiant Jagras Escudo IV", "11": "Radiant Jagras Escudo V", "12": "Radiant Jagras Escudo V", "13": "Radiant Jagras Escudo VI", "14": "Radiant Jagras Escudo VI", "15": "Radiant Jagras Strongarm I", "16": "Radiant Jagras Strongarm I", "17": "Radiant Jagras Escudo VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Pulsar Strongarm I** (`104000617`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Pulsar Strongarm II", "6": "Pulsar Strongarm II", "7": "Kadachi Kaina III", "8": "Kadachi Kaina III", "9": "Kadachi Kaina IV", "10": "Kadachi Kaina IV", "11": "Kadachi Kaina V", "12": "Kadachi Kaina V", "13": "Kadachi Kaina VI", "14": "Kadachi Kaina VI"} | {"5": "Pulsar Strongarm II", "6": "Pulsar Strongarm II", "7": "Kadachi Kaina III", "8": "Kadachi Kaina III", "9": "Kadachi Kaina IV", "10": "Kadachi Kaina IV", "11": "Kadachi Kaina V", "12": "Kadachi Kaina V", "13": "Kadachi Kaina VI", "14": "Kadachi Kaina VI", "15": "Pulsar Strongarm I", "16": "Pulsar Strongarm I", "17": "Kadachi Kaina VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Mudslide Blade II** (`106010517`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Mudslide Blade II", "7": "Radiant Mudslide Blade II", "8": "Radiant Jyura Depth III", "9": "Radiant Jyura Depth III", "10": "Radiant Jyura Depth IV", "11": "Radiant Jyura Depth IV", "12": "Radiant Jyura Depth V", "13": "Radiant Jyura Depth V", "14": "Radiant Jyura Depth VI"} | {"6": "Radiant Mudslide Blade II", "7": "Radiant Mudslide Blade II", "8": "Radiant Jyura Depth III", "9": "Radiant Jyura Depth III", "10": "Radiant Jyura Depth IV", "11": "Radiant Jyura Depth IV", "12": "Radiant Jyura Depth V", "13": "Radiant Jyura Depth V", "14": "Radiant Jyura Depth VI", "15": "Radiant Mudslide Blade II", "16": "Radiant Mudslide Blade II", "17": "Radiant Jyura Depth VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dear Lutemis II** (`107000817`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Dear Lutemis II", "7": "Dear Lutemis II", "8": "Dear Lutemia III", "9": "Dear Lutemia III", "10": "Dear Lutemia IV", "11": "Dear Lutemia IV", "12": "Dear Lutemia V", "13": "Dear Lutemia V", "14": "Dear Lutemia VI"} | {"6": "Dear Lutemis II", "7": "Dear Lutemis II", "8": "Dear Lutemia III", "9": "Dear Lutemia III", "10": "Dear Lutemia IV", "11": "Dear Lutemia IV", "12": "Dear Lutemia V", "13": "Dear Lutemia V", "14": "Dear Lutemia VI", "15": "Dear Lutemis II", "16": "Dear Lutemis II", "17": "Dear Lutemia VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Rathsblade II** (`108001517`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Rathsblade II", "7": "Rathsblade II", "8": "Axelion Blade III", "9": "Axelion Blade III", "10": "Axelion Blade IV", "11": "Axelion Blade IV", "12": "Axelion Blade V", "13": "Axelion Blade V", "14": "Axelion Blade VI"} | {"6": "Rathsblade II", "7": "Rathsblade II", "8": "Axelion Blade III", "9": "Axelion Blade III", "10": "Axelion Blade IV", "11": "Axelion Blade IV", "12": "Axelion Blade V", "13": "Axelion Blade V", "14": "Axelion Blade VI", "15": "Rathsblade II", "16": "Rathsblade II", "17": "Axelion Blade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Wall II** (`108001617`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Diablos Wall III", "8": "Diablos Wall III", "9": "Diablos Wall III", "10": "Diablos Wall IV", "11": "Diablos Wall IV", "12": "Diablos Wall V", "13": "Diablos Wall V", "14": "Diablos Wall VI"} | {"7": "Diablos Wall III", "8": "Diablos Wall III", "9": "Diablos Wall III", "10": "Diablos Wall IV", "11": "Diablos Wall IV", "12": "Diablos Wall V", "13": "Diablos Wall V", "14": "Diablos Wall VI", "15": "Diablos Wall II", "16": "Diablos Wall II", "17": "Diablos Wall VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Girros Strongarm II** (`101011117`)

| Field | Old | New |
|---|---|---|
| max_name | Radiant Girros Nadja VI | Radiant Girros Charge Blade VI |
| rarity_names | {"7": "Radiant Girros Nadja III", "8": "Radiant Girros Nadja III", "9": "Radiant Girros Nadja IV", "10": "Radiant Girros Nadja IV", "11": "Radiant Girros Nadja V", "12": "Radiant Girros Nadja V", "13": "Radiant Girros Nadja VI", "14": "Radiant Girros Nadja VI"} | {"7": "Radiant Girros Charge Blade III", "8": "Radiant Girros Charge Blade III", "9": "Radiant Girros Charge Blade IV", "10": "Radiant Girros Charge Blade IV", "11": "Radiant Girros Charge Blade V", "12": "Radiant Girros Charge Blade V", "13": "Radiant Girros Charge Blade VI", "14": "Radiant Girros Charge Blade VI", "15": "Radiant Girros Strongarm II", "16": "Radiant Girros Strongarm II", "17": "Radiant Girros Charge Blade VI"} |
| series | Radiant Girros Nadja | Radiant Girros Charge Blade |
| max_rarity | 14 | 17 |

Upgrade path:

- R7: name Radiant Girros Nadja III → Radiant Girros Charge Blade III
- R8: name Radiant Girros Nadja III → Radiant Girros Charge Blade III
- R9: name Radiant Girros Nadja IV → Radiant Girros Charge Blade IV
- R10: name Radiant Girros Nadja IV → Radiant Girros Charge Blade IV
- R11: name Radiant Girros Nadja V → Radiant Girros Charge Blade V
- R12: name Radiant Girros Nadja V → Radiant Girros Charge Blade V; materials order changed
- R13: name Radiant Girros Nadja VI → Radiant Girros Charge Blade VI; materials order changed
- R14: name Radiant Girros Nadja VI → Radiant Girros Charge Blade VI; materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Pulsar Strongarm II** (`104010617`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Kadachi Kaina III", "8": "Radiant Kadachi Kaina III", "9": "Radiant Kadachi Kaina III", "10": "Radiant Kadachi Kaina IV", "11": "Radiant Kadachi Kaina IV", "12": "Radiant Kadachi Kaina V", "13": "Radiant Kadachi Kaina V", "14": "Radiant Kadachi Kaina VI"} | {"7": "Radiant Kadachi Kaina III", "8": "Radiant Kadachi Kaina III", "9": "Radiant Kadachi Kaina III", "10": "Radiant Kadachi Kaina IV", "11": "Radiant Kadachi Kaina IV", "12": "Radiant Kadachi Kaina V", "13": "Radiant Kadachi Kaina V", "14": "Radiant Kadachi Kaina VI", "15": "Radiant Pulsar Strongarm II", "16": "Radiant Pulsar Strongarm II", "17": "Radiant Kadachi Kaina VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Garon Strongarm II** (`111001417`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Hate's Undying Flame III", "8": "Hate's Undying Flame III", "9": "Hate's Undying Flame III", "10": "Hate's Undying Flame IV", "11": "Hate's Undying Flame IV", "12": "Hate's Undying Flame V", "13": "Hate's Undying Flame V", "14": "Hate's Undying Flame VI"} | {"7": "Hate's Undying Flame III", "8": "Hate's Undying Flame III", "9": "Hate's Undying Flame III", "10": "Hate's Undying Flame IV", "11": "Hate's Undying Flame IV", "12": "Hate's Undying Flame V", "13": "Hate's Undying Flame V", "14": "Hate's Undying Flame VI", "15": "Garon Strongarm II", "16": "Garon Strongarm II", "17": "Hate's Undying Flame VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Everfrost Blade III** (`110001317`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Everfrost Blade III", "9": "Everfrost Blade III", "10": "Gigafrost IV", "11": "Gigafrost IV", "12": "Gigafrost V", "13": "Gigafrost V", "14": "Gigafrost VI"} | {"8": "Everfrost Blade III", "9": "Everfrost Blade III", "10": "Gigafrost IV", "11": "Gigafrost IV", "12": "Gigafrost V", "13": "Gigafrost V", "14": "Gigafrost VI", "15": "Everfrost Blade III", "16": "Everfrost Blade III", "17": "Gigafrost VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dear Hecatel III** (`111001917`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"9": "Dear Hecatel IV", "10": "Dear Hecatel IV", "11": "Dear Hecatel IV", "12": "Dear Hecatel V", "13": "Dear Hecatel V", "14": "Dear Hecatel VI"} | {"9": "Dear Hecatel IV", "10": "Dear Hecatel IV", "11": "Dear Hecatel IV", "12": "Dear Hecatel V", "13": "Dear Hecatel V", "14": "Dear Hecatel VI", "15": "Dear Hecatel III", "16": "Dear Hecatel III", "17": "Dear Hecatel VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Garon Strongarm III** (`111011417`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Hate's Undying Flame IV", "11": "Radiant Hate's Undying Flame IV", "12": "Radiant Hate's Undying Flame V", "13": "Radiant Hate's Undying Flame V", "14": "Radiant Hate's Undying Flame VI"} | {"10": "Radiant Hate's Undying Flame IV", "11": "Radiant Hate's Undying Flame IV", "12": "Radiant Hate's Undying Flame V", "13": "Radiant Hate's Undying Flame V", "14": "Radiant Hate's Undying Flame VI", "15": "Radiant Garon Strongarm III", "16": "Radiant Garon Strongarm III", "17": "Radiant Hate's Undying Flame VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Wall III** (`112011617`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Diablos Wall V", "12": "Radiant Diablos Wall V", "13": "Radiant Diablos Wall V", "14": "Radiant Diablos Wall VI"} | {"11": "Radiant Diablos Wall V", "12": "Radiant Diablos Wall V", "13": "Radiant Diablos Wall V", "14": "Radiant Diablos Wall VI", "15": "Radiant Diablos Wall III", "16": "Radiant Diablos Wall III", "17": "Radiant Diablos Wall VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Rathsblade III** (`112011517`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Axelion Blade V", "12": "Radiant Axelion Blade V", "13": "Radiant Axelion Blade V", "14": "Radiant Axelion Blade VI"} | {"11": "Radiant Axelion Blade V", "12": "Radiant Axelion Blade V", "13": "Radiant Axelion Blade V", "14": "Radiant Axelion Blade VI", "15": "Radiant Rathsblade III", "16": "Radiant Rathsblade III", "17": "Radiant Axelion Blade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Everfrost Blade III** (`110011317`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Gigafrost V", "12": "Radiant Gigafrost V", "13": "Radiant Gigafrost V", "14": "Radiant Gigafrost VI"} | {"11": "Radiant Gigafrost V", "12": "Radiant Gigafrost V", "13": "Radiant Gigafrost V", "14": "Radiant Gigafrost VI", "15": "Radiant Everfrost Blade III", "16": "Radiant Everfrost Blade III", "17": "Radiant Gigafrost VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Dear Hecatel IV** (`111011917`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Dear Hecatel V", "13": "Radiant Dear Hecatel V", "14": "Radiant Dear Hecatel VI"} | {"12": "Radiant Dear Hecatel V", "13": "Radiant Dear Hecatel V", "14": "Radiant Dear Hecatel VI", "15": "Radiant Dear Hecatel IV", "16": "Radiant Dear Hecatel IV", "17": "Radiant Dear Hecatel VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Tyrannis IV** (`112001817`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"13": "Diablos Tyrannis VI", "14": "Diablos Tyrannis VI"} | {"13": "Diablos Tyrannis VI", "14": "Diablos Tyrannis VI", "15": "Diablos Tyrannis IV", "16": "Diablos Tyrannis IV", "17": "Diablos Tyrannis VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Tyrannis IV** (`112011817`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"14": "Radiant Diablos Tyrannis VI"} | {"14": "Radiant Diablos Tyrannis VI", "15": "Radiant Diablos Tyrannis IV", "16": "Radiant Diablos Tyrannis IV", "17": "Radiant Diablos Tyrannis VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade I** (`101082017`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade VI | Guild Crimson Crest Charge Blade I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade I", "2": "Guild Crimson Crest Charge Blade I", "3": "Guild Crimson Crest Charge Blade I", "4": "Guild Crimson Crest Charge Blade I", "5": "Guild Crimson Crest Charge Blade II", "6": "Guild Crimson Crest Charge Blade II", "7": "Guild Crimson Crest Charge Blade III", "8": "Guild Crimson Crest Charge Blade III", "9": "Guild Crimson Crest Charge Blade IV", "10": "Guild Crimson Crest Charge Blade IV", "11": "Guild Crimson Crest Charge Blade V", "12": "Guild Crimson Crest Charge Blade V", "13": "Guild Crimson Crest Charge Blade VI", "14": "Guild Crimson Crest Charge Blade VI"} | {"1": "Guild Crimson Crest Charge Blade I", "2": "Guild Crimson Crest Charge Blade I", "3": "Guild Crimson Crest Charge Blade I", "4": "Guild Crimson Crest Charge Blade I", "5": "Guild Crimson Crest Charge Blade II", "6": "Guild Crimson Crest Charge Blade II", "7": "Guild Crimson Crest Charge Blade III", "8": "Guild Crimson Crest Charge Blade III", "9": "Guild Crimson Crest Charge Blade IV", "10": "Guild Crimson Crest Charge Blade IV", "11": "Guild Crimson Crest Charge Blade V", "12": "Guild Crimson Crest Charge Blade V", "13": "Guild Crimson Crest Charge Blade VI", "14": "Guild Crimson Crest Charge Blade VI", "15": "Guild Crimson Crest Charge Blade I", "16": "Guild Crimson Crest Charge Blade I", "17": "Guild Crimson Crest Charge Blade I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade (Water) I** (`101082517`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade (Water) VI | Guild Crimson Crest Charge Blade (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade (Water) I", "2": "Guild Crimson Crest Charge Blade (Water) I", "3": "Guild Crimson Crest Charge Blade (Water) I", "4": "Guild Crimson Crest Charge Blade (Water) I", "5": "Guild Crimson Crest Charge Blade (Water) II", "6": "Guild Crimson Crest Charge Blade (Water) II", "7": "Guild Crimson Crest Charge Blade (Water) III", "8": "Guild Crimson Crest Charge Blade (Water) III", "9": "Guild Crimson Crest Charge Blade (Water) IV", "10": "Guild Crimson Crest Charge Blade (Water) IV", "11": "Guild Crimson Crest Charge Blade (Water) V", "12": "Guild Crimson Crest Charge Blade (Water) V", "13": "Guild Crimson Crest Charge Blade (Water) VI", "14": "Guild Crimson Crest Charge Blade (Water) VI"} | {"1": "Guild Crimson Crest Charge Blade (Water) I", "2": "Guild Crimson Crest Charge Blade (Water) I", "3": "Guild Crimson Crest Charge Blade (Water) I", "4": "Guild Crimson Crest Charge Blade (Water) I", "5": "Guild Crimson Crest Charge Blade (Water) II", "6": "Guild Crimson Crest Charge Blade (Water) II", "7": "Guild Crimson Crest Charge Blade (Water) III", "8": "Guild Crimson Crest Charge Blade (Water) III", "9": "Guild Crimson Crest Charge Blade (Water) IV", "10": "Guild Crimson Crest Charge Blade (Water) IV", "11": "Guild Crimson Crest Charge Blade (Water) V", "12": "Guild Crimson Crest Charge Blade (Water) V", "13": "Guild Crimson Crest Charge Blade (Water) VI", "14": "Guild Crimson Crest Charge Blade (Water) VI", "15": "Guild Crimson Crest Charge Blade (Water) I", "16": "Guild Crimson Crest Charge Blade (Water) I", "17": "Guild Crimson Crest Charge Blade (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade (Fire) I** (`101082617`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade (Fire) VI | Guild Crimson Crest Charge Blade (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade (Fire) I", "2": "Guild Crimson Crest Charge Blade (Fire) I", "3": "Guild Crimson Crest Charge Blade (Fire) I", "4": "Guild Crimson Crest Charge Blade (Fire) I", "5": "Guild Crimson Crest Charge Blade (Fire) II", "6": "Guild Crimson Crest Charge Blade (Fire) II", "7": "Guild Crimson Crest Charge Blade (Fire) III", "8": "Guild Crimson Crest Charge Blade (Fire) III", "9": "Guild Crimson Crest Charge Blade (Fire) IV", "10": "Guild Crimson Crest Charge Blade (Fire) IV", "11": "Guild Crimson Crest Charge Blade (Fire) V", "12": "Guild Crimson Crest Charge Blade (Fire) V", "13": "Guild Crimson Crest Charge Blade (Fire) VI", "14": "Guild Crimson Crest Charge Blade (Fire) VI"} | {"1": "Guild Crimson Crest Charge Blade (Fire) I", "2": "Guild Crimson Crest Charge Blade (Fire) I", "3": "Guild Crimson Crest Charge Blade (Fire) I", "4": "Guild Crimson Crest Charge Blade (Fire) I", "5": "Guild Crimson Crest Charge Blade (Fire) II", "6": "Guild Crimson Crest Charge Blade (Fire) II", "7": "Guild Crimson Crest Charge Blade (Fire) III", "8": "Guild Crimson Crest Charge Blade (Fire) III", "9": "Guild Crimson Crest Charge Blade (Fire) IV", "10": "Guild Crimson Crest Charge Blade (Fire) IV", "11": "Guild Crimson Crest Charge Blade (Fire) V", "12": "Guild Crimson Crest Charge Blade (Fire) V", "13": "Guild Crimson Crest Charge Blade (Fire) VI", "14": "Guild Crimson Crest Charge Blade (Fire) VI", "15": "Guild Crimson Crest Charge Blade (Fire) I", "16": "Guild Crimson Crest Charge Blade (Fire) I", "17": "Guild Crimson Crest Charge Blade (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade (Ice) I** (`101082717`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade (Ice) VI | Guild Crimson Crest Charge Blade (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade (Ice) I", "2": "Guild Crimson Crest Charge Blade (Ice) I", "3": "Guild Crimson Crest Charge Blade (Ice) I", "4": "Guild Crimson Crest Charge Blade (Ice) I", "5": "Guild Crimson Crest Charge Blade (Ice) II", "6": "Guild Crimson Crest Charge Blade (Ice) II", "7": "Guild Crimson Crest Charge Blade (Ice) III", "8": "Guild Crimson Crest Charge Blade (Ice) III", "9": "Guild Crimson Crest Charge Blade (Ice) IV", "10": "Guild Crimson Crest Charge Blade (Ice) IV", "11": "Guild Crimson Crest Charge Blade (Ice) V", "12": "Guild Crimson Crest Charge Blade (Ice) V", "13": "Guild Crimson Crest Charge Blade (Ice) VI", "14": "Guild Crimson Crest Charge Blade (Ice) VI"} | {"1": "Guild Crimson Crest Charge Blade (Ice) I", "2": "Guild Crimson Crest Charge Blade (Ice) I", "3": "Guild Crimson Crest Charge Blade (Ice) I", "4": "Guild Crimson Crest Charge Blade (Ice) I", "5": "Guild Crimson Crest Charge Blade (Ice) II", "6": "Guild Crimson Crest Charge Blade (Ice) II", "7": "Guild Crimson Crest Charge Blade (Ice) III", "8": "Guild Crimson Crest Charge Blade (Ice) III", "9": "Guild Crimson Crest Charge Blade (Ice) IV", "10": "Guild Crimson Crest Charge Blade (Ice) IV", "11": "Guild Crimson Crest Charge Blade (Ice) V", "12": "Guild Crimson Crest Charge Blade (Ice) V", "13": "Guild Crimson Crest Charge Blade (Ice) VI", "14": "Guild Crimson Crest Charge Blade (Ice) VI", "15": "Guild Crimson Crest Charge Blade (Ice) I", "16": "Guild Crimson Crest Charge Blade (Ice) I", "17": "Guild Crimson Crest Charge Blade (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade (Thunder) I** (`101082817`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade (Thunder) VI | Guild Crimson Crest Charge Blade (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade (Thunder) I", "2": "Guild Crimson Crest Charge Blade (Thunder) I", "3": "Guild Crimson Crest Charge Blade (Thunder) I", "4": "Guild Crimson Crest Charge Blade (Thunder) I", "5": "Guild Crimson Crest Charge Blade (Thunder) II", "6": "Guild Crimson Crest Charge Blade (Thunder) II", "7": "Guild Crimson Crest Charge Blade (Thunder) III", "8": "Guild Crimson Crest Charge Blade (Thunder) III", "9": "Guild Crimson Crest Charge Blade (Thunder) IV", "10": "Guild Crimson Crest Charge Blade (Thunder) IV", "11": "Guild Crimson Crest Charge Blade (Thunder) V", "12": "Guild Crimson Crest Charge Blade (Thunder) V", "13": "Guild Crimson Crest Charge Blade (Thunder) VI", "14": "Guild Crimson Crest Charge Blade (Thunder) VI"} | {"1": "Guild Crimson Crest Charge Blade (Thunder) I", "2": "Guild Crimson Crest Charge Blade (Thunder) I", "3": "Guild Crimson Crest Charge Blade (Thunder) I", "4": "Guild Crimson Crest Charge Blade (Thunder) I", "5": "Guild Crimson Crest Charge Blade (Thunder) II", "6": "Guild Crimson Crest Charge Blade (Thunder) II", "7": "Guild Crimson Crest Charge Blade (Thunder) III", "8": "Guild Crimson Crest Charge Blade (Thunder) III", "9": "Guild Crimson Crest Charge Blade (Thunder) IV", "10": "Guild Crimson Crest Charge Blade (Thunder) IV", "11": "Guild Crimson Crest Charge Blade (Thunder) V", "12": "Guild Crimson Crest Charge Blade (Thunder) V", "13": "Guild Crimson Crest Charge Blade (Thunder) VI", "14": "Guild Crimson Crest Charge Blade (Thunder) VI", "15": "Guild Crimson Crest Charge Blade (Thunder) I", "16": "Guild Crimson Crest Charge Blade (Thunder) I", "17": "Guild Crimson Crest Charge Blade (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Charge Blade (Dragon) I** (`101082917`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Charge Blade (Dragon) VI | Guild Crimson Crest Charge Blade (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Charge Blade (Dragon) I", "2": "Guild Crimson Crest Charge Blade (Dragon) I", "3": "Guild Crimson Crest Charge Blade (Dragon) I", "4": "Guild Crimson Crest Charge Blade (Dragon) I", "5": "Guild Crimson Crest Charge Blade (Dragon) II", "6": "Guild Crimson Crest Charge Blade (Dragon) II", "7": "Guild Crimson Crest Charge Blade (Dragon) III", "8": "Guild Crimson Crest Charge Blade (Dragon) III", "9": "Guild Crimson Crest Charge Blade (Dragon) IV", "10": "Guild Crimson Crest Charge Blade (Dragon) IV", "11": "Guild Crimson Crest Charge Blade (Dragon) V", "12": "Guild Crimson Crest Charge Blade (Dragon) V", "13": "Guild Crimson Crest Charge Blade (Dragon) VI", "14": "Guild Crimson Crest Charge Blade (Dragon) VI"} | {"1": "Guild Crimson Crest Charge Blade (Dragon) I", "2": "Guild Crimson Crest Charge Blade (Dragon) I", "3": "Guild Crimson Crest Charge Blade (Dragon) I", "4": "Guild Crimson Crest Charge Blade (Dragon) I", "5": "Guild Crimson Crest Charge Blade (Dragon) II", "6": "Guild Crimson Crest Charge Blade (Dragon) II", "7": "Guild Crimson Crest Charge Blade (Dragon) III", "8": "Guild Crimson Crest Charge Blade (Dragon) III", "9": "Guild Crimson Crest Charge Blade (Dragon) IV", "10": "Guild Crimson Crest Charge Blade (Dragon) IV", "11": "Guild Crimson Crest Charge Blade (Dragon) V", "12": "Guild Crimson Crest Charge Blade (Dragon) V", "13": "Guild Crimson Crest Charge Blade (Dragon) VI", "14": "Guild Crimson Crest Charge Blade (Dragon) VI", "15": "Guild Crimson Crest Charge Blade (Dragon) I", "16": "Guild Crimson Crest Charge Blade (Dragon) I", "17": "Guild Crimson Crest Charge Blade (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Proto Charge Blade I** (`101080617`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Proto Charge Blade I", "2": "Proto Charge Blade I", "3": "Proto Charge Blade I", "4": "Proto Charge Blade I", "5": "Proto Charge Blade II", "6": "Proto Charge Blade II", "7": "Chrome Guardian III", "8": "Chrome Guardian III", "9": "Chrome Guardian IV", "10": "Chrome Guardian IV", "11": "Chrome Guardian V", "12": "Chrome Guardian V", "13": "Chrome Guardian VI", "14": "Chrome Guardian VI"} | {"1": "Proto Charge Blade I", "2": "Proto Charge Blade I", "3": "Proto Charge Blade I", "4": "Proto Charge Blade I", "5": "Proto Charge Blade II", "6": "Proto Charge Blade II", "7": "Chrome Guardian III", "8": "Chrome Guardian III", "9": "Chrome Guardian IV", "10": "Chrome Guardian IV", "11": "Chrome Guardian V", "12": "Chrome Guardian V", "13": "Chrome Guardian VI", "14": "Chrome Guardian VI", "15": "Proto Charge Blade I", "16": "Proto Charge Blade I", "17": "Chrome Guardian VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Strongarm I** (`101082117`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Strongarm I", "4": "Bone Strongarm I", "5": "Bone Strongarm I", "6": "Bone Strongarm II", "7": "Bone Strongarm II", "8": "Hard Bone Strongarm III", "9": "Hard Bone Strongarm III", "10": "Hard Bone Strongarm IV", "11": "Hard Bone Strongarm IV", "12": "Hard Bone Strongarm V", "13": "Hard Bone Strongarm V", "14": "Hard Bone Strongarm VI"} | {"3": "Bone Strongarm I", "4": "Bone Strongarm I", "5": "Bone Strongarm I", "6": "Bone Strongarm II", "7": "Bone Strongarm II", "8": "Hard Bone Strongarm III", "9": "Hard Bone Strongarm III", "10": "Hard Bone Strongarm IV", "11": "Hard Bone Strongarm IV", "12": "Hard Bone Strongarm V", "13": "Hard Bone Strongarm V", "14": "Hard Bone Strongarm VI", "15": "Bone Strongarm I", "16": "Bone Strongarm I", "17": "Hard Bone Strongarm VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Charger II** (`101082217`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Charger II", "7": "Blacksteel Charger II", "8": "Blacksteel Charger III", "9": "Blacksteel Charger III", "10": "Blacksteel Charger IV", "11": "Blacksteel Charger IV", "12": "Blacksteel Charger V", "13": "Blacksteel Charger V", "14": "Blacksteel Charger VI"} | {"6": "Blacksteel Charger II", "7": "Blacksteel Charger II", "8": "Blacksteel Charger III", "9": "Blacksteel Charger III", "10": "Blacksteel Charger IV", "11": "Blacksteel Charger IV", "12": "Blacksteel Charger V", "13": "Blacksteel Charger V", "14": "Blacksteel Charger VI", "15": "Blacksteel Charger II", "16": "Blacksteel Charger II", "17": "Blacksteel Charger VI"} |
| max_rarity | 14 | 17 |
| image | /images/weapons/WeaponIcon/ChargeBlade/WeaponIcon_ChargeBlade_KushalaDaora_2_Heigang.png | /images/weapons/WeaponIcon/ChargeBlade/WeaponIcon_ChargeBlade_KushalaDaora_2.png |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Cutter I** (`101082317`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Cutter I", "5": "Dragonbone Cutter I", "6": "Dragonbone Cutter II", "7": "Dragonbone Cutter II", "8": "Dragonbone Cutter III", "9": "Dragonbone Cutter III", "10": "Dragonbone Cutter IV", "11": "Dragonbone Cutter IV", "12": "Dragonbone Cutter V", "13": "Dragonbone Cutter V", "14": "Dragonbone Cutter VI"} | {"4": "Dragonbone Cutter I", "5": "Dragonbone Cutter I", "6": "Dragonbone Cutter II", "7": "Dragonbone Cutter II", "8": "Dragonbone Cutter III", "9": "Dragonbone Cutter III", "10": "Dragonbone Cutter IV", "11": "Dragonbone Cutter IV", "12": "Dragonbone Cutter V", "13": "Dragonbone Cutter V", "14": "Dragonbone Cutter VI", "15": "Dragonbone Cutter I", "16": "Dragonbone Cutter I", "17": "Dragonbone Cutter VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Resplendent Montauban** (`101090717`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

**Resplendent Montauban (Water)** (`101090817`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

**Resplendent Montauban (Fire)** (`101090917`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

**Resplendent Montauban (Ice)** (`101091017`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

**Resplendent Montauban (Thunder)** (`101091117`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

**Resplendent Montauban (Dragon)** (`101091217`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Charge Blade Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. After building up Phial Energy, damage dealt to radiant monsters increases by an additional 12% for 8s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Charge Blade Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Accumulating Phial Energy increases the damage dealt to Radiant monsters by an additional 12% for 8s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Caxe_06.png"} |

### Dual Blades

**Rending Beaks I** (`101000214`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Rending Beaks I", "2": "Rending Beaks I", "3": "Rending Beaks I", "4": "Rending Beaks I", "5": "Rending Beaks II", "6": "Rending Beaks II", "7": "Arcanaria III", "8": "Arcanaria III", "9": "Arcanaria IV", "10": "Arcanaria IV", "11": "Arcanaria V", "12": "Arcanaria V", "13": "Arcanaria VI", "14": "Arcanaria VI"} | {"1": "Rending Beaks I", "2": "Rending Beaks I", "3": "Rending Beaks I", "4": "Rending Beaks I", "5": "Rending Beaks II", "6": "Rending Beaks II", "7": "Arcanaria III", "8": "Arcanaria III", "9": "Arcanaria IV", "10": "Arcanaria IV", "11": "Arcanaria V", "12": "Arcanaria V", "13": "Arcanaria VI", "14": "Arcanaria VI", "15": "Rending Beaks I", "16": "Rending Beaks I", "17": "Arcanaria VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dual Blades I** (`101080614`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Dual Blades I", "2": "Dual Blades I", "3": "Dual Blades I", "4": "Dual Blades I", "5": "Dual Slicers II", "6": "Dual Slicers II", "7": "Chrome Slicers III", "8": "Chrome Slicers III", "9": "Chrome Slicers IV", "10": "Chrome Slicers IV", "11": "Chrome Slicers V", "12": "Chrome Slicers V", "13": "Chrome Slicers VI", "14": "Chrome Slicers VI"} | {"1": "Dual Blades I", "2": "Dual Blades I", "3": "Dual Blades I", "4": "Dual Blades I", "5": "Dual Slicers II", "6": "Dual Slicers II", "7": "Chrome Slicers III", "8": "Chrome Slicers III", "9": "Chrome Slicers IV", "10": "Chrome Slicers IV", "11": "Chrome Slicers V", "12": "Chrome Slicers V", "13": "Chrome Slicers VI", "14": "Chrome Slicers VI", "15": "Dual Blades I", "16": "Dual Blades I", "17": "Chrome Slicers VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Taurus Pangas I** (`101080914`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Taurus Pangas I", "5": "Taurus Pangas I", "6": "Taurus Pangas II", "7": "Taurus Pangas II", "8": "Dark Ripper III", "9": "Dark Ripper III", "10": "Dark Ripper IV", "11": "Dark Ripper IV", "12": "Dark Ripper V", "13": "Dark Ripper V", "14": "Dark Ripper VI"} | {"4": "Taurus Pangas I", "5": "Taurus Pangas I", "6": "Taurus Pangas II", "7": "Taurus Pangas II", "8": "Dark Ripper III", "9": "Dark Ripper III", "10": "Dark Ripper IV", "11": "Dark Ripper IV", "12": "Dark Ripper V", "13": "Dark Ripper V", "14": "Dark Ripper VI", "15": "Taurus Pangas I", "16": "Taurus Pangas I", "17": "Dark Ripper VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades I** (`101082014`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades VI | Guild Crimson Crest Dual Blades I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades I", "2": "Guild Crimson Crest Dual Blades I", "3": "Guild Crimson Crest Dual Blades I", "4": "Guild Crimson Crest Dual Blades I", "5": "Guild Crimson Crest Dual Blades II", "6": "Guild Crimson Crest Dual Blades II", "7": "Guild Crimson Crest Dual Blades III", "8": "Guild Crimson Crest Dual Blades III", "9": "Guild Crimson Crest Dual Blades IV", "10": "Guild Crimson Crest Dual Blades IV", "11": "Guild Crimson Crest Dual Blades V", "12": "Guild Crimson Crest Dual Blades V", "13": "Guild Crimson Crest Dual Blades VI", "14": "Guild Crimson Crest Dual Blades VI"} | {"1": "Guild Crimson Crest Dual Blades I", "2": "Guild Crimson Crest Dual Blades I", "3": "Guild Crimson Crest Dual Blades I", "4": "Guild Crimson Crest Dual Blades I", "5": "Guild Crimson Crest Dual Blades II", "6": "Guild Crimson Crest Dual Blades II", "7": "Guild Crimson Crest Dual Blades III", "8": "Guild Crimson Crest Dual Blades III", "9": "Guild Crimson Crest Dual Blades IV", "10": "Guild Crimson Crest Dual Blades IV", "11": "Guild Crimson Crest Dual Blades V", "12": "Guild Crimson Crest Dual Blades V", "13": "Guild Crimson Crest Dual Blades VI", "14": "Guild Crimson Crest Dual Blades VI", "15": "Guild Crimson Crest Dual Blades I", "16": "Guild Crimson Crest Dual Blades I", "17": "Guild Crimson Crest Dual Blades I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Hatchets I** (`101082114`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Hatchets I", "4": "Bone Hatchets I", "5": "Bone Hatchets I", "6": "Wild Hatchets II", "7": "Wild Hatchets II", "8": "Strong Hatchets III", "9": "Strong Hatchets III", "10": "Strong Hatchets IV", "11": "Strong Hatchets IV", "12": "Strong Hatchets V", "13": "Strong Hatchets V", "14": "Strong Hatchets VI"} | {"3": "Bone Hatchets I", "4": "Bone Hatchets I", "5": "Bone Hatchets I", "6": "Wild Hatchets II", "7": "Wild Hatchets II", "8": "Strong Hatchets III", "9": "Strong Hatchets III", "10": "Strong Hatchets IV", "11": "Strong Hatchets IV", "12": "Strong Hatchets V", "13": "Strong Hatchets V", "14": "Strong Hatchets VI", "15": "Bone Hatchets I", "16": "Bone Hatchets I", "17": "Strong Hatchets VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Twins II** (`101082214`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Twins II", "7": "Blacksteel Twins II", "8": "Blacksteel Twins III", "9": "Blacksteel Twins III", "10": "Blacksteel Twins IV", "11": "Blacksteel Twins IV", "12": "Blacksteel Twins V", "13": "Blacksteel Twins V", "14": "Blacksteel Twins VI"} | {"6": "Blacksteel Twins II", "7": "Blacksteel Twins II", "8": "Blacksteel Twins III", "9": "Blacksteel Twins III", "10": "Blacksteel Twins IV", "11": "Blacksteel Twins IV", "12": "Blacksteel Twins V", "13": "Blacksteel Twins V", "14": "Blacksteel Twins VI", "15": "Blacksteel Twins II", "16": "Blacksteel Twins II", "17": "Blacksteel Twins VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Twinblades I** (`101082314`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Twinblades I", "5": "Dragonbone Twinblades I", "6": "Dragonbone Twinblades II", "7": "Dragonbone Twinblades II", "8": "Dragonbone Twinblades III", "9": "Dragonbone Twinblades III", "10": "Dragonbone Twinblades IV", "11": "Dragonbone Twinblades IV", "12": "Dragonbone Twinblades V", "13": "Dragonbone Twinblades V", "14": "Dragonbone Twinblades VI"} | {"4": "Dragonbone Twinblades I", "5": "Dragonbone Twinblades I", "6": "Dragonbone Twinblades II", "7": "Dragonbone Twinblades II", "8": "Dragonbone Twinblades III", "9": "Dragonbone Twinblades III", "10": "Dragonbone Twinblades IV", "11": "Dragonbone Twinblades IV", "12": "Dragonbone Twinblades V", "13": "Dragonbone Twinblades V", "14": "Dragonbone Twinblades VI", "15": "Dragonbone Twinblades I", "16": "Dragonbone Twinblades I", "17": "Dragonbone Twinblades VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades (Water) I** (`101082514`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades (Water) VI | Guild Crimson Crest Dual Blades (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades (Water) I", "2": "Guild Crimson Crest Dual Blades (Water) I", "3": "Guild Crimson Crest Dual Blades (Water) I", "4": "Guild Crimson Crest Dual Blades (Water) I", "5": "Guild Crimson Crest Dual Blades (Water) II", "6": "Guild Crimson Crest Dual Blades (Water) II", "7": "Guild Crimson Crest Dual Blades (Water) III", "8": "Guild Crimson Crest Dual Blades (Water) III", "9": "Guild Crimson Crest Dual Blades (Water) IV", "10": "Guild Crimson Crest Dual Blades (Water) IV", "11": "Guild Crimson Crest Dual Blades (Water) V", "12": "Guild Crimson Crest Dual Blades (Water) V", "13": "Guild Crimson Crest Dual Blades (Water) VI", "14": "Guild Crimson Crest Dual Blades (Water) VI"} | {"1": "Guild Crimson Crest Dual Blades (Water) I", "2": "Guild Crimson Crest Dual Blades (Water) I", "3": "Guild Crimson Crest Dual Blades (Water) I", "4": "Guild Crimson Crest Dual Blades (Water) I", "5": "Guild Crimson Crest Dual Blades (Water) II", "6": "Guild Crimson Crest Dual Blades (Water) II", "7": "Guild Crimson Crest Dual Blades (Water) III", "8": "Guild Crimson Crest Dual Blades (Water) III", "9": "Guild Crimson Crest Dual Blades (Water) IV", "10": "Guild Crimson Crest Dual Blades (Water) IV", "11": "Guild Crimson Crest Dual Blades (Water) V", "12": "Guild Crimson Crest Dual Blades (Water) V", "13": "Guild Crimson Crest Dual Blades (Water) VI", "14": "Guild Crimson Crest Dual Blades (Water) VI", "15": "Guild Crimson Crest Dual Blades (Water) I", "16": "Guild Crimson Crest Dual Blades (Water) I", "17": "Guild Crimson Crest Dual Blades (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades (Fire) I** (`101082614`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades (Fire) VI | Guild Crimson Crest Dual Blades (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades (Fire) I", "2": "Guild Crimson Crest Dual Blades (Fire) I", "3": "Guild Crimson Crest Dual Blades (Fire) I", "4": "Guild Crimson Crest Dual Blades (Fire) I", "5": "Guild Crimson Crest Dual Blades (Fire) II", "6": "Guild Crimson Crest Dual Blades (Fire) II", "7": "Guild Crimson Crest Dual Blades (Fire) III", "8": "Guild Crimson Crest Dual Blades (Fire) III", "9": "Guild Crimson Crest Dual Blades (Fire) IV", "10": "Guild Crimson Crest Dual Blades (Fire) IV", "11": "Guild Crimson Crest Dual Blades (Fire) V", "12": "Guild Crimson Crest Dual Blades (Fire) V", "13": "Guild Crimson Crest Dual Blades (Fire) VI", "14": "Guild Crimson Crest Dual Blades (Fire) VI"} | {"1": "Guild Crimson Crest Dual Blades (Fire) I", "2": "Guild Crimson Crest Dual Blades (Fire) I", "3": "Guild Crimson Crest Dual Blades (Fire) I", "4": "Guild Crimson Crest Dual Blades (Fire) I", "5": "Guild Crimson Crest Dual Blades (Fire) II", "6": "Guild Crimson Crest Dual Blades (Fire) II", "7": "Guild Crimson Crest Dual Blades (Fire) III", "8": "Guild Crimson Crest Dual Blades (Fire) III", "9": "Guild Crimson Crest Dual Blades (Fire) IV", "10": "Guild Crimson Crest Dual Blades (Fire) IV", "11": "Guild Crimson Crest Dual Blades (Fire) V", "12": "Guild Crimson Crest Dual Blades (Fire) V", "13": "Guild Crimson Crest Dual Blades (Fire) VI", "14": "Guild Crimson Crest Dual Blades (Fire) VI", "15": "Guild Crimson Crest Dual Blades (Fire) I", "16": "Guild Crimson Crest Dual Blades (Fire) I", "17": "Guild Crimson Crest Dual Blades (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades (Ice) I** (`101082714`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades (Ice) VI | Guild Crimson Crest Dual Blades (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades (Ice) I", "2": "Guild Crimson Crest Dual Blades (Ice) I", "3": "Guild Crimson Crest Dual Blades (Ice) I", "4": "Guild Crimson Crest Dual Blades (Ice) I", "5": "Guild Crimson Crest Dual Blades (Ice) II", "6": "Guild Crimson Crest Dual Blades (Ice) II", "7": "Guild Crimson Crest Dual Blades (Ice) III", "8": "Guild Crimson Crest Dual Blades (Ice) III", "9": "Guild Crimson Crest Dual Blades (Ice) IV", "10": "Guild Crimson Crest Dual Blades (Ice) IV", "11": "Guild Crimson Crest Dual Blades (Ice) V", "12": "Guild Crimson Crest Dual Blades (Ice) V", "13": "Guild Crimson Crest Dual Blades (Ice) VI", "14": "Guild Crimson Crest Dual Blades (Ice) VI"} | {"1": "Guild Crimson Crest Dual Blades (Ice) I", "2": "Guild Crimson Crest Dual Blades (Ice) I", "3": "Guild Crimson Crest Dual Blades (Ice) I", "4": "Guild Crimson Crest Dual Blades (Ice) I", "5": "Guild Crimson Crest Dual Blades (Ice) II", "6": "Guild Crimson Crest Dual Blades (Ice) II", "7": "Guild Crimson Crest Dual Blades (Ice) III", "8": "Guild Crimson Crest Dual Blades (Ice) III", "9": "Guild Crimson Crest Dual Blades (Ice) IV", "10": "Guild Crimson Crest Dual Blades (Ice) IV", "11": "Guild Crimson Crest Dual Blades (Ice) V", "12": "Guild Crimson Crest Dual Blades (Ice) V", "13": "Guild Crimson Crest Dual Blades (Ice) VI", "14": "Guild Crimson Crest Dual Blades (Ice) VI", "15": "Guild Crimson Crest Dual Blades (Ice) I", "16": "Guild Crimson Crest Dual Blades (Ice) I", "17": "Guild Crimson Crest Dual Blades (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades (Thunder) I** (`101082814`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades (Thunder) VI | Guild Crimson Crest Dual Blades (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades (Thunder) I", "2": "Guild Crimson Crest Dual Blades (Thunder) I", "3": "Guild Crimson Crest Dual Blades (Thunder) I", "4": "Guild Crimson Crest Dual Blades (Thunder) I", "5": "Guild Crimson Crest Dual Blades (Thunder) II", "6": "Guild Crimson Crest Dual Blades (Thunder) II", "7": "Guild Crimson Crest Dual Blades (Thunder) III", "8": "Guild Crimson Crest Dual Blades (Thunder) III", "9": "Guild Crimson Crest Dual Blades (Thunder) IV", "10": "Guild Crimson Crest Dual Blades (Thunder) IV", "11": "Guild Crimson Crest Dual Blades (Thunder) V", "12": "Guild Crimson Crest Dual Blades (Thunder) V", "13": "Guild Crimson Crest Dual Blades (Thunder) VI", "14": "Guild Crimson Crest Dual Blades (Thunder) VI"} | {"1": "Guild Crimson Crest Dual Blades (Thunder) I", "2": "Guild Crimson Crest Dual Blades (Thunder) I", "3": "Guild Crimson Crest Dual Blades (Thunder) I", "4": "Guild Crimson Crest Dual Blades (Thunder) I", "5": "Guild Crimson Crest Dual Blades (Thunder) II", "6": "Guild Crimson Crest Dual Blades (Thunder) II", "7": "Guild Crimson Crest Dual Blades (Thunder) III", "8": "Guild Crimson Crest Dual Blades (Thunder) III", "9": "Guild Crimson Crest Dual Blades (Thunder) IV", "10": "Guild Crimson Crest Dual Blades (Thunder) IV", "11": "Guild Crimson Crest Dual Blades (Thunder) V", "12": "Guild Crimson Crest Dual Blades (Thunder) V", "13": "Guild Crimson Crest Dual Blades (Thunder) VI", "14": "Guild Crimson Crest Dual Blades (Thunder) VI", "15": "Guild Crimson Crest Dual Blades (Thunder) I", "16": "Guild Crimson Crest Dual Blades (Thunder) I", "17": "Guild Crimson Crest Dual Blades (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Dual Blades (Dragon) I** (`101082914`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Dual Blades (Dragon) VI | Guild Crimson Crest Dual Blades (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Dual Blades (Dragon) I", "2": "Guild Crimson Crest Dual Blades (Dragon) I", "3": "Guild Crimson Crest Dual Blades (Dragon) I", "4": "Guild Crimson Crest Dual Blades (Dragon) I", "5": "Guild Crimson Crest Dual Blades (Dragon) II", "6": "Guild Crimson Crest Dual Blades (Dragon) II", "7": "Guild Crimson Crest Dual Blades (Dragon) III", "8": "Guild Crimson Crest Dual Blades (Dragon) III", "9": "Guild Crimson Crest Dual Blades (Dragon) IV", "10": "Guild Crimson Crest Dual Blades (Dragon) IV", "11": "Guild Crimson Crest Dual Blades (Dragon) V", "12": "Guild Crimson Crest Dual Blades (Dragon) V", "13": "Guild Crimson Crest Dual Blades (Dragon) VI", "14": "Guild Crimson Crest Dual Blades (Dragon) VI"} | {"1": "Guild Crimson Crest Dual Blades (Dragon) I", "2": "Guild Crimson Crest Dual Blades (Dragon) I", "3": "Guild Crimson Crest Dual Blades (Dragon) I", "4": "Guild Crimson Crest Dual Blades (Dragon) I", "5": "Guild Crimson Crest Dual Blades (Dragon) II", "6": "Guild Crimson Crest Dual Blades (Dragon) II", "7": "Guild Crimson Crest Dual Blades (Dragon) III", "8": "Guild Crimson Crest Dual Blades (Dragon) III", "9": "Guild Crimson Crest Dual Blades (Dragon) IV", "10": "Guild Crimson Crest Dual Blades (Dragon) IV", "11": "Guild Crimson Crest Dual Blades (Dragon) V", "12": "Guild Crimson Crest Dual Blades (Dragon) V", "13": "Guild Crimson Crest Dual Blades (Dragon) VI", "14": "Guild Crimson Crest Dual Blades (Dragon) VI", "15": "Guild Crimson Crest Dual Blades (Dragon) I", "16": "Guild Crimson Crest Dual Blades (Dragon) I", "17": "Guild Crimson Crest Dual Blades (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Madness Pangas I** (`102000514`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Madness Pangas I", "3": "Madness Pangas I", "4": "Madness Pangas I", "5": "Madness Pangas II", "6": "Madness Pangas II", "7": "Jyura Hatchets III", "8": "Jyura Hatchets III", "9": "Jyura Hatchets IV", "10": "Jyura Hatchets IV", "11": "Jyura Hatchets V", "12": "Jyura Hatchets V", "13": "Jyura Hatchets VI", "14": "Jyura Hatchets VI"} | {"2": "Madness Pangas I", "3": "Madness Pangas I", "4": "Madness Pangas I", "5": "Madness Pangas II", "6": "Madness Pangas II", "7": "Jyura Hatchets III", "8": "Jyura Hatchets III", "9": "Jyura Hatchets IV", "10": "Jyura Hatchets IV", "11": "Jyura Hatchets V", "12": "Jyura Hatchets V", "13": "Jyura Hatchets VI", "14": "Jyura Hatchets VI", "15": "Madness Pangas I", "16": "Madness Pangas I", "17": "Jyura Hatchets VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blazing Hatchets I** (`103000714`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Blazing Hatchets I", "4": "Blazing Hatchets I", "5": "Blazing Hatchets I", "6": "Blazing Hatchets II", "7": "Blazing Hatchets II", "8": "Anja Cyclone III", "9": "Anja Cyclone III", "10": "Anja Cyclone IV", "11": "Anja Cyclone IV", "12": "Anja Cyclone V", "13": "Anja Cyclone V", "14": "Anja Cyclone VI"} | {"3": "Blazing Hatchets I", "4": "Blazing Hatchets I", "5": "Blazing Hatchets I", "6": "Blazing Hatchets II", "7": "Blazing Hatchets II", "8": "Anja Cyclone III", "9": "Anja Cyclone III", "10": "Anja Cyclone IV", "11": "Anja Cyclone IV", "12": "Anja Cyclone V", "13": "Anja Cyclone V", "14": "Anja Cyclone VI", "15": "Blazing Hatchets I", "16": "Blazing Hatchets I", "17": "Anja Cyclone VI"} |
| max_rarity | 14 | 17 |
| description | Dual blades wrapped in hide tempered hard as iron in the searing breath of an Anjanath.  | Dual blades wrapped in hide tempered hard as iron in the searing breath of an Anjanath. |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Pulsar Hatchets I** (`104000614`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Pulsar Hatchets II", "6": "Pulsar Hatchets II", "7": "Kadachi Claws III", "8": "Kadachi Claws III", "9": "Kadachi Claws IV", "10": "Kadachi Claws IV", "11": "Kadachi Claws V", "12": "Kadachi Claws V", "13": "Kadachi Claws VI", "14": "Kadachi Claws VI"} | {"5": "Pulsar Hatchets II", "6": "Pulsar Hatchets II", "7": "Kadachi Claws III", "8": "Kadachi Claws III", "9": "Kadachi Claws IV", "10": "Kadachi Claws IV", "11": "Kadachi Claws V", "12": "Kadachi Claws V", "13": "Kadachi Claws VI", "14": "Kadachi Claws VI", "15": "Pulsar Hatchets I", "16": "Pulsar Hatchets I", "17": "Kadachi Claws VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Pulsar Hatchets II** (`104010614`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Kadachi Claws III", "8": "Radiant Kadachi Claws III", "9": "Radiant Kadachi Claws III", "10": "Radiant Kadachi Claws IV", "11": "Radiant Kadachi Claws IV", "12": "Radiant Kadachi Claws V", "13": "Radiant Kadachi Claws V", "14": "Radiant Kadachi Claws VI"} | {"7": "Radiant Kadachi Claws III", "8": "Radiant Kadachi Claws III", "9": "Radiant Kadachi Claws III", "10": "Radiant Kadachi Claws IV", "11": "Radiant Kadachi Claws IV", "12": "Radiant Kadachi Claws V", "13": "Radiant Kadachi Claws V", "14": "Radiant Kadachi Claws VI", "15": "Radiant Pulsar Hatchets II", "16": "Radiant Pulsar Hatchets II", "17": "Radiant Kadachi Claws VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blazing Hatchets I** (`104010714`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Blazing Hatchets II", "6": "Radiant Blazing Hatchets II", "7": "Radiant Blazing Hatchets II", "8": "Radiant Anja Cyclone III", "9": "Radiant Anja Cyclone III", "10": "Radiant Anja Cyclone IV", "11": "Radiant Anja Cyclone IV", "12": "Radiant Anja Cyclone V", "13": "Radiant Anja Cyclone V", "14": "Radiant Anja Cyclone VI"} | {"5": "Radiant Blazing Hatchets II", "6": "Radiant Blazing Hatchets II", "7": "Radiant Blazing Hatchets II", "8": "Radiant Anja Cyclone III", "9": "Radiant Anja Cyclone III", "10": "Radiant Anja Cyclone IV", "11": "Radiant Anja Cyclone IV", "12": "Radiant Anja Cyclone V", "13": "Radiant Anja Cyclone V", "14": "Radiant Anja Cyclone VI", "15": "Radiant Blazing Hatchets I", "16": "Radiant Blazing Hatchets I", "17": "Radiant Anja Cyclone VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Rending Beaks II** (`105010214`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Rending Beaks II", "6": "Radiant Rending Beaks II", "7": "Radiant Arcanaria III", "8": "Radiant Arcanaria III", "9": "Radiant Arcanaria IV", "10": "Radiant Arcanaria IV", "11": "Radiant Arcanaria V", "12": "Radiant Arcanaria V", "13": "Radiant Arcanaria VI", "14": "Radiant Arcanaria VI"} | {"5": "Radiant Rending Beaks II", "6": "Radiant Rending Beaks II", "7": "Radiant Arcanaria III", "8": "Radiant Arcanaria III", "9": "Radiant Arcanaria IV", "10": "Radiant Arcanaria IV", "11": "Radiant Arcanaria V", "12": "Radiant Arcanaria V", "13": "Radiant Arcanaria VI", "14": "Radiant Arcanaria VI", "15": "Radiant Rending Beaks II", "16": "Radiant Rending Beaks II", "17": "Radiant Arcanaria VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Madness Pangas II** (`106010514`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Madness Pangas II", "7": "Radiant Madness Pangas II", "8": "Radiant Jyura Hatchets III", "9": "Radiant Jyura Hatchets III", "10": "Radiant Jyura Hatchets IV", "11": "Radiant Jyura Hatchets IV", "12": "Radiant Jyura Hatchets V", "13": "Radiant Jyura Hatchets V", "14": "Radiant Jyura Hatchets VI"} | {"6": "Radiant Madness Pangas II", "7": "Radiant Madness Pangas II", "8": "Radiant Jyura Hatchets III", "9": "Radiant Jyura Hatchets III", "10": "Radiant Jyura Hatchets IV", "11": "Radiant Jyura Hatchets IV", "12": "Radiant Jyura Hatchets V", "13": "Radiant Jyura Hatchets V", "14": "Radiant Jyura Hatchets VI", "15": "Radiant Madness Pangas II", "16": "Radiant Madness Pangas II", "17": "Radiant Jyura Hatchets VI"} |
| max_rarity | 14 | 17 |
| description | Fortified with Radiant Jyuratodus parts and caked in mud, these dual blades are as primal as they are deadly.  | Fortified with Radiant Jyuratodus parts and caked in mud, these dual blades are as primal as they are deadly. |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Hatchets II** (`108001614`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Diablos Hatchets III", "8": "Diablos Hatchets III", "9": "Diablos Hatchets III", "10": "Diablos Hatchets IV", "11": "Diablos Hatchets IV", "12": "Diablos Hatchets V", "13": "Diablos Hatchets V", "14": "Diablos Hatchets VI"} | {"7": "Diablos Hatchets III", "8": "Diablos Hatchets III", "9": "Diablos Hatchets III", "10": "Diablos Hatchets IV", "11": "Diablos Hatchets IV", "12": "Diablos Hatchets V", "13": "Diablos Hatchets V", "14": "Diablos Hatchets VI", "15": "Diablos Hatchets II", "16": "Diablos Hatchets II", "17": "Diablos Hatchets VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Luminous Daggers III** (`109000914`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Luminous Daggers III", "9": "Dual Destroyers IV", "10": "Dual Destroyers IV", "11": "Dual Destroyers V", "12": "Dual Destroyers V", "13": "Dual Destroyers VI", "14": "Dual Destroyers VI"} | {"8": "Luminous Daggers III", "9": "Dual Destroyers IV", "10": "Dual Destroyers IV", "11": "Dual Destroyers V", "12": "Dual Destroyers V", "13": "Dual Destroyers VI", "14": "Dual Destroyers VI", "15": "Luminous Daggers III", "16": "Luminous Daggers III", "17": "Dual Destroyers VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Luminous Daggers III** (`109010914`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Dual Destroyers IV", "11": "Radiant Dual Destroyers V", "12": "Radiant Dual Destroyers V", "13": "Radiant Dual Destroyers VI", "14": "Radiant Dual Destroyers VI"} | {"10": "Radiant Dual Destroyers IV", "11": "Radiant Dual Destroyers V", "12": "Radiant Dual Destroyers V", "13": "Radiant Dual Destroyers VI", "14": "Radiant Dual Destroyers VI", "15": "Radiant Luminous Daggers III", "16": "Radiant Luminous Daggers III", "17": "Radiant Dual Destroyers VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Freeze Daggers III** (`110001314`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Freeze Daggers III", "9": "Freeze Daggers III", "10": "Freeze Chain IV", "11": "Freeze Chain IV", "12": "Freeze Chain V", "13": "Freeze Chain V", "14": "Freeze Chain VI"} | {"8": "Freeze Daggers III", "9": "Freeze Daggers III", "10": "Freeze Chain IV", "11": "Freeze Chain IV", "12": "Freeze Chain V", "13": "Freeze Chain V", "14": "Freeze Chain VI", "15": "Freeze Daggers III", "16": "Freeze Daggers III", "17": "Freeze Chain VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Freeze Daggers III** (`110011314`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Freeze Chain V", "12": "Radiant Freeze Chain V", "13": "Radiant Freeze Chain V", "14": "Radiant Freeze Chain VI"} | {"11": "Radiant Freeze Chain V", "12": "Radiant Freeze Chain V", "13": "Radiant Freeze Chain V", "14": "Radiant Freeze Chain VI", "15": "Radiant Freeze Daggers III", "16": "Radiant Freeze Daggers III", "17": "Radiant Freeze Chain VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blood-drinker Chainblade III** (`111001414`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Blood-drinker Chainblade III", "8": "Blood-drinker Chainblade III", "9": "Blood-drinker Chainblade III", "10": "Blood-drinker Chainblade IV", "11": "Blood-drinker Chainblade IV", "12": "Blood-drinker Chainblade V", "13": "Blood-drinker Chainblade V", "14": "Blood-drinker Chainblade VI"} | {"7": "Blood-drinker Chainblade III", "8": "Blood-drinker Chainblade III", "9": "Blood-drinker Chainblade III", "10": "Blood-drinker Chainblade IV", "11": "Blood-drinker Chainblade IV", "12": "Blood-drinker Chainblade V", "13": "Blood-drinker Chainblade V", "14": "Blood-drinker Chainblade VI", "15": "Blood-drinker Chainblade III", "16": "Blood-drinker Chainblade III", "17": "Blood-drinker Chainblade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Garon Hatchets III** (`111011414`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Blood-drinker Chainblade IV", "11": "Radiant Blood-drinker Chainblade IV", "12": "Radiant Blood-drinker Chainblade V", "13": "Radiant Blood-drinker Chainblade V", "14": "Radiant Blood-drinker Chainblade VI"} | {"10": "Radiant Blood-drinker Chainblade IV", "11": "Radiant Blood-drinker Chainblade IV", "12": "Radiant Blood-drinker Chainblade V", "13": "Radiant Blood-drinker Chainblade V", "14": "Radiant Blood-drinker Chainblade VI", "15": "Radiant Garon Hatchets III", "16": "Radiant Garon Hatchets III", "17": "Radiant Blood-drinker Chainblade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Hatchets III** (`112011614`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Diablos Hatchets V", "12": "Radiant Diablos Hatchets V", "13": "Radiant Diablos Hatchets V", "14": "Radiant Diablos Hatchets VI"} | {"11": "Radiant Diablos Hatchets V", "12": "Radiant Diablos Hatchets V", "13": "Radiant Diablos Hatchets V", "14": "Radiant Diablos Hatchets VI", "15": "Radiant Diablos Hatchets III", "16": "Radiant Diablos Hatchets III", "17": "Radiant Diablos Hatchets VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Twin Flames II** (`108001514`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Twin Flames II", "7": "Twin Flames II", "8": "Twin Flames III", "9": "Twin Flames III", "10": "Twin Flames IV", "11": "Twin Flames IV", "12": "Twin Flames V", "13": "Twin Flames V", "14": "Twin Flames VI"} | {"6": "Twin Flames II", "7": "Twin Flames II", "8": "Twin Flames III", "9": "Twin Flames III", "10": "Twin Flames IV", "11": "Twin Flames IV", "12": "Twin Flames V", "13": "Twin Flames V", "14": "Twin Flames VI", "15": "Twin Flames II", "16": "Twin Flames II", "17": "Twin Flames VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Twin Flames III** (`112011514`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Twin Flames V", "12": "Radiant Twin Flames V", "13": "Radiant Twin Flames V", "14": "Radiant Twin Flames VI"} | {"11": "Radiant Twin Flames V", "12": "Radiant Twin Flames V", "13": "Radiant Twin Flames V", "14": "Radiant Twin Flames VI", "15": "Radiant Twin Flames III", "16": "Radiant Twin Flames III", "17": "Radiant Twin Flames VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Clubs IV** (`112001814`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"13": "Diablos Clubs VI", "14": "Diablos Clubs VI"} | {"13": "Diablos Clubs VI", "14": "Diablos Clubs VI", "15": "Diablos Clubs IV", "16": "Diablos Clubs IV", "17": "Diablos Clubs VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Hatchets IV** (`112011814`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"14": "Radiant Diablos Clubs VI"} | {"14": "Radiant Diablos Clubs VI", "15": "Radiant Diablos Hatchets IV", "16": "Radiant Diablos Hatchets IV", "17": "Radiant Diablos Clubs VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R15: step added
- R16: step added
- R17: step added

**Lucent Hauteclaire** (`101090714`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Lucent Hauteclaire (Water)** (`101090814`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Lucent Hauteclaire (Fire)** (`101090914`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Lucent Hauteclaire (Ice)** (`101091014`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Lucent Hauteclaire (Thunder)** (`101091114`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Lucent Hauteclaire (Dragon)** (`101091214`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |

**Crimson Crest Dual Blades - Whitestorm** (`101090114`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Dual Blades - Azurestorm** (`101090214`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Dual Blades - Blazestorm** (`101090314`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Dual Blades - Frigidstorm** (`101090414`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Dual Blades - Thunderstorm** (`101090514`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Dual Blades - Scarletstorm** (`101090614`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Dual Blades Mastery", "description": "While hunting radiant monsters, dealing combo damage increases affinity by 1%, gaining up to 1 stack per second, up to 20 stacks, for the rest of the hunt. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} | {"name": "Dual Blades Mastery", "description": "When hunting Radiant monsters, dealing combo damage increases affinity by 1%, gaining 1 stack per second, up to 20 stacks, which last until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Sou_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Great Sword

**Jagras Blade I** (`101000113`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Jagras Blade I", "2": "Jagras Blade I", "3": "Jagras Blade I", "4": "Jagras Blade I", "5": "Jagras Blade II", "6": "Jagras Blade II", "7": "Jagras Hacker III", "8": "Jagras Hacker III", "9": "Jagras Hacker IV", "10": "Jagras Hacker IV", "11": "Jagras Hacker V", "12": "Jagras Hacker V", "13": "Jagras Hacker VI", "14": "Jagras Hacker VI"} | {"1": "Jagras Blade I", "2": "Jagras Blade I", "3": "Jagras Blade I", "4": "Jagras Blade I", "5": "Jagras Blade II", "6": "Jagras Blade II", "7": "Jagras Hacker III", "8": "Jagras Hacker III", "9": "Jagras Hacker IV", "10": "Jagras Hacker IV", "11": "Jagras Hacker V", "12": "Jagras Hacker V", "13": "Jagras Hacker VI", "14": "Jagras Hacker VI", "15": "Jagras Blade I", "16": "Jagras Blade I", "17": "Jagras Hacker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Buster Sword I** (`101080613`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Buster Sword I", "2": "Buster Sword I", "3": "Buster Sword I", "4": "Buster Sword I", "5": "Buster Blade II", "6": "Buster Blade II", "7": "Chrome Razor III", "8": "Chrome Razor III", "9": "Chrome Razor IV", "10": "Chrome Razor IV", "11": "Chrome Razor V", "12": "Chrome Razor V", "13": "Chrome Razor VI", "14": "Chrome Razor VI"} | {"1": "Buster Sword I", "2": "Buster Sword I", "3": "Buster Sword I", "4": "Buster Sword I", "5": "Buster Blade II", "6": "Buster Blade II", "7": "Chrome Razor III", "8": "Chrome Razor III", "9": "Chrome Razor IV", "10": "Chrome Razor IV", "11": "Chrome Razor V", "12": "Chrome Razor V", "13": "Chrome Razor VI", "14": "Chrome Razor VI", "15": "Buster Sword I", "16": "Buster Sword I", "17": "Chrome Razor VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword I** (`101082013`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword VI | Guild Crimson Crest Great Sword I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword I", "2": "Guild Crimson Crest Great Sword I", "3": "Guild Crimson Crest Great Sword I", "4": "Guild Crimson Crest Great Sword I", "5": "Guild Crimson Crest Great Sword II", "6": "Guild Crimson Crest Great Sword II", "7": "Guild Crimson Crest Great Sword III", "8": "Guild Crimson Crest Great Sword III", "9": "Guild Crimson Crest Great Sword IV", "10": "Guild Crimson Crest Great Sword IV", "11": "Guild Crimson Crest Great Sword V", "12": "Guild Crimson Crest Great Sword V", "13": "Guild Crimson Crest Great Sword VI", "14": "Guild Crimson Crest Great Sword VI"} | {"1": "Guild Crimson Crest Great Sword I", "2": "Guild Crimson Crest Great Sword I", "3": "Guild Crimson Crest Great Sword I", "4": "Guild Crimson Crest Great Sword I", "5": "Guild Crimson Crest Great Sword II", "6": "Guild Crimson Crest Great Sword II", "7": "Guild Crimson Crest Great Sword III", "8": "Guild Crimson Crest Great Sword III", "9": "Guild Crimson Crest Great Sword IV", "10": "Guild Crimson Crest Great Sword IV", "11": "Guild Crimson Crest Great Sword V", "12": "Guild Crimson Crest Great Sword V", "13": "Guild Crimson Crest Great Sword VI", "14": "Guild Crimson Crest Great Sword VI", "15": "Guild Crimson Crest Great Sword I", "16": "Guild Crimson Crest Great Sword I", "17": "Guild Crimson Crest Great Sword I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Cleaver I** (`101082113`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Cleaver I", "4": "Bone Cleaver I", "5": "Bone Cleaver I", "6": "Bone Slasher II", "7": "Bone Slasher II", "8": "Giant Jawblade III", "9": "Giant Jawblade III", "10": "Giant Jawblade IV", "11": "Giant Jawblade IV", "12": "Giant Jawblade V", "13": "Giant Jawblade V", "14": "Giant Jawblade VI"} | {"3": "Bone Cleaver I", "4": "Bone Cleaver I", "5": "Bone Cleaver I", "6": "Bone Slasher II", "7": "Bone Slasher II", "8": "Giant Jawblade III", "9": "Giant Jawblade III", "10": "Giant Jawblade IV", "11": "Giant Jawblade IV", "12": "Giant Jawblade V", "13": "Giant Jawblade V", "14": "Giant Jawblade VI", "15": "Bone Cleaver I", "16": "Bone Cleaver I", "17": "Giant Jawblade VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Chopper II** (`101082213`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Chopper II", "7": "Blacksteel Chopper II", "8": "Blacksteel Chopper III", "9": "Blacksteel Chopper III", "10": "Blacksteel Chopper IV", "11": "Blacksteel Chopper IV", "12": "Blacksteel Chopper V", "13": "Blacksteel Chopper V", "14": "Blacksteel Chopper VI"} | {"6": "Blacksteel Chopper II", "7": "Blacksteel Chopper II", "8": "Blacksteel Chopper III", "9": "Blacksteel Chopper III", "10": "Blacksteel Chopper IV", "11": "Blacksteel Chopper IV", "12": "Blacksteel Chopper V", "13": "Blacksteel Chopper V", "14": "Blacksteel Chopper VI", "15": "Blacksteel Chopper II", "16": "Blacksteel Chopper II", "17": "Blacksteel Chopper VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Cleaver I** (`101082313`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Cleaver I", "5": "Dragonbone Cleaver I", "6": "Dragonbone Cleaver II", "7": "Dragonbone Cleaver II", "8": "Dragonbone Cleaver III", "9": "Dragonbone Cleaver III", "10": "Dragonbone Cleaver IV", "11": "Dragonbone Cleaver IV", "12": "Dragonbone Cleaver V", "13": "Dragonbone Cleaver V", "14": "Dragonbone Cleaver VI"} | {"4": "Dragonbone Cleaver I", "5": "Dragonbone Cleaver I", "6": "Dragonbone Cleaver II", "7": "Dragonbone Cleaver II", "8": "Dragonbone Cleaver III", "9": "Dragonbone Cleaver III", "10": "Dragonbone Cleaver IV", "11": "Dragonbone Cleaver IV", "12": "Dragonbone Cleaver V", "13": "Dragonbone Cleaver V", "14": "Dragonbone Cleaver VI", "15": "Dragonbone Cleaver I", "16": "Dragonbone Cleaver I", "17": "Dragonbone Cleaver VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword (Water) I** (`101082513`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword (Water) VI | Guild Crimson Crest Great Sword (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword (Water) I", "2": "Guild Crimson Crest Great Sword (Water) I", "3": "Guild Crimson Crest Great Sword (Water) I", "4": "Guild Crimson Crest Great Sword (Water) I", "5": "Guild Crimson Crest Great Sword (Water) II", "6": "Guild Crimson Crest Great Sword (Water) II", "7": "Guild Crimson Crest Great Sword (Water) III", "8": "Guild Crimson Crest Great Sword (Water) III", "9": "Guild Crimson Crest Great Sword (Water) IV", "10": "Guild Crimson Crest Great Sword (Water) IV", "11": "Guild Crimson Crest Great Sword (Water) V", "12": "Guild Crimson Crest Great Sword (Water) V", "13": "Guild Crimson Crest Great Sword (Water) VI", "14": "Guild Crimson Crest Great Sword (Water) VI"} | {"1": "Guild Crimson Crest Great Sword (Water) I", "2": "Guild Crimson Crest Great Sword (Water) I", "3": "Guild Crimson Crest Great Sword (Water) I", "4": "Guild Crimson Crest Great Sword (Water) I", "5": "Guild Crimson Crest Great Sword (Water) II", "6": "Guild Crimson Crest Great Sword (Water) II", "7": "Guild Crimson Crest Great Sword (Water) III", "8": "Guild Crimson Crest Great Sword (Water) III", "9": "Guild Crimson Crest Great Sword (Water) IV", "10": "Guild Crimson Crest Great Sword (Water) IV", "11": "Guild Crimson Crest Great Sword (Water) V", "12": "Guild Crimson Crest Great Sword (Water) V", "13": "Guild Crimson Crest Great Sword (Water) VI", "14": "Guild Crimson Crest Great Sword (Water) VI", "15": "Guild Crimson Crest Great Sword (Water) I", "16": "Guild Crimson Crest Great Sword (Water) I", "17": "Guild Crimson Crest Great Sword (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword (Fire) I** (`101082613`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword (Fire) VI | Guild Crimson Crest Great Sword (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword (Fire) I", "2": "Guild Crimson Crest Great Sword (Fire) I", "3": "Guild Crimson Crest Great Sword (Fire) I", "4": "Guild Crimson Crest Great Sword (Fire) I", "5": "Guild Crimson Crest Great Sword (Fire) II", "6": "Guild Crimson Crest Great Sword (Fire) II", "7": "Guild Crimson Crest Great Sword (Fire) III", "8": "Guild Crimson Crest Great Sword (Fire) III", "9": "Guild Crimson Crest Great Sword (Fire) IV", "10": "Guild Crimson Crest Great Sword (Fire) IV", "11": "Guild Crimson Crest Great Sword (Fire) V", "12": "Guild Crimson Crest Great Sword (Fire) V", "13": "Guild Crimson Crest Great Sword (Fire) VI", "14": "Guild Crimson Crest Great Sword (Fire) VI"} | {"1": "Guild Crimson Crest Great Sword (Fire) I", "2": "Guild Crimson Crest Great Sword (Fire) I", "3": "Guild Crimson Crest Great Sword (Fire) I", "4": "Guild Crimson Crest Great Sword (Fire) I", "5": "Guild Crimson Crest Great Sword (Fire) II", "6": "Guild Crimson Crest Great Sword (Fire) II", "7": "Guild Crimson Crest Great Sword (Fire) III", "8": "Guild Crimson Crest Great Sword (Fire) III", "9": "Guild Crimson Crest Great Sword (Fire) IV", "10": "Guild Crimson Crest Great Sword (Fire) IV", "11": "Guild Crimson Crest Great Sword (Fire) V", "12": "Guild Crimson Crest Great Sword (Fire) V", "13": "Guild Crimson Crest Great Sword (Fire) VI", "14": "Guild Crimson Crest Great Sword (Fire) VI", "15": "Guild Crimson Crest Great Sword (Fire) I", "16": "Guild Crimson Crest Great Sword (Fire) I", "17": "Guild Crimson Crest Great Sword (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword (Ice) I** (`101082713`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword (Ice) VI | Guild Crimson Crest Great Sword (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword (Ice) I", "2": "Guild Crimson Crest Great Sword (Ice) I", "3": "Guild Crimson Crest Great Sword (Ice) I", "4": "Guild Crimson Crest Great Sword (Ice) I", "5": "Guild Crimson Crest Great Sword (Ice) II", "6": "Guild Crimson Crest Great Sword (Ice) II", "7": "Guild Crimson Crest Great Sword (Ice) III", "8": "Guild Crimson Crest Great Sword (Ice) III", "9": "Guild Crimson Crest Great Sword (Ice) IV", "10": "Guild Crimson Crest Great Sword (Ice) IV", "11": "Guild Crimson Crest Great Sword (Ice) V", "12": "Guild Crimson Crest Great Sword (Ice) V", "13": "Guild Crimson Crest Great Sword (Ice) VI", "14": "Guild Crimson Crest Great Sword (Ice) VI"} | {"1": "Guild Crimson Crest Great Sword (Ice) I", "2": "Guild Crimson Crest Great Sword (Ice) I", "3": "Guild Crimson Crest Great Sword (Ice) I", "4": "Guild Crimson Crest Great Sword (Ice) I", "5": "Guild Crimson Crest Great Sword (Ice) II", "6": "Guild Crimson Crest Great Sword (Ice) II", "7": "Guild Crimson Crest Great Sword (Ice) III", "8": "Guild Crimson Crest Great Sword (Ice) III", "9": "Guild Crimson Crest Great Sword (Ice) IV", "10": "Guild Crimson Crest Great Sword (Ice) IV", "11": "Guild Crimson Crest Great Sword (Ice) V", "12": "Guild Crimson Crest Great Sword (Ice) V", "13": "Guild Crimson Crest Great Sword (Ice) VI", "14": "Guild Crimson Crest Great Sword (Ice) VI", "15": "Guild Crimson Crest Great Sword (Ice) I", "16": "Guild Crimson Crest Great Sword (Ice) I", "17": "Guild Crimson Crest Great Sword (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword (Thunder) I** (`101082813`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword (Thunder) VI | Guild Crimson Crest Great Sword (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword (Thunder) I", "2": "Guild Crimson Crest Great Sword (Thunder) I", "3": "Guild Crimson Crest Great Sword (Thunder) I", "4": "Guild Crimson Crest Great Sword (Thunder) I", "5": "Guild Crimson Crest Great Sword (Thunder) II", "6": "Guild Crimson Crest Great Sword (Thunder) II", "7": "Guild Crimson Crest Great Sword (Thunder) III", "8": "Guild Crimson Crest Great Sword (Thunder) III", "9": "Guild Crimson Crest Great Sword (Thunder) IV", "10": "Guild Crimson Crest Great Sword (Thunder) IV", "11": "Guild Crimson Crest Great Sword (Thunder) V", "12": "Guild Crimson Crest Great Sword (Thunder) V", "13": "Guild Crimson Crest Great Sword (Thunder) VI", "14": "Guild Crimson Crest Great Sword (Thunder) VI"} | {"1": "Guild Crimson Crest Great Sword (Thunder) I", "2": "Guild Crimson Crest Great Sword (Thunder) I", "3": "Guild Crimson Crest Great Sword (Thunder) I", "4": "Guild Crimson Crest Great Sword (Thunder) I", "5": "Guild Crimson Crest Great Sword (Thunder) II", "6": "Guild Crimson Crest Great Sword (Thunder) II", "7": "Guild Crimson Crest Great Sword (Thunder) III", "8": "Guild Crimson Crest Great Sword (Thunder) III", "9": "Guild Crimson Crest Great Sword (Thunder) IV", "10": "Guild Crimson Crest Great Sword (Thunder) IV", "11": "Guild Crimson Crest Great Sword (Thunder) V", "12": "Guild Crimson Crest Great Sword (Thunder) V", "13": "Guild Crimson Crest Great Sword (Thunder) VI", "14": "Guild Crimson Crest Great Sword (Thunder) VI", "15": "Guild Crimson Crest Great Sword (Thunder) I", "16": "Guild Crimson Crest Great Sword (Thunder) I", "17": "Guild Crimson Crest Great Sword (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Great Sword (Dragon) I** (`101082913`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Great Sword (Dragon) VI | Guild Crimson Crest Great Sword (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Great Sword (Dragon) I", "2": "Guild Crimson Crest Great Sword (Dragon) I", "3": "Guild Crimson Crest Great Sword (Dragon) I", "4": "Guild Crimson Crest Great Sword (Dragon) I", "5": "Guild Crimson Crest Great Sword (Dragon) II", "6": "Guild Crimson Crest Great Sword (Dragon) II", "7": "Guild Crimson Crest Great Sword (Dragon) III", "8": "Guild Crimson Crest Great Sword (Dragon) III", "9": "Guild Crimson Crest Great Sword (Dragon) IV", "10": "Guild Crimson Crest Great Sword (Dragon) IV", "11": "Guild Crimson Crest Great Sword (Dragon) V", "12": "Guild Crimson Crest Great Sword (Dragon) V", "13": "Guild Crimson Crest Great Sword (Dragon) VI", "14": "Guild Crimson Crest Great Sword (Dragon) VI"} | {"1": "Guild Crimson Crest Great Sword (Dragon) I", "2": "Guild Crimson Crest Great Sword (Dragon) I", "3": "Guild Crimson Crest Great Sword (Dragon) I", "4": "Guild Crimson Crest Great Sword (Dragon) I", "5": "Guild Crimson Crest Great Sword (Dragon) II", "6": "Guild Crimson Crest Great Sword (Dragon) II", "7": "Guild Crimson Crest Great Sword (Dragon) III", "8": "Guild Crimson Crest Great Sword (Dragon) III", "9": "Guild Crimson Crest Great Sword (Dragon) IV", "10": "Guild Crimson Crest Great Sword (Dragon) IV", "11": "Guild Crimson Crest Great Sword (Dragon) V", "12": "Guild Crimson Crest Great Sword (Dragon) V", "13": "Guild Crimson Crest Great Sword (Dragon) VI", "14": "Guild Crimson Crest Great Sword (Dragon) VI", "15": "Guild Crimson Crest Great Sword (Dragon) I", "16": "Guild Crimson Crest Great Sword (Dragon) I", "17": "Guild Crimson Crest Great Sword (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Carapace Buster I** (`102000413`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Carapace Buster I", "3": "Carapace Buster I", "4": "Carapace Buster I", "5": "Carapace Buster II", "6": "Carapace Buster II", "7": "Barroth Shredder III", "8": "Barroth Shredder III", "9": "Barroth Shredder IV", "10": "Barroth Shredder IV", "11": "Barroth Shredder V", "12": "Barroth Shredder V", "13": "Barroth Shredder VI", "14": "Barroth Shredder VI"} | {"2": "Carapace Buster I", "3": "Carapace Buster I", "4": "Carapace Buster I", "5": "Carapace Buster II", "6": "Carapace Buster II", "7": "Barroth Shredder III", "8": "Barroth Shredder III", "9": "Barroth Shredder IV", "10": "Barroth Shredder IV", "11": "Barroth Shredder V", "12": "Barroth Shredder V", "13": "Barroth Shredder VI", "14": "Barroth Shredder VI", "15": "Carapace Buster I", "16": "Carapace Buster I", "17": "Barroth Shredder VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Aqua Slasher I** (`102000513`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Aqua Slasher I", "3": "Aqua Slasher I", "4": "Aqua Slasher I", "5": "Aqua Slasher II", "6": "Aqua Slasher II", "7": "Water Golem III", "8": "Water Golem III", "9": "Water Golem IV", "10": "Water Golem IV", "11": "Water Golem V", "12": "Water Golem V", "13": "Water Golem VI", "14": "Water Golem VI"} | {"2": "Aqua Slasher I", "3": "Aqua Slasher I", "4": "Aqua Slasher I", "5": "Aqua Slasher II", "6": "Aqua Slasher II", "7": "Water Golem III", "8": "Water Golem III", "9": "Water Golem IV", "10": "Water Golem IV", "11": "Water Golem V", "12": "Water Golem V", "13": "Water Golem VI", "14": "Water Golem VI", "15": "Aqua Slasher I", "16": "Aqua Slasher I", "17": "Water Golem VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Flammenzahn I** (`103000713`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Flammenzahn I", "4": "Flammenzahn I", "5": "Flammenzahn I", "6": "Flammenzahn II", "7": "Flammenzahn II", "8": "Flammenzahn+ III", "9": "Flammenzahn+ III", "10": "Flammenzahn+ IV", "11": "Flammenzahn+ IV", "12": "Flammenzahn+ V", "13": "Flammenzahn+ V", "14": "Flammenzahn+ VI"} | {"3": "Flammenzahn I", "4": "Flammenzahn I", "5": "Flammenzahn I", "6": "Flammenzahn II", "7": "Flammenzahn II", "8": "Flammenzahn+ III", "9": "Flammenzahn+ III", "10": "Flammenzahn+ IV", "11": "Flammenzahn+ IV", "12": "Flammenzahn+ V", "13": "Flammenzahn+ V", "14": "Flammenzahn+ VI", "15": "Flammenzahn I", "16": "Flammenzahn I", "17": "Flammenzahn+ VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Jagras Blade I** (`103010113`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Jagras Blade I", "5": "Radiant Jagras Blade II", "6": "Radiant Jagras Blade II", "7": "Radiant Jagras Hacker III", "8": "Radiant Jagras Hacker III", "9": "Radiant Jagras Hacker IV", "10": "Radiant Jagras Hacker IV", "11": "Radiant Jagras Hacker V", "12": "Radiant Jagras Hacker V", "13": "Radiant Jagras Hacker VI", "14": "Radiant Jagras Hacker VI"} | {"4": "Radiant Jagras Blade I", "5": "Radiant Jagras Blade II", "6": "Radiant Jagras Blade II", "7": "Radiant Jagras Hacker III", "8": "Radiant Jagras Hacker III", "9": "Radiant Jagras Hacker IV", "10": "Radiant Jagras Hacker IV", "11": "Radiant Jagras Hacker V", "12": "Radiant Jagras Hacker V", "13": "Radiant Jagras Hacker VI", "14": "Radiant Jagras Hacker VI", "15": "Radiant Jagras Blade I", "16": "Radiant Jagras Blade I", "17": "Radiant Jagras Hacker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Thunder Blade I** (`104000613`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Thunder Blade II", "6": "Thunder Blade II", "7": "Lightning Punisher III", "8": "Lightning Punisher III", "9": "Lightning Punisher IV", "10": "Lightning Punisher IV", "11": "Lightning Punisher V", "12": "Lightning Punisher V", "13": "Lightning Punisher VI", "14": "Lightning Punisher VI"} | {"5": "Thunder Blade II", "6": "Thunder Blade II", "7": "Lightning Punisher III", "8": "Lightning Punisher III", "9": "Lightning Punisher IV", "10": "Lightning Punisher IV", "11": "Lightning Punisher V", "12": "Lightning Punisher V", "13": "Lightning Punisher VI", "14": "Lightning Punisher VI", "15": "Thunder Blade I", "16": "Thunder Blade I", "17": "Lightning Punisher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Thunder Blade II** (`104010613`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Lightning Punisher III", "8": "Radiant Lightning Punisher III", "9": "Radiant Lightning Punisher III", "10": "Radiant Lightning Punisher IV", "11": "Radiant Lightning Punisher IV", "12": "Radiant Lightning Punisher V", "13": "Radiant Lightning Punisher V", "14": "Radiant Lightning Punisher VI"} | {"7": "Radiant Lightning Punisher III", "8": "Radiant Lightning Punisher III", "9": "Radiant Lightning Punisher III", "10": "Radiant Lightning Punisher IV", "11": "Radiant Lightning Punisher IV", "12": "Radiant Lightning Punisher V", "13": "Radiant Lightning Punisher V", "14": "Radiant Lightning Punisher VI", "15": "Radiant Thunder Blade II", "16": "Radiant Thunder Blade II", "17": "Radiant Lightning Punisher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Flammenzahn I** (`104010713`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Flammenzahn II", "6": "Radiant Flammenzahn II", "7": "Radiant Flammenzahn II", "8": "Radiant Flammenzahn+ III", "9": "Radiant Flammenzahn+ III", "10": "Radiant Flammenzahn+ IV", "11": "Radiant Flammenzahn+ IV", "12": "Radiant Flammenzahn+ V", "13": "Radiant Flammenzahn+ V", "14": "Radiant Flammenzahn+ VI"} | {"5": "Radiant Flammenzahn II", "6": "Radiant Flammenzahn II", "7": "Radiant Flammenzahn II", "8": "Radiant Flammenzahn+ III", "9": "Radiant Flammenzahn+ III", "10": "Radiant Flammenzahn+ IV", "11": "Radiant Flammenzahn+ IV", "12": "Radiant Flammenzahn+ V", "13": "Radiant Flammenzahn+ V", "14": "Radiant Flammenzahn+ VI", "15": "Radiant Flammenzahn I", "16": "Radiant Flammenzahn I", "17": "Radiant Flammenzahn+ VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Carapace Buster II** (`106010413`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Carapace Buster II", "6": "Radiant Carapace Buster II", "7": "Radiant Carapace Buster II", "8": "Radiant Barroth Shredder III", "9": "Radiant Barroth Shredder III", "10": "Radiant Barroth Shredder IV", "11": "Radiant Barroth Shredder IV", "12": "Radiant Barroth Shredder V", "13": "Radiant Barroth Shredder V", "14": "Radiant Barroth Shredder VI"} | {"5": "Radiant Carapace Buster II", "6": "Radiant Carapace Buster II", "7": "Radiant Carapace Buster II", "8": "Radiant Barroth Shredder III", "9": "Radiant Barroth Shredder III", "10": "Radiant Barroth Shredder IV", "11": "Radiant Barroth Shredder IV", "12": "Radiant Barroth Shredder V", "13": "Radiant Barroth Shredder V", "14": "Radiant Barroth Shredder VI", "15": "Radiant Carapace Buster II", "16": "Radiant Carapace Buster II", "17": "Radiant Barroth Shredder VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Aqua Slasher II** (`106010513`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Aqua Slasher II", "7": "Radiant Aqua Slasher II", "8": "Radiant Water Golem III", "9": "Radiant Water Golem III", "10": "Radiant Water Golem IV", "11": "Radiant Water Golem IV", "12": "Radiant Water Golem V", "13": "Radiant Water Golem V", "14": "Radiant Water Golem VI"} | {"6": "Radiant Aqua Slasher II", "7": "Radiant Aqua Slasher II", "8": "Radiant Water Golem III", "9": "Radiant Water Golem III", "10": "Radiant Water Golem IV", "11": "Radiant Water Golem IV", "12": "Radiant Water Golem V", "13": "Radiant Water Golem V", "14": "Radiant Water Golem VI", "15": "Radiant Aqua Slasher II", "16": "Radiant Aqua Slasher II", "17": "Radiant Water Golem VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Flame Blade II** (`108001513`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Flame Blade II", "7": "Flame Blade II", "8": "Red Wing III", "9": "Red Wing III", "10": "Red Wing IV", "11": "Red Wing IV", "12": "Red Wing V", "13": "Red Wing V", "14": "Red Wing VI"} | {"6": "Flame Blade II", "7": "Flame Blade II", "8": "Red Wing III", "9": "Red Wing III", "10": "Red Wing IV", "11": "Red Wing IV", "12": "Red Wing V", "13": "Red Wing V", "14": "Red Wing VI", "15": "Flame Blade II", "16": "Flame Blade II", "17": "Red Wing VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Freeze Blade III** (`110001313`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Freeze Blade III", "9": "Freeze Blade III", "10": "Frost Blaze IV", "11": "Frost Blaze IV", "12": "Frost Blaze V", "13": "Frost Blaze V", "14": "Frost Blaze VI"} | {"8": "Freeze Blade III", "9": "Freeze Blade III", "10": "Frost Blaze IV", "11": "Frost Blaze IV", "12": "Frost Blaze V", "13": "Frost Blaze V", "14": "Frost Blaze VI", "15": "Freeze Blade III", "16": "Freeze Blade III", "17": "Frost Blaze VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Freeze Blade III** (`110011313`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Frost Blaze V", "12": "Radiant Frost Blaze V", "13": "Radiant Frost Blaze V", "14": "Radiant Frost Blaze VI"} | {"11": "Radiant Frost Blaze V", "12": "Radiant Frost Blaze V", "13": "Radiant Frost Blaze V", "14": "Radiant Frost Blaze VI", "15": "Radiant Freeze Blade III", "16": "Radiant Freeze Blade III", "17": "Radiant Frost Blaze VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Flame Blade III** (`112011513`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Red Wing V", "12": "Radiant Red Wing V", "13": "Radiant Red Wing V", "14": "Radiant Red Wing VI"} | {"11": "Radiant Red Wing V", "12": "Radiant Red Wing V", "13": "Radiant Red Wing V", "14": "Radiant Red Wing VI", "15": "Radiant Flame Blade III", "16": "Radiant Flame Blade III", "17": "Radiant Red Wing VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blooming Glaive I** (`101000313`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Blooming Glaive I", "2": "Blooming Glaive I", "3": "Blooming Glaive I", "4": "Blooming Glaive I", "5": "Blooming Glaive II", "6": "Blooming Glaive II", "7": "Datura Blaze III", "8": "Datura Blaze III", "9": "Datura Blaze IV", "10": "Datura Blaze IV", "11": "Datura Blaze V", "12": "Datura Blaze V", "13": "Datura Blaze VI", "14": "Datura Blaze VI"} | {"1": "Blooming Glaive I", "2": "Blooming Glaive I", "3": "Blooming Glaive I", "4": "Blooming Glaive I", "5": "Blooming Glaive II", "6": "Blooming Glaive II", "7": "Datura Blaze III", "8": "Datura Blaze III", "9": "Datura Blaze IV", "10": "Datura Blaze IV", "11": "Datura Blaze V", "12": "Datura Blaze V", "13": "Datura Blaze VI", "14": "Datura Blaze VI", "15": "Blooming Glaive I", "16": "Blooming Glaive I", "17": "Datura Blaze VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Girros Blade I** (`101001113`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Girros Blade I", "3": "Girros Blade I", "4": "Girros Blade I", "5": "Girros Blade II", "6": "Girros Blade II", "7": "Malady's Kiss III", "8": "Malady's Kiss III", "9": "Malady's Kiss IV", "10": "Malady's Kiss IV", "11": "Malady's Kiss V", "12": "Malady's Kiss V", "13": "Malady's Kiss VI", "14": "Malady's Kiss VI"} | {"2": "Girros Blade I", "3": "Girros Blade I", "4": "Girros Blade I", "5": "Girros Blade II", "6": "Girros Blade II", "7": "Malady's Kiss III", "8": "Malady's Kiss III", "9": "Malady's Kiss IV", "10": "Malady's Kiss IV", "11": "Malady's Kiss V", "12": "Malady's Kiss V", "13": "Malady's Kiss VI", "14": "Malady's Kiss VI", "15": "Girros Blade I", "16": "Girros Blade I", "17": "Malady's Kiss VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blooming Glaive I** (`103010313`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Blooming Glaive I", "5": "Radiant Blooming Glaive II", "6": "Radiant Blooming Glaive II", "7": "Radiant Datura Blaze III", "8": "Radiant Datura Blaze III", "9": "Radiant Datura Blaze IV", "10": "Radiant Datura Blaze IV", "11": "Radiant Datura Blaze V", "12": "Radiant Datura Blaze V", "13": "Radiant Datura Blaze VI", "14": "Radiant Datura Blaze VI"} | {"4": "Radiant Blooming Glaive I", "5": "Radiant Blooming Glaive II", "6": "Radiant Blooming Glaive II", "7": "Radiant Datura Blaze III", "8": "Radiant Datura Blaze III", "9": "Radiant Datura Blaze IV", "10": "Radiant Datura Blaze IV", "11": "Radiant Datura Blaze V", "12": "Radiant Datura Blaze V", "13": "Radiant Datura Blaze VI", "14": "Radiant Datura Blaze VI", "15": "Radiant Blooming Glaive I", "16": "Radiant Blooming Glaive I", "17": "Radiant Datura Blaze VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Girros Blade II** (`101011113`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Malady's Kiss III", "8": "Radiant Malady's Kiss III", "9": "Radiant Malady's Kiss IV", "10": "Radiant Malady's Kiss IV", "11": "Radiant Malady's Kiss V", "12": "Radiant Malady's Kiss V", "13": "Radiant Malady's Kiss VI", "14": "Radiant Malady's Kiss VI"} | {"7": "Radiant Malady's Kiss III", "8": "Radiant Malady's Kiss III", "9": "Radiant Malady's Kiss IV", "10": "Radiant Malady's Kiss IV", "11": "Radiant Malady's Kiss V", "12": "Radiant Malady's Kiss V", "13": "Radiant Malady's Kiss VI", "14": "Radiant Malady's Kiss VI", "15": "Radiant Girros Blade II", "16": "Radiant Girros Blade II", "17": "Radiant Malady's Kiss VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Spiked Blade II** (`110001213`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radobaan Slab III", "8": "Radobaan Slab III", "9": "Radobaan Slab III", "10": "Radobaan Slab IV", "11": "Radobaan Slab IV", "12": "Radobaan Slab V", "13": "Radobaan Slab V", "14": "Radobaan Slab VI"} | {"7": "Radobaan Slab III", "8": "Radobaan Slab III", "9": "Radobaan Slab III", "10": "Radobaan Slab IV", "11": "Radobaan Slab IV", "12": "Radobaan Slab V", "13": "Radobaan Slab V", "14": "Radobaan Slab VI", "15": "Spiked Blade II", "16": "Spiked Blade II", "17": "Radobaan Slab VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Radobaan Slab IV** (`110011213`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Radobaan Slab V", "13": "Radiant Radobaan Slab V", "14": "Radiant Radobaan Slab VI"} | {"12": "Radiant Radobaan Slab V", "13": "Radiant Radobaan Slab V", "14": "Radiant Radobaan Slab VI", "15": "Radiant Radobaan Slab IV", "16": "Radiant Radobaan Slab IV", "17": "Radiant Radobaan Slab VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Luminous Durandal** (`101090713`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Luminous Durandal (Water)** (`101090813`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Luminous Durandal (Fire)** (`101090913`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Luminous Durandal (Ice)** (`101091013`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Luminous Durandal (Thunder)** (`101091113`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Luminous Durandal (Dragon)** (`101091213`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |

**Crimson Crest Great Sword - Whitestorm** (`101090113`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Great Sword - Azurestorm** (`101090213`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Great Sword - Blazestorm** (`101090313`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Great Sword - Frigidstorm** (`101090413`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Great Sword - Thunderstorm** (`101090513`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Great Sword - Scarletstorm** (`101090613`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Great Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. When a skill's Charge reaches optimal timing, affinity of Draw Weapon attacks against radiant monsters increases by 12%. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} | {"name": "Great Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. Charging a skill to the optimal timing increases the affinity of Draw attacks against Radiant monsters by 12%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Two_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Hammer

**Kulu Beak I** (`101000220`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Kulu Beak I", "2": "Kulu Beak I", "3": "Kulu Beak I", "4": "Kulu Beak I", "5": "Kulu Beak II", "6": "Kulu Beak II", "7": "Crushing Beak III", "8": "Crushing Beak III", "9": "Crushing Beak IV", "10": "Crushing Beak IV", "11": "Crushing Beak V", "12": "Crushing Beak V", "13": "Crushing Beak VI", "14": "Crushing Beak VI"} | {"1": "Kulu Beak I", "2": "Kulu Beak I", "3": "Kulu Beak I", "4": "Kulu Beak I", "5": "Kulu Beak II", "6": "Kulu Beak II", "7": "Crushing Beak III", "8": "Crushing Beak III", "9": "Crushing Beak IV", "10": "Crushing Beak IV", "11": "Crushing Beak V", "12": "Crushing Beak V", "13": "Crushing Beak VI", "14": "Crushing Beak VI", "15": "Kulu Beak I", "16": "Kulu Beak I", "17": "Crushing Beak VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Kulu Beak II** (`101010220`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Kulu Beak II", "6": "Radiant Kulu Beak II", "7": "Radiant Crushing Beak III", "8": "Radiant Crushing Beak III", "9": "Radiant Crushing Beak IV", "10": "Radiant Crushing Beak IV", "11": "Radiant Crushing Beak V", "12": "Radiant Crushing Beak V", "13": "Radiant Crushing Beak VI", "14": "Radiant Crushing Beak VI"} | {"5": "Radiant Kulu Beak II", "6": "Radiant Kulu Beak II", "7": "Radiant Crushing Beak III", "8": "Radiant Crushing Beak III", "9": "Radiant Crushing Beak IV", "10": "Radiant Crushing Beak IV", "11": "Radiant Crushing Beak V", "12": "Radiant Crushing Beak V", "13": "Radiant Crushing Beak VI", "14": "Radiant Crushing Beak VI", "15": "Radiant Kulu Beak II", "16": "Radiant Kulu Beak II", "17": "Radiant Crushing Beak VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Iron Hammer I** (`101080620`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Iron Hammer I", "2": "Iron Hammer I", "3": "Iron Hammer I", "4": "Iron Hammer I", "5": "Iron Demon II", "6": "Iron Demon II", "7": "Iron Archdemon III", "8": "Iron Archdemon III", "9": "Iron Archdemon IV", "10": "Iron Archdemon IV", "11": "Iron Archdemon V", "12": "Iron Archdemon V", "13": "Iron Archdemon VI", "14": "Iron Archdemon VI"} | {"1": "Iron Hammer I", "2": "Iron Hammer I", "3": "Iron Hammer I", "4": "Iron Hammer I", "5": "Iron Devil II", "6": "Iron Devil II", "7": "Iron Archdemon III", "8": "Iron Archdemon III", "9": "Iron Archdemon IV", "10": "Iron Archdemon IV", "11": "Iron Archdemon V", "12": "Iron Archdemon V", "13": "Iron Archdemon VI", "14": "Iron Archdemon VI", "15": "Iron Hammer I", "16": "Iron Hammer I", "17": "Iron Archdemon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R5: name Iron Demon II → Iron Devil II
- R6: name Iron Demon II → Iron Devil II
- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer I** (`101082020`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer VI | Guild Crimson Crest Hammer I |
| rarity_names | {"1": "Guild Crimson Crest Hammer I", "2": "Guild Crimson Crest Hammer I", "3": "Guild Crimson Crest Hammer I", "4": "Guild Crimson Crest Hammer I", "5": "Guild Crimson Crest Hammer II", "6": "Guild Crimson Crest Hammer II", "7": "Guild Crimson Crest Hammer III", "8": "Guild Crimson Crest Hammer III", "9": "Guild Crimson Crest Hammer IV", "10": "Guild Crimson Crest Hammer IV", "11": "Guild Crimson Crest Hammer V", "12": "Guild Crimson Crest Hammer V", "13": "Guild Crimson Crest Hammer VI", "14": "Guild Crimson Crest Hammer VI"} | {"1": "Guild Crimson Crest Hammer I", "2": "Guild Crimson Crest Hammer I", "3": "Guild Crimson Crest Hammer I", "4": "Guild Crimson Crest Hammer I", "5": "Guild Crimson Crest Hammer II", "6": "Guild Crimson Crest Hammer II", "7": "Guild Crimson Crest Hammer III", "8": "Guild Crimson Crest Hammer III", "9": "Guild Crimson Crest Hammer IV", "10": "Guild Crimson Crest Hammer IV", "11": "Guild Crimson Crest Hammer V", "12": "Guild Crimson Crest Hammer V", "13": "Guild Crimson Crest Hammer VI", "14": "Guild Crimson Crest Hammer VI", "15": "Guild Crimson Crest Hammer I", "16": "Guild Crimson Crest Hammer I", "17": "Guild Crimson Crest Hammer I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Bludgeon I** (`101082120`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Bludgeon I", "4": "Bone Bludgeon I", "5": "Bone Bludgeon I", "6": "Fossil Bludgeon II", "7": "Fossil Bludgeon II", "8": "Grandrock III", "9": "Grandrock III", "10": "Grandrock IV", "11": "Grandrock IV", "12": "Grandrock V", "13": "Grandrock V", "14": "Grandrock VI"} | {"3": "Bone Bludgeon I", "4": "Bone Bludgeon I", "5": "Bone Bludgeon I", "6": "Heavy Bone Bludgeon II", "7": "Heavy Bone Bludgeon II", "8": "Grandrock III", "9": "Grandrock III", "10": "Grandrock IV", "11": "Grandrock IV", "12": "Grandrock V", "13": "Grandrock V", "14": "Grandrock VI", "15": "Bone Bludgeon I", "16": "Bone Bludgeon I", "17": "Grandrock VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R6: name Fossil Bludgeon II → Heavy Bone Bludgeon II
- R7: name Fossil Bludgeon II → Heavy Bone Bludgeon II
- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Hammer II** (`101082220`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Hammer II", "7": "Blacksteel Hammer II", "8": "Blacksteel Hammer III", "9": "Blacksteel Hammer III", "10": "Blacksteel Hammer IV", "11": "Blacksteel Hammer IV", "12": "Blacksteel Hammer V", "13": "Blacksteel Hammer V", "14": "Blacksteel Hammer VI"} | {"6": "Blacksteel Hammer II", "7": "Blacksteel Hammer II", "8": "Blacksteel Hammer III", "9": "Blacksteel Hammer III", "10": "Blacksteel Hammer IV", "11": "Blacksteel Hammer IV", "12": "Blacksteel Hammer V", "13": "Blacksteel Hammer V", "14": "Blacksteel Hammer VI", "15": "Blacksteel Hammer II", "16": "Blacksteel Hammer II", "17": "Blacksteel Hammer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Basher I** (`101082320`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Basher II", "5": "Dragonbone Basher II", "6": "Dragonbone Basher II", "7": "Dragonbone Basher II", "8": "Dragonbone Basher III", "9": "Dragonbone Basher III", "10": "Dragonbone Basher IV", "11": "Dragonbone Basher IV", "12": "Dragonbone Basher V", "13": "Dragonbone Basher V", "14": "Dragonbone Basher VI"} | {"4": "Dragonbone Basher I", "5": "Dragonbone Basher I", "6": "Dragonbone Basher II", "7": "Dragonbone Basher II", "8": "Dragonbone Basher III", "9": "Dragonbone Basher III", "10": "Dragonbone Basher IV", "11": "Dragonbone Basher IV", "12": "Dragonbone Basher V", "13": "Dragonbone Basher V", "14": "Dragonbone Basher VI", "15": "Dragonbone Basher I", "16": "Dragonbone Basher I", "17": "Dragonbone Basher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R4: name Dragonbone Basher II → Dragonbone Basher I
- R5: name Dragonbone Basher II → Dragonbone Basher I
- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer (Water) I** (`101082520`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer (Water) VI | Guild Crimson Crest Hammer (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Hammer (Water) I", "2": "Guild Crimson Crest Hammer (Water) I", "3": "Guild Crimson Crest Hammer (Water) I", "4": "Guild Crimson Crest Hammer (Water) I", "5": "Guild Crimson Crest Hammer (Water) II", "6": "Guild Crimson Crest Hammer (Water) II", "7": "Guild Crimson Crest Hammer (Water) III", "8": "Guild Crimson Crest Hammer (Water) III", "9": "Guild Crimson Crest Hammer (Water) IV", "10": "Guild Crimson Crest Hammer (Water) IV", "11": "Guild Crimson Crest Hammer (Water) V", "12": "Guild Crimson Crest Hammer (Water) V", "13": "Guild Crimson Crest Hammer (Water) VI", "14": "Guild Crimson Crest Hammer (Water) VI"} | {"1": "Guild Crimson Crest Hammer (Water) I", "2": "Guild Crimson Crest Hammer (Water) I", "3": "Guild Crimson Crest Hammer (Water) I", "4": "Guild Crimson Crest Hammer (Water) I", "5": "Guild Crimson Crest Hammer (Water) II", "6": "Guild Crimson Crest Hammer (Water) II", "7": "Guild Crimson Crest Hammer (Water) III", "8": "Guild Crimson Crest Hammer (Water) III", "9": "Guild Crimson Crest Hammer (Water) IV", "10": "Guild Crimson Crest Hammer (Water) IV", "11": "Guild Crimson Crest Hammer (Water) V", "12": "Guild Crimson Crest Hammer (Water) V", "13": "Guild Crimson Crest Hammer (Water) VI", "14": "Guild Crimson Crest Hammer (Water) VI", "15": "Guild Crimson Crest Hammer (Water) I", "16": "Guild Crimson Crest Hammer (Water) I", "17": "Guild Crimson Crest Hammer (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer (Fire) I** (`101082620`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer (Fire) VI | Guild Crimson Crest Hammer (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Hammer (Fire) I", "2": "Guild Crimson Crest Hammer (Fire) I", "3": "Guild Crimson Crest Hammer (Fire) I", "4": "Guild Crimson Crest Hammer (Fire) I", "5": "Guild Crimson Crest Hammer (Fire) II", "6": "Guild Crimson Crest Hammer (Fire) II", "7": "Guild Crimson Crest Hammer (Fire) III", "8": "Guild Crimson Crest Hammer (Fire) III", "9": "Guild Crimson Crest Hammer (Fire) IV", "10": "Guild Crimson Crest Hammer (Fire) IV", "11": "Guild Crimson Crest Hammer (Fire) V", "12": "Guild Crimson Crest Hammer (Fire) V", "13": "Guild Crimson Crest Hammer (Fire) VI", "14": "Guild Crimson Crest Hammer (Fire) VI"} | {"1": "Guild Crimson Crest Hammer (Fire) I", "2": "Guild Crimson Crest Hammer (Fire) I", "3": "Guild Crimson Crest Hammer (Fire) I", "4": "Guild Crimson Crest Hammer (Fire) I", "5": "Guild Crimson Crest Hammer (Fire) II", "6": "Guild Crimson Crest Hammer (Fire) II", "7": "Guild Crimson Crest Hammer (Fire) III", "8": "Guild Crimson Crest Hammer (Fire) III", "9": "Guild Crimson Crest Hammer (Fire) IV", "10": "Guild Crimson Crest Hammer (Fire) IV", "11": "Guild Crimson Crest Hammer (Fire) V", "12": "Guild Crimson Crest Hammer (Fire) V", "13": "Guild Crimson Crest Hammer (Fire) VI", "14": "Guild Crimson Crest Hammer (Fire) VI", "15": "Guild Crimson Crest Hammer (Fire) I", "16": "Guild Crimson Crest Hammer (Fire) I", "17": "Guild Crimson Crest Hammer (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer (Ice) I** (`101082720`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer (Ice) VI | Guild Crimson Crest Hammer (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Hammer (Ice) I", "2": "Guild Crimson Crest Hammer (Ice) I", "3": "Guild Crimson Crest Hammer (Ice) I", "4": "Guild Crimson Crest Hammer (Ice) I", "5": "Guild Crimson Crest Hammer (Ice) II", "6": "Guild Crimson Crest Hammer (Ice) II", "7": "Guild Crimson Crest Hammer (Ice) III", "8": "Guild Crimson Crest Hammer (Ice) III", "9": "Guild Crimson Crest Hammer (Ice) IV", "10": "Guild Crimson Crest Hammer (Ice) IV", "11": "Guild Crimson Crest Hammer (Ice) V", "12": "Guild Crimson Crest Hammer (Ice) V", "13": "Guild Crimson Crest Hammer (Ice) VI", "14": "Guild Crimson Crest Hammer (Ice) VI"} | {"1": "Guild Crimson Crest Hammer (Ice) I", "2": "Guild Crimson Crest Hammer (Ice) I", "3": "Guild Crimson Crest Hammer (Ice) I", "4": "Guild Crimson Crest Hammer (Ice) I", "5": "Guild Crimson Crest Hammer (Ice) II", "6": "Guild Crimson Crest Hammer (Ice) II", "7": "Guild Crimson Crest Hammer (Ice) III", "8": "Guild Crimson Crest Hammer (Ice) III", "9": "Guild Crimson Crest Hammer (Ice) IV", "10": "Guild Crimson Crest Hammer (Ice) IV", "11": "Guild Crimson Crest Hammer (Ice) V", "12": "Guild Crimson Crest Hammer (Ice) V", "13": "Guild Crimson Crest Hammer (Ice) VI", "14": "Guild Crimson Crest Hammer (Ice) VI", "15": "Guild Crimson Crest Hammer (Ice) I", "16": "Guild Crimson Crest Hammer (Ice) I", "17": "Guild Crimson Crest Hammer (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer (Thunder) I** (`101082820`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer (Thunder) VI | Guild Crimson Crest Hammer (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Hammer (Thunder) I", "2": "Guild Crimson Crest Hammer (Thunder) I", "3": "Guild Crimson Crest Hammer (Thunder) I", "4": "Guild Crimson Crest Hammer (Thunder) I", "5": "Guild Crimson Crest Hammer (Thunder) II", "6": "Guild Crimson Crest Hammer (Thunder) II", "7": "Guild Crimson Crest Hammer (Thunder) III", "8": "Guild Crimson Crest Hammer (Thunder) III", "9": "Guild Crimson Crest Hammer (Thunder) IV", "10": "Guild Crimson Crest Hammer (Thunder) IV", "11": "Guild Crimson Crest Hammer (Thunder) V", "12": "Guild Crimson Crest Hammer (Thunder) V", "13": "Guild Crimson Crest Hammer (Thunder) VI", "14": "Guild Crimson Crest Hammer (Thunder) VI"} | {"1": "Guild Crimson Crest Hammer (Thunder) I", "2": "Guild Crimson Crest Hammer (Thunder) I", "3": "Guild Crimson Crest Hammer (Thunder) I", "4": "Guild Crimson Crest Hammer (Thunder) I", "5": "Guild Crimson Crest Hammer (Thunder) II", "6": "Guild Crimson Crest Hammer (Thunder) II", "7": "Guild Crimson Crest Hammer (Thunder) III", "8": "Guild Crimson Crest Hammer (Thunder) III", "9": "Guild Crimson Crest Hammer (Thunder) IV", "10": "Guild Crimson Crest Hammer (Thunder) IV", "11": "Guild Crimson Crest Hammer (Thunder) V", "12": "Guild Crimson Crest Hammer (Thunder) V", "13": "Guild Crimson Crest Hammer (Thunder) VI", "14": "Guild Crimson Crest Hammer (Thunder) VI", "15": "Guild Crimson Crest Hammer (Thunder) I", "16": "Guild Crimson Crest Hammer (Thunder) I", "17": "Guild Crimson Crest Hammer (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Hammer (Dragon) I** (`101082920`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Hammer (Dragon) VI | Guild Crimson Crest Hammer (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Hammer (Dragon) I", "2": "Guild Crimson Crest Hammer (Dragon) I", "3": "Guild Crimson Crest Hammer (Dragon) I", "4": "Guild Crimson Crest Hammer (Dragon) I", "5": "Guild Crimson Crest Hammer (Dragon) II", "6": "Guild Crimson Crest Hammer (Dragon) II", "7": "Guild Crimson Crest Hammer (Dragon) III", "8": "Guild Crimson Crest Hammer (Dragon) III", "9": "Guild Crimson Crest Hammer (Dragon) IV", "10": "Guild Crimson Crest Hammer (Dragon) IV", "11": "Guild Crimson Crest Hammer (Dragon) V", "12": "Guild Crimson Crest Hammer (Dragon) V", "13": "Guild Crimson Crest Hammer (Dragon) VI", "14": "Guild Crimson Crest Hammer (Dragon) VI"} | {"1": "Guild Crimson Crest Hammer (Dragon) I", "2": "Guild Crimson Crest Hammer (Dragon) I", "3": "Guild Crimson Crest Hammer (Dragon) I", "4": "Guild Crimson Crest Hammer (Dragon) I", "5": "Guild Crimson Crest Hammer (Dragon) II", "6": "Guild Crimson Crest Hammer (Dragon) II", "7": "Guild Crimson Crest Hammer (Dragon) III", "8": "Guild Crimson Crest Hammer (Dragon) III", "9": "Guild Crimson Crest Hammer (Dragon) IV", "10": "Guild Crimson Crest Hammer (Dragon) IV", "11": "Guild Crimson Crest Hammer (Dragon) V", "12": "Guild Crimson Crest Hammer (Dragon) V", "13": "Guild Crimson Crest Hammer (Dragon) VI", "14": "Guild Crimson Crest Hammer (Dragon) VI", "15": "Guild Crimson Crest Hammer (Dragon) I", "16": "Guild Crimson Crest Hammer (Dragon) I", "17": "Guild Crimson Crest Hammer (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Carapace Sledge I** (`102000420`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Carapace Sledge I", "3": "Carapace Sledge I", "4": "Carapace Sledge I", "5": "Carapace Sledge II", "6": "Carapace Sledge II", "7": "Barroth Breaker III", "8": "Barroth Breaker III", "9": "Barroth Breaker IV", "10": "Barroth Breaker IV", "11": "Barroth Breaker V", "12": "Barroth Breaker V", "13": "Barroth Breaker VI", "14": "Barroth Breaker VI"} | {"2": "Carapace Sledge I", "3": "Carapace Sledge I", "4": "Carapace Sledge I", "5": "Carapace Sledge II", "6": "Carapace Sledge II", "7": "Barroth Breaker III", "8": "Barroth Breaker III", "9": "Barroth Breaker IV", "10": "Barroth Breaker IV", "11": "Barroth Breaker V", "12": "Barroth Breaker V", "13": "Barroth Breaker VI", "14": "Barroth Breaker VI", "15": "Carapace Sledge I", "16": "Carapace Sledge I", "17": "Barroth Breaker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Aqua Hammer I** (`102000520`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Aqua Hammer I", "3": "Aqua Hammer I", "4": "Aqua Hammer I", "5": "Aqua Hammer II", "6": "Aqua Hammer II", "7": "Water Basher III", "8": "Water Basher III", "9": "Water Basher IV", "10": "Water Basher IV", "11": "Water Basher V", "12": "Water Basher V", "13": "Water Basher VI", "14": "Water Basher VI"} | {"2": "Aqua Hammer I", "3": "Aqua Hammer I", "4": "Aqua Hammer I", "5": "Aqua Hammer II", "6": "Aqua Hammer II", "7": "Water Basher III", "8": "Water Basher III", "9": "Water Basher IV", "10": "Water Basher IV", "11": "Water Basher V", "12": "Water Basher V", "13": "Water Basher VI", "14": "Water Basher VI", "15": "Aqua Hammer I", "16": "Aqua Hammer I", "17": "Water Basher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blazing Hammer I** (`103000720`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Blazing Hammer I", "4": "Blazing Hammer I", "5": "Blazing Hammer I", "6": "Blazing Hammer II", "7": "Blazing Hammer II", "8": "Anja Striker III", "9": "Anja Striker III", "10": "Anja Striker IV", "11": "Anja Striker IV", "12": "Anja Striker V", "13": "Anja Striker V", "14": "Anja Striker VI"} | {"3": "Blazing Hammer I", "4": "Blazing Hammer I", "5": "Blazing Hammer I", "6": "Blazing Hammer II", "7": "Blazing Hammer II", "8": "Anja Striker III", "9": "Anja Striker III", "10": "Anja Striker IV", "11": "Anja Striker IV", "12": "Anja Striker V", "13": "Anja Striker V", "14": "Anja Striker VI", "15": "Blazing Hammer I", "16": "Blazing Hammer I", "17": "Anja Striker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Thunder Hammer I** (`104000620`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Thunder Hammer II", "6": "Thunder Hammer II", "7": "Lightning Bash III", "8": "Lightning Bash III", "9": "Lightning Bash IV", "10": "Lightning Bash IV", "11": "Lightning Bash V", "12": "Lightning Bash V", "13": "Lightning Bash VI", "14": "Lightning Bash VI"} | {"5": "Thunder Hammer II", "6": "Thunder Hammer II", "7": "Lightning Bash III", "8": "Lightning Bash III", "9": "Lightning Bash IV", "10": "Lightning Bash IV", "11": "Lightning Bash V", "12": "Lightning Bash V", "13": "Lightning Bash VI", "14": "Lightning Bash VI", "15": "Thunder Hammer I", "16": "Thunder Hammer I", "17": "Lightning Bash VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Thunder Hammer II** (`104010620`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Lightning Bash III", "8": "Radiant Lightning Bash III", "9": "Radiant Lightning Bash III", "10": "Radiant Lightning Bash IV", "11": "Radiant Lightning Bash IV", "12": "Radiant Lightning Bash V", "13": "Radiant Lightning Bash V", "14": "Radiant Lightning Bash VI"} | {"7": "Radiant Lightning Bash III", "8": "Radiant Lightning Bash III", "9": "Radiant Lightning Bash III", "10": "Radiant Lightning Bash IV", "11": "Radiant Lightning Bash IV", "12": "Radiant Lightning Bash V", "13": "Radiant Lightning Bash V", "14": "Radiant Lightning Bash VI", "15": "Radiant Thunder Hammer II", "16": "Radiant Thunder Hammer II", "17": "Radiant Lightning Bash VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blazing Hammer I** (`104010720`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Blazing Hammer II", "6": "Radiant Blazing Hammer II", "7": "Radiant Blazing Hammer II", "8": "Radiant Anja Striker III", "9": "Radiant Anja Striker III", "10": "Radiant Anja Striker IV", "11": "Radiant Anja Striker IV", "12": "Radiant Anja Striker V", "13": "Radiant Anja Striker V", "14": "Radiant Anja Striker VI"} | {"5": "Radiant Blazing Hammer II", "6": "Radiant Blazing Hammer II", "7": "Radiant Blazing Hammer II", "8": "Radiant Anja Striker III", "9": "Radiant Anja Striker III", "10": "Radiant Anja Striker IV", "11": "Radiant Anja Striker IV", "12": "Radiant Anja Striker V", "13": "Radiant Anja Striker V", "14": "Radiant Anja Striker VI", "15": "Radiant Blazing Hammer I", "16": "Radiant Blazing Hammer I", "17": "Radiant Anja Striker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Carapace Sledge II** (`106010420`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Carapace Sledge II", "6": "Radiant Carapace Sledge II", "7": "Radiant Carapace Sledge II", "8": "Radiant Barroth Breaker III", "9": "Radiant Barroth Breaker III", "10": "Radiant Barroth Breaker IV", "11": "Radiant Barroth Breaker IV", "12": "Radiant Barroth Breaker V", "13": "Radiant Barroth Breaker V", "14": "Radiant Barroth Breaker VI"} | {"5": "Radiant Carapace Sledge II", "6": "Radiant Carapace Sledge II", "7": "Radiant Carapace Sledge II", "8": "Radiant Barroth Breaker III", "9": "Radiant Barroth Breaker III", "10": "Radiant Barroth Breaker IV", "11": "Radiant Barroth Breaker IV", "12": "Radiant Barroth Breaker V", "13": "Radiant Barroth Breaker V", "14": "Radiant Barroth Breaker VI", "15": "Radiant Carapace Sledge II", "16": "Radiant Carapace Sledge II", "17": "Radiant Barroth Breaker VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Aqua Hammer II** (`106010520`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Aqua Hammer II", "7": "Radiant Aqua Hammer II", "8": "Radiant Water Basher III", "9": "Radiant Water Basher III", "10": "Radiant Water Basher IV", "11": "Radiant Water Basher IV", "12": "Radiant Water Basher V", "13": "Radiant Water Basher V", "14": "Radiant Water Basher VI"} | {"6": "Radiant Aqua Hammer II", "7": "Radiant Aqua Hammer II", "8": "Radiant Water Basher III", "9": "Radiant Water Basher III", "10": "Radiant Water Basher IV", "11": "Radiant Water Basher IV", "12": "Radiant Water Basher V", "13": "Radiant Water Basher V", "14": "Radiant Water Basher VI", "15": "Radiant Aqua Hammer II", "16": "Radiant Aqua Hammer II", "17": "Radiant Water Basher VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Sledge II** (`108001620`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Diablos Sledge III", "8": "Diablos Sledge III", "9": "Diablos Sledge III", "10": "Diablos Sledge IV", "11": "Diablos Sledge IV", "12": "Diablos Sledge V", "13": "Diablos Sledge V", "14": "Diablos Sledge VI"} | {"7": "Diablos Sledge III", "8": "Diablos Sledge III", "9": "Diablos Sledge III", "10": "Diablos Sledge IV", "11": "Diablos Sledge IV", "12": "Diablos Sledge V", "13": "Diablos Sledge V", "14": "Diablos Sledge VI", "15": "Diablos Sledge II", "16": "Diablos Sledge II", "17": "Diablos Sledge VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Sledge III** (`112011620`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Diablos Sledge V", "12": "Radiant Diablos Sledge V", "13": "Radiant Diablos Sledge V", "14": "Radiant Diablos Sledge VI"} | {"11": "Radiant Diablos Sledge V", "12": "Radiant Diablos Sledge V", "13": "Radiant Diablos Sledge V", "14": "Radiant Diablos Sledge VI", "15": "Radiant Diablos Sledge III", "16": "Radiant Diablos Sledge III", "17": "Radiant Diablos Sledge VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blooming Hammer I** (`101000320`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Blooming Hammer I", "2": "Blooming Hammer I", "3": "Blooming Hammer I", "4": "Blooming Hammer I", "5": "Blooming Hammer II", "6": "Blooming Hammer II", "7": "Buon Fiore III", "8": "Buon Fiore III", "9": "Buon Fiore IV", "10": "Buon Fiore IV", "11": "Buon Fiore V", "12": "Buon Fiore V", "13": "Buon Fiore VI", "14": "Buon Fiore VI"} | {"1": "Blooming Hammer I", "2": "Blooming Hammer I", "3": "Blooming Hammer I", "4": "Blooming Hammer I", "5": "Blooming Hammer II", "6": "Blooming Hammer II", "7": "Buon Fiore III", "8": "Buon Fiore III", "9": "Buon Fiore IV", "10": "Buon Fiore IV", "11": "Buon Fiore V", "12": "Buon Fiore V", "13": "Buon Fiore VI", "14": "Buon Fiore VI", "15": "Blooming Hammer I", "16": "Blooming Hammer I", "17": "Buon Fiore VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Girros Hammer I** (`101001120`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Girros Hammer I", "3": "Girros Hammer I", "4": "Girros Hammer I", "5": "Girros Hammer II", "6": "Girros Hammer II", "7": "Malady's Fist III", "8": "Malady's Fist III", "9": "Malady's Fist IV", "10": "Malady's Fist IV", "11": "Malady's Fist V", "12": "Malady's Fist V", "13": "Malady's Fist VI", "14": "Malady's Fist VI"} | {"2": "Girros Hammer I", "3": "Girros Hammer I", "4": "Girros Hammer I", "5": "Girros Hammer II", "6": "Girros Hammer II", "7": "Malady's Fist III", "8": "Malady's Fist III", "9": "Malady's Fist IV", "10": "Malady's Fist IV", "11": "Malady's Fist V", "12": "Malady's Fist V", "13": "Malady's Fist VI", "14": "Malady's Fist VI", "15": "Girros Hammer I", "16": "Girros Hammer I", "17": "Malady's Fist VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blooming Hammer I** (`103010320`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Blooming Hammer I", "5": "Radiant Blooming Hammer II", "6": "Radiant Blooming Hammer II", "7": "Radiant Buon Fiore III", "8": "Radiant Buon Fiore III", "9": "Radiant Buon Fiore IV", "10": "Radiant Buon Fiore IV", "11": "Radiant Buon Fiore V", "12": "Radiant Buon Fiore V", "13": "Radiant Buon Fiore VI", "14": "Radiant Buon Fiore VI"} | {"4": "Radiant Blooming Hammer I", "5": "Radiant Blooming Hammer II", "6": "Radiant Blooming Hammer II", "7": "Radiant Buon Fiore III", "8": "Radiant Buon Fiore III", "9": "Radiant Buon Fiore IV", "10": "Radiant Buon Fiore IV", "11": "Radiant Buon Fiore V", "12": "Radiant Buon Fiore V", "13": "Radiant Buon Fiore VI", "14": "Radiant Buon Fiore VI", "15": "Radiant Blooming Hammer I", "16": "Radiant Blooming Hammer I", "17": "Radiant Buon Fiore VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Girros Hammer II** (`101011120`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Malady's Fist III", "8": "Radiant Malady's Fist III", "9": "Radiant Malady's Fist IV", "10": "Radiant Malady's Fist IV", "11": "Radiant Malady's Fist V", "12": "Radiant Malady's Fist V", "13": "Radiant Malady's Fist VI", "14": "Radiant Malady's Fist VI"} | {"7": "Radiant Malady's Fist III", "8": "Radiant Malady's Fist III", "9": "Radiant Malady's Fist IV", "10": "Radiant Malady's Fist IV", "11": "Radiant Malady's Fist V", "12": "Radiant Malady's Fist V", "13": "Radiant Malady's Fist VI", "14": "Radiant Malady's Fist VI", "15": "Radiant Girros Hammer II", "16": "Radiant Girros Hammer II", "17": "Radiant Malady's Fist VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Spike II** (`110001220`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Baan Strike III", "8": "Baan Strike III", "9": "Baan Strike III", "10": "Baan Strike IV", "11": "Baan Strike IV", "12": "Baan Strike V", "13": "Baan Strike V", "14": "Baan Strike VI"} | {"7": "Baan Strike III", "8": "Baan Strike III", "9": "Baan Strike III", "10": "Baan Strike IV", "11": "Baan Strike IV", "12": "Baan Strike V", "13": "Baan Strike V", "14": "Baan Strike VI", "15": "Bone Spike II", "16": "Bone Spike II", "17": "Baan Strike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Baan Strike IV** (`110011220`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Baan Strike V", "13": "Radiant Baan Strike V", "14": "Radiant Baan Strike VI"} | {"12": "Radiant Baan Strike V", "13": "Radiant Baan Strike V", "14": "Radiant Baan Strike VI", "15": "Radiant Baan Strike IV", "16": "Radiant Baan Strike IV", "17": "Radiant Baan Strike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Shatterer IV** (`112001820`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"13": "Diablos Shatterer VI", "14": "Diablos Shatterer VI"} | {"13": "Diablos Shatterer VI", "14": "Diablos Shatterer VI", "15": "Diablos Shatterer IV", "16": "Diablos Shatterer IV", "17": "Diablos Shatterer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Shatterer IV** (`112011820`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"14": "Radiant Diablos Shatterer VI"} | {"14": "Radiant Diablos Shatterer VI", "15": "Radiant Diablos Shatterer IV", "16": "Radiant Diablos Shatterer IV", "17": "Radiant Diablos Shatterer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R15: step added
- R16: step added
- R17: step added

**Sonorous Olifant** (`101090720`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Sonorous Olifant (Water)** (`101090820`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Sonorous Olifant (Fire)** (`101090920`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Sonorous Olifant (Ice)** (`101091020`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Sonorous Olifant (Thunder)** (`101091120`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Sonorous Olifant (Dragon)** (`101091220`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |

**Red Bludgeon II** (`108001520`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Red Bludgeon II", "7": "Red Bludgeon II", "8": "Huracan Hammer III", "9": "Huracan Hammer III", "10": "Huracan Hammer IV", "11": "Huracan Hammer IV", "12": "Huracan Hammer V", "13": "Huracan Hammer V", "14": "Huracan Hammer VI"} | {"6": "Red Bludgeon II", "7": "Red Bludgeon II", "8": "Huracan Hammer III", "9": "Huracan Hammer III", "10": "Huracan Hammer IV", "11": "Huracan Hammer IV", "12": "Huracan Hammer V", "13": "Huracan Hammer V", "14": "Huracan Hammer VI", "15": "Red Bludgeon II", "16": "Red Bludgeon II", "17": "Huracan Hammer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Huracan Hammer III** (`112011520`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Huracan Hammer V", "12": "Radiant Huracan Hammer V", "13": "Radiant Huracan Hammer V", "14": "Radiant Huracan Hammer VI"} | {"11": "Radiant Huracan Hammer V", "12": "Radiant Huracan Hammer V", "13": "Radiant Huracan Hammer V", "14": "Radiant Huracan Hammer VI", "15": "Radiant Huracan Hammer III", "16": "Radiant Huracan Hammer III", "17": "Radiant Huracan Hammer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Crimson Crest Hammer - Whitestorm** (`101090120`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Hammer - Azurestorm** (`101090220`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Hammer - Blazestorm** (`101090320`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Hammer - Frigidstorm** (`101090420`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Hammer - Thunderstorm** (`101090520`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Hammer - Scarletstorm** (`101090620`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Hammer Mastery", "description": "While this weapon is equipped, damage against radiant monsters increases by an additional 8%. Hitting a radiant monster's head deals an additional 3% damage and increases stun buildup. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} | {"name": "Hammer Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by an additional 8%. Hitting the heads of Radiant monsters increases the damage dealt by an additional 3% and increases stun buildup.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Ham_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Heavy Bowgun

**Jagras Assault I** (`101000115`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Jagras Assault I", "2": "Jagras Assault I", "3": "Jagras Assault I", "4": "Jagras Assault I", "5": "Jagras Assault II", "6": "Jagras Assault II", "7": "Jagras Cannon III", "8": "Jagras Cannon III", "9": "Jagras Cannon IV", "10": "Jagras Cannon IV", "11": "Jagras Cannon V", "12": "Jagras Cannon V", "13": "Jagras Cannon VI", "14": "Jagras Cannon VI"} | {"1": "Jagras Assault I", "2": "Jagras Assault I", "3": "Jagras Assault I", "4": "Jagras Assault I", "5": "Jagras Assault II", "6": "Jagras Assault II", "7": "Jagras Cannon III", "8": "Jagras Cannon III", "9": "Jagras Cannon IV", "10": "Jagras Cannon IV", "11": "Jagras Cannon V", "12": "Jagras Cannon V", "13": "Jagras Cannon VI", "14": "Jagras Cannon VI", "15": "Jagras Assault I", "16": "Jagras Assault I", "17": "Jagras Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blooming Shooter I** (`101000315`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Blooming Shooter I", "2": "Blooming Shooter I", "3": "Blooming Shooter I", "4": "Blooming Shooter I", "5": "Blooming Shooter II", "6": "Blooming Shooter II", "7": "Datura Blaster III", "8": "Datura Blaster III", "9": "Datura Blaster IV", "10": "Datura Blaster IV", "11": "Datura Blaster V", "12": "Datura Blaster V", "13": "Datura Blaster VI", "14": "Datura Blaster VI"} | {"1": "Blooming Shooter I", "2": "Blooming Shooter I", "3": "Blooming Shooter I", "4": "Blooming Shooter I", "5": "Blooming Shooter II", "6": "Blooming Shooter II", "7": "Datura Blaster III", "8": "Datura Blaster III", "9": "Datura Blaster IV", "10": "Datura Blaster IV", "11": "Datura Blaster V", "12": "Datura Blaster V", "13": "Datura Blaster VI", "14": "Datura Blaster VI", "15": "Blooming Shooter I", "16": "Blooming Shooter I", "17": "Datura Blaster VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Iron Assault I** (`101080615`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Iron Assault I", "2": "Iron Assault I", "3": "Iron Assault I", "4": "Iron Assault I", "5": "Steel Assault II", "6": "Steel Assault II", "7": "Chrome Assault III", "8": "Chrome Assault III", "9": "Chrome Assault IV", "10": "Chrome Assault IV", "11": "Chrome Assault V", "12": "Chrome Assault V", "13": "Chrome Assault VI", "14": "Chrome Assault VI"} | {"1": "Iron Assault I", "2": "Iron Assault I", "3": "Iron Assault I", "4": "Iron Assault I", "5": "Steel Assault II", "6": "Steel Assault II", "7": "Chrome Assault III", "8": "Chrome Assault III", "9": "Chrome Assault IV", "10": "Chrome Assault IV", "11": "Chrome Assault V", "12": "Chrome Assault V", "13": "Chrome Assault VI", "14": "Chrome Assault VI", "15": "Iron Assault I", "16": "Iron Assault I", "17": "Chrome Assault VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun I** (`101082015`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun VI | Guild Crimson Crest Heavy Bowgun I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun I", "2": "Guild Crimson Crest Heavy Bowgun I", "3": "Guild Crimson Crest Heavy Bowgun I", "4": "Guild Crimson Crest Heavy Bowgun I", "5": "Guild Crimson Crest Heavy Bowgun II", "6": "Guild Crimson Crest Heavy Bowgun II", "7": "Guild Crimson Crest Heavy Bowgun III", "8": "Guild Crimson Crest Heavy Bowgun III", "9": "Guild Crimson Crest Heavy Bowgun IV", "10": "Guild Crimson Crest Heavy Bowgun IV", "11": "Guild Crimson Crest Heavy Bowgun V", "12": "Guild Crimson Crest Heavy Bowgun V", "13": "Guild Crimson Crest Heavy Bowgun VI", "14": "Guild Crimson Crest Heavy Bowgun VI"} | {"1": "Guild Crimson Crest Heavy Bowgun I", "2": "Guild Crimson Crest Heavy Bowgun I", "3": "Guild Crimson Crest Heavy Bowgun I", "4": "Guild Crimson Crest Heavy Bowgun I", "5": "Guild Crimson Crest Heavy Bowgun II", "6": "Guild Crimson Crest Heavy Bowgun II", "7": "Guild Crimson Crest Heavy Bowgun III", "8": "Guild Crimson Crest Heavy Bowgun III", "9": "Guild Crimson Crest Heavy Bowgun IV", "10": "Guild Crimson Crest Heavy Bowgun IV", "11": "Guild Crimson Crest Heavy Bowgun V", "12": "Guild Crimson Crest Heavy Bowgun V", "13": "Guild Crimson Crest Heavy Bowgun VI", "14": "Guild Crimson Crest Heavy Bowgun VI", "15": "Guild Crimson Crest Heavy Bowgun I", "16": "Guild Crimson Crest Heavy Bowgun I", "17": "Guild Crimson Crest Heavy Bowgun I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Shooter I** (`101082115`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Shooter I", "4": "Bone Shooter I", "5": "Bone Shooter I", "6": "Heavy Shooter II", "7": "Heavy Shooter II", "8": "Power Shooter III", "9": "Power Shooter III", "10": "Power Shooter IV", "11": "Power Shooter IV", "12": "Power Shooter V", "13": "Power Shooter V", "14": "Power Shooter VI"} | {"3": "Bone Shooter I", "4": "Bone Shooter I", "5": "Bone Shooter I", "6": "Heavy Shooter II", "7": "Heavy Shooter II", "8": "Power Shooter III", "9": "Power Shooter III", "10": "Power Shooter IV", "11": "Power Shooter IV", "12": "Power Shooter V", "13": "Power Shooter V", "14": "Power Shooter VI", "15": "Bone Shooter I", "16": "Bone Shooter I", "17": "Power Shooter VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Cannon II** (`101082215`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Cannon II", "7": "Blacksteel Cannon II", "8": "Blacksteel Cannon III", "9": "Blacksteel Cannon III", "10": "Blacksteel Cannon IV", "11": "Blacksteel Cannon IV", "12": "Blacksteel Cannon V", "13": "Blacksteel Cannon V", "14": "Blacksteel Cannon VI"} | {"6": "Blacksteel Cannon II", "7": "Blacksteel Cannon II", "8": "Blacksteel Cannon III", "9": "Blacksteel Cannon III", "10": "Blacksteel Cannon IV", "11": "Blacksteel Cannon IV", "12": "Blacksteel Cannon V", "13": "Blacksteel Cannon V", "14": "Blacksteel Cannon VI", "15": "Blacksteel Cannon II", "16": "Blacksteel Cannon II", "17": "Blacksteel Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Cannon I** (`101082315`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Cannon I", "5": "Dragonbone Cannon I", "6": "Dragonbone Cannon II", "7": "Dragonbone Cannon II", "8": "Dragonbone Cannon III", "9": "Dragonbone Cannon III", "10": "Dragonbone Cannon IV", "11": "Dragonbone Cannon IV", "12": "Dragonbone Cannon V", "13": "Dragonbone Cannon V", "14": "Dragonbone Cannon VI"} | {"4": "Dragonbone Cannon I", "5": "Dragonbone Cannon I", "6": "Dragonbone Cannon II", "7": "Dragonbone Cannon II", "8": "Dragonbone Cannon III", "9": "Dragonbone Cannon III", "10": "Dragonbone Cannon IV", "11": "Dragonbone Cannon IV", "12": "Dragonbone Cannon V", "13": "Dragonbone Cannon V", "14": "Dragonbone Cannon VI", "15": "Dragonbone Cannon I", "16": "Dragonbone Cannon I", "17": "Dragonbone Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun (Water) I** (`101082515`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun (Water) VI | Guild Crimson Crest Heavy Bowgun (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun (Water) I", "2": "Guild Crimson Crest Heavy Bowgun (Water) I", "3": "Guild Crimson Crest Heavy Bowgun (Water) I", "4": "Guild Crimson Crest Heavy Bowgun (Water) I", "5": "Guild Crimson Crest Heavy Bowgun (Water) II", "6": "Guild Crimson Crest Heavy Bowgun (Water) II", "7": "Guild Crimson Crest Heavy Bowgun (Water) III", "8": "Guild Crimson Crest Heavy Bowgun (Water) III", "9": "Guild Crimson Crest Heavy Bowgun (Water) IV", "10": "Guild Crimson Crest Heavy Bowgun (Water) IV", "11": "Guild Crimson Crest Heavy Bowgun (Water) V", "12": "Guild Crimson Crest Heavy Bowgun (Water) V", "13": "Guild Crimson Crest Heavy Bowgun (Water) VI", "14": "Guild Crimson Crest Heavy Bowgun (Water) VI"} | {"1": "Guild Crimson Crest Heavy Bowgun (Water) I", "2": "Guild Crimson Crest Heavy Bowgun (Water) I", "3": "Guild Crimson Crest Heavy Bowgun (Water) I", "4": "Guild Crimson Crest Heavy Bowgun (Water) I", "5": "Guild Crimson Crest Heavy Bowgun (Water) II", "6": "Guild Crimson Crest Heavy Bowgun (Water) II", "7": "Guild Crimson Crest Heavy Bowgun (Water) III", "8": "Guild Crimson Crest Heavy Bowgun (Water) III", "9": "Guild Crimson Crest Heavy Bowgun (Water) IV", "10": "Guild Crimson Crest Heavy Bowgun (Water) IV", "11": "Guild Crimson Crest Heavy Bowgun (Water) V", "12": "Guild Crimson Crest Heavy Bowgun (Water) V", "13": "Guild Crimson Crest Heavy Bowgun (Water) VI", "14": "Guild Crimson Crest Heavy Bowgun (Water) VI", "15": "Guild Crimson Crest Heavy Bowgun (Water) I", "16": "Guild Crimson Crest Heavy Bowgun (Water) I", "17": "Guild Crimson Crest Heavy Bowgun (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun (Fire) I** (`101082615`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun (Fire) VI | Guild Crimson Crest Heavy Bowgun (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun (Fire) I", "2": "Guild Crimson Crest Heavy Bowgun (Fire) I", "3": "Guild Crimson Crest Heavy Bowgun (Fire) I", "4": "Guild Crimson Crest Heavy Bowgun (Fire) I", "5": "Guild Crimson Crest Heavy Bowgun (Fire) II", "6": "Guild Crimson Crest Heavy Bowgun (Fire) II", "7": "Guild Crimson Crest Heavy Bowgun (Fire) III", "8": "Guild Crimson Crest Heavy Bowgun (Fire) III", "9": "Guild Crimson Crest Heavy Bowgun (Fire) IV", "10": "Guild Crimson Crest Heavy Bowgun (Fire) IV", "11": "Guild Crimson Crest Heavy Bowgun (Fire) V", "12": "Guild Crimson Crest Heavy Bowgun (Fire) V", "13": "Guild Crimson Crest Heavy Bowgun (Fire) VI", "14": "Guild Crimson Crest Heavy Bowgun (Fire) VI"} | {"1": "Guild Crimson Crest Heavy Bowgun (Fire) I", "2": "Guild Crimson Crest Heavy Bowgun (Fire) I", "3": "Guild Crimson Crest Heavy Bowgun (Fire) I", "4": "Guild Crimson Crest Heavy Bowgun (Fire) I", "5": "Guild Crimson Crest Heavy Bowgun (Fire) II", "6": "Guild Crimson Crest Heavy Bowgun (Fire) II", "7": "Guild Crimson Crest Heavy Bowgun (Fire) III", "8": "Guild Crimson Crest Heavy Bowgun (Fire) III", "9": "Guild Crimson Crest Heavy Bowgun (Fire) IV", "10": "Guild Crimson Crest Heavy Bowgun (Fire) IV", "11": "Guild Crimson Crest Heavy Bowgun (Fire) V", "12": "Guild Crimson Crest Heavy Bowgun (Fire) V", "13": "Guild Crimson Crest Heavy Bowgun (Fire) VI", "14": "Guild Crimson Crest Heavy Bowgun (Fire) VI", "15": "Guild Crimson Crest Heavy Bowgun (Fire) I", "16": "Guild Crimson Crest Heavy Bowgun (Fire) I", "17": "Guild Crimson Crest Heavy Bowgun (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun (Ice) I** (`101082715`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun (Ice) VI | Guild Crimson Crest Heavy Bowgun (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun (Ice) I", "2": "Guild Crimson Crest Heavy Bowgun (Ice) I", "3": "Guild Crimson Crest Heavy Bowgun (Ice) I", "4": "Guild Crimson Crest Heavy Bowgun (Ice) I", "5": "Guild Crimson Crest Heavy Bowgun (Ice) II", "6": "Guild Crimson Crest Heavy Bowgun (Ice) II", "7": "Guild Crimson Crest Heavy Bowgun (Ice) III", "8": "Guild Crimson Crest Heavy Bowgun (Ice) III", "9": "Guild Crimson Crest Heavy Bowgun (Ice) IV", "10": "Guild Crimson Crest Heavy Bowgun (Ice) IV", "11": "Guild Crimson Crest Heavy Bowgun (Ice) V", "12": "Guild Crimson Crest Heavy Bowgun (Ice) V", "13": "Guild Crimson Crest Heavy Bowgun (Ice) VI", "14": "Guild Crimson Crest Heavy Bowgun (Ice) VI"} | {"1": "Guild Crimson Crest Heavy Bowgun (Ice) I", "2": "Guild Crimson Crest Heavy Bowgun (Ice) I", "3": "Guild Crimson Crest Heavy Bowgun (Ice) I", "4": "Guild Crimson Crest Heavy Bowgun (Ice) I", "5": "Guild Crimson Crest Heavy Bowgun (Ice) II", "6": "Guild Crimson Crest Heavy Bowgun (Ice) II", "7": "Guild Crimson Crest Heavy Bowgun (Ice) III", "8": "Guild Crimson Crest Heavy Bowgun (Ice) III", "9": "Guild Crimson Crest Heavy Bowgun (Ice) IV", "10": "Guild Crimson Crest Heavy Bowgun (Ice) IV", "11": "Guild Crimson Crest Heavy Bowgun (Ice) V", "12": "Guild Crimson Crest Heavy Bowgun (Ice) V", "13": "Guild Crimson Crest Heavy Bowgun (Ice) VI", "14": "Guild Crimson Crest Heavy Bowgun (Ice) VI", "15": "Guild Crimson Crest Heavy Bowgun (Ice) I", "16": "Guild Crimson Crest Heavy Bowgun (Ice) I", "17": "Guild Crimson Crest Heavy Bowgun (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun (Thunder) I** (`101082815`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun (Thunder) VI | Guild Crimson Crest Heavy Bowgun (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "2": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "3": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "4": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "5": "Guild Crimson Crest Heavy Bowgun (Thunder) II", "6": "Guild Crimson Crest Heavy Bowgun (Thunder) II", "7": "Guild Crimson Crest Heavy Bowgun (Thunder) III", "8": "Guild Crimson Crest Heavy Bowgun (Thunder) III", "9": "Guild Crimson Crest Heavy Bowgun (Thunder) IV", "10": "Guild Crimson Crest Heavy Bowgun (Thunder) IV", "11": "Guild Crimson Crest Heavy Bowgun (Thunder) V", "12": "Guild Crimson Crest Heavy Bowgun (Thunder) V", "13": "Guild Crimson Crest Heavy Bowgun (Thunder) VI", "14": "Guild Crimson Crest Heavy Bowgun (Thunder) VI"} | {"1": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "2": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "3": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "4": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "5": "Guild Crimson Crest Heavy Bowgun (Thunder) II", "6": "Guild Crimson Crest Heavy Bowgun (Thunder) II", "7": "Guild Crimson Crest Heavy Bowgun (Thunder) III", "8": "Guild Crimson Crest Heavy Bowgun (Thunder) III", "9": "Guild Crimson Crest Heavy Bowgun (Thunder) IV", "10": "Guild Crimson Crest Heavy Bowgun (Thunder) IV", "11": "Guild Crimson Crest Heavy Bowgun (Thunder) V", "12": "Guild Crimson Crest Heavy Bowgun (Thunder) V", "13": "Guild Crimson Crest Heavy Bowgun (Thunder) VI", "14": "Guild Crimson Crest Heavy Bowgun (Thunder) VI", "15": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "16": "Guild Crimson Crest Heavy Bowgun (Thunder) I", "17": "Guild Crimson Crest Heavy Bowgun (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Heavy Bowgun (Dragon) I** (`101082915`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Heavy Bowgun (Dragon) VI | Guild Crimson Crest Heavy Bowgun (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "2": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "3": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "4": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "5": "Guild Crimson Crest Heavy Bowgun (Dragon) II", "6": "Guild Crimson Crest Heavy Bowgun (Dragon) II", "7": "Guild Crimson Crest Heavy Bowgun (Dragon) III", "8": "Guild Crimson Crest Heavy Bowgun (Dragon) III", "9": "Guild Crimson Crest Heavy Bowgun (Dragon) IV", "10": "Guild Crimson Crest Heavy Bowgun (Dragon) IV", "11": "Guild Crimson Crest Heavy Bowgun (Dragon) V", "12": "Guild Crimson Crest Heavy Bowgun (Dragon) V", "13": "Guild Crimson Crest Heavy Bowgun (Dragon) VI", "14": "Guild Crimson Crest Heavy Bowgun (Dragon) VI"} | {"1": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "2": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "3": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "4": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "5": "Guild Crimson Crest Heavy Bowgun (Dragon) II", "6": "Guild Crimson Crest Heavy Bowgun (Dragon) II", "7": "Guild Crimson Crest Heavy Bowgun (Dragon) III", "8": "Guild Crimson Crest Heavy Bowgun (Dragon) III", "9": "Guild Crimson Crest Heavy Bowgun (Dragon) IV", "10": "Guild Crimson Crest Heavy Bowgun (Dragon) IV", "11": "Guild Crimson Crest Heavy Bowgun (Dragon) V", "12": "Guild Crimson Crest Heavy Bowgun (Dragon) V", "13": "Guild Crimson Crest Heavy Bowgun (Dragon) VI", "14": "Guild Crimson Crest Heavy Bowgun (Dragon) VI", "15": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "16": "Guild Crimson Crest Heavy Bowgun (Dragon) I", "17": "Guild Crimson Crest Heavy Bowgun (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Aqua Assault I** (`102000515`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Aqua Assault I", "3": "Aqua Assault I", "4": "Aqua Assault I", "5": "Aqua Assault II", "6": "Aqua Assault II", "7": "Water Cannon III", "8": "Water Cannon III", "9": "Water Cannon IV", "10": "Water Cannon IV", "11": "Water Cannon V", "12": "Water Cannon V", "13": "Water Cannon VI", "14": "Water Cannon VI"} | {"2": "Aqua Assault I", "3": "Aqua Assault I", "4": "Aqua Assault I", "5": "Aqua Assault II", "6": "Aqua Assault II", "7": "Water Cannon III", "8": "Water Cannon III", "9": "Water Cannon IV", "10": "Water Cannon IV", "11": "Water Cannon V", "12": "Water Cannon V", "13": "Water Cannon VI", "14": "Water Cannon VI", "15": "Aqua Assault I", "16": "Aqua Assault I", "17": "Water Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blazing Assault I** (`103000715`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Blazing Assault I", "4": "Blazing Assault I", "5": "Blazing Assault I", "6": "Blazing Assault II", "7": "Blazing Assault II", "8": "Flammenkanone III", "9": "Flammenkanone III", "10": "Flammenkanone IV", "11": "Flammenkanone IV", "12": "Flammenkanone V", "13": "Flammenkanone V", "14": "Flammenkanone VI"} | {"3": "Blazing Assault I", "4": "Blazing Assault I", "5": "Blazing Assault I", "6": "Blazing Assault II", "7": "Blazing Assault II", "8": "Flammenkanone III", "9": "Flammenkanone III", "10": "Flammenkanone IV", "11": "Flammenkanone IV", "12": "Flammenkanone V", "13": "Flammenkanone V", "14": "Flammenkanone VI", "15": "Blazing Assault I", "16": "Blazing Assault I", "17": "Flammenkanone VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Jagras Assault I** (`103010115`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Jagras Assault I", "5": "Radiant Jagras Assault II", "6": "Radiant Jagras Assault II", "7": "Radiant Jagras Cannon III", "8": "Radiant Jagras Cannon III", "9": "Radiant Jagras Cannon IV", "10": "Radiant Jagras Cannon IV", "11": "Radiant Jagras Cannon V", "12": "Radiant Jagras Cannon V", "13": "Radiant Jagras Cannon VI", "14": "Radiant Jagras Cannon VI"} | {"4": "Radiant Jagras Assault I", "5": "Radiant Jagras Assault II", "6": "Radiant Jagras Assault II", "7": "Radiant Jagras Cannon III", "8": "Radiant Jagras Cannon III", "9": "Radiant Jagras Cannon IV", "10": "Radiant Jagras Cannon IV", "11": "Radiant Jagras Cannon V", "12": "Radiant Jagras Cannon V", "13": "Radiant Jagras Cannon VI", "14": "Radiant Jagras Cannon VI", "15": "Radiant Jagras Assault I", "16": "Radiant Jagras Assault I", "17": "Radiant Jagras Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blooming Shooter I** (`103010315`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Blooming Shooter I", "5": "Radiant Blooming Shooter II", "6": "Radiant Blooming Shooter II", "7": "Radiant Datura Blaster III", "8": "Radiant Datura Blaster III", "9": "Radiant Datura Blaster IV", "10": "Radiant Datura Blaster IV", "11": "Radiant Datura Blaster V", "12": "Radiant Datura Blaster V", "13": "Radiant Datura Blaster VI", "14": "Radiant Datura Blaster VI"} | {"4": "Radiant Blooming Shooter I", "5": "Radiant Blooming Shooter II", "6": "Radiant Blooming Shooter II", "7": "Radiant Datura Blaster III", "8": "Radiant Datura Blaster III", "9": "Radiant Datura Blaster IV", "10": "Radiant Datura Blaster IV", "11": "Radiant Datura Blaster V", "12": "Radiant Datura Blaster V", "13": "Radiant Datura Blaster VI", "14": "Radiant Datura Blaster VI", "15": "Radiant Blooming Shooter I", "16": "Radiant Blooming Shooter I", "17": "Radiant Datura Blaster VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Pulsar Shooter I** (`104000615`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Pulsar Shooter II", "6": "Pulsar Shooter II", "7": "Kadachi Lion III", "8": "Kadachi Lion III", "9": "Kadachi Lion IV", "10": "Kadachi Lion IV", "11": "Kadachi Lion V", "12": "Kadachi Lion V", "13": "Kadachi Lion VI", "14": "Kadachi Lion VI"} | {"5": "Pulsar Shooter II", "6": "Pulsar Shooter II", "7": "Kadachi Lion III", "8": "Kadachi Lion III", "9": "Kadachi Lion IV", "10": "Kadachi Lion IV", "11": "Kadachi Lion V", "12": "Kadachi Lion V", "13": "Kadachi Lion VI", "14": "Kadachi Lion VI", "15": "Pulsar Shooter I", "16": "Pulsar Shooter I", "17": "Kadachi Lion VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Pulsar Shooter II** (`104010615`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Kadachi Lion III", "8": "Radiant Kadachi Lion III", "9": "Radiant Kadachi Lion III", "10": "Radiant Kadachi Lion IV", "11": "Radiant Kadachi Lion IV", "12": "Radiant Kadachi Lion V", "13": "Radiant Kadachi Lion V", "14": "Radiant Kadachi Lion VI"} | {"7": "Radiant Kadachi Lion III", "8": "Radiant Kadachi Lion III", "9": "Radiant Kadachi Lion III", "10": "Radiant Kadachi Lion IV", "11": "Radiant Kadachi Lion IV", "12": "Radiant Kadachi Lion V", "13": "Radiant Kadachi Lion V", "14": "Radiant Kadachi Lion VI", "15": "Radiant Pulsar Shooter II", "16": "Radiant Pulsar Shooter II", "17": "Radiant Kadachi Lion VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blazing Assault I** (`104010715`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Blazing Assault II", "6": "Radiant Blazing Assault II", "7": "Radiant Blazing Assault II", "8": "Radiant Flammenkanone III", "9": "Radiant Flammenkanone III", "10": "Radiant Flammenkanone IV", "11": "Radiant Flammenkanone IV", "12": "Radiant Flammenkanone V", "13": "Radiant Flammenkanone V", "14": "Radiant Flammenkanone VI"} | {"5": "Radiant Blazing Assault II", "6": "Radiant Blazing Assault II", "7": "Radiant Blazing Assault II", "8": "Radiant Flammenkanone III", "9": "Radiant Flammenkanone III", "10": "Radiant Flammenkanone IV", "11": "Radiant Flammenkanone IV", "12": "Radiant Flammenkanone V", "13": "Radiant Flammenkanone V", "14": "Radiant Flammenkanone VI", "15": "Radiant Blazing Assault I", "16": "Radiant Blazing Assault I", "17": "Radiant Flammenkanone VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Aqua Assault II** (`106010515`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Aqua Assault II", "7": "Radiant Aqua Assault II", "8": "Radiant Water Cannon III", "9": "Radiant Water Cannon III", "10": "Radiant Water Cannon IV", "11": "Radiant Water Cannon IV", "12": "Radiant Water Cannon V", "13": "Radiant Water Cannon V", "14": "Radiant Water Cannon VI"} | {"6": "Radiant Aqua Assault II", "7": "Radiant Aqua Assault II", "8": "Radiant Water Cannon III", "9": "Radiant Water Cannon III", "10": "Radiant Water Cannon IV", "11": "Radiant Water Cannon IV", "12": "Radiant Water Cannon V", "13": "Radiant Water Cannon V", "14": "Radiant Water Cannon VI", "15": "Radiant Aqua Assault II", "16": "Radiant Aqua Assault II", "17": "Radiant Water Cannon VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Diablos Shooter II** (`108001615`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Dual Threat III", "8": "Dual Threat III", "9": "Dual Threat III", "10": "Dual Threat IV", "11": "Dual Threat IV", "12": "Dual Threat V", "13": "Dual Threat V", "14": "Dual Threat VI"} | {"7": "Dual Threat III", "8": "Dual Threat III", "9": "Dual Threat III", "10": "Dual Threat IV", "11": "Dual Threat IV", "12": "Dual Threat V", "13": "Dual Threat V", "14": "Dual Threat VI", "15": "Diablos Shooter II", "16": "Diablos Shooter II", "17": "Dual Threat VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Luminous Assault III** (`109000915`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Luminous Assault III", "9": "Arma Destroyer IV", "10": "Arma Destroyer IV", "11": "Arma Destroyer V", "12": "Arma Destroyer V", "13": "Arma Destroyer VI", "14": "Arma Destroyer VI"} | {"8": "Luminous Assault III", "9": "Arma Destroyer IV", "10": "Arma Destroyer IV", "11": "Arma Destroyer V", "12": "Arma Destroyer V", "13": "Arma Destroyer VI", "14": "Arma Destroyer VI", "15": "Luminous Assault III", "16": "Luminous Assault III", "17": "Arma Destroyer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Luminous Assault III** (`109010915`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Arma Destroyer IV", "11": "Radiant Arma Destroyer V", "12": "Radiant Arma Destroyer V", "13": "Radiant Arma Destroyer VI", "14": "Radiant Arma Destroyer VI"} | {"10": "Radiant Arma Destroyer IV", "11": "Radiant Arma Destroyer V", "12": "Radiant Arma Destroyer V", "13": "Radiant Arma Destroyer VI", "14": "Radiant Arma Destroyer VI", "15": "Radiant Luminous Assault III", "16": "Radiant Luminous Assault III", "17": "Radiant Arma Destroyer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Baan Roar III** (`110001215`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Baan Roar III", "8": "Baan Roar III", "9": "Baan Roar III", "10": "Baan Roar IV", "11": "Baan Roar IV", "12": "Baan Roar V", "13": "Baan Roar V", "14": "Baan Roar VI"} | {"7": "Baan Roar III", "8": "Baan Roar III", "9": "Baan Roar III", "10": "Baan Roar IV", "11": "Baan Roar IV", "12": "Baan Roar V", "13": "Baan Roar V", "14": "Baan Roar VI", "15": "Baan Roar III", "16": "Baan Roar III", "17": "Baan Roar VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Shattercryst III** (`110001315`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Shattercryst III", "9": "Shattercryst III", "10": "Shattercryst+ IV", "11": "Shattercryst+ IV", "12": "Shattercryst+ V", "13": "Shattercryst+ V", "14": "Shattercryst+ VI"} | {"8": "Shattercryst III", "9": "Shattercryst III", "10": "Shattercryst+ IV", "11": "Shattercryst+ IV", "12": "Shattercryst+ V", "13": "Shattercryst+ V", "14": "Shattercryst+ VI", "15": "Shattercryst III", "16": "Shattercryst III", "17": "Shattercryst+ VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Baan Roar IV** (`110011215`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Baan Roar V", "13": "Radiant Baan Roar V", "14": "Radiant Baan Roar VI"} | {"12": "Radiant Baan Roar V", "13": "Radiant Baan Roar V", "14": "Radiant Baan Roar VI", "15": "Radiant Baan Roar IV", "16": "Radiant Baan Roar IV", "17": "Radiant Baan Roar VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Shattercryst III** (`110011315`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Shattercryst+ V", "12": "Radiant Shattercryst+ V", "13": "Radiant Shattercryst+ V", "14": "Radiant Shattercryst+ VI"} | {"11": "Radiant Shattercryst+ V", "12": "Radiant Shattercryst+ V", "13": "Radiant Shattercryst+ V", "14": "Radiant Shattercryst+ VI", "15": "Radiant Shattercryst III", "16": "Radiant Shattercryst III", "17": "Radiant Shattercryst+ VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Griffon Blazooka IV** (`112001815`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"13": "Griffon Blazooka VI", "14": "Griffon Blazooka VI"} | {"13": "Griffon Blazooka VI", "14": "Griffon Blazooka VI", "15": "Griffon Blazooka IV", "16": "Griffon Blazooka IV", "17": "Griffon Blazooka VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Diablos Shooter III** (`112011615`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Dual Threat V", "12": "Radiant Dual Threat V", "13": "Radiant Dual Threat V", "14": "Radiant Dual Threat VI"} | {"11": "Radiant Dual Threat V", "12": "Radiant Dual Threat V", "13": "Radiant Dual Threat V", "14": "Radiant Dual Threat VI", "15": "Radiant Diablos Shooter III", "16": "Radiant Diablos Shooter III", "17": "Radiant Dual Threat VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Griffon Blazooka IV** (`112011815`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"14": "Radiant Griffon Blazooka VI"} | {"14": "Radiant Griffon Blazooka VI", "15": "Radiant Griffon Blazooka IV", "16": "Radiant Griffon Blazooka IV", "17": "Radiant Griffon Blazooka VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R15: step added
- R16: step added
- R17: step added

**Scintillant Bayard** (`101090715`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Scintillant Bayard (Water)** (`101090815`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Scintillant Bayard (Fire)** (`101090915`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Scintillant Bayard (Ice)** (`101091015`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Scintillant Bayard (Thunder)** (`101091115`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Scintillant Bayard (Dragon)** (`101091215`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |

**Crimson Crest Heavy Bowgun - Whitestorm** (`101090115`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Heavy Bowgun - Azurestorm** (`101090215`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Heavy Bowgun - Blazestorm** (`101090315`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Heavy Bowgun - Frigidstorm** (`101090415`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Heavy Bowgun - Thunderstorm** (`101090515`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Heavy Bowgun - Scarletstorm** (`101090615`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Heavy Bowgun Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%; after unleashing the ultimate, damage increases to 12% for 10s. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} | {"name": "Heavy Bowgun Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. After unleashing the Ultimate, increases the damage dealt to 12% for 10s.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Hbg_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Lance

**Kulu Lance I** (`101000216`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Kulu Lance I", "2": "Kulu Lance I", "3": "Kulu Lance I", "4": "Kulu Lance I", "5": "Kulu Lance II", "6": "Kulu Lance II", "7": "Kulu Hasta III", "8": "Kulu Hasta III", "9": "Kulu Hasta IV", "10": "Kulu Hasta IV", "11": "Kulu Hasta V", "12": "Kulu Hasta V", "13": "Kulu Hasta VI", "14": "Kulu Hasta VI"} | {"1": "Kulu Lance I", "2": "Kulu Lance I", "3": "Kulu Lance I", "4": "Kulu Lance I", "5": "Kulu Lance II", "6": "Kulu Lance II", "7": "Kulu Hasta III", "8": "Kulu Hasta III", "9": "Kulu Hasta IV", "10": "Kulu Hasta IV", "11": "Kulu Hasta V", "12": "Kulu Hasta V", "13": "Kulu Hasta VI", "14": "Kulu Hasta VI", "15": "Kulu Lance I", "16": "Kulu Lance I", "17": "Kulu Hasta VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Iron Lance I** (`101080616`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Iron Lance I", "2": "Iron Lance I", "3": "Iron Lance I", "4": "Iron Lance I", "5": "Steel Lance II", "6": "Steel Lance II", "7": "Chrome Lance III", "8": "Chrome Lance III", "9": "Chrome Lance IV", "10": "Chrome Lance IV", "11": "Chrome Lance V", "12": "Chrome Lance V", "13": "Chrome Lance VI", "14": "Chrome Lance VI"} | {"1": "Iron Lance I", "2": "Iron Lance I", "3": "Iron Lance I", "4": "Iron Lance I", "5": "Steel Lance II", "6": "Steel Lance II", "7": "Chrome Lance III", "8": "Chrome Lance III", "9": "Chrome Lance IV", "10": "Chrome Lance IV", "11": "Chrome Lance V", "12": "Chrome Lance V", "13": "Chrome Lance VI", "14": "Chrome Lance VI", "15": "Iron Lance I", "16": "Iron Lance I", "17": "Chrome Lance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Hornetaur Lance I** (`101080916`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Hornetaur Lance I", "5": "Hornetaur Lance I", "6": "Hornetaur Lance II", "7": "Hornetaur Lance II", "8": "Dark Stinger III", "9": "Dark Stinger III", "10": "Dark Stinger IV", "11": "Dark Stinger IV", "12": "Dark Stinger V", "13": "Dark Stinger V", "14": "Dark Stinger VI"} | {"4": "Hornetaur Lance I", "5": "Hornetaur Lance I", "6": "Hornetaur Lance II", "7": "Hornetaur Lance II", "8": "Dark Stinger III", "9": "Dark Stinger III", "10": "Dark Stinger IV", "11": "Dark Stinger IV", "12": "Dark Stinger V", "13": "Dark Stinger V", "14": "Dark Stinger VI", "15": "Hornetaur Lance I", "16": "Hornetaur Lance I", "17": "Dark Stinger VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance I** (`101082016`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance VI | Guild Crimson Crest Lance I |
| rarity_names | {"1": "Guild Crimson Crest Lance I", "2": "Guild Crimson Crest Lance I", "3": "Guild Crimson Crest Lance I", "4": "Guild Crimson Crest Lance I", "5": "Guild Crimson Crest Lance II", "6": "Guild Crimson Crest Lance II", "7": "Guild Crimson Crest Lance III", "8": "Guild Crimson Crest Lance III", "9": "Guild Crimson Crest Lance IV", "10": "Guild Crimson Crest Lance IV", "11": "Guild Crimson Crest Lance V", "12": "Guild Crimson Crest Lance V", "13": "Guild Crimson Crest Lance VI", "14": "Guild Crimson Crest Lance VI"} | {"1": "Guild Crimson Crest Lance I", "2": "Guild Crimson Crest Lance I", "3": "Guild Crimson Crest Lance I", "4": "Guild Crimson Crest Lance I", "5": "Guild Crimson Crest Lance II", "6": "Guild Crimson Crest Lance II", "7": "Guild Crimson Crest Lance III", "8": "Guild Crimson Crest Lance III", "9": "Guild Crimson Crest Lance IV", "10": "Guild Crimson Crest Lance IV", "11": "Guild Crimson Crest Lance V", "12": "Guild Crimson Crest Lance V", "13": "Guild Crimson Crest Lance VI", "14": "Guild Crimson Crest Lance VI", "15": "Guild Crimson Crest Lance I", "16": "Guild Crimson Crest Lance I", "17": "Guild Crimson Crest Lance I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Lance I** (`101082116`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Lance I", "4": "Bone Lance I", "5": "Bone Lance I", "6": "Hard Bone Lance II", "7": "Hard Bone Lance II", "8": "Heavy Bone Lance III", "9": "Heavy Bone Lance III", "10": "Heavy Bone Lance IV", "11": "Heavy Bone Lance IV", "12": "Heavy Bone Lance V", "13": "Heavy Bone Lance V", "14": "Heavy Bone Lance VI"} | {"3": "Bone Lance I", "4": "Bone Lance I", "5": "Bone Lance I", "6": "Hard Bone Lance II", "7": "Hard Bone Lance II", "8": "Heavy Bone Lance III", "9": "Heavy Bone Lance III", "10": "Heavy Bone Lance IV", "11": "Heavy Bone Lance IV", "12": "Heavy Bone Lance V", "13": "Heavy Bone Lance V", "14": "Heavy Bone Lance VI", "15": "Bone Lance I", "16": "Bone Lance I", "17": "Heavy Bone Lance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Lance II** (`101082216`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Lance II", "7": "Blacksteel Lance II", "8": "Blacksteel Lance III", "9": "Blacksteel Lance III", "10": "Blacksteel Lance IV", "11": "Blacksteel Lance IV", "12": "Blacksteel Lance V", "13": "Blacksteel Lance V", "14": "Blacksteel Lance VI"} | {"6": "Blacksteel Lance II", "7": "Blacksteel Lance II", "8": "Blacksteel Lance III", "9": "Blacksteel Lance III", "10": "Blacksteel Lance IV", "11": "Blacksteel Lance IV", "12": "Blacksteel Lance V", "13": "Blacksteel Lance V", "14": "Blacksteel Lance VI", "15": "Blacksteel Lance II", "16": "Blacksteel Lance II", "17": "Blacksteel Lance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Lance I** (`101082316`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Lance I", "5": "Dragonbone Lance I", "6": "Dragonbone Lance II", "7": "Dragonbone Lance II", "8": "Dragonbone Lance III", "9": "Dragonbone Lance III", "10": "Dragonbone Lance IV", "11": "Dragonbone Lance IV", "12": "Dragonbone Lance V", "13": "Dragonbone Lance V", "14": "Dragonbone Lance VI"} | {"4": "Dragonbone Lance I", "5": "Dragonbone Lance I", "6": "Dragonbone Lance II", "7": "Dragonbone Lance II", "8": "Dragonbone Lance III", "9": "Dragonbone Lance III", "10": "Dragonbone Lance IV", "11": "Dragonbone Lance IV", "12": "Dragonbone Lance V", "13": "Dragonbone Lance V", "14": "Dragonbone Lance VI", "15": "Dragonbone Lance I", "16": "Dragonbone Lance I", "17": "Dragonbone Lance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance (Water) I** (`101082516`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance (Water) VI | Guild Crimson Crest Lance (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Lance (Water) I", "2": "Guild Crimson Crest Lance (Water) I", "3": "Guild Crimson Crest Lance (Water) I", "4": "Guild Crimson Crest Lance (Water) I", "5": "Guild Crimson Crest Lance (Water) II", "6": "Guild Crimson Crest Lance (Water) II", "7": "Guild Crimson Crest Lance (Water) III", "8": "Guild Crimson Crest Lance (Water) III", "9": "Guild Crimson Crest Lance (Water) IV", "10": "Guild Crimson Crest Lance (Water) IV", "11": "Guild Crimson Crest Lance (Water) V", "12": "Guild Crimson Crest Lance (Water) V", "13": "Guild Crimson Crest Lance (Water) VI", "14": "Guild Crimson Crest Lance (Water) VI"} | {"1": "Guild Crimson Crest Lance (Water) I", "2": "Guild Crimson Crest Lance (Water) I", "3": "Guild Crimson Crest Lance (Water) I", "4": "Guild Crimson Crest Lance (Water) I", "5": "Guild Crimson Crest Lance (Water) II", "6": "Guild Crimson Crest Lance (Water) II", "7": "Guild Crimson Crest Lance (Water) III", "8": "Guild Crimson Crest Lance (Water) III", "9": "Guild Crimson Crest Lance (Water) IV", "10": "Guild Crimson Crest Lance (Water) IV", "11": "Guild Crimson Crest Lance (Water) V", "12": "Guild Crimson Crest Lance (Water) V", "13": "Guild Crimson Crest Lance (Water) VI", "14": "Guild Crimson Crest Lance (Water) VI", "15": "Guild Crimson Crest Lance (Water) I", "16": "Guild Crimson Crest Lance (Water) I", "17": "Guild Crimson Crest Lance (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance (Fire) I** (`101082616`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance (Fire) VI | Guild Crimson Crest Lance (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Lance (Fire) I", "2": "Guild Crimson Crest Lance (Fire) I", "3": "Guild Crimson Crest Lance (Fire) I", "4": "Guild Crimson Crest Lance (Fire) I", "5": "Guild Crimson Crest Lance (Fire) II", "6": "Guild Crimson Crest Lance (Fire) II", "7": "Guild Crimson Crest Lance (Fire) III", "8": "Guild Crimson Crest Lance (Fire) III", "9": "Guild Crimson Crest Lance (Fire) IV", "10": "Guild Crimson Crest Lance (Fire) IV", "11": "Guild Crimson Crest Lance (Fire) V", "12": "Guild Crimson Crest Lance (Fire) V", "13": "Guild Crimson Crest Lance (Fire) VI", "14": "Guild Crimson Crest Lance (Fire) VI"} | {"1": "Guild Crimson Crest Lance (Fire) I", "2": "Guild Crimson Crest Lance (Fire) I", "3": "Guild Crimson Crest Lance (Fire) I", "4": "Guild Crimson Crest Lance (Fire) I", "5": "Guild Crimson Crest Lance (Fire) II", "6": "Guild Crimson Crest Lance (Fire) II", "7": "Guild Crimson Crest Lance (Fire) III", "8": "Guild Crimson Crest Lance (Fire) III", "9": "Guild Crimson Crest Lance (Fire) IV", "10": "Guild Crimson Crest Lance (Fire) IV", "11": "Guild Crimson Crest Lance (Fire) V", "12": "Guild Crimson Crest Lance (Fire) V", "13": "Guild Crimson Crest Lance (Fire) VI", "14": "Guild Crimson Crest Lance (Fire) VI", "15": "Guild Crimson Crest Lance (Fire) I", "16": "Guild Crimson Crest Lance (Fire) I", "17": "Guild Crimson Crest Lance (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance (Ice) I** (`101082716`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance (Ice) VI | Guild Crimson Crest Lance (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Lance (Ice) I", "2": "Guild Crimson Crest Lance (Ice) I", "3": "Guild Crimson Crest Lance (Ice) I", "4": "Guild Crimson Crest Lance (Ice) I", "5": "Guild Crimson Crest Lance (Ice) II", "6": "Guild Crimson Crest Lance (Ice) II", "7": "Guild Crimson Crest Lance (Ice) III", "8": "Guild Crimson Crest Lance (Ice) III", "9": "Guild Crimson Crest Lance (Ice) IV", "10": "Guild Crimson Crest Lance (Ice) IV", "11": "Guild Crimson Crest Lance (Ice) V", "12": "Guild Crimson Crest Lance (Ice) V", "13": "Guild Crimson Crest Lance (Ice) VI", "14": "Guild Crimson Crest Lance (Ice) VI"} | {"1": "Guild Crimson Crest Lance (Ice) I", "2": "Guild Crimson Crest Lance (Ice) I", "3": "Guild Crimson Crest Lance (Ice) I", "4": "Guild Crimson Crest Lance (Ice) I", "5": "Guild Crimson Crest Lance (Ice) II", "6": "Guild Crimson Crest Lance (Ice) II", "7": "Guild Crimson Crest Lance (Ice) III", "8": "Guild Crimson Crest Lance (Ice) III", "9": "Guild Crimson Crest Lance (Ice) IV", "10": "Guild Crimson Crest Lance (Ice) IV", "11": "Guild Crimson Crest Lance (Ice) V", "12": "Guild Crimson Crest Lance (Ice) V", "13": "Guild Crimson Crest Lance (Ice) VI", "14": "Guild Crimson Crest Lance (Ice) VI", "15": "Guild Crimson Crest Lance (Ice) I", "16": "Guild Crimson Crest Lance (Ice) I", "17": "Guild Crimson Crest Lance (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance (Thunder) I** (`101082816`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance (Thunder) VI | Guild Crimson Crest Lance (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Lance (Thunder) I", "2": "Guild Crimson Crest Lance (Thunder) I", "3": "Guild Crimson Crest Lance (Thunder) I", "4": "Guild Crimson Crest Lance (Thunder) I", "5": "Guild Crimson Crest Lance (Thunder) II", "6": "Guild Crimson Crest Lance (Thunder) II", "7": "Guild Crimson Crest Lance (Thunder) III", "8": "Guild Crimson Crest Lance (Thunder) III", "9": "Guild Crimson Crest Lance (Thunder) IV", "10": "Guild Crimson Crest Lance (Thunder) IV", "11": "Guild Crimson Crest Lance (Thunder) V", "12": "Guild Crimson Crest Lance (Thunder) V", "13": "Guild Crimson Crest Lance (Thunder) VI", "14": "Guild Crimson Crest Lance (Thunder) VI"} | {"1": "Guild Crimson Crest Lance (Thunder) I", "2": "Guild Crimson Crest Lance (Thunder) I", "3": "Guild Crimson Crest Lance (Thunder) I", "4": "Guild Crimson Crest Lance (Thunder) I", "5": "Guild Crimson Crest Lance (Thunder) II", "6": "Guild Crimson Crest Lance (Thunder) II", "7": "Guild Crimson Crest Lance (Thunder) III", "8": "Guild Crimson Crest Lance (Thunder) III", "9": "Guild Crimson Crest Lance (Thunder) IV", "10": "Guild Crimson Crest Lance (Thunder) IV", "11": "Guild Crimson Crest Lance (Thunder) V", "12": "Guild Crimson Crest Lance (Thunder) V", "13": "Guild Crimson Crest Lance (Thunder) VI", "14": "Guild Crimson Crest Lance (Thunder) VI", "15": "Guild Crimson Crest Lance (Thunder) I", "16": "Guild Crimson Crest Lance (Thunder) I", "17": "Guild Crimson Crest Lance (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Lance (Dragon) I** (`101082916`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Lance (Dragon) VI | Guild Crimson Crest Lance (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Lance (Dragon) I", "2": "Guild Crimson Crest Lance (Dragon) I", "3": "Guild Crimson Crest Lance (Dragon) I", "4": "Guild Crimson Crest Lance (Dragon) I", "5": "Guild Crimson Crest Lance (Dragon) II", "6": "Guild Crimson Crest Lance (Dragon) II", "7": "Guild Crimson Crest Lance (Dragon) III", "8": "Guild Crimson Crest Lance (Dragon) III", "9": "Guild Crimson Crest Lance (Dragon) IV", "10": "Guild Crimson Crest Lance (Dragon) IV", "11": "Guild Crimson Crest Lance (Dragon) V", "12": "Guild Crimson Crest Lance (Dragon) V", "13": "Guild Crimson Crest Lance (Dragon) VI", "14": "Guild Crimson Crest Lance (Dragon) VI"} | {"1": "Guild Crimson Crest Lance (Dragon) I", "2": "Guild Crimson Crest Lance (Dragon) I", "3": "Guild Crimson Crest Lance (Dragon) I", "4": "Guild Crimson Crest Lance (Dragon) I", "5": "Guild Crimson Crest Lance (Dragon) II", "6": "Guild Crimson Crest Lance (Dragon) II", "7": "Guild Crimson Crest Lance (Dragon) III", "8": "Guild Crimson Crest Lance (Dragon) III", "9": "Guild Crimson Crest Lance (Dragon) IV", "10": "Guild Crimson Crest Lance (Dragon) IV", "11": "Guild Crimson Crest Lance (Dragon) V", "12": "Guild Crimson Crest Lance (Dragon) V", "13": "Guild Crimson Crest Lance (Dragon) VI", "14": "Guild Crimson Crest Lance (Dragon) VI", "15": "Guild Crimson Crest Lance (Dragon) I", "16": "Guild Crimson Crest Lance (Dragon) I", "17": "Guild Crimson Crest Lance (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Carapace Lance I** (`102000416`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Carapace Lance I", "3": "Carapace Lance I", "4": "Carapace Lance I", "5": "Carapace Lance II", "6": "Carapace Lance II", "7": "Barroth Stinger III", "8": "Barroth Stinger III", "9": "Barroth Stinger IV", "10": "Barroth Stinger IV", "11": "Barroth Stinger V", "12": "Barroth Stinger V", "13": "Barroth Stinger VI", "14": "Barroth Stinger VI"} | {"2": "Carapace Lance I", "3": "Carapace Lance I", "4": "Carapace Lance I", "5": "Carapace Lance II", "6": "Carapace Lance II", "7": "Barroth Stinger III", "8": "Barroth Stinger III", "9": "Barroth Stinger IV", "10": "Barroth Stinger IV", "11": "Barroth Stinger V", "12": "Barroth Stinger V", "13": "Barroth Stinger VI", "14": "Barroth Stinger VI", "15": "Carapace Lance I", "16": "Carapace Lance I", "17": "Barroth Stinger VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Aqua Horn I** (`102000516`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Aqua Horn I", "3": "Aqua Horn I", "4": "Aqua Horn I", "5": "Aqua Horn II", "6": "Aqua Horn II", "7": "Water Spike III", "8": "Water Spike III", "9": "Water Spike IV", "10": "Water Spike IV", "11": "Water Spike V", "12": "Water Spike V", "13": "Water Spike VI", "14": "Water Spike VI"} | {"2": "Aqua Horn I", "3": "Aqua Horn I", "4": "Aqua Horn I", "5": "Aqua Horn II", "6": "Aqua Horn II", "7": "Water Spike III", "8": "Water Spike III", "9": "Water Spike IV", "10": "Water Spike IV", "11": "Water Spike V", "12": "Water Spike V", "13": "Water Spike VI", "14": "Water Spike VI", "15": "Aqua Horn I", "16": "Aqua Horn I", "17": "Water Spike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Thunder Lance I** (`104000616`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Thunder Lance II", "6": "Thunder Lance II", "7": "Lightning Spire III", "8": "Lightning Spire III", "9": "Lightning Spire IV", "10": "Lightning Spire IV", "11": "Lightning Spire V", "12": "Lightning Spire V", "13": "Lightning Spire VI", "14": "Lightning Spire VI"} | {"5": "Thunder Lance II", "6": "Thunder Lance II", "7": "Lightning Spire III", "8": "Lightning Spire III", "9": "Lightning Spire IV", "10": "Lightning Spire IV", "11": "Lightning Spire V", "12": "Lightning Spire V", "13": "Lightning Spire VI", "14": "Lightning Spire VI", "15": "Thunder Lance I", "16": "Thunder Lance I", "17": "Lightning Spire VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Thunder Lance II** (`104010616`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Lightning Spire III", "8": "Radiant Lightning Spire III", "9": "Radiant Lightning Spire III", "10": "Radiant Lightning Spire IV", "11": "Radiant Lightning Spire IV", "12": "Radiant Lightning Spire V", "13": "Radiant Lightning Spire V", "14": "Radiant Lightning Spire VI"} | {"7": "Radiant Lightning Spire III", "8": "Radiant Lightning Spire III", "9": "Radiant Lightning Spire III", "10": "Radiant Lightning Spire IV", "11": "Radiant Lightning Spire IV", "12": "Radiant Lightning Spire V", "13": "Radiant Lightning Spire V", "14": "Radiant Lightning Spire VI", "15": "Radiant Thunder Lance II", "16": "Radiant Thunder Lance II", "17": "Radiant Lightning Spire VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Kulu Lance II** (`105010216`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Kulu Lance II", "6": "Radiant Kulu Lance II", "7": "Radiant Kulu Hasta III", "8": "Radiant Kulu Hasta III", "9": "Radiant Kulu Hasta IV", "10": "Radiant Kulu Hasta IV", "11": "Radiant Kulu Hasta V", "12": "Radiant Kulu Hasta V", "13": "Radiant Kulu Hasta VI", "14": "Radiant Kulu Hasta VI"} | {"5": "Radiant Kulu Lance II", "6": "Radiant Kulu Lance II", "7": "Radiant Kulu Hasta III", "8": "Radiant Kulu Hasta III", "9": "Radiant Kulu Hasta IV", "10": "Radiant Kulu Hasta IV", "11": "Radiant Kulu Hasta V", "12": "Radiant Kulu Hasta V", "13": "Radiant Kulu Hasta VI", "14": "Radiant Kulu Hasta VI", "15": "Radiant Kulu Lance II", "16": "Radiant Kulu Lance II", "17": "Radiant Kulu Hasta VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Carapace Lance II** (`106010416`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Carapace Lance II", "6": "Radiant Carapace Lance II", "7": "Radiant Carapace Lance II", "8": "Radiant Barroth Stinger III", "9": "Radiant Barroth Stinger III", "10": "Radiant Barroth Stinger IV", "11": "Radiant Barroth Stinger IV", "12": "Radiant Barroth Stinger V", "13": "Radiant Barroth Stinger V", "14": "Radiant Barroth Stinger VI"} | {"5": "Radiant Carapace Lance II", "6": "Radiant Carapace Lance II", "7": "Radiant Carapace Lance II", "8": "Radiant Barroth Stinger III", "9": "Radiant Barroth Stinger III", "10": "Radiant Barroth Stinger IV", "11": "Radiant Barroth Stinger IV", "12": "Radiant Barroth Stinger V", "13": "Radiant Barroth Stinger V", "14": "Radiant Barroth Stinger VI", "15": "Radiant Carapace Lance II", "16": "Radiant Carapace Lance II", "17": "Radiant Barroth Stinger VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Aqua Horn II** (`106010516`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Aqua Horn II", "7": "Radiant Aqua Horn II", "8": "Radiant Water Spike III", "9": "Radiant Water Spike III", "10": "Radiant Water Spike IV", "11": "Radiant Water Spike IV", "12": "Radiant Water Spike V", "13": "Radiant Water Spike V", "14": "Radiant Water Spike VI"} | {"6": "Radiant Aqua Horn II", "7": "Radiant Aqua Horn II", "8": "Radiant Water Spike III", "9": "Radiant Water Spike III", "10": "Radiant Water Spike IV", "11": "Radiant Water Spike IV", "12": "Radiant Water Spike V", "13": "Radiant Water Spike V", "14": "Radiant Water Spike VI", "15": "Radiant Aqua Horn II", "16": "Radiant Aqua Horn II", "17": "Radiant Water Spike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Flame Lance II** (`108001516`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Flame Lance II", "7": "Flame Lance II", "8": "Red Tail III", "9": "Red Tail III", "10": "Red Tail IV", "11": "Red Tail IV", "12": "Red Tail V", "13": "Red Tail V", "14": "Red Tail VI"} | {"6": "Flame Lance II", "7": "Flame Lance II", "8": "Red Tail III", "9": "Red Tail III", "10": "Red Tail IV", "11": "Red Tail IV", "12": "Red Tail V", "13": "Red Tail V", "14": "Red Tail VI", "15": "Flame Lance II", "16": "Flame Lance II", "17": "Red Tail VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Glacial Lance III** (`110001316`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Glacial Lance III", "9": "Glacial Lance III", "10": "Legiana Halberd IV", "11": "Legiana Halberd IV", "12": "Legiana Halberd V", "13": "Legiana Halberd V", "14": "Legiana Halberd VI"} | {"8": "Glacial Lance III", "9": "Glacial Lance III", "10": "Legiana Halberd IV", "11": "Legiana Halberd IV", "12": "Legiana Halberd V", "13": "Legiana Halberd V", "14": "Legiana Halberd VI", "15": "Glacial Lance III", "16": "Glacial Lance III", "17": "Legiana Halberd VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Glacial Lance III** (`110011316`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Legiana Halberd V", "12": "Radiant Legiana Halberd V", "13": "Radiant Legiana Halberd V", "14": "Radiant Legiana Halberd VI"} | {"11": "Radiant Legiana Halberd V", "12": "Radiant Legiana Halberd V", "13": "Radiant Legiana Halberd V", "14": "Radiant Legiana Halberd VI", "15": "Radiant Glacial Lance III", "16": "Radiant Glacial Lance III", "17": "Radiant Legiana Halberd VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Garon Dhara III** (`111001416`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Garon Dhara III", "8": "Garon Dhara III", "9": "Garon Dhara III", "10": "Garon Dhara IV", "11": "Garon Dhara IV", "12": "Garon Dhara V", "13": "Garon Dhara V", "14": "Garon Dhara VI"} | {"7": "Garon Dhara III", "8": "Garon Dhara III", "9": "Garon Dhara III", "10": "Garon Dhara IV", "11": "Garon Dhara IV", "12": "Garon Dhara V", "13": "Garon Dhara V", "14": "Garon Dhara VI", "15": "Garon Dhara III", "16": "Garon Dhara III", "17": "Garon Dhara VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Garon Lance III** (`111011416`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Garon Dhara IV", "11": "Radiant Garon Dhara IV", "12": "Radiant Garon Dhara V", "13": "Radiant Garon Dhara V", "14": "Radiant Garon Dhara VI"} | {"10": "Radiant Garon Dhara IV", "11": "Radiant Garon Dhara IV", "12": "Radiant Garon Dhara V", "13": "Radiant Garon Dhara V", "14": "Radiant Garon Dhara VI", "15": "Radiant Garon Lance III", "16": "Radiant Garon Lance III", "17": "Radiant Garon Dhara VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Flame Lance III** (`112011516`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Red Tail V", "12": "Radiant Red Tail V", "13": "Radiant Red Tail V", "14": "Radiant Red Tail VI"} | {"11": "Radiant Red Tail V", "12": "Radiant Red Tail V", "13": "Radiant Red Tail V", "14": "Radiant Red Tail VI", "15": "Radiant Flame Lance III", "16": "Radiant Flame Lance III", "17": "Radiant Red Tail VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blooming Lance I** (`101000316`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Blooming Lance I", "2": "Blooming Lance I", "3": "Blooming Lance I", "4": "Blooming Lance I", "5": "Blooming Lance II", "6": "Blooming Lance II", "7": "Datura Pike III", "8": "Datura Pike III", "9": "Datura Pike IV", "10": "Datura Pike IV", "11": "Datura Pike V", "12": "Datura Pike V", "13": "Datura Pike VI", "14": "Datura Pike VI"} | {"1": "Blooming Lance I", "2": "Blooming Lance I", "3": "Blooming Lance I", "4": "Blooming Lance I", "5": "Blooming Lance II", "6": "Blooming Lance II", "7": "Datura Pike III", "8": "Datura Pike III", "9": "Datura Pike IV", "10": "Datura Pike IV", "11": "Datura Pike V", "12": "Datura Pike V", "13": "Datura Pike VI", "14": "Datura Pike VI", "15": "Blooming Lance I", "16": "Blooming Lance I", "17": "Datura Pike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blooming Lance I** (`103010316`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Radiant Blooming Lance I", "5": "Radiant Blooming Lance II", "6": "Radiant Blooming Lance II", "7": "Radiant Datura Pike III", "8": "Radiant Datura Pike III", "9": "Radiant Datura Pike IV", "10": "Radiant Datura Pike IV", "11": "Radiant Datura Pike V", "12": "Radiant Datura Pike V", "13": "Radiant Datura Pike VI", "14": "Radiant Datura Pike VI"} | {"4": "Radiant Blooming Lance I", "5": "Radiant Blooming Lance II", "6": "Radiant Blooming Lance II", "7": "Radiant Datura Pike III", "8": "Radiant Datura Pike III", "9": "Radiant Datura Pike IV", "10": "Radiant Datura Pike IV", "11": "Radiant Datura Pike V", "12": "Radiant Datura Pike V", "13": "Radiant Datura Pike VI", "14": "Radiant Datura Pike VI", "15": "Radiant Blooming Lance I", "16": "Radiant Blooming Lance I", "17": "Radiant Datura Pike VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Gleaming Curtana** (`101090716`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Gleaming Curtana (Water)** (`101090816`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Gleaming Curtana (Fire)** (`101090916`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Gleaming Curtana (Ice)** (`101091016`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Gleaming Curtana (Thunder)** (`101091116`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Gleaming Curtana (Dragon)** (`101091216`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |

**Crimson Crest Lance - Whitestorm** (`101090116`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Lance - Azurestorm** (`101090216`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Lance - Blazestorm** (`101090316`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Lance - Frigidstorm** (`101090416`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Lance - Thunderstorm** (`101090516`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Lance - Scarletstorm** (`101090616`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Lance Mastery", "description": "While this weapon is equipped, stamina consumption in hunt decreases by an additional 5%, and damage dealt to radiant monsters increases by an additional 8%; squad members' Ultimate charge rate increases by 6% while affected by an Ultimate. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} | {"name": "Lance Mastery", "description": "When equipped with this weapon, reduces stamina consumption in combat by an additional 5%, and increases the damage dealt to Radiant monsters by an additional 8%. While affected by the Ultimate, increases squadmates' Ultimate Charge Rate by 6%.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Lan_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

### Long Sword

**First Dance I** (`101000211`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "First Dance I", "2": "First Dance I", "3": "First Dance I", "4": "First Dance I", "5": "First Dance II", "6": "First Dance II", "7": "Last Dance III", "8": "Last Dance III", "9": "Last Dance IV", "10": "Last Dance IV", "11": "Last Dance V", "12": "Last Dance V", "13": "Last Dance VI", "14": "Last Dance VI"} | {"1": "First Dance I", "2": "First Dance I", "3": "First Dance I", "4": "First Dance I", "5": "First Dance II", "6": "First Dance II", "7": "Last Dance III", "8": "Last Dance III", "9": "Last Dance IV", "10": "Last Dance IV", "11": "Last Dance V", "12": "Last Dance V", "13": "Last Dance VI", "14": "Last Dance VI", "15": "First Dance I", "16": "First Dance I", "17": "Last Dance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Iron Katana I** (`101080611`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"1": "Iron Katana I", "2": "Iron Katana I", "3": "Iron Katana I", "4": "Iron Katana I", "5": "Iron Grace II", "6": "Iron Grace II", "7": "Iron Gospel III", "8": "Iron Gospel III", "9": "Iron Gospel IV", "10": "Iron Gospel IV", "11": "Iron Gospel V", "12": "Iron Gospel V", "13": "Iron Gospel VI", "14": "Iron Gospel VI"} | {"1": "Iron Katana I", "2": "Iron Katana I", "3": "Iron Katana I", "4": "Iron Katana I", "5": "Iron Grace II", "6": "Iron Grace II", "7": "Iron Gospel III", "8": "Iron Gospel III", "9": "Iron Gospel IV", "10": "Iron Gospel IV", "11": "Iron Gospel V", "12": "Iron Gospel V", "13": "Iron Gospel VI", "14": "Iron Gospel VI", "15": "Iron Katana I", "16": "Iron Katana I", "17": "Iron Gospel VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dark Shotel I** (`101080911`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dark Shotel I", "5": "Dark Shotel I", "6": "Dark Shotel II", "7": "Dark Shotel II", "8": "Dark Scimitar III", "9": "Dark Scimitar III", "10": "Dark Scimitar IV", "11": "Dark Scimitar IV", "12": "Dark Scimitar V", "13": "Dark Scimitar V", "14": "Dark Scimitar VI"} | {"4": "Dark Shotel I", "5": "Dark Shotel I", "6": "Dark Shotel II", "7": "Dark Shotel II", "8": "Dark Scimitar III", "9": "Dark Scimitar III", "10": "Dark Scimitar IV", "11": "Dark Scimitar IV", "12": "Dark Scimitar V", "13": "Dark Scimitar V", "14": "Dark Scimitar VI", "15": "Dark Shotel I", "16": "Dark Shotel I", "17": "Dark Scimitar VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword I** (`101082011`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword VI | Guild Crimson Crest Long Sword I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword I", "2": "Guild Crimson Crest Long Sword I", "3": "Guild Crimson Crest Long Sword I", "4": "Guild Crimson Crest Long Sword I", "5": "Guild Crimson Crest Long Sword II", "6": "Guild Crimson Crest Long Sword II", "7": "Guild Crimson Crest Long Sword III", "8": "Guild Crimson Crest Long Sword III", "9": "Guild Crimson Crest Long Sword IV", "10": "Guild Crimson Crest Long Sword IV", "11": "Guild Crimson Crest Long Sword V", "12": "Guild Crimson Crest Long Sword V", "13": "Guild Crimson Crest Long Sword VI", "14": "Guild Crimson Crest Long Sword VI"} | {"1": "Guild Crimson Crest Long Sword I", "2": "Guild Crimson Crest Long Sword I", "3": "Guild Crimson Crest Long Sword I", "4": "Guild Crimson Crest Long Sword I", "5": "Guild Crimson Crest Long Sword II", "6": "Guild Crimson Crest Long Sword II", "7": "Guild Crimson Crest Long Sword III", "8": "Guild Crimson Crest Long Sword III", "9": "Guild Crimson Crest Long Sword IV", "10": "Guild Crimson Crest Long Sword IV", "11": "Guild Crimson Crest Long Sword V", "12": "Guild Crimson Crest Long Sword V", "13": "Guild Crimson Crest Long Sword VI", "14": "Guild Crimson Crest Long Sword VI", "15": "Guild Crimson Crest Long Sword I", "16": "Guild Crimson Crest Long Sword I", "17": "Guild Crimson Crest Long Sword I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Bone Shotel I** (`101082111`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Bone Shotel I", "4": "Bone Shotel I", "5": "Bone Shotel I", "6": "Hard Bone Shotel II", "7": "Hard Bone Shotel II", "8": "Bone Reaper III", "9": "Bone Reaper III", "10": "Bone Reaper IV", "11": "Bone Reaper IV", "12": "Bone Reaper V", "13": "Bone Reaper V", "14": "Bone Reaper VI"} | {"3": "Bone Shotel I", "4": "Bone Shotel I", "5": "Bone Shotel I", "6": "Hard Bone Shotel II", "7": "Hard Bone Shotel II", "8": "Bone Reaper III", "9": "Bone Reaper III", "10": "Bone Reaper IV", "11": "Bone Reaper IV", "12": "Bone Reaper V", "13": "Bone Reaper V", "14": "Bone Reaper VI", "15": "Bone Shotel I", "16": "Bone Shotel I", "17": "Bone Reaper VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blacksteel Long Sword II** (`101082211`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Blacksteel Long Sword II", "7": "Blacksteel Long Sword II", "8": "Blacksteel Long Sword III", "9": "Blacksteel Long Sword III", "10": "Blacksteel Long Sword IV", "11": "Blacksteel Long Sword IV", "12": "Blacksteel Long Sword V", "13": "Blacksteel Long Sword V", "14": "Blacksteel Long Sword VI"} | {"6": "Blacksteel Long Sword II", "7": "Blacksteel Long Sword II", "8": "Blacksteel Long Sword III", "9": "Blacksteel Long Sword III", "10": "Blacksteel Long Sword IV", "11": "Blacksteel Long Sword IV", "12": "Blacksteel Long Sword V", "13": "Blacksteel Long Sword V", "14": "Blacksteel Long Sword VI", "15": "Blacksteel Long Sword II", "16": "Blacksteel Long Sword II", "17": "Blacksteel Long Sword VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dragonbone Stabber I** (`101082311`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"4": "Dragonbone Stabber I", "5": "Dragonbone Stabber I", "6": "Dragonbone Stabber II", "7": "Dragonbone Stabber II", "8": "Dragonbone Stabber III", "9": "Dragonbone Stabber III", "10": "Dragonbone Stabber IV", "11": "Dragonbone Stabber IV", "12": "Dragonbone Stabber V", "13": "Dragonbone Stabber V", "14": "Dragonbone Stabber VI"} | {"4": "Dragonbone Stabber I", "5": "Dragonbone Stabber I", "6": "Dragonbone Stabber II", "7": "Dragonbone Stabber II", "8": "Dragonbone Stabber III", "9": "Dragonbone Stabber III", "10": "Dragonbone Stabber IV", "11": "Dragonbone Stabber IV", "12": "Dragonbone Stabber V", "13": "Dragonbone Stabber V", "14": "Dragonbone Stabber VI", "15": "Dragonbone Stabber I", "16": "Dragonbone Stabber I", "17": "Dragonbone Stabber VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword (Water) I** (`101082511`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword (Water) VI | Guild Crimson Crest Long Sword (Water) I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword (Water) I", "2": "Guild Crimson Crest Long Sword (Water) I", "3": "Guild Crimson Crest Long Sword (Water) I", "4": "Guild Crimson Crest Long Sword (Water) I", "5": "Guild Crimson Crest Long Sword (Water) II", "6": "Guild Crimson Crest Long Sword (Water) II", "7": "Guild Crimson Crest Long Sword (Water) III", "8": "Guild Crimson Crest Long Sword (Water) III", "9": "Guild Crimson Crest Long Sword (Water) IV", "10": "Guild Crimson Crest Long Sword (Water) IV", "11": "Guild Crimson Crest Long Sword (Water) V", "12": "Guild Crimson Crest Long Sword (Water) V", "13": "Guild Crimson Crest Long Sword (Water) VI", "14": "Guild Crimson Crest Long Sword (Water) VI"} | {"1": "Guild Crimson Crest Long Sword (Water) I", "2": "Guild Crimson Crest Long Sword (Water) I", "3": "Guild Crimson Crest Long Sword (Water) I", "4": "Guild Crimson Crest Long Sword (Water) I", "5": "Guild Crimson Crest Long Sword (Water) II", "6": "Guild Crimson Crest Long Sword (Water) II", "7": "Guild Crimson Crest Long Sword (Water) III", "8": "Guild Crimson Crest Long Sword (Water) III", "9": "Guild Crimson Crest Long Sword (Water) IV", "10": "Guild Crimson Crest Long Sword (Water) IV", "11": "Guild Crimson Crest Long Sword (Water) V", "12": "Guild Crimson Crest Long Sword (Water) V", "13": "Guild Crimson Crest Long Sword (Water) VI", "14": "Guild Crimson Crest Long Sword (Water) VI", "15": "Guild Crimson Crest Long Sword (Water) I", "16": "Guild Crimson Crest Long Sword (Water) I", "17": "Guild Crimson Crest Long Sword (Water) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword (Fire) I** (`101082611`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword (Fire) VI | Guild Crimson Crest Long Sword (Fire) I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword (Fire) I", "2": "Guild Crimson Crest Long Sword (Fire) I", "3": "Guild Crimson Crest Long Sword (Fire) I", "4": "Guild Crimson Crest Long Sword (Fire) I", "5": "Guild Crimson Crest Long Sword (Fire) II", "6": "Guild Crimson Crest Long Sword (Fire) II", "7": "Guild Crimson Crest Long Sword (Fire) III", "8": "Guild Crimson Crest Long Sword (Fire) III", "9": "Guild Crimson Crest Long Sword (Fire) IV", "10": "Guild Crimson Crest Long Sword (Fire) IV", "11": "Guild Crimson Crest Long Sword (Fire) V", "12": "Guild Crimson Crest Long Sword (Fire) V", "13": "Guild Crimson Crest Long Sword (Fire) VI", "14": "Guild Crimson Crest Long Sword (Fire) VI"} | {"1": "Guild Crimson Crest Long Sword (Fire) I", "2": "Guild Crimson Crest Long Sword (Fire) I", "3": "Guild Crimson Crest Long Sword (Fire) I", "4": "Guild Crimson Crest Long Sword (Fire) I", "5": "Guild Crimson Crest Long Sword (Fire) II", "6": "Guild Crimson Crest Long Sword (Fire) II", "7": "Guild Crimson Crest Long Sword (Fire) III", "8": "Guild Crimson Crest Long Sword (Fire) III", "9": "Guild Crimson Crest Long Sword (Fire) IV", "10": "Guild Crimson Crest Long Sword (Fire) IV", "11": "Guild Crimson Crest Long Sword (Fire) V", "12": "Guild Crimson Crest Long Sword (Fire) V", "13": "Guild Crimson Crest Long Sword (Fire) VI", "14": "Guild Crimson Crest Long Sword (Fire) VI", "15": "Guild Crimson Crest Long Sword (Fire) I", "16": "Guild Crimson Crest Long Sword (Fire) I", "17": "Guild Crimson Crest Long Sword (Fire) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword (Ice) I** (`101082711`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword (Ice) VI | Guild Crimson Crest Long Sword (Ice) I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword (Ice) I", "2": "Guild Crimson Crest Long Sword (Ice) I", "3": "Guild Crimson Crest Long Sword (Ice) I", "4": "Guild Crimson Crest Long Sword (Ice) I", "5": "Guild Crimson Crest Long Sword (Ice) II", "6": "Guild Crimson Crest Long Sword (Ice) II", "7": "Guild Crimson Crest Long Sword (Ice) III", "8": "Guild Crimson Crest Long Sword (Ice) III", "9": "Guild Crimson Crest Long Sword (Ice) IV", "10": "Guild Crimson Crest Long Sword (Ice) IV", "11": "Guild Crimson Crest Long Sword (Ice) V", "12": "Guild Crimson Crest Long Sword (Ice) V", "13": "Guild Crimson Crest Long Sword (Ice) VI", "14": "Guild Crimson Crest Long Sword (Ice) VI"} | {"1": "Guild Crimson Crest Long Sword (Ice) I", "2": "Guild Crimson Crest Long Sword (Ice) I", "3": "Guild Crimson Crest Long Sword (Ice) I", "4": "Guild Crimson Crest Long Sword (Ice) I", "5": "Guild Crimson Crest Long Sword (Ice) II", "6": "Guild Crimson Crest Long Sword (Ice) II", "7": "Guild Crimson Crest Long Sword (Ice) III", "8": "Guild Crimson Crest Long Sword (Ice) III", "9": "Guild Crimson Crest Long Sword (Ice) IV", "10": "Guild Crimson Crest Long Sword (Ice) IV", "11": "Guild Crimson Crest Long Sword (Ice) V", "12": "Guild Crimson Crest Long Sword (Ice) V", "13": "Guild Crimson Crest Long Sword (Ice) VI", "14": "Guild Crimson Crest Long Sword (Ice) VI", "15": "Guild Crimson Crest Long Sword (Ice) I", "16": "Guild Crimson Crest Long Sword (Ice) I", "17": "Guild Crimson Crest Long Sword (Ice) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword (Thunder) I** (`101082811`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword (Thunder) VI | Guild Crimson Crest Long Sword (Thunder) I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword (Thunder) I", "2": "Guild Crimson Crest Long Sword (Thunder) I", "3": "Guild Crimson Crest Long Sword (Thunder) I", "4": "Guild Crimson Crest Long Sword (Thunder) I", "5": "Guild Crimson Crest Long Sword (Thunder) II", "6": "Guild Crimson Crest Long Sword (Thunder) II", "7": "Guild Crimson Crest Long Sword (Thunder) III", "8": "Guild Crimson Crest Long Sword (Thunder) III", "9": "Guild Crimson Crest Long Sword (Thunder) IV", "10": "Guild Crimson Crest Long Sword (Thunder) IV", "11": "Guild Crimson Crest Long Sword (Thunder) V", "12": "Guild Crimson Crest Long Sword (Thunder) V", "13": "Guild Crimson Crest Long Sword (Thunder) VI", "14": "Guild Crimson Crest Long Sword (Thunder) VI"} | {"1": "Guild Crimson Crest Long Sword (Thunder) I", "2": "Guild Crimson Crest Long Sword (Thunder) I", "3": "Guild Crimson Crest Long Sword (Thunder) I", "4": "Guild Crimson Crest Long Sword (Thunder) I", "5": "Guild Crimson Crest Long Sword (Thunder) II", "6": "Guild Crimson Crest Long Sword (Thunder) II", "7": "Guild Crimson Crest Long Sword (Thunder) III", "8": "Guild Crimson Crest Long Sword (Thunder) III", "9": "Guild Crimson Crest Long Sword (Thunder) IV", "10": "Guild Crimson Crest Long Sword (Thunder) IV", "11": "Guild Crimson Crest Long Sword (Thunder) V", "12": "Guild Crimson Crest Long Sword (Thunder) V", "13": "Guild Crimson Crest Long Sword (Thunder) VI", "14": "Guild Crimson Crest Long Sword (Thunder) VI", "15": "Guild Crimson Crest Long Sword (Thunder) I", "16": "Guild Crimson Crest Long Sword (Thunder) I", "17": "Guild Crimson Crest Long Sword (Thunder) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Guild Crimson Crest Long Sword (Dragon) I** (`101082911`)

| Field | Old | New |
|---|---|---|
| max_name | Guild Crimson Crest Long Sword (Dragon) VI | Guild Crimson Crest Long Sword (Dragon) I |
| rarity_names | {"1": "Guild Crimson Crest Long Sword (Dragon) I", "2": "Guild Crimson Crest Long Sword (Dragon) I", "3": "Guild Crimson Crest Long Sword (Dragon) I", "4": "Guild Crimson Crest Long Sword (Dragon) I", "5": "Guild Crimson Crest Long Sword (Dragon) II", "6": "Guild Crimson Crest Long Sword (Dragon) II", "7": "Guild Crimson Crest Long Sword (Dragon) III", "8": "Guild Crimson Crest Long Sword (Dragon) III", "9": "Guild Crimson Crest Long Sword (Dragon) IV", "10": "Guild Crimson Crest Long Sword (Dragon) IV", "11": "Guild Crimson Crest Long Sword (Dragon) V", "12": "Guild Crimson Crest Long Sword (Dragon) V", "13": "Guild Crimson Crest Long Sword (Dragon) VI", "14": "Guild Crimson Crest Long Sword (Dragon) VI"} | {"1": "Guild Crimson Crest Long Sword (Dragon) I", "2": "Guild Crimson Crest Long Sword (Dragon) I", "3": "Guild Crimson Crest Long Sword (Dragon) I", "4": "Guild Crimson Crest Long Sword (Dragon) I", "5": "Guild Crimson Crest Long Sword (Dragon) II", "6": "Guild Crimson Crest Long Sword (Dragon) II", "7": "Guild Crimson Crest Long Sword (Dragon) III", "8": "Guild Crimson Crest Long Sword (Dragon) III", "9": "Guild Crimson Crest Long Sword (Dragon) IV", "10": "Guild Crimson Crest Long Sword (Dragon) IV", "11": "Guild Crimson Crest Long Sword (Dragon) V", "12": "Guild Crimson Crest Long Sword (Dragon) V", "13": "Guild Crimson Crest Long Sword (Dragon) VI", "14": "Guild Crimson Crest Long Sword (Dragon) VI", "15": "Guild Crimson Crest Long Sword (Dragon) I", "16": "Guild Crimson Crest Long Sword (Dragon) I", "17": "Guild Crimson Crest Long Sword (Dragon) I"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Jyura Shotel I** (`102000511`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"2": "Jyura Shotel I", "3": "Jyura Shotel I", "4": "Jyura Shotel I", "5": "Jyura Shotel II", "6": "Jyura Shotel II", "7": "Dipterus III", "8": "Dipterus III", "9": "Dipterus IV", "10": "Dipterus IV", "11": "Dipterus V", "12": "Dipterus V", "13": "Dipterus VI", "14": "Dipterus VI"} | {"2": "Jyura Shotel I", "3": "Jyura Shotel I", "4": "Jyura Shotel I", "5": "Jyura Shotel II", "6": "Jyura Shotel II", "7": "Dipterus III", "8": "Dipterus III", "9": "Dipterus IV", "10": "Dipterus IV", "11": "Dipterus V", "12": "Dipterus V", "13": "Dipterus VI", "14": "Dipterus VI", "15": "Jyura Shotel I", "16": "Jyura Shotel I", "17": "Dipterus VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Blazing Shotel I** (`103000711`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Blazing Shotel I", "4": "Blazing Shotel I", "5": "Blazing Shotel I", "6": "Blazing Shotel II", "7": "Blazing Shotel II", "8": "Anja Scimitar III", "9": "Anja Scimitar III", "10": "Anja Scimitar IV", "11": "Anja Scimitar IV", "12": "Anja Scimitar V", "13": "Anja Scimitar V", "14": "Anja Scimitar VI"} | {"3": "Blazing Shotel I", "4": "Blazing Shotel I", "5": "Blazing Shotel I", "6": "Blazing Shotel II", "7": "Blazing Shotel II", "8": "Anja Scimitar III", "9": "Anja Scimitar III", "10": "Anja Scimitar IV", "11": "Anja Scimitar IV", "12": "Anja Scimitar V", "13": "Anja Scimitar V", "14": "Anja Scimitar VI", "15": "Blazing Shotel I", "16": "Blazing Shotel I", "17": "Anja Scimitar VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Pulsar Shotel I** (`104000611`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Pulsar Shotel II", "6": "Pulsar Shotel II", "7": "Kadachi Fang III", "8": "Kadachi Fang III", "9": "Kadachi Fang IV", "10": "Kadachi Fang IV", "11": "Kadachi Fang V", "12": "Kadachi Fang V", "13": "Kadachi Fang VI", "14": "Kadachi Fang VI"} | {"5": "Pulsar Shotel II", "6": "Pulsar Shotel II", "7": "Kadachi Fang III", "8": "Kadachi Fang III", "9": "Kadachi Fang IV", "10": "Kadachi Fang IV", "11": "Kadachi Fang V", "12": "Kadachi Fang V", "13": "Kadachi Fang VI", "14": "Kadachi Fang VI", "15": "Pulsar Shotel I", "16": "Pulsar Shotel I", "17": "Kadachi Fang VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Pulsar Shotel II** (`104010611`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"7": "Radiant Kadachi Fang III", "8": "Radiant Kadachi Fang III", "9": "Radiant Kadachi Fang III", "10": "Radiant Kadachi Fang IV", "11": "Radiant Kadachi Fang IV", "12": "Radiant Kadachi Fang V", "13": "Radiant Kadachi Fang V", "14": "Radiant Kadachi Fang VI"} | {"7": "Radiant Kadachi Fang III", "8": "Radiant Kadachi Fang III", "9": "Radiant Kadachi Fang III", "10": "Radiant Kadachi Fang IV", "11": "Radiant Kadachi Fang IV", "12": "Radiant Kadachi Fang V", "13": "Radiant Kadachi Fang V", "14": "Radiant Kadachi Fang VI", "15": "Radiant Pulsar Shotel II", "16": "Radiant Pulsar Shotel II", "17": "Radiant Kadachi Fang VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Blazing Shotel I** (`104010711`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant Blazing Shotel II", "6": "Radiant Blazing Shotel II", "7": "Radiant Blazing Shotel II", "8": "Radiant Anja Scimitar III", "9": "Radiant Anja Scimitar III", "10": "Radiant Anja Scimitar IV", "11": "Radiant Anja Scimitar IV", "12": "Radiant Anja Scimitar V", "13": "Radiant Anja Scimitar V", "14": "Radiant Anja Scimitar VI"} | {"5": "Radiant Blazing Shotel II", "6": "Radiant Blazing Shotel II", "7": "Radiant Blazing Shotel II", "8": "Radiant Anja Scimitar III", "9": "Radiant Anja Scimitar III", "10": "Radiant Anja Scimitar IV", "11": "Radiant Anja Scimitar IV", "12": "Radiant Anja Scimitar V", "13": "Radiant Anja Scimitar V", "14": "Radiant Anja Scimitar VI", "15": "Radiant Blazing Shotel I", "16": "Radiant Blazing Shotel I", "17": "Radiant Anja Scimitar VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant First Dance II** (`105010211`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"5": "Radiant First Dance II", "6": "Radiant First Dance II", "7": "Radiant Last Dance III", "8": "Radiant Last Dance III", "9": "Radiant Last Dance IV", "10": "Radiant Last Dance IV", "11": "Radiant Last Dance V", "12": "Radiant Last Dance V", "13": "Radiant Last Dance VI", "14": "Radiant Last Dance VI"} | {"5": "Radiant First Dance II", "6": "Radiant First Dance II", "7": "Radiant Last Dance III", "8": "Radiant Last Dance III", "9": "Radiant Last Dance IV", "10": "Radiant Last Dance IV", "11": "Radiant Last Dance V", "12": "Radiant Last Dance V", "13": "Radiant Last Dance VI", "14": "Radiant Last Dance VI", "15": "Radiant First Dance II", "16": "Radiant First Dance II", "17": "Radiant Last Dance VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Jyura Shotel II** (`106010511`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Radiant Jyura Shotel II", "7": "Radiant Jyura Shotel II", "8": "Radiant Dipterus III", "9": "Radiant Dipterus III", "10": "Radiant Dipterus IV", "11": "Radiant Dipterus IV", "12": "Radiant Dipterus V", "13": "Radiant Dipterus V", "14": "Radiant Dipterus VI"} | {"6": "Radiant Jyura Shotel II", "7": "Radiant Jyura Shotel II", "8": "Radiant Dipterus III", "9": "Radiant Dipterus III", "10": "Radiant Dipterus IV", "11": "Radiant Dipterus IV", "12": "Radiant Dipterus V", "13": "Radiant Dipterus V", "14": "Radiant Dipterus VI", "15": "Radiant Jyura Shotel II", "16": "Radiant Jyura Shotel II", "17": "Radiant Dipterus VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Wyvern Blade "Fall" II** (`108001511`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Wyvern Blade \"Fall\" II", "7": "Wyvern Blade \"Fall\" II", "8": "Wyvern Blade \"Blood\" III", "9": "Wyvern Blade \"Blood\" III", "10": "Wyvern Blade \"Blood\" IV", "11": "Wyvern Blade \"Blood\" IV", "12": "Wyvern Blade \"Blood\" V", "13": "Wyvern Blade \"Blood\" V", "14": "Wyvern Blade \"Blood\" VI"} | {"6": "Wyvern Blade \"Fall\" II", "7": "Wyvern Blade \"Fall\" II", "8": "Wyvern Blade \"Blood\" III", "9": "Wyvern Blade \"Blood\" III", "10": "Wyvern Blade \"Blood\" IV", "11": "Wyvern Blade \"Blood\" IV", "12": "Wyvern Blade \"Blood\" V", "13": "Wyvern Blade \"Blood\" V", "14": "Wyvern Blade \"Blood\" VI", "15": "Wyvern Blade \"Fall\" II", "16": "Wyvern Blade \"Fall\" II", "17": "Wyvern Blade \"Blood\" VI"} |
| max_rarity | 14 | 17 |
| description | A ruby-red Rathalos long sword that baptizes its prey in a rush of heat and fire.  | A ruby-red Rathalos long sword that baptizes its prey in a rush of heat and fire. |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Flickering Glow III** (`109000911`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Flickering Glow III", "9": "Dazzling Flash IV", "10": "Dazzling Flash IV", "11": "Dazzling Flash V", "12": "Dazzling Flash V", "13": "Dazzling Flash VI", "14": "Dazzling Flash VI"} | {"8": "Flickering Glow III", "9": "Dazzling Flash IV", "10": "Dazzling Flash IV", "11": "Dazzling Flash V", "12": "Dazzling Flash V", "13": "Dazzling Flash VI", "14": "Dazzling Flash VI", "15": "Flickering Glow III", "16": "Flickering Glow III", "17": "Dazzling Flash VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Flickering Glow III** (`109010911`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"10": "Radiant Dazzling Flash IV", "11": "Radiant Dazzling Flash V", "12": "Radiant Dazzling Flash V", "13": "Radiant Dazzling Flash VI", "14": "Radiant Dazzling Flash VI"} | {"10": "Radiant Dazzling Flash IV", "11": "Radiant Dazzling Flash V", "12": "Radiant Dazzling Flash V", "13": "Radiant Dazzling Flash VI", "14": "Radiant Dazzling Flash VI", "15": "Radiant Flickering Glow III", "16": "Radiant Flickering Glow III", "17": "Radiant Dazzling Flash VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Glacial Shotel III** (`110001311`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"8": "Glacial Shotel III", "9": "Glacial Shotel III", "10": "Stealer IV", "11": "Stealer IV", "12": "Stealer V", "13": "Stealer V", "14": "Stealer VI"} | {"8": "Glacial Shotel III", "9": "Glacial Shotel III", "10": "Stealer IV", "11": "Stealer IV", "12": "Stealer V", "13": "Stealer V", "14": "Stealer VI", "15": "Glacial Shotel III", "16": "Glacial Shotel III", "17": "Stealer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Glacial Shotel III** (`110011311`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Stealer V", "12": "Radiant Stealer V", "13": "Radiant Stealer V", "14": "Radiant Stealer VI"} | {"11": "Radiant Stealer V", "12": "Radiant Stealer V", "13": "Radiant Stealer V", "14": "Radiant Stealer VI", "15": "Radiant Glacial Shotel III", "16": "Radiant Glacial Shotel III", "17": "Radiant Stealer VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Wyvern Blade "Fall" III** (`112011511`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"11": "Radiant Wyvern Blade \"Blood\" V", "12": "Radiant Wyvern Blade \"Blood\" V", "13": "Radiant Wyvern Blade \"Blood\" V", "14": "Radiant Wyvern Blade \"Blood\" VI"} | {"11": "Radiant Wyvern Blade \"Blood\" V", "12": "Radiant Wyvern Blade \"Blood\" V", "13": "Radiant Wyvern Blade \"Blood\" V", "14": "Radiant Wyvern Blade \"Blood\" VI", "15": "Radiant Wyvern Blade \"Fall\" III", "16": "Radiant Wyvern Blade \"Fall\" III", "17": "Radiant Wyvern Blade \"Blood\" VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Wyvern Blade "Leaf" I** (`103010811`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"3": "Radiant Wyvern Blade \"Leaf\" I", "4": "Radiant Wyvern Blade \"Leaf\" I", "5": "Radiant Wyvern Blade \"Leaf\" I", "6": "Radiant Wyvern Blade \"Leaf\" II", "7": "Radiant Wyvern Blade \"Leaf\" II", "8": "Radiant Wyvern Blade \"Verde\" III", "9": "Radiant Wyvern Blade \"Verde\" III", "10": "Radiant Wyvern Blade \"Verde\" IV", "11": "Radiant Wyvern Blade \"Verde\" IV", "12": "Radiant Wyvern Blade \"Verde\" V", "13": "Radiant Wyvern Blade \"Verde\" V", "14": "Radiant Wyvern Blade \"Verde\" VI"} | {"3": "Radiant Wyvern Blade \"Leaf\" I", "4": "Radiant Wyvern Blade \"Leaf\" I", "5": "Radiant Wyvern Blade \"Leaf\" I", "6": "Radiant Wyvern Blade \"Leaf\" II", "7": "Radiant Wyvern Blade \"Leaf\" II", "8": "Radiant Wyvern Blade \"Verde\" III", "9": "Radiant Wyvern Blade \"Verde\" III", "10": "Radiant Wyvern Blade \"Verde\" IV", "11": "Radiant Wyvern Blade \"Verde\" IV", "12": "Radiant Wyvern Blade \"Verde\" V", "13": "Radiant Wyvern Blade \"Verde\" V", "14": "Radiant Wyvern Blade \"Verde\" VI", "15": "Radiant Wyvern Blade \"Leaf\" I", "16": "Radiant Wyvern Blade \"Leaf\" I", "17": "Radiant Wyvern Blade \"Verde\" VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Wyvern Blade "Leaf" II** (`107000811`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"6": "Wyvern Blade \"Leaf\" II", "7": "Wyvern Blade \"Leaf\" II", "8": "Wyvern Blade \"Verde\" III", "9": "Wyvern Blade \"Verde\" III", "10": "Wyvern Blade \"Verde\" IV", "11": "Wyvern Blade \"Verde\" IV", "12": "Wyvern Blade \"Verde\" V", "13": "Wyvern Blade \"Verde\" V", "14": "Wyvern Blade \"Verde\" VI"} | {"6": "Wyvern Blade \"Leaf\" II", "7": "Wyvern Blade \"Leaf\" II", "8": "Wyvern Blade \"Verde\" III", "9": "Wyvern Blade \"Verde\" III", "10": "Wyvern Blade \"Verde\" IV", "11": "Wyvern Blade \"Verde\" IV", "12": "Wyvern Blade \"Verde\" V", "13": "Wyvern Blade \"Verde\" V", "14": "Wyvern Blade \"Verde\" VI", "15": "Wyvern Blade \"Leaf\" II", "16": "Wyvern Blade \"Leaf\" II", "17": "Wyvern Blade \"Verde\" VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Wyvern Blade "Holly" III** (`111001911`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"9": "Wyvern Blade \"Holly\" IV", "10": "Wyvern Blade \"Holly\" IV", "11": "Wyvern Blade \"Holly\" IV", "12": "Wyvern Blade \"Holly\" V", "13": "Wyvern Blade \"Holly\" V", "14": "Wyvern Blade \"Holly\" VI"} | {"9": "Wyvern Blade \"Holly\" IV", "10": "Wyvern Blade \"Holly\" IV", "11": "Wyvern Blade \"Holly\" IV", "12": "Wyvern Blade \"Holly\" V", "13": "Wyvern Blade \"Holly\" V", "14": "Wyvern Blade \"Holly\" VI", "15": "Wyvern Blade \"Holly\" III", "16": "Wyvern Blade \"Holly\" III", "17": "Wyvern Blade \"Holly\" VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R12: materials order changed
- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Radiant Wyvern Blade "Holly" IV** (`111011911`)

| Field | Old | New |
|---|---|---|
| rarity_names | {"12": "Radiant Wyvern Blade \"Holly\" V", "13": "Radiant Wyvern Blade \"Holly\" V", "14": "Radiant Wyvern Blade \"Holly\" VI"} | {"12": "Radiant Wyvern Blade \"Holly\" V", "13": "Radiant Wyvern Blade \"Holly\" V", "14": "Radiant Wyvern Blade \"Holly\" VI", "15": "Radiant Wyvern Blade \"Holly\" IV", "16": "Radiant Wyvern Blade \"Holly\" IV", "17": "Radiant Wyvern Blade \"Holly\" VI"} |
| max_rarity | 14 | 17 |

Upgrade path:

- R13: materials order changed
- R14: materials order changed
- R15: step added
- R16: step added
- R17: step added

**Dawnlit Joyeuse** (`101090711`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Dawnlit Joyeuse (Water)** (`101090811`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Dawnlit Joyeuse (Fire)** (`101090911`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Dawnlit Joyeuse (Ice)** (`101091011`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Dawnlit Joyeuse (Thunder)** (`101091111`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Dawnlit Joyeuse (Dragon)** (`101091211`)

| Field | Old | New |
|---|---|---|
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |

**Crimson Crest Long Sword - Whitestorm** (`101090111`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon: forged from Apex Challenge – Ruger Aidal, Mad King season materials | Apex Weapon: forged from Apex Challenge – Ruger Aidal season materials |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Long Sword - Azurestorm** (`101090211`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Long Sword - Blazestorm** (`101090311`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Long Sword - Frigidstorm** (`101090411`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Long Sword - Thunderstorm** (`101090511`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

**Crimson Crest Long Sword - Scarletstorm** (`101090611`)

| Field | Old | New |
|---|---|---|
| source_detail | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal, Mad King season) | Apex Weapon element variant: switch the element of the base version (Apex Challenge – Ruger Aidal season) |
| apex_season | Apex Challenge – Ruger Aidal, Mad King season | Apex Challenge – Ruger Aidal season |
| apex_effect | {"name": "Long Sword Mastery", "description": "While this weapon is equipped, damage dealt to radiant monsters increases by 8%. For each 1 Spirit Gauge level gained, damage dealt to radiant monsters increases by an additional 1.4% for the rest of the hunt, up to 3 stacks. (Season 0 only)", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} | {"name": "Long Sword Mastery", "description": "When equipped with this weapon, increases the damage dealt to Radiant monsters by 8%. For every 1 Spirit Gauge level gained, additionally increases the damage dealt to Radiant monsters by 1.4%. Stacks up to 3 times and lasts until the hunt ends.", "icon": "/images/weapons/AwakeIEntryIcon/AwakeIEntryIcon_Swo_06.png"} |
| status | not_in_game | in_game |
| status_reason | Upcoming – Apex Challenge season opens 2026-12-25 | — |
| is_spoiler | True | False |

## Display order

44 weapon(s) moved position in the export (sort_order updated).

## Next steps

1. Review this report and the generated SQL.
2. Run the SQL in the Supabase SQL editor.
3. Run the script with `--accept` so the next run only reports newer changes.
