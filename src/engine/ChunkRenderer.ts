import * as THREE from 'three';
import { CityMapData, TileType } from '../map/MapData';
import {
  computeBuildingLidShading,
  getTimeOfDayPalette,
  RENDER_LAYERS,
  TimeOfDay,
} from './LightingShadowSystem';

function makePixelTexture(draw: (ctx: CanvasRenderingContext2D, size: number) => void, size = 32): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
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

  constructor(map: CityMapData, timeOfDay: TimeOfDay = 'noon') {
    const ts = map.tileSize;
    const totalW = map.width * ts;
    const totalH = map.height * ts;
    const palette = getTimeOfDayPalette(timeOfDay);
    const lidLevels = computeBuildingLidShading(map, { x: 1, y: 1 });

    // 1. ベース地面プレーン（歩道ベース）
    const groundTex = makePixelTexture((ctx, s) => {
      ctx.fillStyle = '#3b4252';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#434c5e';
      ctx.fillRect(0, 0, s / 2, s / 2);
      ctx.fillRect(s / 2, s / 2, s / 2, s / 2);
    });
    groundTex.repeat.set(map.width, map.height);
    const groundMat = new THREE.MeshLambertMaterial({ map: groundTex });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(totalW, totalH), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(totalW / 2, RENDER_LAYERS.TERRAIN.yOffset, totalH / 2);
    ground.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
    this.group.add(ground);

    const roadIndices: number[] = [];
    const parkIndices: number[] = [];
    const waterIndices: number[] = [];
    const railIndices: number[] = [];
    const shopIndices: number[] = [];
    const crusherIndices: number[] = [];
    const buildingIndices: number[] = [];

    for (let i = 0; i < map.tiles.length; i++) {
      switch (map.tiles[i]) {
        case TileType.ROAD:
          roadIndices.push(i);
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

    // 2. 道路タイル（LID Shading 適用）
    if (roadIndices.length > 0) {
      const roadTex = makePixelTexture((ctx, s) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2, 2, 4, 4);
        ctx.fillRect(18, 18, 4, 4);
      });
      const roadGeo = new THREE.PlaneGeometry(ts, ts);
      const roadMesh = new THREE.InstancedMesh(
        roadGeo,
        new THREE.MeshLambertMaterial({ map: roadTex }),
        roadIndices.length
      );
      roadMesh.renderOrder = RENDER_LAYERS.TERRAIN.renderOrder;
      roadIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        dummy.position.set((tx + 0.5) * ts, 0.01, (ty + 0.5) * ts);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        roadMesh.setMatrixAt(k, dummy.matrix);
        applyLidTint(0x222938, idx, color);
        roadMesh.setColorAt(k, color);
      });
      roadMesh.instanceMatrix.needsUpdate = true;
      if (roadMesh.instanceColor) roadMesh.instanceColor.needsUpdate = true;
      this.group.add(roadMesh);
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
        dummy.position.set((tx + 0.5) * ts, yOffset, (ty + 0.5) * ts);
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

    addFlatLayer(parkIndices, 0x2d6a4f, 0.015);
    addFlatLayer(waterIndices, 0x0284c7, 0.012);
    addFlatLayer(railIndices, 0x71717a, 0.02);
    addFlatLayer(shopIndices, 0xf59e0b, 0.02);
    addFlatLayer(crusherIndices, 0x9333ea, 0.02);

    // 4. 3D ビル群（窓付きテクスチャ + Bayer 4x4 ディザ・カットアウト）
    if (buildingIndices.length > 0) {
      const bldgTex = makePixelTexture((ctx, s) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = timeOfDay === 'noon' ? '#94a3b8' : '#fef08a';
        for (let y = 4; y < s; y += 8) {
          for (let x = 4; x < s; x += 8) {
            ctx.fillRect(x, y, 4, 4);
          }
        }
      });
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
      buildingIndices.forEach((idx, k) => {
        const tx = idx % map.width;
        const ty = Math.floor(idx / map.width);
        const h = Math.max(1, map.heights[idx]) * ts * 0.85;
        dummy.position.set((tx + 0.5) * ts, h / 2, (ty + 0.5) * ts);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        bldgMesh.setMatrixAt(k, dummy.matrix);

        const shade = 0.65 + ((tx * 7 + ty * 13) % 5) * 0.08;
        color.setRGB(shade, shade, shade + 0.08);
        bldgMesh.setColorAt(k, color);
      });
      bldgMesh.instanceMatrix.needsUpdate = true;
      if (bldgMesh.instanceColor) bldgMesh.instanceColor.needsUpdate = true;
      this.group.add(bldgMesh);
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
        dummy.position.set(p.x, 1.6, p.y);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleMesh.setMatrixAt(k, dummy.matrix);

        dummy.position.set(p.x, 3.25, p.y);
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
        dummy.position.set(p.x, 0.8, p.y);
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
