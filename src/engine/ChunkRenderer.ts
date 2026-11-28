import * as THREE from 'three';
import {
  CityMapData,
  ELEVATION_STEP_METERS,
  ROAD_ARROW_DOWN,
  ROAD_ARROW_LEFT,
  ROAD_ARROW_RIGHT,
  ROAD_ARROW_UP,
  TileType,
} from '../map/MapData';
import {
  computeBuildingLidShading,
  getTimeOfDayPalette,
  RENDER_LAYERS,
  TimeOfDay,
} from './LightingShadowSystem';
import { TerrainAssets } from './TerrainAssets';

let sharedTerrainAssets: TerrainAssets | null = null;
function getDefaultTerrainAssets(): TerrainAssets {
  if (!sharedTerrainAssets) {
    sharedTerrainAssets = new TerrainAssets();
  }
  return sharedTerrainAssets;
}

/**
 * Three.js 3D チャンク・ブロック地形レンダラ
 * - 仕様 1.2 / 2.2節: LID Shading (4段階静的影 + 時間帯 LUT)
 * - 仕様 2.3節: Bayer 4x4 ディザ・カットアウトシェーダ（建物裏の自機透視）
 */
export class ChunkRenderer {
  readonly group = new THREE.Group();
  private bldgUniforms = {
    uPlayerScreenPos: { value: new THREE.Vector2(0.5, 0.5) },
    uPlayerDepth: { value: 1.0 },
    uCutoutRadiusPx: { value: 64.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uOccludedFactor: { value: 0.0 },
  };

  constructor(map: CityMapData, timeOfDay: TimeOfDay = 'noon', terrainAssets?: TerrainAssets) {
    const assets = terrainAssets ?? getDefaultTerrainAssets();
    const ts = map.tileSize;
    const totalW = map.width * ts;
    const totalH = map.height * ts;
    const palette = getTimeOfDayPalette(timeOfDay);
    const lidLevels = computeBuildingLidShading(map, { x: 1, y: 1 });

    // 1. ベース地面プレーン（歩道ベース）
    const baseGroundTex = assets.getTexture('ground_base');
    const groundTex = baseGroundTex ? baseGroundTex.clone() : undefined;
    if (groundTex) {
      groundTex.repeat.set(map.width, map.height);
      groundTex.needsUpdate = true;
    }
    const groundMat = new THREE.MeshLambertMaterial({ map: groundTex, color: 0xffffff });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(totalW, totalH), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(totalW / 2, RENDER_LAYERS.TERRAIN.yOffset, totalH / 2);
    ground.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    this.group.add(ground);

    const sidewalkIndices: number[] = [];
    const roadIndices: number[] = [];
    const slopeIndices: number[] = [];
    const parkIndices: number[] = [];
    const waterIndices: number[] = [];
    const railIndices: number[] = [];
    const shopIndices: number[] = [];
    const crusherIndices: number[] = [];
    const buildingIndices: number[] = [];

    for (let i = 0; i < map.tiles.length; i++) {
      switch (map.tiles[i]) {
        case TileType.SIDEWALK:
          sidewalkIndices.push(i);
          break;
        case TileType.ROAD:
          if (map.slopeTiles && map.slopeTiles[i] > 0) {
            slopeIndices.push(i);
          } else {
            roadIndices.push(i);
          }
          break;
        case TileType.PARK:
          parkIndices.push(i);
          break;
        case TileType.WATER:
          waterIndices.push(i);
          break;
        case TileType.RAIL:
          railIndices.push(i);
          break;
        case TileType.PAINT_SHOP:
          shopIndices.push(i);
          break;
        case TileType.CRUSHER:
          crusherIndices.push(i);
          break;
        case TileType.BUILDING:
          buildingIndices.push(i);
          break;
      }
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const applyLidTint = (baseHex: number, tileIdx: number, outColor: THREE.Color) => {
      outColor.setHex(baseHex);
      const lvl = lidLevels[tileIdx];
      if (lvl > 0) {
        const factor = lvl === 1 ? 0.84 : lvl === 2 ? 0.68 : 0.54;
        const [tr, tg, tb] = palette.shadowTintRgb;
        outColor.r *= factor * (0.5 + 0.5 * tr);
        outColor.g *= factor * (0.5 + 0.5 * tg);
        outColor.b *= factor * (0.5 + 0.5 * tb);
      }
    };

    const elevY = (idx: number) => (map.baseElevations ? map.baseElevations[idx] * ELEVATION_STEP_METERS : 0);

    // 2. 道路タイル（LID Shading 適用）
    if (roadIndices.length > 0) {
      const roadTex = assets.getTexture('road_asphalt');
      const roadGeo = new THREE.PlaneGeometry(ts, ts);
      const roadMesh = new THREE.InstancedMesh(
        roadGeo,
        new THREE.MeshLambertMaterial({ map: roadTex, color: 0xffffff }),
        roadIndices.length
      );
      roadMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
      roadIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        dummy.position.set((tx + 0.5) * ts, 0.01 + elevY(idx), (ty + 0.5) * ts);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        roadMesh.setMatrixAt(k, dummy.matrix);
        applyLidTint(0xffffff, idx, color);
        roadMesh.setColorAt(k, color);
      });
      roadMesh.instanceMatrix.needsUpdate = true;
      if (roadMesh.instanceColor) roadMesh.instanceColor.needsUpdate = true;
      this.group.add(roadMesh);
    }

    // 2.5 スロープ（坂道）メッシュ & 崖・擁壁（高低差境界の側面ウォール）
    if (slopeIndices.length > 0) {
      const positions: number[] = [];
      const normals: number[] = [];
      for (const idx of slopeIndices) {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const x0 = tx * ts;
        const x1 = (tx + 1) * ts;
        const z0 = ty * ts;
        const z1 = (ty + 1) * ts;
        const lowY = elevY(idx) + 0.015;
        const highY = lowY + ELEVATION_STEP_METERS;
        const s = map.slopeTiles[idx];
        const y00 = s === 1 || s === 4 ? highY : lowY;
        const y10 = s === 1 || s === 2 ? highY : lowY;
        const y01 = s === 3 || s === 4 ? highY : lowY;
        const y11 = s === 3 || s === 2 ? highY : lowY;

        positions.push(
          x0, y00, z0,
          x0, y01, z1,
          x1, y10, z0,
          x1, y10, z0,
          x0, y01, z1,
          x1, y11, z1
        );
        for (let k = 0; k < 6; k++) normals.push(0, 1, 0);
      }
      const slopeGeo = new THREE.BufferGeometry();
      slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      slopeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      const slopeMesh = new THREE.Mesh(
        slopeGeo,
        new THREE.MeshLambertMaterial({ color: 0x334155, side: THREE.DoubleSide })
      );
      slopeMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
      this.group.add(slopeMesh);
    }

    if (map.baseElevations) {
      const wallPos: number[] = [];
      const wallNorm: number[] = [];
      const pushWall = (
        ax: number, az: number, bx: number, bz: number,
        lowY: number, highY: number, nx: number, nz: number
      ) => {
        wallPos.push(
          ax, lowY, az,
          bx, lowY, bz,
          ax, highY, az,
          ax, highY, az,
          bx, lowY, bz,
          bx, highY, bz
        );
        for (let k = 0; k < 6; k++) wallNorm.push(nx, 0, nz);
      };
      for (let ty = 0; ty < map.height; ty++) {
        for (let tx = 0; tx < map.width; tx++) {
          const i = ty * map.width + tx;
          const e = map.baseElevations[i];
          if (e === 0) continue;
          const highY = e * ELEVATION_STEP_METERS;
          if (tx > 0 && map.baseElevations[i - 1] < e && (!map.slopeTiles || map.slopeTiles[i - 1] !== 2)) {
            pushWall(tx * ts, ty * ts, tx * ts, (ty + 1) * ts, map.baseElevations[i - 1] * ELEVATION_STEP_METERS, highY, -1, 0);
          }
          if (tx < map.width - 1 && map.baseElevations[i + 1] < e && (!map.slopeTiles || map.slopeTiles[i + 1] !== 4)) {
            pushWall((tx + 1) * ts, (ty + 1) * ts, (tx + 1) * ts, ty * ts, map.baseElevations[i + 1] * ELEVATION_STEP_METERS, highY, 1, 0);
          }
          if (ty > 0 && map.baseElevations[i - map.width] < e && (!map.slopeTiles || map.slopeTiles[i - map.width] !== 3)) {
            pushWall((tx + 1) * ts, ty * ts, tx * ts, ty * ts, map.baseElevations[i - map.width] * ELEVATION_STEP_METERS, highY, 0, -1);
          }
          if (ty < map.height - 1 && map.baseElevations[i + map.width] < e && (!map.slopeTiles || map.slopeTiles[i + map.width] !== 1)) {
            pushWall(tx * ts, (ty + 1) * ts, (tx + 1) * ts, (ty + 1) * ts, map.baseElevations[i + map.width] * ELEVATION_STEP_METERS, highY, 0, 1);
          }
        }
      }
      if (wallPos.length > 0) {
        const wallGeo = new THREE.BufferGeometry();
        wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPos, 3));
        wallGeo.setAttribute('normal', new THREE.Float32BufferAttribute(wallNorm, 3));
        const wallMesh = new THREE.Mesh(
          wallGeo,
          new THREE.MeshLambertMaterial({ color: 0x475569, side: THREE.DoubleSide })
        );
        wallMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
        this.group.add(wallMesh);
      }
    }

    // 3. 公園 / 水面 / 線路 / 塗装ショップ / クラッシャー
    const addFlatLayer = (indices: number[], baseHex: number, yOffset: number) => {
      if (indices.length === 0) return;
      const mesh = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(ts, ts),
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        indices.length
      );
      mesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
      indices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        dummy.position.set((tx + 0.5) * ts, yOffset + elevY(idx), (ty + 0.5) * ts);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
        applyLidTint(baseHex, idx, color);
        mesh.setColorAt(k, color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.group.add(mesh);
    };

    addFlatLayer(sidewalkIndices, 0x3b4252, 0.005);
    addFlatLayer(parkIndices, 0x2d6a4f, 0.015);
    addFlatLayer(waterIndices, 0x0284c7, 0.012);
    addFlatLayer(railIndices, 0x71717a, 0.02);
    addFlatLayer(shopIndices, 0xf59e0b, 0.02);
    addFlatLayer(crusherIndices, 0x9333ea, 0.02);

    // 4. 3D ビル群（窓付きテクスチャ + Bayer 4x4 ディザ・カットアウト）
    if (buildingIndices.length > 0) {
      const bldgTex = assets.getTexture(timeOfDay === 'noon' ? 'building_window_noon' : 'building_window_night');
      const boxGeo = new THREE.BoxGeometry(ts * 0.96, 1, ts * 0.96);
      const bldgMat = new THREE.MeshLambertMaterial({ map: bldgTex });
      bldgMat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, this.bldgUniforms);
        shader.fragmentShader =
          `
          uniform vec2 uPlayerScreenPos;
          uniform float uPlayerDepth;
          uniform float uCutoutRadiusPx;
          uniform vec2 uResolution;
          uniform float uOccludedFactor;
          float bayer4x4(vec2 p) {
            int x = int(mod(p.x, 4.0));
            int y = int(mod(p.y, 4.0));
            int idx = y * 4 + x;
            if (idx == 0) return 0.0/16.0;
            if (idx == 1) return 8.0/16.0;
            if (idx == 2) return 2.0/16.0;
            if (idx == 3) return 10.0/16.0;
            if (idx == 4) return 12.0/16.0;
            if (idx == 5) return 4.0/16.0;
            if (idx == 6) return 14.0/16.0;
            if (idx == 7) return 6.0/16.0;
            if (idx == 8) return 3.0/16.0;
            if (idx == 9) return 11.0/16.0;
            if (idx == 10) return 1.0/16.0;
            if (idx == 11) return 9.0/16.0;
            if (idx == 12) return 15.0/16.0;
            if (idx == 13) return 7.0/16.0;
            if (idx == 14) return 13.0/16.0;
            return 5.0/16.0;
          }
          ` +
          shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `
            if (uOccludedFactor > 0.001 && gl_FragCoord.z < uPlayerDepth) {
              vec2 playerPx = uPlayerScreenPos * uResolution;
              float dist = distance(gl_FragCoord.xy, playerPx);
              if (dist < uCutoutRadiusPx) {
                float normDist = dist / uCutoutRadiusPx;
                float fade = (1.0 - smoothstep(0.35, 1.0, normDist)) * uOccludedFactor * 0.85;
                if (fade > bayer4x4(gl_FragCoord.xy)) {
                  discard;
                }
              }
            }
            #include <dithering_fragment>
            `
          );
      };

      const bldgMesh = new THREE.InstancedMesh(boxGeo, bldgMat, buildingIndices.length);
      bldgMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
      const biomePalette: Array<[number, number, number]> = [
        [0.85, 0.88, 0.85], // 0: imperial_moat
        [0.72, 0.74, 0.78], // 1: marunouchi_cbd
        [0.78, 0.65, 0.85], // 2: shibuya_neon
        [0.62, 0.75, 0.92], // 3: shinjuku_west
        [0.78, 0.68, 0.62], // 4: akiba_rail
        [0.82, 0.78, 0.70], // 5: bunkyo_hill
        [0.82, 0.72, 0.65], // 6: ueno_shitamachi
        [0.68, 0.72, 0.75], // 7: bay_warehouse
      ];
      buildingIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const h = Math.max(1, map.heights[idx]) * ts * 0.85;
        dummy.position.set((tx + 0.5) * ts, h / 2 + elevY(idx), (ty + 0.5) * ts);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        bldgMesh.setMatrixAt(k, dummy.matrix);

        const shade = 0.75 + ((tx * 7 + ty * 13) % 5) * 0.06;
        const bIdx = map.biomes ? map.biomes[idx] : 1;
        const [br, bg, bb] = biomePalette[bIdx] ?? biomePalette[1];
        color.setRGB(shade * br, shade * bg, shade * bb);
        bldgMesh.setColorAt(k, color);
      });
      bldgMesh.instanceMatrix.needsUpdate = true;
      if (bldgMesh.instanceColor) bldgMesh.instanceColor.needsUpdate = true;
      this.group.add(bldgMesh);
    }

    // 4.5 v2 道路プロップ: 中央分離帯・横断歩道・停止線・車線・高架構造
    const medianIndices: number[] = [];
    const crosswalkIndices: number[] = [];
    const stopLineIndices: number[] = [];
    const elevatedIndices: number[] = [];
    for (let i = 0; i < map.tiles.length; i++) {
      if (map.medianTiles && map.medianTiles[i] > 0) medianIndices.push(i);
      if (map.crosswalks && map.crosswalks[i] > 0) crosswalkIndices.push(i);
      if (map.stopLines && map.stopLines[i] > 0) stopLineIndices.push(i);
      if (map.elevatedTiles && map.elevatedTiles[i] > 0) elevatedIndices.push(i);
    }

    const isRoadAt = (tx: number, ty: number) =>
      tx >= 0 && ty >= 0 && tx < map.width && ty < map.height && map.tiles[ty * map.width + tx] === TileType.ROAD;
    const isCrosswalkAt = (tx: number, ty: number) =>
      tx >= 0 &&
      ty >= 0 &&
      tx < map.width &&
      ty < map.height &&
      Boolean(map.crosswalks && map.crosswalks[ty * map.width + tx] > 0);

    // 路肩実線・車線境界破線・交差点コーナー隅切りの配置計算
    const laneEdgePlacements: Array<{ idx: number; rotZ: number }> = [];
    const laneDashedPlacements: Array<{ idx: number; rotZ: number; offsetX?: number; offsetZ?: number }> = [];
    const cornerCurbPlacements: Array<{ idx: number; rotZ: number }> = [];

    for (const idx of roadIndices) {
      const tx = idx % map.width;
      const ty = Math.floor(idx / map.width);
      const rN = isRoadAt(tx, ty - 1);
      const rE = isRoadAt(tx + 1, ty);
      const rS = isRoadAt(tx, ty + 1);
      const rW = isRoadAt(tx - 1, ty);

      if (!rW) laneEdgePlacements.push({ idx, rotZ: 0 });
      if (!rS) laneEdgePlacements.push({ idx, rotZ: Math.PI / 2 });
      if (!rE) laneEdgePlacements.push({ idx, rotZ: Math.PI });
      if (!rN) laneEdgePlacements.push({ idx, rotZ: -Math.PI / 2 });

      const isCw = isCrosswalkAt(tx, ty);
      const hasMed = Boolean(map.medianTiles && map.medianTiles[idx] > 0);
      const arrow = map.roadArrows ? map.roadArrows[idx] : 0;

      if (!isCw && !hasMed) {
        // 東西道路: 1タイル幅なら中央、複数タイル幅なら上下の車線境界（南側境界へ配置し重複防止）
        if (rE && rW && !rN && !rS) {
          laneDashedPlacements.push({ idx, rotZ: Math.PI / 2 });
        } else if (rE && rW && rS && (!isCrosswalkAt(tx, ty + 1)) && (arrow === ROAD_ARROW_RIGHT || arrow === ROAD_ARROW_LEFT)) {
          const sArrow = map.roadArrows ? map.roadArrows[(ty + 1) * map.width + tx] : 0;
          if (sArrow === ROAD_ARROW_RIGHT || sArrow === ROAD_ARROW_LEFT) {
            laneDashedPlacements.push({ idx, rotZ: Math.PI / 2, offsetZ: ts * 0.5 });
          }
        }

        // 南北道路: 1タイル幅なら中央、複数タイル幅なら左右の車線境界（東側境界へ配置し重複防止）
        if (rN && rS && !rE && !rW) {
          laneDashedPlacements.push({ idx, rotZ: 0 });
        } else if (rN && rS && rE && (!isCrosswalkAt(tx + 1, ty)) && (arrow === ROAD_ARROW_UP || arrow === ROAD_ARROW_DOWN)) {
          const eArrow = map.roadArrows ? map.roadArrows[ty * map.width + (tx + 1)] : 0;
          if (eArrow === ROAD_ARROW_UP || eArrow === ROAD_ARROW_DOWN) {
            laneDashedPlacements.push({ idx, rotZ: 0, offsetX: ts * 0.5 });
          }
        }
      }

      // 交差点コーナーの隅切り（2方向以上が道路で、斜めが非道路の角）
      if (rN && rW && !isRoadAt(tx - 1, ty - 1)) cornerCurbPlacements.push({ idx, rotZ: 0 });
      if (rW && rS && !isRoadAt(tx - 1, ty + 1)) cornerCurbPlacements.push({ idx, rotZ: Math.PI / 2 });
      if (rS && rE && !isRoadAt(tx + 1, ty + 1)) cornerCurbPlacements.push({ idx, rotZ: Math.PI });
      if (rE && rN && !isRoadAt(tx + 1, ty - 1)) cornerCurbPlacements.push({ idx, rotZ: -Math.PI / 2 });
    }

    const addRoadMarkingLayer = (
      name: string,
      texKey: string,
      placements: Array<{ idx: number; rotZ: number; offsetX?: number; offsetZ?: number }>,
      yOffset: number
    ) => {
      if (placements.length === 0) return;
      const tex = assets.getTexture(texKey);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: 0.1,
        depthWrite: false,
      });
      const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(ts, ts), mat, placements.length);
      mesh.name = name;
      mesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder + 1;
      placements.forEach((p, k) => {
        const tx = p.idx % map.width;
        const ty = Math.floor(p.idx / map.width);
        dummy.position.set(
          (tx + 0.5) * ts + (p.offsetX ?? 0),
          yOffset + elevY(p.idx),
          (ty + 0.5) * ts + (p.offsetZ ?? 0)
        );
        dummy.rotation.set(-Math.PI / 2, 0, p.rotZ);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      this.group.add(mesh);
    };

    addRoadMarkingLayer('road_lane_edge_layer', 'road_lane_edge', laneEdgePlacements, 0.018);
    addRoadMarkingLayer('road_lane_dashed_layer', 'road_lane_center_dashed', laneDashedPlacements, 0.019);
    addRoadMarkingLayer('road_corner_curb_layer', 'road_corner_curb', cornerCurbPlacements, 0.02);

    if (medianIndices.length > 0) {
      const medMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(ts * 0.45, 0.8, ts * 0.45),
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        medianIndices.length
      );
      medianIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const mType = map.medianTiles[idx];
        const mh = mType === 3 ? 3.5 : mType === 1 ? 1.2 : 0.6;
        dummy.position.set((tx + 0.5) * ts, mh * 0.4 + elevY(idx), (ty + 0.5) * ts);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, mh, 1);
        dummy.updateMatrix();
        medMesh.setMatrixAt(k, dummy.matrix);
        color.setHex(mType === 1 ? 0x15803d : mType === 3 ? 0x475569 : 0x94a3b8);
        medMesh.setColorAt(k, color);
      });
      medMesh.instanceMatrix.needsUpdate = true;
      if (medMesh.instanceColor) medMesh.instanceColor.needsUpdate = true;
      this.group.add(medMesh);
    }

    if (crosswalkIndices.length > 0) {
      const cwPlacements = crosswalkIndices.map((idx) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const cwHoriz = isCrosswalkAt(tx - 1, ty) || isCrosswalkAt(tx + 1, ty);
        const cwVert = isCrosswalkAt(tx, ty - 1) || isCrosswalkAt(tx, ty + 1);
        const isEW = cwVert && !cwHoriz ? true : !cwHoriz && isRoadAt(tx - 1, ty) && isRoadAt(tx + 1, ty) && !isRoadAt(tx, ty - 1);
        return { idx, rotZ: isEW ? Math.PI / 2 : 0 };
      });
      addRoadMarkingLayer('road_crosswalk_layer', 'road_crosswalk', cwPlacements, 0.024);
    }

    if (stopLineIndices.length > 0) {
      const slPlacements = stopLineIndices.map((idx) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const cwHoriz = isCrosswalkAt(tx - 1, ty) || isCrosswalkAt(tx + 1, ty);
        const cwVert = isCrosswalkAt(tx, ty - 1) || isCrosswalkAt(tx, ty + 1);
        const isEW = cwVert && !cwHoriz;

        // 交差点コアと反対側のエッジ（進入手前）に停止線を配置
        if (!isEW) {
          const coreNorth = isRoadAt(tx, ty - 1) && isRoadAt(tx - 1, ty - 1) && isRoadAt(tx + 1, ty - 1);
          const rotZ = coreNorth ? Math.PI : 0;
          const offsetZ = coreNorth ? ts * 0.28 : -ts * 0.28;
          return { idx, rotZ, offsetZ };
        }
        const coreWest = isRoadAt(tx - 1, ty) && isRoadAt(tx - 1, ty - 1) && isRoadAt(tx - 1, ty + 1);
        const rotZ = coreWest ? -Math.PI / 2 : Math.PI / 2;
        const offsetX = coreWest ? ts * 0.28 : -ts * 0.28;
        return { idx, rotZ, offsetX };
      });
      addRoadMarkingLayer('road_stop_line_layer', 'road_stop_line', slPlacements, 0.025);
    }

    if (elevatedIndices.length > 0) {
      const elevMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(ts * 0.96, 0.35, ts * 0.96),
        new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
        elevatedIndices.length
      );
      elevatedIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const eType = map.elevatedTiles[idx];
        const eH = (map.elevatedHeights ? map.elevatedHeights[idx] : 3) * 1.4;
        dummy.position.set((tx + 0.5) * ts, eH + elevY(idx), (ty + 0.5) * ts);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        elevMesh.setMatrixAt(k, dummy.matrix);
        color.setHex(eType === 1 ? 0x334155 : eType === 2 ? 0x52525b : 0x60a5fa);
        elevMesh.setColorAt(k, color);
      });
      elevMesh.instanceMatrix.needsUpdate = true;
      if (elevMesh.instanceColor) elevMesh.instanceColor.needsUpdate = true;
      this.group.add(elevMesh);
    }

    // 5. 東京ストリートプロップ（街灯・自販機）の静的 InstancedMesh 配置
    const propPositions: Array<{ x: number; y: number; kind: 'lamp' | 'vending' }> = [];
    for (let ty = 6; ty < map.height - 6; ty += 14) {
      for (let tx = 6; tx < map.width - 6; tx += 14) {
        if (map.tiles[ty * map.width + tx] === TileType.SIDEWALK) {
          propPositions.push({ x: (tx + 0.25) * ts, y: (ty + 0.25) * ts, kind: 'lamp' });
          if ((tx + ty) % 28 === 12) {
            propPositions.push({ x: (tx + 0.8) * ts, y: (ty + 0.25) * ts, kind: 'vending' });
          }
        }
      }
    }
    const lamps = propPositions.filter((p) => p.kind === 'lamp');
    if (lamps.length > 0) {
      const poleMesh = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6),
        new THREE.MeshLambertMaterial({ color: 0x64748b }),
        lamps.length
      );
      const bulbMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.45, 0.2, 0.45),
        new THREE.MeshBasicMaterial({ color: timeOfDay === 'noon' ? 0xcbd5e1 : 0xfef08a }),
        lamps.length
      );
      lamps.forEach((p, k) => {
        const tx = Math.floor(p.x / ts);
        const ty = Math.floor(p.y / ts);
        const ez = elevY(Math.max(0, Math.min(map.tiles.length - 1, ty * map.width + tx)));
        dummy.position.set(p.x, 1.6 + ez, p.y);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleMesh.setMatrixAt(k, dummy.matrix);

        dummy.position.set(p.x, 3.25 + ez, p.y);
        dummy.updateMatrix();
        bulbMesh.setMatrixAt(k, dummy.matrix);
      });
      this.group.add(poleMesh, bulbMesh);
    }
    const vendings = propPositions.filter((p) => p.kind === 'vending');
    if (vendings.length > 0) {
      const vendMesh = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.85, 1.6, 0.6),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }),
        vendings.length
      );
      vendings.forEach((p, k) => {
        const tx = Math.floor(p.x / ts);
        const ty = Math.floor(p.y / ts);
        const ez = elevY(Math.max(0, Math.min(map.tiles.length - 1, ty * map.width + tx)));
        dummy.position.set(p.x, 0.8 + ez, p.y);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        vendMesh.setMatrixAt(k, dummy.matrix);
      });
      this.group.add(vendMesh);
    }
  }

  /**
   * ビル裏に自機がいる場合の Bayer ディザ・カットアウト用ユニフォーム更新
   */
  updateSeeThrough(
    screenU: number,
    screenV: number,
    playerFragZ: number,
    resW: number,
    resH: number,
    occluded: boolean,
    dt: number
  ): void {
    this.bldgUniforms.uPlayerScreenPos.value.set(screenU, screenV);
    this.bldgUniforms.uPlayerDepth.value = playerFragZ;
    this.bldgUniforms.uResolution.value.set(resW, resH);
    const target = occluded ? 1.0 : 0.0;
    const cur = this.bldgUniforms.uOccludedFactor.value;
    this.bldgUniforms.uOccludedFactor.value += (target - cur) * Math.min(1, dt * 12);
  }
}
