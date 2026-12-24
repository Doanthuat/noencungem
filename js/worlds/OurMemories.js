import * as THREE from 'three';
import gsap from 'gsap';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { MEMORIES_DATA } from '../data/loveContent.js';
import { createSkyDome, createPortalDoor } from './WorldShared.js';

export class OurMemories extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    this.cameraConfig = {
      position: new THREE.Vector3(0, 4.9, 15.8),
      target: new THREE.Vector3(0, 2.5, -1.2),
      fov: 50,
      minDistance: 3.5,
      maxDistance: 24,
      minPolarAngle: 0.2,
      maxPolarAngle: Math.PI * 0.54,
      autoRotateSpeed: 0.3,
      forceAutoOrbit: true
    };

    this.frames = [];
    this.memoryDataUrls = [];

    this._buildSkyAndLighting();
    this._buildGalleryHall();
    this._buildMemoryFrames();
    this._buildCouple();
    this._buildPortal();
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 130);
    this.skyUniforms = sky.uniforms;
    this.skyUniforms.uAuroraIntensity.value = 0.55;
    this.group.add(sky.mesh);

    const hemi = new THREE.HemisphereLight(0xd9c9ff, 0x1c1738, 0.9);
    this.group.add(hemi);

    const key = new THREE.DirectionalLight(0xffe6d8, 1.3);
    key.position.set(8, 14, 12);
    this.group.add(key);

    const violet = new THREE.PointLight(0x9a7eff, 3.0, 26, 1.4);
    violet.position.set(-7, 6, -4);
    this.group.add(violet);

    const rose = new THREE.PointLight(0xff96c8, 2.6, 26, 1.4);
    rose.position.set(7, 5, 4);
    this.group.add(rose);
  }

  _buildGalleryHall() {
    // Sleek luminous indigo-violet obsidian mirror gallery floor disc
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(12.2, 11.4, 0.4, 64),
      new THREE.MeshStandardMaterial({
        color: 0x2a2350,
        roughness: 0.26,
        metalness: 0.55,
        emissive: 0x161233,
        emissiveIntensity: 0.65
      })
    );
    floor.position.y = -0.2;
    this.group.add(floor);

    // Concentric glowing golden memory timeline rings embedded in the floor
    [2.6, 5.2, 7.6, 10.6].forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, idx === 2 ? 0.055 : 0.028, 8, 72),
        new THREE.MeshBasicMaterial({
          color: idx % 2 === 0 ? 0xffd79e : 0xc0a3ff,
          transparent: true,
          opacity: 0.65
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.03;
      this.group.add(ring);
    });

    // Clean, balanced concentric floating halo chandelier overhead (no tangled diagonal lines!)
    this.astrolabe = new THREE.Group();
    this.astrolabe.position.y = 7.9;
    const astroMat = new THREE.MeshBasicMaterial({
      color: 0xffd8a8,
      transparent: true,
      opacity: 0.52
    });
    [3.2, 5.2, 7.6].forEach((rad, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, i === 1 ? 0.042 : 0.025, 8, 72), astroMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = i * 0.55;
      this.astrolabe.add(ring);
    });
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xffe4b0 : 0xffb3da })
      );
      gem.position.set(Math.cos(a) * 5.2, 0.55, Math.sin(a) * 5.2);
      this.astrolabe.add(gem);
    }
    this.group.add(this.astrolabe);

    // Subtle floating outer starlight ribbon ring
    const curvePts = [];
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const a = u * Math.PI * 2;
      curvePts.push(new THREE.Vector3(Math.cos(a) * 9.8, 1.3 + Math.sin(a * 3) * 0.7, Math.sin(a) * 9.8));
    }
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts, true), 96, 0.028, 6, true),
      new THREE.MeshBasicMaterial({ color: 0xffb3d6, transparent: true, opacity: 0.28 })
    );
    this.group.add(ribbon);
    this.ribbon = ribbon;
  }

  _buildMemoryFrames() {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf92,
      roughness: 0.26,
      metalness: 0.85,
      emissive: 0x6b4720,
      emissiveIntensity: 0.2
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: 0x382d5e,
      roughness: 0.42,
      metalness: 0.55,
      emissive: 0x1d1638,
      emissiveIntensity: 0.4
    });

    const radius = 8.4;
    const count = MEMORIES_DATA.length;

    // Fan the 6 floating frames around the rear & sides (leaving front +Z completely open for hero camera!)
    const arcAngles = [
      Math.PI * 0.22,
      -Math.PI * 0.08,
      -Math.PI * 0.34,
      -Math.PI * 0.66,
      -Math.PI * 0.92,
      Math.PI * 0.78
    ];

    MEMORIES_DATA.forEach((mem, idx) => {
      const angle = arcAngles[idx];
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const baseY = 3.1 + (idx % 2 === 0 ? 0.32 : -0.18);

      const frameGroup = new THREE.Group();
      frameGroup.position.set(x, baseY, z);
      frameGroup.lookAt(0, baseY, 0);

      // Ornate gilded outer border frame
      const fw = 3.6;
      const fh = 2.7;
      const outer = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.36, fh + 0.36, 0.16), goldMat.clone());
      outer.position.z = -0.06;
      frameGroup.add(outer);

      // Soft golden emissive back trim plate + ornate corner studs
      const backTrim = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.58, 32),
        new THREE.MeshBasicMaterial({ color: 0xffd7a8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      backTrim.position.set(0, 0, -0.2);
      frameGroup.add(backTrim);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
        stud.position.set(sx * (fw * 0.5 + 0.14), sy * (fh * 0.5 + 0.14), 0.04);
        frameGroup.add(stud);
      });

      // Top gallery picture-light glow bar casting romantic warmth onto artwork
      const picBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.06, 0.09),
        new THREE.MeshBasicMaterial({ color: 0xffe4b2 })
      );
      picBar.position.set(0, fh * 0.5 + 0.22, 0.12);
      frameGroup.add(picBar);

      // Real <img>-backed memory texture (fallback to procedural painting if missing)
      const painted = this.textureFactory.getMemoryTextureFromImg(idx, mem.theme, mem.title, mem.date);
      this.memoryDataUrls[idx] = painted.dataUrl;

      // Glowing milestone date badge resting right on the gallery floor below each frame
      const shortDate = mem.date.replace(' Tháng ', '.');
      const dateBadge = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 0.42),
        new THREE.MeshBasicMaterial({
          map: this.textureFactory.getDateBadgeTexture(shortDate),
          transparent: true,
          side: THREE.DoubleSide
        })
      );
      dateBadge.position.set(Math.cos(angle) * (radius - 1.0), 0.24, Math.sin(angle) * (radius - 1.0));
      dateBadge.lookAt(0, 0.24, 0);
      this.group.add(dateBadge);

      const artMat = new THREE.MeshStandardMaterial({
        map: painted.texture,
        emissiveMap: painted.texture,
        emissive: 0xffffff,
        emissiveIntensity: 0.36,
        roughness: 0.28,
        metalness: 0.05
      });
      const art = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), artMat);
      art.position.z = 0.03;
      frameGroup.add(art);

      // Subtle warm glow behind the painting so both sides feel designed
      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.18, fh + 0.18, 0.14), backMat);
      backPanel.position.z = -0.1;
      frameGroup.add(backPanel);

      // Thin luminous halo ring floating above frame
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.02, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe2aa })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, fh * 0.5 + 0.45, 0);
      frameGroup.add(halo);

      // Floating light pedestal dot beneath each frame
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.45, baseY - 0.8, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xc2a8ff,
          transparent: true,
          opacity: 0.12,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      beam.position.set(0, -fh * 0.5 - (baseY - 0.8) * 0.5 + 0.2, 0);
      frameGroup.add(beam);

      this.group.add(frameGroup);

      const frameEntry = {
        group: frameGroup,
        outer,
        art,
        artMat,
        baseY,
        phase: idx * 1.15,
        index: idx,
        mem
      };
      this.frames.push(frameEntry);

      this.registerInteractable({
        object: frameGroup,
        type: 'memory',
        label: `Xem kỷ niệm: ${mem.title}`,
        tooltipOffsetY: 1.9,
        memoryIndex: idx,
        frameEntry,
        onHover: (hovered) => {
          gsap.to(frameGroup.scale, {
            x: hovered ? 1.07 : 1.0,
            y: hovered ? 1.07 : 1.0,
            z: hovered ? 1.07 : 1.0,
            duration: 0.28
          });
          gsap.to(outer.material, {
            emissiveIntensity: hovered ? 0.65 : 0.2,
            duration: 0.28
          });
        }
      });
    });
  }

  // Allow user to upload their real photo onto any 3D floating frame live!
  replaceMemoryImage(index, imageUrl) {
    const entry = this.frames[index];
    if (!entry) return;
    const loader = new THREE.TextureLoader();
    loader.load(imageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      entry.artMat.map = tex;
      entry.artMat.emissiveMap = tex;
      entry.artMat.needsUpdate = true;
      this.memoryDataUrls[index] = imageUrl;
    });
  }

  getFrameFocusPose(index) {
    const entry = this.frames[index];
    const target = entry.group.position.clone();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(entry.group.quaternion);
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const dist = aspect < 0.85 ? 7.4 : aspect < 1.2 ? 6.2 : 5.4;
    const camPos = target.clone().addScaledVector(forward, dist);
    camPos.y += 0.12;
    return { camPos, target };
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'beanie',
      pose: 'holdHands',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(0, 0.04, 0);
    this.group.add(this.couple.group);
  }

  _buildPortal() {
    this.portal = createPortalDoor({
      colorA: 0xa48eff,
      colorB: 0x73e0ff,
      radius: 1.55,
      height: 3.45
    });
    this.portal.group.position.set(0, 0.0, -10.8);
    this.group.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(0, 4.2, -10.8);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Bước vào Romantic Universe →',
      tooltipOffsetY: 4.0,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  update(elapsed) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.astrolabe) this.astrolabe.rotation.y = elapsed * 0.14;
    if (this.ribbon) this.ribbon.rotation.y = -elapsed * 0.045;

    this.frames.forEach((f) => {
      f.group.position.y = f.baseY + Math.sin(elapsed * 1.15 + f.phase) * 0.18;
    });

    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);
  }
}

