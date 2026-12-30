<!-- npm run docs で自動生成。分類と代表テストは scripts/implementation_index.json で編集 -->
# 警察・手配度

[機能別索引](INDEX.md) ｜ 関連仕様 [警察AI](../specs/police_wanted_ai.md)・[得点](../specs/game_rules_and_master_data.md)

| 変更内容 | 最初に読む箇所 | 変更に応じて確認する箇所 | 関連テスト |
| --- | --- | --- | --- |
| 犯罪の加点・手配段階 | [DamageAndCrimeResolver.addCrimeScore](../../src/game-app/game/systems/combat/DamageAndCrimeResolver.ts#L296) | [設定原本](../../assets_src/config/game.json) の `CRIME_SCORE_WEIGHTS` と `WANTED_LEVELS`、段階ごとの行動は [PoliceWantedProfile.getPoliceWantedProfile](../../src/game-app/game/npc/PoliceWantedProfile.ts#L80) | [police_wanted_ai](../../tests/police_wanted_ai.test.ts)、[police_wanted_profile_fsm](../../tests/police_wanted_profile_fsm.test.ts) ／ 自動 [combat_damage_crime_resolver](../../tests/combat_damage_crime_resolver.test.ts) |
| 派遣と増援 | [PoliceDispatchSystem.updatePoliceForPlayer](../../src/game-app/game/npc/PoliceDispatchSystem.ts#L166) | 出現場所は [PoliceDispatchSystem.trySpawnPoliceAtAngle](../../src/game-app/game/npc/PoliceDispatchSystem.ts#L339)、車種は [PoliceDispatchSystem.selectPoliceVehicleCategory](../../src/game-app/game/npc/PoliceDispatchSystem.ts#L102) | [police_dispatch_spawn_rules](../../tests/police_dispatch_spawn_rules.test.ts)、[police_dispatch_system](../../tests/police_dispatch_system.test.ts) |
| 検問・追跡 | [PoliceDispatchSystem.tryDeployRoadblockForPlayer](../../src/game-app/game/npc/PoliceDispatchSystem.ts#L409) | 追跡の役割分担は [PolicePursuitTactics.assignPolicePursuitRoles](../../src/game-app/game/npc/PolicePursuitTactics.ts#L115)、体当たり・徒歩は [PoliceRamAndFootTactics](../../src/game-app/game/npc/PoliceRamAndFootTactics.ts) | [police_dispatch_roadblock_rules](../../tests/police_dispatch_roadblock_rules.test.ts)、[police_pursuit_tactics](../../tests/police_pursuit_tactics.test.ts) |
| 逮捕・解除 | [WorldState.bustPlayer](../../src/game-app/game/WorldState.ts#L1668)、[WorldState.updateWantedCooldown](../../src/game-app/game/WorldState.ts#L914) | 塗装店は [WorldState.tryUsePaintShop](../../src/game-app/game/WorldState.ts#L962)、解除処理は [DamageAndCrimeResolver.clearWantedLevel](../../src/game-app/game/systems/combat/DamageAndCrimeResolver.ts#L321) | [police_wanted_arrest](../../tests/police_wanted_arrest.test.ts)、[police_wanted_ai](../../tests/police_wanted_ai.test.ts) ／ 自動 [spec_fixes_slope_and_visuals](../../tests/spec_fixes_slope_and_visuals.test.ts)、[vehicle_boarding_scenarios](../../tests/vehicle_boarding_scenarios.test.ts)、[world_state_foot_and_boarding](../../tests/world_state_foot_and_boarding.test.ts) |

撃破時の倍率は [得点](rules.md)、一般車両との相互作用は [NPC交通](npc-traffic.md) を参照。
