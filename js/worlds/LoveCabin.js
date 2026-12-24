import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { CABIN_STORIES } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createPineTree,
  createGiftBox,
  createFairyString
} from './WorldShared.js';

export class LoveCabin extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    // Cozy interior camera bounds so user stays inside walls while orbiting 360°!
    this.cameraConfig = {
      position: new THREE.Vector3(3.6, 2.25, 3.6),
      target: new THREE.Vector3(-0.55, 1.45, -0.9),
      fov: 58,
      minDistance: 2.2,
      maxDistance: 5.4,
      minPolarAngle: 0.52,
      maxPolarAngle: Math.PI * 0.56,
      autoRotateSpeed: 0.24,
      forceAutoOrbit: true
    };

    this.steamPuffs = [];
    this.emberMotes = [];
    this.outdoorTrees = [];

    this._buildSkyAndOutsideForest();
    this._buildCabinRoom();
    this._buildFireplace();
    this._buildFurniture();
    this._buildIndoorTreeAndGifts();
    this._buildCouple();
    this._buildPortalDoor();
  }

  _buildSkyAndOutsideForest() {
    const sky = createSkyDome(this.meta.atmosphere, 90);
    this.skyUniforms = sky.uniforms;
    this.group.add(sky.mesh);

    // Snowy exterior terrain surrounding the cabin visible through panoramic window
    const snowGround = new THREE.Mesh(
      new THREE.CylinderGeometry(38, 38, 0.5, 32),
      new THREE.MeshStandardMaterial({ color: 0xbfd4ee, roughness: 0.8 })
    );
    snowGround.position.y = -0.35;
    this.group.add(snowGround);

    // Snowy pine forest standing outside the back & side windows
    const positions = [
      [-6, -12, 7.2], [-2, -13.5, 8.0], [2.4, -12.5, 6.8], [6.5, -11.5, 7.5],
      [9.5, -5.5, 6.5], [10.5, -1.2, 7.0], [9.8, 3.8, 6.4],
      [-9.5, -6, 6.8], [-10.2, 1.5, 6.2]
    ];
    positions.forEach(([x, z, h]) => {
      const p = createPineTree({ height: h, radius: h * 0.32, tiers: 4, snowy: true });
      p.group.position.set(x, -0.1, z);
      this.group.add(p.group);
      this.outdoorTrees.push(p);
    });

    // Cool moonlight flooding gently through windows contrasting with warm hearth fire
    const moonExterior = new THREE.DirectionalLight(0x9ac6ff, 0.9);
    moonExterior.position.set(8, 12, -16);
    this.group.add(moonExterior);
  }

  _buildCabinRoom() {
    const W = 12.0;
    const D = 10.0;
    const H = 4.6;

    const floorTex = this.textureFactory.getWoodPlankTexture('#7b4d2e', '#462815');
    const wallTex = this.textureFactory.getWoodPlankTexture('#6a3f25', '#3b2113');

    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 });
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82 });

    // Timber plank floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Ornate Nordic woven rug centered in living area
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 4.1),
      new THREE.MeshStandardMaterial({
        map: this.textureFactory.getRugTexture(),
        roughness: 0.95
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.015, 0.15);
    rug.receiveShadow = true;
    this.group.add(rug);

    // Ceiling & exposed wooden beams
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(W + 0.4, D + 0.4),
      new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.88 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    this.group.add(ceiling);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x2c190f, roughness: 0.85 });
    for (let z = -3.8; z <= 3.8; z += 2.5) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, 0.28), beamMat);
      beam.position.set(0, H - 0.14, z);
      this.group.add(beam);
    }

    // Solid walls with framed panoramic snow window on back wall & side
    const addWall = (w, h, x, y, z, ry = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.26), wallMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    // Left wall (behind fireplace)
    addWall(D, H, -W / 2, H / 2, 0, Math.PI / 2);
    // Front wall (behind starting camera, holds Portal Front Door)
    addWall(W, H, 0, H / 2, D / 2, 0);
    // Right wall with big frosted window gap
    addWall(3.2, H, W / 2, H / 2, -3.4, -Math.PI / 2);
    addWall(3.2, H, W / 2, H / 2, 3.4, -Math.PI / 2);
    addWall(3.8, 1.35, W / 2, 0.68, 0, -Math.PI / 2);
    addWall(3.8, 1.0, W / 2, H - 0.5, 0, -Math.PI / 2);
    // Back wall with panoramic window gap showing forest & snow!
    addWall(3.8, H, -4.1, H / 2, -D / 2, 0);
    addWall(3.4, H, 4.3, H / 2, -D / 2, 0);
    addWall(5.0, 1.25, 0.3, 0.62, -D / 2, 0);
    addWall(5.0, 0.85, 0.3, H - 0.42, -D / 2, 0);

    // Mullion frames & glowing frosted glass sheen
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9ecff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.18,
      metalness: 0.05
    });
    const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 2.6), glassMat);
    backGlass.position.set(0.3, 2.52, -D / 2 + 0.04);
    this.group.add(backGlass);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.1), beamMat);
    barV.position.set(0.3, 2.52, -D / 2 + 0.06);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.1, 0.1), beamMat);
    barH.position.set(0.3, 2.52, -D / 2 + 0.06);
    this.group.add(barV, barH);

    // Warm fairy light strings crisscrossing the rafters
    this.group.add(createFairyString([
      new THREE.Vector3(-5.6, 4.1, -4.4),
      new THREE.Vector3(0, 3.65, -4.4),
      new THREE.Vector3(5.6, 4.1, -4.4)
    ], 0xffd58a, 18));
    this.group.add(createFairyString([
      new THREE.Vector3(-5.6, 4.1, 4.2),
      new THREE.Vector3(0, 3.7, 0.2),
      new THREE.Vector3(5.6, 4.1, -4.0)
    ], 0xffc688, 22));

    // Warm interior hemisphere & pendant overhead fill
    const hemi = new THREE.HemisphereLight(0xffcf9b, 0x3b2217, 0.85);
    this.group.add(hemi);

    const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), beamMat);
    pendantCord.position.set(0, 4.1, 0);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.38, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x332018, side: THREE.DoubleSide, roughness: 0.4 })
    );
    shade.position.set(0, 3.55, 0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe4ad })
    );
    bulb.position.set(0, 3.45, 0);
    this.group.add(pendantCord, shade, bulb);

    const roomLight = new THREE.PointLight(0xffc987, 3.2, 16, 1.4);
    roomLight.position.set(0, 3.25, 0);
    this.group.add(roomLight);
  }

  _buildFireplace() {
    const fp = new THREE.Group();
    fp.position.set(-5.35, 0, -0.3);
    fp.rotation.y = Math.PI / 2;

    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textureFactory.getStoneWallTexture(),
      roughness: 0.9
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1514, roughness: 0.95 });

    // Stone surround & chimney breast
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.5, 0.95), stoneMat);
    chimney.position.set(0, 2.25, 0);
    fp.add(chimney);

    // Hearth base step
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 1.45), stoneMat);
    hearth.position.set(0, 0.12, 0.28);
    fp.add(hearth);

    // Dark firebox opening
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.25, 0.45), darkMat);
    box.position.set(0, 0.85, 0.34);
    fp.add(box);

    // Oak mantle shelf
    const mantle = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.16, 1.15),
      new THREE.MeshStandardMaterial({ color: 0x452616, roughness: 0.65 })
    );
    mantle.position.set(0, 1.72, 0.16);
    fp.add(mantle);

    // Stacked firewood logs inside hearth
    const logMat = new THREE.MeshStandardMaterial({ color: 0x4d2a18, roughness: 0.9 });
    [-0.22, 0.22].forEach((lx) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.95, 8), logMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(lx * 0.4, 0.36, 0.48);
      fp.add(log);
    });

    // Animated GLSL roaring fire tongues
    this.fireUniforms = { uTime: { value: 0 } };
    const fireMat = new THREE.ShaderMaterial({
      uniforms: this.fireUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv;
          float wave = sin(p.y * 10.0 - uTime * 7.5 + sin(p.x * 12.0 + uTime * 4.0)) * 0.08 * p.y;
          float dx = abs(p.x - 0.5 + wave);
          float shape = smoothstep(0.46 * (1.0 - p.y * 0.85), 0.0, dx);
          float vertical = smoothstep(0.0, 0.12, p.y) * smoothstep(1.0, 0.15, p.y);
          float flicker = 0.82 + 0.18 * sin(uTime * 11.0 + p.x * 8.0);
          float a = shape * vertical * flicker;
          vec3 outer = vec3(1.0, 0.32, 0.08);
          vec3 inner = vec3(1.0, 0.88, 0.42);
          vec3 col = mix(outer, inner, clamp(a * 1.45, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.35, a);
        }
      `
    });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.95), fireMat);
    f1.position.set(0, 0.72, 0.54);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.85), fireMat);
    f2.position.set(0.08, 0.68, 0.58);
    f2.rotation.y = 0.35;
    fp.add(f1, f2);

    // Three hanging Christmas stockings on the mantle
    const sockColors = [0xd4364d, 0x2f8d6c, 0xd4364d];
    sockColors.forEach((c, i) => {
      const sock = new THREE.Group();
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.42, 0.08),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })
      );
      const cuff = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xfff4ea, roughness: 0.9 })
      );
      cuff.position.y = 0.2;
      sock.add(leg, cuff);
      sock.position.set(-0.75 + i * 0.75, 1.45, 0.62);
      sock.rotation.z = (i - 1) * 0.08;
      fp.add(sock);
    });

    // Red Christmas wreath + gold bow AND live-synced framed couple photo (<img>) above mantle!
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.1, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0x1e6b44, roughness: 0.78 })
    );
    wreath.position.set(0, 3.65, 0.52);
    const wBow = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xd93852, roughness: 0.45 })
    );
    wBow.position.set(0, 3.24, 0.59);
    fp.add(wreath, wBow);

    // Framed couple memory photo (memory #5 "Mùa Đông Đầu Tiên" backed by <img>!)
    const cabinFrame = new THREE.Group();
    const cOuter = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 1.08, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf4cf94, roughness: 0.3, metalness: 0.78 })
    );
    const cabinMemTex = this.textureFactory.getMemoryTextureFromImg(4, 'first-winter', 'Mùa Đông Đầu Tiên', '24 Tháng 12');
    this.cabinPhotoMat = new THREE.MeshBasicMaterial({ map: cabinMemTex.texture });
    const cPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.9), this.cabinPhotoMat);
    cPhoto.position.z = 0.048;
    cabinFrame.add(cOuter, cPhoto);
    cabinFrame.position.set(0, 2.48, 0.54);
    fp.add(cabinFrame);

    // Warm mantle glowing candles
    [-0.95, 0.95].forEach((cx) => {
      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10),
        new THREE.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.45 })
      );
      candle.position.set(cx, 1.92, 0.45);
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.04, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd278 })
      );
      flame.scale.y = 1.6;
      flame.position.set(cx, 2.09, 0.45);
      fp.add(candle, flame);
    });

    // Flickering warm fireplace light
    this.fireLight = new THREE.PointLight(0xff8a3d, 4.4, 15, 1.6);
    this.fireLight.position.set(0, 0.95, 1.4);
    fp.add(this.fireLight);

    // Acoustic guitar leaning cozy beside the hearth
    const guitar = new THREE.Group();
    const gWood = new THREE.MeshStandardMaterial({ color: 0xa66232, roughness: 0.42 });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), gWood);
    b1.scale.set(1, 1.05, 0.32);
    b1.position.y = 0.36;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), gWood);
    b2.scale.set(1, 1.0, 0.32);
    b2.position.y = 0.72;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.05), new THREE.MeshStandardMaterial({ color: 0x2f1b10 }));
    neck.position.y = 1.2;
    guitar.add(b1, b2, neck);
    guitar.position.set(1.8, 0.02, 0.65);
    guitar.rotation.z = 0.18;
    guitar.rotation.x = -0.15;
    fp.add(guitar);

    this.group.add(fp);

    this.registerInteractable({
      object: fp,
      type: 'story',
      label: 'Lò sưởi ấm áp',
      tooltipOffsetY: 2.3,
      data: CABIN_STORIES.fireplace
    });

    this.registerInteractable({
      object: guitar,
      type: 'story',
      label: 'Đàn guitar mùa đông',
      tooltipOffsetY: 1.5,
      data: CABIN_STORIES.guitar
    });
  }

  _buildFurniture() {
    // Plush velvet sofa facing the fireplace
    const sofa = new THREE.Group();
    sofa.position.set(0.65, 0, -0.3);
    sofa.rotation.y = -Math.PI / 2;

    const velvet = new THREE.MeshStandardMaterial({ color: 0x7c2d40, roughness: 0.85 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4dec6, roughness: 0.9 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.56, 1.22), velvet);
    base.position.y = 0.36;
    base.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.88, 0.3), velvet);
    back.position.set(0, 0.86, -0.46);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 1.2), velvet);
    armL.position.set(-1.42, 0.68, 0);
    const armR = armL.clone();
    armR.position.x = 1.42;
    sofa.add(base, back, armL, armR);

    [-0.95, 0.95].forEach((px, i) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.2), pillowMat);
      p.position.set(px, 0.84, -0.18);
      p.rotation.z = i === 0 ? 0.16 : -0.16;
      sofa.add(p);
    });
    // Plaid knitted throw blanket draped across the back of the burgundy sofa!
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.68, 0.36),
      new THREE.MeshStandardMaterial({
        map: this.textureFactory.getPlaidBlanketTexture(),
        roughness: 0.92
      })
    );
    blanket.position.set(0.32, 0.98, -0.47);
    sofa.add(blanket);

    this.group.add(sofa);

    // Oak coffee & gift table between sofa and fireplace
    const table = new THREE.Group();
    table.position.set(-2.05, 0, -0.3);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d3720, roughness: 0.52 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 2.15), woodMat);
    top.position.y = 0.56;
    top.receiveShadow = true;
    table.add(top);

    [[-0.45, -0.9], [0.45, -0.9], [-0.45, 0.9], [0.45, 0.9]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.54, 0.1), woodMat);
      leg.position.set(x, 0.27, z);
      table.add(leg);
    });

    // Two steaming hot cocoa mugs
    const mugGroup = new THREE.Group();
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xfff0df, roughness: 0.35 });
    [-0.22, 0.22].forEach((mz, i) => {
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.22, 14), mugMat);
      mug.position.set(0.12, 0.72, mz - 0.32);
      const cocoa = new THREE.Mesh(new THREE.CircleGeometry(0.092, 12), new THREE.MeshBasicMaterial({ color: 0x5a301e }));
      cocoa.rotation.x = -Math.PI / 2;
      cocoa.position.set(0.12, 0.825, mz - 0.32);
      mugGroup.add(mug, cocoa);

      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.textureFactory.getGlowSprite(),
            color: 0xfff4ea,
            transparent: true,
            opacity: 0.26,
            depthWrite: false
          })
        );
        puff.position.set(0.12, 0.9 + p * 0.2, mz - 0.32);
        puff.scale.setScalar(0.18 + p * 0.08);
        mugGroup.add(puff);
        this.steamPuffs.push({ sprite: puff, phase: p / 3 + i * 0.4, baseZ: mz - 0.32 });
      }
    });
    table.add(mugGroup);

    // Festive plate of golden Christmas cookies & glowing table candle beside cocoa mugs
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.04, 18),
      new THREE.MeshStandardMaterial({ color: 0xfff4ea, roughness: 0.3 })
    );
    plate.position.set(-0.24, 0.64, -0.18);
    table.add(plate);
    [[-0.08, -0.05], [0.06, 0.04], [0.02, -0.1]].forEach(([dx, dz]) => {
      const cookie = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10),
        new THREE.MeshStandardMaterial({ color: 0xc98a4a, roughness: 0.8 })
      );
      cookie.position.set(-0.24 + dx, 0.675, -0.18 + dz);
      table.add(cookie);
    });

    // Draped crimson curtains with golden tiebacks framing the panoramic back snow window
    const curtainMat = new THREE.MeshStandardMaterial({ color: 0x8f2238, roughness: 0.88 });
    const tieMat = new THREE.MeshStandardMaterial({ color: 0xf4cf8c, roughness: 0.3, metalness: 0.72 });
    [-2.2, 2.8].forEach((cx) => {
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.05, 12), curtainMat);
      drape.scale.set(1.2, 1, 0.45);
      drape.position.set(cx, 2.6, -4.78);
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), tieMat);
      tie.rotation.x = Math.PI / 2;
      tie.scale.set(1.25, 0.55, 1);
      tie.position.set(cx, 2.05, -4.72);
      this.group.add(drape, tie);
    });

    // Extra crisp falling snow right outside the panoramic glass window!
    const owCount = 70;
    const owPos = new Float32Array(owCount * 3);
    for (let i = 0; i < owCount; i++) {
      owPos[i * 3] = (Math.random() - 0.5) * 9.0;
      owPos[i * 3 + 1] = Math.random() * 5.2;
      owPos[i * 3 + 2] = -5.6 - Math.random() * 5.5;
    }
    const owGeo = new THREE.BufferGeometry();
    owGeo.setAttribute('position', new THREE.BufferAttribute(owPos, 3));
    this.windowSnow = new THREE.Points(
      owGeo,
      new THREE.PointsMaterial({
        size: 0.24,
        map: this.textureFactory.getSnowflakeSprite(),
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      })
    );
    this.group.add(this.windowSnow);

    // Warm welcome mat at the frosted Portal Front Door
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.04, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x8f293c, roughness: 0.95 })
    );
    mat.position.set(0, 0.02, 3.85);
    this.group.add(mat);

    // Interactive surprise gift box right on the table
    const tableGift = createGiftBox({ size: 0.52, boxColor: 0xd13852, ribbonColor: 0xffd78c });
    tableGift.group.position.set(-0.08, 0.62, 0.48);
    tableGift.group.rotation.y = 0.36;
    table.add(tableGift.group);

    this.group.add(table);

    this.registerInteractable({
      object: mugGroup,
      type: 'story',
      label: 'Hai ly cacao nóng',
      tooltipOffsetY: 1.2,
      data: CABIN_STORIES.cocoa
    });

    this.registerInteractable({
      object: tableGift.group,
      type: 'gift',
      label: 'Mở hộp quà trên bàn',
      tooltipOffsetY: 0.9,
      data: CABIN_STORIES.cabinGift,
      giftInstance: tableGift,
      onHover: (h) => tableGift.setHover(h)
    });
  }

  _buildIndoorTreeAndGifts() {
    const indoorTree = createPineTree({
      height: 3.85,
      radius: 1.28,
      tiers: 5,
      decorated: true,
      snowy: false,
      foliageColor: 0x1b5c42
    });
    indoorTree.group.position.set(3.85, 0, -2.95);
    this.group.add(indoorTree.group);
    this.indoorTree = indoorTree;

    const treeLight = new THREE.PointLight(0xffcb78, 2.2, 8, 1.8);
    treeLight.position.set(3.4, 2.2, -2.4);
    this.group.add(treeLight);

    // Decorative floor gifts beneath indoor tree
    [
      [3.1, 0, -2.3, 0.55, 0xe8b24c, 0xfff0dc],
      [4.2, 0, -1.9, 0.48, 0x3b9e8d, 0xffa6ca]
    ].forEach(([x, y, z, s, c1, c2]) => {
      const g = createGiftBox({ size: s, boxColor: c1, ribbonColor: c2 });
      g.group.position.set(x, y, z);
      g.group.rotation.y = Math.random();
      this.group.add(g.group);
    });

    this.registerInteractable({
      object: indoorTree.group,
      type: 'story',
      label: 'Cây thông trong nhà',
      tooltipOffsetY: 3.2,
      data: CABIN_STORIES.treeIndoor
    });
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'none',
      pose: 'cozy',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(-1.35, 0.02, -2.35);
    this.couple.group.rotation.y = 0.25;
    this.group.add(this.couple.group);

    // Gentle warm light hugging the couple's faces near the hearth
    const coupleWarm = new THREE.PointLight(0xffd2a0, 2.0, 6.5, 1.6);
    coupleWarm.position.set(-0.2, 2.3, -1.0);
    this.group.add(coupleWarm);
  }

  _buildPortalDoor() {
    // Glowing frosted front door leading out to the grand fireworks finale!
    this.portal = createPortalDoor({
      colorA: 0xffd79e,
      colorB: 0xff9ec8,
      radius: 1.15,
      height: 2.75
    });
    this.portal.group.position.set(0, 0, 4.45);
    this.portal.group.rotation.y = Math.PI;
    this.group.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(0, 3.25, 4.45);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Vào Love Cinema →',
      tooltipOffsetY: 3.2,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  replaceMemoryImage(index, imageUrl) {
    if (index !== 4 || !this.cabinPhotoMat) return;
    const loader = new THREE.TextureLoader();
    loader.load(imageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.cabinPhotoMat.map = tex;
      this.cabinPhotoMat.needsUpdate = true;
    });
  }

  update(elapsed) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.fireUniforms) this.fireUniforms.uTime.value = elapsed;

    if (this.fireLight) {
      this.fireLight.intensity = 4.1 + Math.sin(elapsed * 8.5) * 0.45 + Math.cos(elapsed * 13.2) * 0.25;
    }

    this.steamPuffs.forEach((p) => {
      const cycle = (elapsed * 0.48 + p.phase) % 1;
      p.sprite.position.y = 0.88 + cycle * 0.65;
      p.sprite.position.z = p.baseZ + Math.sin(cycle * Math.PI * 2 + elapsed) * 0.06;
      p.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.28;
      p.sprite.scale.setScalar(0.14 + cycle * 0.2);
    });

    if (this.indoorTree) this.indoorTree.update(elapsed);
    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);

    // Continuous visible snowfall right outside the panoramic cabin window
    if (this.windowSnow) {
      const sp = this.windowSnow.geometry.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        let y = sp.getY(i) - 0.018;
        if (y < 0) y = 5.2;
        sp.setY(i, y);
      }
      sp.needsUpdate = true;
    }
  }
}

