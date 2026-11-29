import * as THREE from 'three';
import { FloatingScorePool, FLOATING_SCORE_POOL_SIZE } from './FloatingScorePool';
import { OrbitArrowPosition, WorldNameTag } from './RadarIndicator';

/**
 * 単一グレースケール＋黒縁取り矢印テクスチャを生成し、マテリアル color でプレイヤー色へリマップ
 */
function createArrowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);

  // 鋭角 V 字矢印（上向き = +Y）
  ctx.beginPath();
  ctx.moveTo(32, 6);
  ctx.lineTo(54, 54);
  ctx.lineTo(32, 42);
  ctx.lineTo(10, 54);
  ctx.closePath();

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#000000';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function createScoreSpriteTexture(amount: number, topColor: string, bottomColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);

  const text = `${amount}`;
  ctx.font = '900 58px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(0, 16, 0, 80);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);

  ctx.lineWidth = 10;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(text, 128, 48);
  ctx.fillStyle = grad;
  ctx.fillText(text, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

export const NAMETAG_SPRITE_SCALE = {
  width: 9.0,
  height: 1.7,
} as const;

function createNameTagTexture(name: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);

  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#000000';
  ctx.strokeText(name, 256, 48);
  ctx.fillStyle = colorHex;
  ctx.fillText(name, 256, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * 仕様 4.1 & 4.2: フローティングスコア・公転型方向矢印・ネームタグのワールド空間 Three.js レンダラー
 */
export class WorldHudRenderer {
  readonly group = new THREE.Group();
  private readonly scoreSprites: THREE.Sprite[] = [];
  private readonly scoreTexCache = new Map<string, THREE.CanvasTexture>();
  private readonly arrowMeshes: THREE.Mesh[] = [];
  private readonly arrowGeo = new THREE.PlaneGeometry(1.5, 1.5);
  private readonly arrowTex: THREE.CanvasTexture;
  private readonly nameSprites: THREE.Sprite[] = [];
  private readonly nameTexCache = new Map<string, THREE.CanvasTexture>();

  constructor() {
    this.arrowTex = createArrowTexture();

    for (let i = 0; i < FLOATING_SCORE_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 30;
      this.scoreSprites.push(sp);
      this.group.add(sp);
    }

    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.arrowTex,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.arrowGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      mesh.renderOrder = 25;
      this.arrowMeshes.push(mesh);
      this.group.add(mesh);
    }

    for (let i = 0; i < 8; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.renderOrder = 26;
      this.nameSprites.push(sp);
      this.group.add(sp);
    }
  }

  sync(
    floatingPool: FloatingScorePool,
    arrows: OrbitArrowPosition[],
    nameTags: WorldNameTag[]
  ): void {
    const activeScores = floatingPool.getActiveItems();
    for (let i = 0; i < this.scoreSprites.length; i++) {
      const sp = this.scoreSprites[i];
      const slot = activeScores[i];
      if (!slot) {
        sp.visible = false;
        continue;
      }
      const cacheKey = `${slot.amount}_${slot.style.topColor}_${slot.style.bottomColor}`;
      let tex = this.scoreTexCache.get(cacheKey);
      if (!tex) {
        tex = createScoreSpriteTexture(slot.amount, slot.style.topColor, slot.style.bottomColor);
        this.scoreTexCache.set(cacheKey, tex);
      }
      const mat = sp.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
      mat.opacity = slot.alpha;

      // カメラ手前 (+Z / Three.js Y方向) に向かって飛び出す
      const liftY = slot.z + 1.2 + slot.scale * 1.4;
      sp.position.set(slot.x, liftY, slot.y);
      const w = 3.2 * slot.scale * slot.style.scaleMultiplier;
      const h = 1.2 * slot.scale * slot.style.scaleMultiplier;
      sp.scale.set(w, h, 1);
      sp.visible = true;
    }

    for (let i = 0; i < this.arrowMeshes.length; i++) {
      const mesh = this.arrowMeshes[i];
      const a = arrows[i];
      if (!a) {
        mesh.visible = false;
        continue;
      }
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color.set(a.colorHex);
      mat.opacity = a.alpha;
      mesh.position.set(a.worldX, 0.45, a.worldY);
      mesh.rotation.z = -a.angleRad - Math.PI / 2;
      mesh.scale.setScalar(a.scale);
      mesh.visible = true;
    }

    for (let i = 0; i < this.nameSprites.length; i++) {
      const sp = this.nameSprites[i];
      const tag = nameTags[i];
      if (!tag) {
        sp.visible = false;
        continue;
      }
      const key = `${tag.name}_${tag.colorHex}`;
      let tex = this.nameTexCache.get(key);
      if (!tex) {
        tex = createNameTagTexture(tag.name, tag.colorHex);
        this.nameTexCache.set(key, tex);
      }
      const mat = sp.material as THREE.SpriteMaterial;
      if (mat.map !== tex) {
        mat.map = tex;
        mat.needsUpdate = true;
      }
      sp.position.set(tag.worldX, tag.worldZ + 0.5, tag.worldY);
      sp.scale.set(NAMETAG_SPRITE_SCALE.width, NAMETAG_SPRITE_SCALE.height, 1);
      sp.visible = true;
    }
  }
}
