import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { ISLAND_STORIES, MEMORIES_DATA } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createPineTree,
  createGiftBox,
  createLantern,
  createFairyString
} from './WorldShared.js';

export class ChristmasIsland extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    this.cameraConfig = {
      position: new THREE.Vector3(0.8, 7.6, 21.5),
      target: new THREE.Vector3(0, 2.3, 0.2),
      fov: 46,
      minDistance: 5.5,
      maxDistance: 36,
      minPolarAngle: 0.14,
      maxPolarAngle: Math.PI * 0.52,
      autoRotateSpeed: 0.34,
      forceAutoOrbit: true
    };

    this.trees = [];
    this.treePhotoOrnaments = [];
    this.smokePuffs = [];
    this.floatingIslets = [];
    this.reindeerPivots = [];
    this.trailWriteIdx = 0;
    this.trailTimer = 0;

    this._buildSkyAndLighting();
    this._buildIslandBase();
    this._buildMainTreeAndGifts();
    this._buildCabin();
    this._buildSnowman();
    this._buildScenery();
    this._buildCouple();
    this._buildPortal();
    this._buildFlyingSanta();
    this._buildIslandDecorEnhancements();
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 130);
    this.skyUniforms = sky.uniforms;
    this.group.add(sky.mesh);

    const hemi = new THREE.HemisphereLight(0xaad0ff, 0x3b486b, 0.95);
    this.group.add(hemi);

    // Crisp silvery moonlight key with soft shadows
    const moon = new THREE.DirectionalLight(0xdcebff, 1.55);
    moon.position.set(-14, 24, 16);
    moon.castShadow = !this.quality.isLowEnd;
    moon.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    moon.shadow.camera.near = 4;
    moon.shadow.camera.far = 55;
    moon.shadow.camera.left = -18;
    moon.shadow.camera.right = 18;
    moon.shadow.camera.top = 18;
    moon.shadow.camera.bottom = -18;
    moon.shadow.bias = -0.0005;
    this.group.add(moon);

    // Warm golden rim bounce from tree & cabin side
    const warmRim = new THREE.DirectionalLight(0xffb882, 0.72);
    warmRim.position.set(16, 9, -8);
    this.group.add(warmRim);

    // Glowing moon orb visible in the sky
    const moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff6e8 })
    );
    moonOrb.position.set(-28, 30, -48);
    this.group.add(moonOrb);

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: 0xcfe4ff,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    moonHalo.position.copy(moonOrb.position);
    moonHalo.scale.set(22, 22, 1);
    this.group.add(moonHalo);
  }

  _buildIslandBase() {
    this.islandGroup = new THREE.Group();
    this.group.add(this.islandGroup);

    // Top sculpted snowy mound
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf1f7ff,
      roughness: 0.72,
      metalness: 0.04,
      bumpMap: this.textureFactory.getSnowBumpTexture(),
      bumpScale: 0.14
    });

    const topGeo = new THREE.CylinderGeometry(12.2, 11.4, 1.45, 48);
    const topPos = topGeo.attributes.position;
    for (let i = 0; i < topPos.count; i++) {
      const x = topPos.getX(i);
      const y = topPos.getY(i);
      const z = topPos.getZ(i);
      if (y > 0) {
        const d = Math.hypot(x, z);
        const swell = Math.cos(Math.min(d / 12.2, 1) * Math.PI * 0.5) * 0.55;
        const ripple = Math.sin(x * 0.4) * Math.cos(z * 0.4) * 0.14;
        topPos.setY(i, y + swell + ripple);
      }
    }
    topGeo.computeVertexNormals();
    const snowCap = new THREE.Mesh(topGeo, snowMat);
    snowCap.position.y = -0.72;
    snowCap.receiveShadow = true;
    this.islandGroup.add(snowCap);

    // Faceted rocky floating island underside
    const rockGeo = new THREE.ConeGeometry(11.3, 8.6, 15, 4);
    const rPos = rockGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const x = rPos.getX(i);
      const y = rPos.getY(i);
      const z = rPos.getZ(i);
      const factor = 1 + (Math.sin(x * 0.7 + y * 0.5) * Math.cos(z * 0.65)) * 0.12;
      rPos.setX(i, x * factor);
      rPos.setZ(i, z * factor);
    }
    rockGeo.computeVertexNormals();
    const rock = new THREE.Mesh(
      rockGeo,
      new THREE.MeshStandardMaterial({
        color: 0x3b4863,
        roughness: 0.9,
        flatShading: true
      })
    );
    rock.rotation.x = Math.PI;
    rock.position.y = -5.7;
    this.islandGroup.add(rock);

    // Hanging glowing icicles & crystalline shards underneath
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xaee6ff,
      roughness: 0.16,
      metalness: 0.3,
      emissive: 0x3c7ea6,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.85
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const dist = 5.5 + (i % 3) * 1.9;
      const len = 1.4 + Math.random() * 2.1;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.24 + Math.random() * 0.18, len, 6), iceMat);
      icicle.rotation.x = Math.PI;
      icicle.position.set(Math.cos(a) * dist, -1.6 - (11.5 - dist) * 0.4 - len * 0.35, Math.sin(a) * dist);
      this.islandGroup.add(icicle);
    }

    // Winding stepping stone path from foreground through couple to portal gate
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7b89a3, roughness: 0.8 });
    for (let i = 0; i < 11; i++) {
      const z = 7.4 - i * 1.55;
      const x = Math.sin(i * 0.55) * 0.85;
      const step = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 10), stoneMat);
      step.position.set(x, 0.34, z);
      step.scale.set(1.25, 1, 0.78);
      step.receiveShadow = true;
      this.islandGroup.add(step);
    }

    // Distant floating mini snow islets for cinematic 3D parallax
    const isletConfigs = [
      { pos: [-19, 2.5, -14], s: 1.5 },
      { pos: [21, 5.2, -16], s: 1.8 },
      { pos: [-22, -2.5, 10], s: 1.2 },
      { pos: [19, -1.2, 13], s: 1.35 }
    ];
    isletConfigs.forEach((cfg, idx) => {
      const islet = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.2, 0.7, 12), snowMat);
      const base = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 2.8, 10),
        new THREE.MeshStandardMaterial({ color: 0x4b5d7f, flatShading: true, roughness: 0.85 })
      );
      base.rotation.x = Math.PI;
      base.position.y = -1.95;
      const miniTree = createPineTree({ height: 2.5, radius: 0.9, tiers: 3 });
      miniTree.group.position.set(0, 0.3, 0);
      islet.add(cap, base, miniTree.group);
      islet.position.set(...cfg.pos);
      islet.scale.setScalar(cfg.s);
      this.group.add(islet);
      this.floatingIslets.push({ mesh: islet, baseY: cfg.pos[1], phase: idx * 1.6 });
    });
  }

  _buildMainTreeAndGifts() {
    const mainTree = createPineTree({
      height: 9.2,
      radius: 3.15,
      tiers: 6,
      decorated: true,
      snowy: true,
      foliageColor: 0x16523c
    });
    mainTree.group.position.set(-3.75, 0.25, -2.5);
    this.islandGroup.add(mainTree.group);
    this.trees.push(mainTree);

    // Warm golden aura glow around the tree
    const treeGlow = new THREE.PointLight(0xffcb7a, 3.4, 15, 1.6);
    treeGlow.position.set(-3.0, 3.8, -1.2);
    this.islandGroup.add(treeGlow);

    this.registerInteractable({
      object: mainTree.group,
      type: 'story',
      label: 'Cây thông ước nguyện',
      tooltipOffsetY: 5.5,
      data: ISLAND_STORIES.tree
    });

    // Hanging Polaroid memory photo ornaments draped around the giant Christmas tree (backed by <img>!)
    this._buildTreePhotoOrnaments(mainTree.group.position);

    // Three interactive clickable gift boxes clustered around the tree base
    const giftSpecs = [
      { key: 'giftRed', pos: [-1.15, 0.38, -0.9], rotY: 0.42, size: 1.0, boxColor: 0xd13852, ribbonColor: 0xffd78c, label: 'Mở hộp quà đỏ' },
      { key: 'giftGold', pos: [-4.55, 0.34, -0.85], rotY: -0.35, size: 0.9, boxColor: 0xf0ad4c, ribbonColor: 0xfff3de, label: 'Mở hộp quà vàng' },
      { key: 'giftMint', pos: [-2.65, 0.36, 0.35], rotY: 0.12, size: 0.82, boxColor: 0x3b9e8d, ribbonColor: 0xff9ec2, label: 'Mở hộp quà xanh' }
    ];

    giftSpecs.forEach((spec) => {
      const gift = createGiftBox({
        size: spec.size,
        boxColor: spec.boxColor,
        ribbonColor: spec.ribbonColor
      });
      gift.group.position.set(...spec.pos);
      gift.group.rotation.y = spec.rotY;
      this.islandGroup.add(gift.group);

      this.registerInteractable({
        object: gift.group,
        type: 'gift',
        label: spec.label,
        tooltipOffsetY: 1.4,
        data: ISLAND_STORIES[spec.key],
        giftInstance: gift,
        onHover: (hovered) => gift.setHover(hovered)
      });
    });
  }

  _buildCabin() {
    const cabin = new THREE.Group();
    cabin.position.set(5.6, 0.28, -2.5);
    cabin.rotation.y = -0.58;

    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textureFactory.getWoodPlankTexture('#75472b', '#412516'),
      roughness: 0.86
    });
    const roofSnowMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.7
    });
    const windowGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe4a1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x452819, roughness: 0.85 });

    // Main log body
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, 3.6), wallMat);
    body.position.y = 1.35;
    body.castShadow = true;
    body.receiveShadow = true;
    cabin.add(body);

    // Pitched snowy A-frame roof
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.36, 2.75), roofSnowMat);
    roofL.position.set(0, 3.25, 1.0);
    roofL.rotation.x = 0.62;
    roofL.castShadow = true;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.36, 2.75), roofSnowMat);
    roofR.position.set(0, 3.25, -1.0);
    roofR.rotation.x = -0.62;
    roofR.castShadow = true;
    cabin.add(roofL, roofR);

    // Gable triangular fill
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.82, 0);
    gableShape.lineTo(1.82, 0);
    gableShape.lineTo(0, 1.55);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 4.38, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    gableGeo.translate(-2.19, 2.66, 0);
    const gable = new THREE.Mesh(gableGeo, wallMat);
    cabin.add(gable);

    // Stone chimney
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 2.1, 0.68),
      new THREE.MeshStandardMaterial({ map: this.textureFactory.getStoneWallTexture(), roughness: 0.92 })
    );
    chimney.position.set(1.3, 4.15, -0.75);
    chimney.castShadow = true;
    cabin.add(chimney);

    // Cozy smoke puffs drifting out of chimney
    const smokeMat = new THREE.SpriteMaterial({
      map: this.textureFactory.getGlowSprite(),
      color: 0xe6efff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false
    });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Sprite(smokeMat.clone());
      puff.position.set(1.3, 5.2 + i * 0.55, -0.75);
      puff.scale.setScalar(0.55 + i * 0.25);
      cabin.add(puff);
      this.smokePuffs.push({ sprite: puff, phase: i / 6 });
    }

    // Lit mullion windows front + sides
    const addWindow = (x, y, z, ry = 0) => {
      const win = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), windowGlowMat);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.06, 0.08), trimMat);
      frame.position.z = -0.02;
      const barH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.06), trimMat);
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.98, 0.06), trimMat);
      barH.position.z = 0.03;
      barV.position.z = 0.03;
      win.add(frame, glass, barH, barV);
      win.position.set(x, y, z);
      win.rotation.y = ry;
      cabin.add(win);
    };
    addWindow(-1.18, 1.48, 1.82, 0);
    addWindow(1.18, 1.48, 1.82, 0);
    addWindow(-2.22, 1.48, 0, -Math.PI / 2);

    // Front wooden door with wreath
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.85, 0.14), trimMat);
    door.position.set(0, 0.94, 1.82);
    cabin.add(door);
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.065, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e6b44, roughness: 0.75 })
    );
    wreath.position.set(0, 1.38, 1.92);
    cabin.add(wreath);

    const porchGlow = new THREE.PointLight(0xffb76b, 2.8, 11, 1.8);
    porchGlow.position.set(0, 2.1, 2.8);
    cabin.add(porchGlow);

    this.islandGroup.add(cabin);

    this.registerInteractable({
      object: cabin,
      type: 'story',
      label: 'Ngôi nhà gỗ ấm áp',
      tooltipOffsetY: 3.8,
      data: ISLAND_STORIES.cabinExterior
    });
  }

  _buildSnowman() {
    const man = new THREE.Group();
    man.position.set(-5.8, 0.25, 2.6);
    man.rotation.y = 0.65;

    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.62 });
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 18, 16), snowMat);
    s1.position.y = 0.62;
    s1.castShadow = true;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 16), snowMat);
    s2.position.y = 1.5;
    s2.castShadow = true;
    const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 16), snowMat);
    s3.position.y = 2.16;
    s3.castShadow = true;
    man.add(s1, s2, s3);

    // Scarf
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd93e55, roughness: 0.85 });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 10, 20), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.88;
    man.add(scarf);

    // Carrot nose
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xff7b2f, roughness: 0.6 })
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.16, 0.42);
    man.add(nose);

    // Coal eyes & buttons
    const coalMat = new THREE.MeshBasicMaterial({ color: 0x15151a });
    [-0.12, 0.12].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), coalMat);
      eye.position.set(x, 2.26, 0.31);
      man.add(eye);
    });
    [1.62, 1.42, 1.22].forEach((y) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), coalMat);
      btn.position.set(0, y, 0.44);
      man.add(btn);
    });

    // Cute top hat
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x22202c, roughness: 0.55 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18), hatMat);
    brim.position.y = 2.46;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.48, 18), hatMat);
    top.position.y = 2.72;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.09, 18), scarfMat);
    band.position.y = 2.55;
    man.add(brim, top, band);

    this.islandGroup.add(man);
    this.snowman = man;

    this.registerInteractable({
      object: man,
      type: 'story',
      label: 'Người tuyết gác đảo',
      tooltipOffsetY: 3.1,
      data: ISLAND_STORIES.snowman
    });
  }

  _buildScenery() {
    // Perimeter pine forest ring for rich 360-degree silhouette
    const pineSpots = [
      [-8.5, -5.2, 4.6], [-7.4, -7.8, 3.8], [3.2, -8.5, 4.2],
      [8.6, -5.6, 4.0], [9.2, 2.1, 3.5], [7.8, 6.2, 3.1],
      [-8.6, 4.6, 3.4], [-4.8, 8.2, 2.9], [2.8, 8.3, 3.0]
    ];
    pineSpots.forEach(([x, z, h]) => {
      const p = createPineTree({ height: h, radius: h * 0.34, tiers: 4, snowy: true });
      p.group.position.set(x, 0.16, z);
      this.islandGroup.add(p.group);
    });

    // Ornate streetlamps framing the path
    const lampSpots = [
      [-2.1, 4.8], [2.1, 4.2], [-2.2, -6.2], [2.6, -6.0]
    ];
    const lampTops = [];
    lampSpots.forEach(([x, z]) => {
      const lamp = createLantern({ height: 2.8, glowColor: 0xffd590 });
      lamp.position.set(x, 0.26, z);
      this.islandGroup.add(lamp);
      lampTops.push(new THREE.Vector3(x, 3.1, z));

      const pt = new THREE.PointLight(0xffcb82, 1.35, 8.5, 2);
      pt.position.set(x, 3.1, z);
      this.islandGroup.add(pt);
    });

    // Fairy lights linking back lamps across the path toward portal
    const fairy = createFairyString([
      lampTops[2],
      new THREE.Vector3(0.2, 2.55, -6.4),
      lampTops[3]
    ], 0xffdf99, 14);
    this.islandGroup.add(fairy);
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'santa',
      pose: 'holdHands',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(0.15, 0.45, 2.75);
    this.islandGroup.add(this.couple.group);

    this.registerInteractable({
      object: this.couple.group,
      type: 'story',
      label: 'Hai đứa mình ♥',
      tooltipOffsetY: 2.45,
      data: ISLAND_STORIES.couple
    });
  }

  _buildPortal() {
    this.portal = createPortalDoor({
      colorA: 0xff9bc1,
      colorB: 0xffe09c,
      radius: 1.55,
      height: 3.45
    });
    this.portal.group.position.set(0, 0.25, -8.8);
    this.islandGroup.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(0, 4.4, -8.8);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Bước vào Love Garden →',
      tooltipOffsetY: 4.1,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  _createReindeer(isRudolph = false) {
    const deer = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.78 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe6cdb5, roughness: 0.85 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.7 });
    const harnessMat = new THREE.MeshStandardMaterial({ color: 0xd93852, roughness: 0.45, metalness: 0.18 });
    const bellMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });

    // Torso
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.72, 8, 14), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.68;
    deer.add(body);

    // Cream chest tuft
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), bellyMat);
    chest.position.set(0, 0.7, 0.42);
    deer.add(chest);

    // Collar harness with golden bells
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.048, 8, 18), harnessMat);
    collar.position.set(0, 0.82, 0.34);
    collar.rotation.x = Math.PI / 2 - 0.55;
    deer.add(collar);
    [-0.18, 0.18].forEach((bx) => {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bellMat);
      bell.position.set(bx, 0.64, 0.52);
      deer.add(bell);
    });

    // Neck & head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.56, 10), furMat);
    neck.position.set(0, 1.05, 0.5);
    neck.rotation.x = 0.42;
    deer.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), furMat);
    head.scale.set(0.86, 0.9, 1.32);
    head.position.set(0, 1.32, 0.72);
    deer.add(head);

    // Cute ears
    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 8), furMat);
      ear.position.set(ex, 1.47, 0.58);
      ear.rotation.z = ex < 0 ? 0.6 : -0.6;
      ear.rotation.x = -0.35;
      deer.add(ear);
    });

    // Branching antlers
    [-1, 1].forEach((side) => {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.036, 0.52, 6), antlerMat);
      main.position.set(side * 0.15, 1.66, 0.56);
      main.rotation.z = side * -0.45;
      main.rotation.x = -0.22;
      deer.add(main);

      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.26, 6), antlerMat);
      tine.position.set(side * 0.27, 1.72, 0.64);
      tine.rotation.z = side * -0.95;
      tine.rotation.x = 0.4;
      deer.add(tine);
    });

    // Nose (glowing red beacon for Rudolph!)
    if (isRudolph) {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xff3b52 })
      );
      nose.position.set(0, 1.29, 1.0);
      deer.add(nose);

      const noseHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textureFactory.getGlowSprite(),
          color: 0xff4b66,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      noseHalo.position.set(0, 1.29, 1.04);
      noseHalo.scale.set(0.95, 0.95, 1);
      deer.add(noseHalo);
    } else {
      const nose = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x221712 })
      );
      nose.position.set(0, 1.29, 0.98);
      deer.add(nose);
    }

    // Fluffy little tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bellyMat);
    tail.position.set(0, 0.76, -0.56);
    deer.add(tail);

    // 4 articulated legs for mid-air galloping motion
    const legs = [];
    const legSpecs = [
      { x: -0.18, z: 0.36, isFront: true },
      { x: 0.18, z: 0.36, isFront: true },
      { x: -0.18, z: -0.36, isFront: false },
      { x: 0.18, z: -0.36, isFront: false }
    ];
    legSpecs.forEach((spec) => {
      const pivot = new THREE.Group();
      pivot.position.set(spec.x, 0.56, spec.z);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.56, 8), furMat);
      leg.position.y = -0.26;
      const hoof = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 0.1, 8),
        new THREE.MeshStandardMaterial({ color: 0x2a1b14, roughness: 0.5 })
      );
      hoof.position.y = -0.52;
      pivot.add(leg, hoof);
      deer.add(pivot);
      legs.push({ pivot, isFront: spec.isFront });
    });

    this.reindeerPivots.push({ deer, baseY: isRudolph ? 0.26 : 0.08, legs, phaseOffset: isRudolph ? 0 : 1.1 });
    return deer;
  }

  _buildFlyingSanta() {
    this.santaRig = new THREE.Group();
    this.santaRig.name = 'flyingSanta';

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xc92a3f,
      roughness: 0.42,
      metalness: 0.1,
      emissive: 0x5c0e1b,
      emissiveIntensity: 0.3
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf6cf86,
      roughness: 0.25,
      metalness: 0.85,
      emissive: 0x99661a,
      emissiveIntensity: 0.38
    });
    const furMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.9 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd7be, roughness: 0.6 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1b171c, roughness: 0.5 });

    // Sculpted crimson sleigh body + gilded rails
    const sleigh = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.62, 1.95), redMat);
    hull.position.set(0, 0.52, -0.35);
    sleigh.add(hull);

    // High curved backrest
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.95, 0.24), redMat);
    back.position.set(0, 0.92, -1.26);
    back.rotation.x = -0.22;
    sleigh.add(back);

    const railTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.11, 2.04), goldMat);
    railTrim.position.set(0, 0.85, -0.35);
    sleigh.add(railTrim);

    // Curved front dash rail
    const dash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.18, 16, 1, false, 0, Math.PI),
      goldMat
    );
    dash.rotation.z = Math.PI / 2;
    dash.position.set(0, 0.72, 0.58);
    sleigh.add(dash);

    // Graceful curved golden runners beneath sleigh
    [-0.64, 0.64].forEach((rx) => {
      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, 0.08, -1.55),
        new THREE.Vector3(rx, 0.04, -0.4),
        new THREE.Vector3(rx, 0.06, 0.65),
        new THREE.Vector3(rx, 0.34, 1.15),
        new THREE.Vector3(rx, 0.62, 0.95)
      ]);
      const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 24, 0.055, 8, false), goldMat);
      sleigh.add(runner);

      // Struts linking runner to hull
      [-0.85, 0.18].forEach((sz) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.36, 8), goldMat);
        strut.position.set(rx, 0.22, sz);
        sleigh.add(strut);
      });
    });

    // Overflowing brown toy sack + miniature colorful gift boxes at rear
    const sack = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xa66a3d, roughness: 0.9 })
    );
    sack.scale.set(1.05, 0.92, 0.95);
    sack.position.set(0, 1.04, -0.82);
    sleigh.add(sack);

    const miniGifts = [
      [-0.25, 1.32, -0.78, 0x3b9e8d],
      [0.24, 1.36, -0.86, 0xf2b544],
      [0.0, 1.48, -0.72, 0xff7eb3]
    ];
    miniGifts.forEach(([gx, gy, gz, gc]) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.28, 0.32),
        new THREE.MeshStandardMaterial({ color: gc, roughness: 0.45 })
      );
      box.position.set(gx, gy, gz);
      box.rotation.set(0.2, gx * 2, -0.15);
      sleigh.add(box);
    });

    // Warm sleigh headlamp lantern & aura so it gleams unmistakably against the night sky
    const lampOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe49e })
    );
    lampOrb.position.set(0, 0.98, 0.68);
    sleigh.add(lampOrb);

    const sleighAura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: 0xffd796,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    sleighAura.position.set(0, 1.15, -0.1);
    sleighAura.scale.set(4.8, 3.2, 1);
    sleigh.add(sleighAura);

    const sleighLight = new THREE.PointLight(0xffcb82, 2.2, 12, 1.6);
    sleighLight.position.set(0, 1.4, 0.8);
    sleigh.add(sleighLight);

    // Jolly Santa Claus seated inside the sleigh!
    const santa = new THREE.Group();
    santa.position.set(0, 0.9, -0.12);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), redMat);
    torso.scale.set(1.06, 1.12, 0.95);
    torso.position.y = 0.22;
    santa.add(torso);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.065, 8, 22), blackMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.16;
    santa.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), goldMat);
    buckle.position.set(0, 0.16, 0.45);
    santa.add(buckle);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 10, 18), furMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.64;
    santa.add(collar);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 16), skinMat);
    head.position.y = 0.88;
    santa.add(head);

    // Big fluffy white beard + rosy cheeks
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), furMat);
    beard.scale.set(1.05, 1.0, 0.82);
    beard.position.set(0, 0.72, 0.19);
    santa.add(beard);

    // Santa eyes
    [-0.095, 0.095].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), blackMat);
      eye.position.set(ex, 0.92, 0.26);
      santa.add(eye);
    });

    // Floppy red Santa hat with fur brim & white pom-pom
    const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.065, 10, 20), furMat);
    hatBrim.rotation.x = Math.PI / 2 - 0.12;
    hatBrim.position.set(0, 1.08, -0.02);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 16), redMat);
    hatCone.position.set(0, 1.3, -0.1);
    hatCone.rotation.x = -0.35;
    const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), furMat);
    hatPom.position.set(0, 1.48, -0.26);
    santa.add(hatBrim, hatCone, hatPom);

    // Left arm holding reins, right arm waving cheerfully to the couple!
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 6, 10), redMat);
    armL.position.set(-0.44, 0.46, 0.26);
    armL.rotation.x = 0.85;
    santa.add(armL);

    this.santaWaveArm = new THREE.Group();
    this.santaWaveArm.position.set(0.42, 0.56, 0.08);
    const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 6, 10), redMat);
    armR.position.set(0.08, 0.2, 0.06);
    armR.rotation.z = -0.4;
    const mittenR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), furMat);
    mittenR.position.set(0.18, 0.4, 0.1);
    this.santaWaveArm.add(armR, mittenR);
    santa.add(this.santaWaveArm);

    sleigh.add(santa);
    this.santaRig.add(sleigh);

    // Team of 2 flying reindeer in tandem (rear Dasher + lead glowing-nose Rudolph!)
    const dasher = this._createReindeer(false);
    dasher.position.set(0, 0.08, 2.35);
    const rudolph = this._createReindeer(true);
    rudolph.position.set(0, 0.26, 4.45);
    this.santaRig.add(dasher, rudolph);

    // Golden glowing reins linking Santa to both reindeer
    [-0.24, 0.24].forEach((side) => {
      const reinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.4, 1.3, 0.25),
        new THREE.Vector3(side * 1.15, 0.95, 1.5),
        new THREE.Vector3(side, 0.88, 2.65),
        new THREE.Vector3(side, 0.98, 3.65),
        new THREE.Vector3(side, 1.08, 4.75)
      ]);
      const rein = new THREE.Mesh(
        new THREE.TubeGeometry(reinCurve, 28, 0.022, 6, false),
        goldMat
      );
      this.santaRig.add(rein);
    });

    // Scale gently for balanced silhouette over the island & aurora sky
    this.santaRig.scale.setScalar(0.86);
    this.group.add(this.santaRig);

    // Trailing golden stardust wake particles left across the sky behind the sleigh!
    this.trailCount = 48;
    const trailPos = new Float32Array(this.trailCount * 3);
    const trailCol = new Float32Array(this.trailCount * 3);
    const cGold = new THREE.Color(0xffe094);
    const cRose = new THREE.Color(0xffb4d8);
    for (let i = 0; i < this.trailCount; i++) {
      trailPos[i * 3 + 1] = -999; // hidden until spawned
      const c = i % 3 === 0 ? cRose : cGold;
      trailCol[i * 3] = c.r;
      trailCol[i * 3 + 1] = c.g;
      trailCol[i * 3 + 2] = c.b;
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    this.trailPoints = new THREE.Points(
      trailGeo,
      new THREE.PointsMaterial({
        size: 0.48,
        map: this.textureFactory.getGlowSprite(),
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.trailPoints.frustumCulled = false;
    this.group.add(this.trailPoints);

    // Helper vectors for flight orientation
    this._santaPos = new THREE.Vector3();
    this._santaNext = new THREE.Vector3();
    this._trailSpawn = new THREE.Vector3();

    // Place Santa visibly in the upper sky on the very first frame!
    this._updateFlyingSanta(0, 0.016);

    this.registerInteractable({
      object: this.santaRig,
      type: 'story',
      sound: 'santa',
      label: 'Ông già Noel & Tuần lộc 🎅',
      tooltipOffsetY: 2.2,
      data: ISLAND_STORIES.santa
    });

    this._buildSantaHoHoBubble();
    this.isActive = false;
    this.santaHoHoArmed = false;
    this.nextSantaHoHoAt = 0;
    this.santaBubbleUntil = 0;
  }

  _buildSantaHoHoBubble() {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 112;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    // Warm frosted festive speech pill
    ctx.fillStyle = 'rgba(26, 18, 44, 0.88)';
    ctx.strokeStyle = 'rgba(255, 218, 160, 0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(12, 10, 360, 82, 41);
    ctx.fill();
    ctx.stroke();

    // Little pointer triangle
    ctx.beginPath();
    ctx.moveTo(180, 91);
    ctx.lineTo(192, 108);
    ctx.lineTo(204, 91);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffe2b0';
    ctx.font = '700 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ho! Ho! Ho! ✨', 192, 52);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.santaBubbleMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    this.santaBubble = new THREE.Sprite(this.santaBubbleMat);
    this.santaBubble.scale.set(4.1, 1.2, 1);
    this.santaBubble.position.set(0, 2.75, 0);
    this.santaRig.add(this.santaBubble);
  }

  triggerSantaHoHo() {
    this.audio?.playSantaHoHo?.();
    const now = performance.now();
    this.santaHoHoArmed = true;
    this.santaBubbleUntil = now + 3100;
    this.nextSantaHoHoAt = now + 14000;
  }

  onEnter() {
    this.isActive = true;
    this.santaHoHoArmed = false;
    this.nextSantaHoHoAt = 0;
  }

  onExit() {
    this.isActive = false;
    this.santaBubbleUntil = 0;
    if (this.santaBubbleMat) this.santaBubbleMat.opacity = 0;
    this.audio?.stopSantaHoHo?.();
  }

  _evalSantaFlight(t, out) {
    // Graceful high-altitude elliptical soaring loop cleanly ABOVE the Christmas tree star!
    const angle = -Math.PI * 0.44 + t * 0.24;
    const x = Math.cos(angle) * 15.8;
    const z = Math.sin(angle) * 10.0 - 2.0;
    const y = 11.6 + Math.sin(angle * 2.0) * 0.95;
    return out.set(x, y, z);
  }

  _updateFlyingSanta(elapsed, dt) {
    if (!this.santaRig) return;

    this._evalSantaFlight(elapsed, this._santaPos);
    this._evalSantaFlight(elapsed + 0.08, this._santaNext);
    this.santaRig.position.copy(this._santaPos);
    this.santaRig.lookAt(this._santaNext);
    // Gentle joyful banking tilt as sleigh turns
    this.santaRig.rotation.z += Math.sin(elapsed * 0.48) * 0.14;

    // Cheerful waving Santa arm
    if (this.santaWaveArm) {
      this.santaWaveArm.rotation.z = -0.35 + Math.sin(elapsed * 4.5) * 0.38;
    }

    // Articulated mid-air galloping reindeer legs (anchored to baseY so no drift!)
    this.reindeerPivots.forEach(({ deer, baseY, legs, phaseOffset }) => {
      deer.position.y = baseY + Math.sin(elapsed * 3.8 + phaseOffset) * 0.085;
      const gallop = elapsed * 6.8 + phaseOffset;
      legs.forEach(({ pivot, isFront }) => {
        pivot.rotation.x = Math.sin(gallop + (isFront ? 0 : Math.PI * 0.85)) * 0.68;
      });
    });

    // Leave shimmering stardust wake behind the sleigh runners
    this.trailTimer += dt;
    if (this.trailPoints && this.trailTimer >= 0.055) {
      this.trailTimer = 0;
      const posAttr = this.trailPoints.geometry.attributes.position;
      this._trailSpawn.set(
        (Math.random() - 0.5) * 1.1,
        0.2 + Math.random() * 0.5,
        -1.6
      );
      this.santaRig.localToWorld(this._trailSpawn);
      posAttr.setXYZ(this.trailWriteIdx, this._trailSpawn.x, this._trailSpawn.y, this._trailSpawn.z);
      this.trailWriteIdx = (this.trailWriteIdx + 1) % this.trailCount;
      posAttr.needsUpdate = true;
    }
  }

  _buildIslandDecorEnhancements() {
    // 1. Fluffy drifting clouds cradling the floating island underside
    this.clouds = [];
    const cloudMat = new THREE.SpriteMaterial({
      map: this.textureFactory.getGlowSprite(),
      color: 0xdcebff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 10.5 + (i % 3) * 2.8;
      const sp = new THREE.Sprite(cloudMat);
      const y = -4.2 - (i % 4) * 1.1;
      sp.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      sp.scale.set(10 + (i % 3) * 3.5, 4.2 + (i % 2) * 1.5, 1);
      this.group.add(sp);
      this.clouds.push({ sp, angle: a, radius: r, baseY: y, speed: 0.03 + (i % 3) * 0.01 });
    }

    // 2. Soft golden halo sprite behind the giant Christmas tree's star topper
    const starHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: 0xffe494,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    starHalo.position.set(-3.75, 10.85, -2.5);
    starHalo.scale.set(3.2, 3.2, 1);
    this.islandGroup.add(starHalo);
    this.starHalo = starHalo;

    // 3. Snow-dusted wooden fence with warm fairy bulbs beside cabin & porch
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x6b4328, roughness: 0.85 });
    const snowTrimMat = new THREE.MeshStandardMaterial({ color: 0xf4f9ff, roughness: 0.7 });
    const fencePosts = [];
    for (let i = 0; i < 5; i++) {
      const fx = 3.2 + i * 1.45;
      const fz = 1.65 - i * 0.48;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), fenceMat);
      post.position.set(fx, 0.65, fz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), snowTrimMat);
      cap.scale.y = 0.5;
      cap.position.set(fx, 1.13, fz);
      this.islandGroup.add(post, cap);
      fencePosts.push(new THREE.Vector3(fx, 1.0, fz));
      if (i > 0) {
        const prev = fencePosts[i - 1];
        const dx = fx - prev.x;
        const dz = fz - prev.z;
        const len = Math.hypot(dx, dz);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.08), fenceMat);
        rail.position.set((fx + prev.x) * 0.5, 0.82, (fz + prev.z) * 0.5);
        rail.rotation.y = -Math.atan2(dz, dx);
        const railLow = rail.clone();
        railLow.position.y = 0.52;
        this.islandGroup.add(rail, railLow);
      }
    }
    this.islandGroup.add(createFairyString(fencePosts, 0xffd78a, 14));

    // 4. Cute red Christmas mailbox & firewood stack near cabin
    const mailbox = new THREE.Group();
    const mPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 8), fenceMat);
    mPost.position.y = 0.47;
    const mBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xc92a3f, roughness: 0.45 })
    );
    mBox.position.y = 1.0;
    const mRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 10), snowTrimMat);
    mRoof.rotation.x = Math.PI / 2;
    mRoof.position.y = 1.15;
    mailbox.add(mPost, mBox, mRoof);
    mailbox.position.set(3.25, 0.24, 2.25);
    mailbox.rotation.y = -0.5;
    this.islandGroup.add(mailbox);

    // Warm light spill pools painted right onto the snow outside the cabin windows
    const spillMat = new THREE.SpriteMaterial({
      map: this.textureFactory.getGlowSprite(),
      color: 0xffc878,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const spill = new THREE.Sprite(spillMat);
    spill.position.set(4.55, 0.65, -0.55);
    spill.scale.set(4.8, 2.2, 1);
    this.islandGroup.add(spill);

    // 5. Adorable little baby penguin wearing a red scarf waddling near snowman!
    const peng = new THREE.Group();
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.6 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xff8c2b, roughness: 0.5 });

    const pBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 8, 12), blackMat);
    pBody.position.y = 0.42;
    const pBelly = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), whiteMat);
    pBelly.scale.set(0.95, 1.32, 0.7);
    pBelly.position.set(0, 0.38, 0.14);
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), blackMat);
    pHead.position.y = 0.8;
    const pBeak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), orangeMat);
    pBeak.rotation.x = Math.PI / 2;
    pBeak.position.set(0, 0.78, 0.24);
    const pScarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.042, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xd93852, roughness: 0.85 })
    );
    pScarf.rotation.x = Math.PI / 2;
    pScarf.position.y = 0.63;
    [-0.08, 0.08].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), whiteMat);
      eye.position.set(ex, 0.84, 0.18);
      peng.add(eye);
    });
    [-0.1, 0.1].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.16), orangeMat);
      foot.position.set(fx, 0.05, 0.08);
      peng.add(foot);
    });
    peng.add(pBody, pBelly, pHead, pBeak, pScarf);
    peng.position.set(-4.35, 0.3, 3.3);
    peng.rotation.y = 0.82;
    this.islandGroup.add(peng);
    this.penguin = peng;
  }

  _buildTreePhotoOrnaments(treePos) {
    // Đúng 6 tấm ảnh duy nhất (khớp 1-1 với 6 thẻ <img> trong #memory-photos của index.html)
    // Treo đều trên cây thông và dùng chung luôn cho World 3, World 5 và World 6!
    const placements = [
      { memIdx: 0, y: 2.38, r: 2.98, angle: Math.PI * 0.42 }, // Ảnh 1: dưới phải mặt trước
      { memIdx: 1, y: 2.58, r: 2.86, angle: Math.PI * 0.74 }, // Ảnh 2: dưới trái mặt trước
      { memIdx: 2, y: 3.98, r: 2.48, angle: Math.PI * 0.28 }, // Ảnh 3: giữa phải
      { memIdx: 3, y: 4.18, r: 2.42, angle: Math.PI * 0.58 }, // Ảnh 4: giữa chính diện
      { memIdx: 4, y: 5.65, r: 1.98, angle: Math.PI * 0.36 }, // Ảnh 5: trên phải
      { memIdx: 5, y: 5.88, r: 1.92, angle: Math.PI * 0.76 }  // Ảnh 6: trên trái
    ];

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xfff5e8,
      emissive: 0xffd09c,
      emissiveIntensity: 0.38,
      roughness: 0.38,
      metalness: 0.14
    });
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xf6cf86,
      roughness: 0.28,
      metalness: 0.82
    });
    const bowMat = new THREE.MeshStandardMaterial({
      color: 0xd93852,
      roughness: 0.45
    });

    const frameGeo = new THREE.BoxGeometry(0.92, 0.84, 0.048);
    const photoGeo = new THREE.PlaneGeometry(0.78, 0.58);
    const stringGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6);

    const group = new THREE.Group();
    group.position.copy(treePos);

    placements.forEach((p, idx) => {
      const mem = MEMORIES_DATA[p.memIdx];
      const painted = this.textureFactory.getMemoryTextureFromImg(
        p.memIdx,
        mem.theme,
        mem.title,
        mem.date
      );

      const pivot = new THREE.Group();
      const ox = Math.cos(p.angle) * p.r;
      const oz = Math.sin(p.angle) * p.r;
      pivot.position.set(ox, p.y, oz);
      // Aim Polaroid cleanly outward away from tree center axis
      pivot.lookAt(ox * 2, p.y - 0.15, oz * 2);

      // Gold hanging ribbon + tiny crimson bow at top hook
      const string = new THREE.Mesh(stringGeo, ribbonMat);
      string.position.y = 0.02;
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.06), bowMat);
      bow.position.set(0, -0.14, 0.03);
      pivot.add(string, bow);

      // Polaroid frame suspended below hook
      const card = new THREE.Group();
      card.position.y = -0.52;
      const frame = new THREE.Mesh(frameGeo, frameMat);
      card.add(frame);

      const photoMat = new THREE.MeshBasicMaterial({
        map: painted.texture,
        color: 0xfffaf2
      });
      const frontPhoto = new THREE.Mesh(photoGeo, photoMat);
      frontPhoto.position.set(0, 0.055, 0.028);
      const backPhoto = new THREE.Mesh(photoGeo, photoMat);
      backPhoto.position.set(0, 0.055, -0.028);
      backPhoto.rotation.y = Math.PI;
      card.add(frontPhoto, backPhoto);

      // Soft warm glow sprite tucking the ornament into the fairy lights
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textureFactory.getGlowSprite(),
          color: idx % 2 === 0 ? 0xffd796 : 0xffb3d2,
          transparent: true,
          opacity: 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      halo.scale.set(1.55, 1.45, 1);
      halo.position.z = -0.04;
      card.add(halo);

      pivot.add(card);
      group.add(pivot);

      this.treePhotoOrnaments.push({
        pivot,
        memIdx: p.memIdx,
        photoMat,
        phase: idx * 0.92,
        baseRotZ: (idx % 2 === 0 ? 1 : -1) * 0.06
      });

      this.registerInteractable({
        object: card,
        type: 'memory',
        label: `Ảnh trên cây thông: ${mem.title}`,
        tooltipOffsetY: 0.72,
        memoryIndex: p.memIdx
      });
    });

    this.islandGroup.add(group);
  }

  replaceMemoryImage(index, imageUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(imageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.treePhotoOrnaments.forEach((item) => {
        if (item.memIdx === index) {
          item.photoMat.map = tex;
          item.photoMat.needsUpdate = true;
        }
      });
    });
  }

  update(elapsed, dt = 0.016) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;

    // Gentle floating island drift
    this.islandGroup.position.y = Math.sin(elapsed * 0.55) * 0.22;

    this.trees.forEach((t) => t.update(elapsed));
    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);
    if (this.snowman) this.snowman.rotation.z = Math.sin(elapsed * 1.1) * 0.025;
    this._updateFlyingSanta(elapsed, dt);

    // Rising chimney smoke
    this.smokePuffs.forEach(({ sprite, phase }) => {
      const cycle = (elapsed * 0.28 + phase) % 1;
      sprite.position.y = 5.05 + cycle * 3.1;
      sprite.position.x = 1.3 + Math.sin(cycle * Math.PI * 2 + elapsed) * 0.35;
      sprite.scale.setScalar(0.45 + cycle * 1.35);
      sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.32;
    });

    // Distant mini islands floating
    this.floatingIslets.forEach((item) => {
      item.mesh.position.y = item.baseY + Math.sin(elapsed * 0.45 + item.phase) * 0.65;
      item.mesh.rotation.y = elapsed * 0.05 + item.phase;
    });

    // Fluffy cloud bank, star halo pulse & waddling baby penguin
    if (this.clouds) {
      this.clouds.forEach((c) => {
        const a = c.angle + elapsed * c.speed;
        c.sp.position.set(Math.cos(a) * c.radius, c.baseY + Math.sin(elapsed * 0.6 + c.angle) * 0.25, Math.sin(a) * c.radius);
      });
    }
    if (this.starHalo) {
      const hs = 3.0 + Math.sin(elapsed * 2.6) * 0.45;
      this.starHalo.scale.set(hs, hs, 1);
    }
    if (this.penguin) {
      this.penguin.rotation.z = Math.sin(elapsed * 3.1) * 0.08;
      this.penguin.position.y = 0.3 + Math.abs(Math.sin(elapsed * 3.1)) * 0.03;
    }

    // Gentle pendulum breeze sway on Polaroid photos hanging on the Christmas tree
    this.treePhotoOrnaments.forEach((item) => {
      item.pivot.rotation.z = item.baseRotZ + Math.sin(elapsed * 1.45 + item.phase) * 0.065;
    });

    // Periodic cheerful Santa "Ho! Ho! Ho!" audio + floating bubble while on World 1
    if (this.isActive && !document.hidden) {
      const now = performance.now();
      if (this.audio?.started) {
        if (!this.santaHoHoArmed) {
          this.santaHoHoArmed = true;
          this.nextSantaHoHoAt = now + 2200;
        } else if (now >= this.nextSantaHoHoAt) {
          this.triggerSantaHoHo();
        }
      }
      if (this.santaBubble && this.santaBubbleMat) {
        const remaining = this.santaBubbleUntil - now;
        if (remaining > 0) {
          const t = 1 - remaining / 3100;
          const fade = t < 0.14 ? t / 0.14 : t > 0.72 ? (1 - t) / 0.28 : 1;
          this.santaBubbleMat.opacity = Math.max(0, Math.min(1, fade));
          this.santaBubble.position.y = 2.65 + t * 0.65;
        } else {
          this.santaBubbleMat.opacity = 0;
        }
      }
    }
  }
}

