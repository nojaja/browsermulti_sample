# アクター・車両基底クラス整理・リソースプール・RailVehicle統合 設計仕様 (v0.1.0)

## 1. 変更概要と設計判断

1. **共通基底クラス `WorldActor` の新設 (`src/game-app/game/WorldActor.ts`)**
   - `CharacterActor`（徒歩アクター）と `VehicleActor`（車両アクター）に共通する識別子（`id`, `numericId`）、空間・運動状態（`x, y, z, vx, vy, vz, angle`）、耐久・攻撃者追跡（`hp, maxHp, lastDamageBy`）、燃焼状態（`onFire, fireTimer`）を `abstract class WorldActor` に集約する。
   - 共通メソッドとして `abstract get isAlive(): boolean`、`applyDamage(amount, attackerId)`、`stepZGravity(dt, groundZ)`、`isWaterSubmerged(groundZ, isWaterTile)`、`extinguish()` を提供する。
   - 軽量データ構造（`PickupEntity`, `ProjectileEntity`, `HazardEntity`, `FireZone`）はメモリ効率およびシリアライズ負荷維持のため `WorldActor` 継承対象外とする。

2. **車両基底クラス `VehicleActor` と 5 分類サブクラス (`src/game-app/game/VehicleActor.ts`)**
   - 従来の `VehicleEntity` インターフェースおよびプレーンオブジェクト生成を廃止し、`abstract class VehicleActor extends WorldActor` へ一括移行する（フェールバックや互換レイヤーは残さない）。
   - 全 21 カテゴリ（`src/game-app/game/data/vehicles.json`）を振る舞いと固有責務に基づき以下の 5 サブクラスへ分類する：
     - **`StandardVehicle`**: `compact`, `sedan`, `sports`, `truck`, `tv_van`, `hansya_car`, `adtruck`, `kei_truck`, `postvan`
     - **`TransitVehicle`（旅客・道路運送車両）**: `bus`, `taxi`
     - **`EmergencyVehicle`（緊急・サイレン車両）**: `police`, `agent_car`, `ambulance`, `firetruck`（`sirenActive`, `isPoliceNpc`, `policeTargetId`, `isRoadblock`, `isAnchorPinning` 等を保持）
     - **`ArmoredCombatVehicle`（重装甲・砲塔車両）**: `tank`, `apc`, `swat`, `land_roamer`, `armed_land_roamer`（`turretAngle`, 装甲ダメージ軽減・戦車の対非戦車衝突ダメージ無効化、`isRoadblock`, `isAnchorPinning` 等を保持）
     - **`RailVehicle`（軌道車両）**: `train`（旧 `TrainState` を統合。`active`, `waypointIndex`, `speed`, `stationPhase`, `stationTimer`, `currentStationId` を保持し、ダメージ無効・通常道路物理スキップ）
   - 運行 AI（`aiDriver?: NpcDriverAI`）および車載武装（`vehicleWeapon`）は車種と直交するため、継承ではなくコンポジションとして維持する。

3. **`VehiclePool` リソースプールの導入 (`src/game-app/game/VehiclePool.ts`)**
   - 地域ごとに車種別の目標台数を非負整数に丸めて合計し、交通上限を超える分を除く。全車種が未指定の地域のみ旧 `carDensity` を事前確保の見積もりに使う。地域別の見積もりの最大値を4倍して切り上げ、交通上限との大きい方に予備24台を足してサブクラス別に事前確保する。
   - `WorldState.spawnVehicle` はプールから `acquire` + `reset` を行い、デスポーン・残骸消滅時は `release` でプールへ返却する。
   - `PeerSync.ts` でクライアント側がスナップショットから車両を同期する際、同一サブクラス内のカテゴリ変化は `resetCategory` で再利用し、別サブクラスへの変化時は旧インスタンスを `release` して新サブクラスをプールから `acquire` して差し替える。

4. **`TrainState` の `RailVehicle` 統合**
   - `WorldTypes.ts` の `TrainState` および `WorldState.train` フィールドを廃止し、`RailVehicle` として `world.vehicles` に統合する（`world.getRailVehicle()` で取得可能）。
   - `VehiclePhysicsSystem`・`SpriteStackRenderer`・`GameApp` の列車処理を `RailVehicle` ベースに統一し、`v.category === 'train'` による例外スキップを `v.isRailVehicle()` 等のポリモーフィズムへ整理する。

5. **依存関係制約（`depcruise` 準拠）**
   - `WorldActor.ts` → `CharacterActor.ts` / `VehicleActor.ts` → `VehiclePool.ts` → `WorldTypes.ts` の一方向依存を保ち、`no-circular` を含む全 `depcruise` ルールを満たす。

6. **乗員と乗車可能人数 (`src/game-app/game/VehicleOccupants.ts`)**
   - 乗っている NPC は、車両が本人の実体（`NpcPedestrianActor`）として持つ。運転者は `npcDriver`、乗客は `passengers`。乗ると歩行者の一覧から外れ、降りると**同じ実体**が一覧へ戻る。体力・武器・役割・色違いを決める ID は、乗り降りで変わらない。
   - 初めから NPC が乗っている車両では、車両を出すときに運転者の実体も作る。
   - 車外から見える運転者（オープン車両）は、`npcDriver` の役割と ID で外見を決める。ゲストへは `world_sync` の `openRiders`（役割と数値 ID）で伝え、降りた後の歩行者と同じ外見にする。
   - 全車種の `spec.seats` に、運転者を含む乗車可能人数を決める。乗客は `seats - 1` 人まで（バス `12` 人、タクシー `4` 人）で、乗り込んでいる途中の人も席を取っているものとして数える。`seats` が `0` の荷台には乗れない。

---

## 2. 受け入れ条件

- `VehicleEntity` および `TrainState` の型・生成コードが完全に削除され、`WorldActor` / `VehicleActor`（5 サブクラス）/ `VehiclePool` へ一括移行されていること。
- `WorldActor`・`VehicleActor`・5 サブクラス・`VehiclePool`・`RailVehicle` 統合・`PeerSync` プール同期に関する先行 TDD テストおよび既存テストがすべてパスすること。
- 乗員の本人の維持と乗車可能人数は `tests/game-app/game/vehicle_occupants.test.ts` がパスすること。
- `npm run qa`（`type-check`, `check:biome`, `lint`, `depcruise`, `cpd`, `test:dedup`, `test:ci`, `audit:deps`, `build`, `docs`）が設定変更・除外なしで通過すること。
