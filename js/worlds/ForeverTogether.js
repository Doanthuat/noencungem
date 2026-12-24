import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { MEMORIES_DATA } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createHeartGeometry
} from './WorldShared.js';

export class ForeverTogether extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    this.cameraConfig = {
      position: new THREE.Vector3(0, 6.2, 16.5),
      target: new THREE.Vector3(0, 3.2, -1.5),
      fov: 50,
      minDistance: 5.0,
      maxDistance: 34,
      minPolarAngle: 0.14,
      maxPolarAngle: Math.PI * 0.52,
      autoRotateSpeed: 0.36,
      forceAutoOrbit: true
    };

    this.fireworks = [];
    this.wishLanterns = [];
    this.photoLanterns = [];
    this.autoHeartFireworks = true;
    this.autoHeartIntervalMs = 1000;
    this.lastAutoShotAt = 0;
    this.maxFireworks = this.quality.isLowEnd ? 7 : 12;
    this.isActive = false;

    this._buildSkyAndLighting();
    this._buildCelestialPlatform();
    this._buildWishLanterns();
    this._buildPhotoLanterns();
    this._buildLetterPedestal();
    this._buildCouple();
    this._buildReturnPortal();
  }

  onEnter() {
    this.isActive = true;
    this.lastAutoShotAt = performance.now();
    // Launch a celebratory heart firework immediately on arrival
    if (this.autoHeartFireworks) {
      this.launchFirework(new THREE.Vector3(-4.2, 11.8, -10.5), 'heart', 0xff85bc);
    }
  }

  onExit() {
    this.isActive = false;
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 150);
    this.skyUniforms = sky.uniforms;
    this.skyUniforms.uAuroraIntensity.value = 0.52;
    this.group.add(sky.mesh);

    const hemi = new THREE.HemisphereLight(0xffcbdf, 0x1c2148, 0.92);
    this.group.add(hemi);

    const key = new THREE.DirectionalLight(0xffe0c2, 1.35);
    key.position.set(10, 18, 12);
    this.group.add(key);

    const warmCenter = new THREE.PointLight(0xffc99e, 3.6, 22, 1.4);
    warmCenter.position.set(0, 3.4, 0);
    this.group.add(warmCenter);
  }

  _buildCelestialPlatform() {
    // Sea of glowing soft drifting twilight clouds underneath
    const cloudMat = new THREE.SpriteMaterial({
      map: this.textureFactory.getGlowSprite(),
      color: 0x3b356e,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    for (let i = 0; i < 28; i++) {
      const sp = new THREE.Sprite(cloudMat);
      const a = (i / 28) * Math.PI * 2;
      const r = 12 + Math.random() * 28;
      sp.position.set(Math.cos(a) * r, -5.5 - Math.random() * 3.5, Math.sin(a) * r);
      sp.scale.set(22 + Math.random() * 14, 7 + Math.random() * 4, 1);
      this.group.add(sp);
    }

    // Multi-tiered floating celestial star-compass mosaic & gold stage
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0x363069,
      roughness: 0.28,
      metalness: 0.45,
      emissive: 0x1d1745,
      emissiveIntensity: 0.68
    });
    const whiteMarbleMat = new THREE.MeshStandardMaterial({
      color: 0xf4ecf7,
      roughness: 0.28,
      metalness: 0.2,
      emissive: 0x45355e,
      emissiveIntensity: 0.22
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf94,
      roughness: 0.25,
      metalness: 0.85,
      emissive: 0x8f5b28,
      emissiveIntensity: 0.28
    });

    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 7.6, 0.52, 64), marbleMat);
    tier1.position.y = -0.26;
    const tier2 = new THREE.Mesh(
      new THREE.CylinderGeometry(4.8, 5.2, 0.24, 48),
      new THREE.MeshStandardMaterial({
        map: this.textureFactory.getCelestialFloorTexture(),
        emissiveMap: this.textureFactory.getCelestialFloorTexture(),
        emissive: 0xffffff,
        emissiveIntensity: 0.52,
        roughness: 0.28,
        metalness: 0.4
      })
    );
    tier2.position.y = 0.12;
    this.group.add(tier1, tier2);

    // Scattered glowing rose petals around the embracing couple
    const petalGeo = new THREE.CircleGeometry(0.13, 7);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
      const r = 1.2 + Math.random() * 2.8;
      const p = new THREE.Mesh(
        petalGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff7eb3 : 0xffd0df,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide
        })
      );
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = Math.random() * Math.PI;
      p.position.set(Math.cos(a) * r, 0.25, Math.sin(a) * r);
      this.group.add(p);
    }

    // Concentric radiant golden light rings
    [4.9, 7.9, 8.25].forEach((r, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, idx === 1 ? 0.08 : 0.045, 10, 72),
        new THREE.MeshBasicMaterial({ color: idx === 2 ? 0xffa6cb : 0xffdfa8 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = idx === 0 ? 0.25 : 0.04;
      this.group.add(ring);
    });

    // Grand sleek liquid-gold celestial heart arch (smooth TubeGeometry, zero diagonal wireframe clutter!)
    const heartPts = [];
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.25;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.25;
      heartPts.push(new THREE.Vector3(hx, hy, 0));
    }
    const heartCurve = new THREE.CatmullRomCurve3(heartPts, true);
    this.heroArch = new THREE.Group();
    const outerTube = new THREE.Mesh(
      new THREE.TubeGeometry(heartCurve, 96, 0.14, 16, true),
      new THREE.MeshStandardMaterial({
        color: 0xffe4bd,
        emissive: 0xffa6cf,
        emissiveIntensity: 0.82,
        roughness: 0.2,
        metalness: 0.72
      })
    );
    const innerHalo = new THREE.Mesh(
      new THREE.TubeGeometry(heartCurve, 96, 0.055, 10, true),
      new THREE.MeshBasicMaterial({ color: 0xfff5e6 })
    );
    innerHalo.scale.setScalar(0.86);
    this.heroArch.add(outerTube, innerHalo);
    this.heroArch.position.set(0, 4.35, -3.9);
    this.group.add(this.heroArch);

    // Radiant floating "MERRY CHRISTMAS" calligraphy banner suspended above the neon heart arch!
    const bannerTex = this.textureFactory.getBannerTexture('MERRY CHRISTMAS');
    this.christmasBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.62),
      new THREE.MeshBasicMaterial({
        map: bannerTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    this.christmasBanner.position.set(0, 8.95, -4.1);
    this.group.add(this.christmasBanner);

    // Ring of elegant fluted white-and-gold marble columns with glowing orbs & gold caps
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      if (Math.abs(Math.sin(a) + 1) < 0.12 && Math.abs(Math.cos(a)) < 0.45) continue;
      const colGroup = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 16), goldMat);
      base.position.y = 0.12;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.95, 16), whiteMarbleMat);
      shaft.position.y = 1.15;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.18, 16), goldMat);
      cap.position.y = 2.18;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 14, 14),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffe0a6 : 0xffa6cc })
      );
      orb.position.y = 2.48;
      colGroup.add(base, shaft, cap, orb);
      colGroup.position.set(Math.cos(a) * 7.2, 0.0, Math.sin(a) * 7.2);
      this.group.add(colGroup);
    }
  }

  _buildWishLanterns() {
    const count = this.quality.isLowEnd ? 18 : 34;
    const lanternGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8);
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffcc88 });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(lanternGeo, lanternMat);
      const a = Math.random() * Math.PI * 2;
      const r = 9 + Math.random() * 24;
      const y = -2 + Math.random() * 24;
      mesh.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      this.group.add(mesh);
      this.wishLanterns.push({
        mesh,
        baseX: mesh.position.x,
        baseZ: mesh.position.z,
        speed: 0.45 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  _buildPhotoLanterns() {
    // Glowing floating Polaroid-lantern memory photos rising continuously into the night sky
    const count = this.quality.isLowEnd ? 8 : 12;
    const frameW = 1.92;
    const frameH = 1.66;
    const photoW = 1.64;
    const photoH = 1.24;

    // Load directly from real <img data-memory-index="..."> elements in index.html!
    const memoryMaterials = MEMORIES_DATA.map((mem, idx) => {
      const painted = this.textureFactory.getMemoryTextureFromImg(idx, mem.theme, mem.title, mem.date);
      return {
        map: painted.texture
      };
    });

    const frameGeo = new THREE.BoxGeometry(frameW, frameH, 0.06);
    const photoGeo = new THREE.PlaneGeometry(photoW, photoH);
    const flameGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const stringGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6);

    for (let i = 0; i < count; i++) {
      const memIdx = i % MEMORIES_DATA.length;
      const mem = MEMORIES_DATA[memIdx];
      const lantern = new THREE.Group();

      // Soft golden-cream translucent lantern frame (visible from 360°)
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xfff0dc,
        emissive: 0xffc68f,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.25,
        transparent: true,
        opacity: 0.92
      });
      const frame = new THREE.Mesh(frameGeo, frameMat);
      lantern.add(frame);

      // Front + back photo planes so memories glow from every 360° orbit angle!
      const photoMat = new THREE.MeshBasicMaterial({
        map: memoryMaterials[memIdx].map,
        color: 0xfff6ec,
        transparent: true,
        opacity: 0.96
      });
      const frontPhoto = new THREE.Mesh(photoGeo, photoMat);
      frontPhoto.position.set(0, 0.08, 0.036);
      const backPhoto = new THREE.Mesh(photoGeo, photoMat);
      backPhoto.position.set(0, 0.08, -0.036);
      backPhoto.rotation.y = Math.PI;
      lantern.add(frontPhoto, backPhoto);

      // Warm paper-lantern halo glow sprite behind the card
      const haloMat = new THREE.SpriteMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: i % 2 === 0 ? 0xffcf94 : 0xffa6ca,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(3.5, 3.1, 1);
      lantern.add(halo);

      // Delicate hanging golden lantern light tassel beneath the Polaroid border
      const threadMat = new THREE.MeshBasicMaterial({ color: 0xffdfa8, transparent: true, opacity: 0.65 });
      const thread = new THREE.Mesh(stringGeo, threadMat);
      thread.position.y = -frameH * 0.5 - 0.16;
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe49e, transparent: true, opacity: 0.95 });
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.y = -frameH * 0.5 - 0.34;
      lantern.add(thread, flame);

      // Balance photo lanterns symmetrically across left, center-back, and right sky!
      const angle = -Math.PI * 0.94 + (i / (count - 1)) * (Math.PI * 0.88);
      const radius = 10.5 + (i % 3) * 3.1;
      const startY = -0.2 + ((i * 5) % count) * (20.2 / count);
      const baseX = Math.cos(angle) * radius;
      const baseZ = Math.sin(angle) * radius - 3.2;

      lantern.position.set(baseX, startY, baseZ);
      lantern.scale.setScalar(0.86 + (i % 3) * 0.16);
      this.group.add(lantern);

      this.photoLanterns.push({
        group: lantern,
        memIdx,
        baseX,
        baseZ,
        y: startY,
        speed: 0.62 + (i % 4) * 0.16,
        phase: i * 1.13,
        frameMat,
        photoMat,
        haloMat,
        flameMat,
        threadMat
      });

      this.registerInteractable({
        object: lantern,
        type: 'memory',
        label: `Kỷ niệm: ${mem.title}`,
        tooltipOffsetY: 1.25,
        memoryIndex: memIdx
      });
    }
  }

  replaceMemoryImage(index, imageUrl) {
    const loader = new THREE.TextureLoader();
    loader.load(imageUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      this.photoLanterns.forEach((item) => {
        if (item.memIdx === index) {
          item.photoMat.map = tex;
          item.photoMat.needsUpdate = true;
        }
      });
    });
  }

  _buildLetterPedestal() {
    const ped = new THREE.Group();
    ped.position.set(2.45, 0.24, 1.85);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4ecf7, roughness: 0.26, metalness: 0.2, emissive: 0x3b2c54, emissiveIntensity: 0.22 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4cf94, roughness: 0.25, metalness: 0.85, emissive: 0x8f5b28, emissiveIntensity: 0.28 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.16, 18), goldMat);
    base.position.y = 0.08;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.05, 18), whiteMat);
    pillar.position.y = 0.66;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.14, 18), goldMat);
    crown.position.y = 1.24;
    ped.add(base, pillar, crown);

    // Floating glowing envelope / love crystal above pedestal
    const envelope = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.44, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0xfff0df,
        emissive: 0xffc694,
        emissiveIntensity: 0.65,
        roughness: 0.2
      })
    );
    envelope.position.y = 1.65;
    this.letterEnvelope = envelope;
    ped.add(envelope);

    const seal = new THREE.Mesh(
      createHeartGeometry(0.12, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xff5a94 })
    );
    seal.position.set(0, 1.65, 0.06);
    this.letterSeal = seal;
    ped.add(seal);

    this.group.add(ped);

    this.registerInteractable({
      object: ped,
      type: 'letter',
      label: 'Đọc Lời Chúc Giáng Sinh ♥',
      tooltipOffsetY: 2.35
    });
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'santa',
      pose: 'embrace',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(0, 0.26, 0.2);
    this.group.add(this.couple.group);
  }

  _buildReturnPortal() {
    this.portal = createPortalDoor({
      colorA: 0xaee6ff,
      colorB: 0xffd79e,
      radius: 1.25,
      height: 2.85
    });
    this.portal.group.position.set(-5.8, 0.0, 2.2);
    this.portal.group.rotation.y = 1.15;
    this.group.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(-5.8, 3.35, 2.2);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Quay lại Christmas Island ↺',
      tooltipOffsetY: 3.3,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  onEmptyClick(ray) {
    // Tapping anywhere in the sky launches a dazzling custom Heart Firework right there!
    const target = ray.origin.clone().addScaledVector(ray.direction, 24);
    target.y = THREE.MathUtils.clamp(target.y, 7.5, 20);
    const palette = [0xff7cb8, 0xffd48a, 0x95e3ff, 0xffa6e8];
    const color = palette[Math.floor(Math.random() * palette.length)];
    this.launchFirework(target, 'heart', color);
  }

  launchRandomHeartFirework() {
    const colors = [0xff84bc, 0xffd78a, 0xff5fa2, 0xffb2da, 0xff9d7a, 0x95e3ff];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const pos = new THREE.Vector3(
      (Math.random() - 0.5) * 18,
      9.8 + Math.random() * 6.8,
      -10 - Math.random() * 9
    );
    this.launchFirework(pos, 'heart', color);
  }

  toggleAutoHeartFireworks(forceState) {
    this.autoHeartFireworks = typeof forceState === 'boolean' ? forceState : !this.autoHeartFireworks;
    if (this.autoHeartFireworks) {
      this.lastAutoShotAt = performance.now();
      this.launchRandomHeartFirework();
    }
    return this.autoHeartFireworks;
  }

  launchFirework(centerPos, shape = 'sphere', colorHex = 0xff9ec4) {
    // Keep active particle bursts capped so 1s auto fireworks stay smooth on mobile
    while (this.fireworks.length >= this.maxFireworks) {
      const oldest = this.fireworks.shift();
      this.group.remove(oldest.points);
      oldest.points.geometry.dispose();
      oldest.points.material.dispose();
    }

    const scale = this.quality.fireworkScale;
    const count = Math.floor((shape === 'heart' ? 170 : 140) * scale);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const baseColor = new THREE.Color(colorHex);
    const goldColor = new THREE.Color(0xfff0c4);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = centerPos.x;
      pos[i3 + 1] = centerPos.y;
      pos[i3 + 2] = centerPos.z;

      if (shape === 'heart') {
        // Parametric glowing 3D heart firework burst!
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const speed = 0.28 + Math.random() * 0.06;
        vel[i3] = hx * speed;
        vel[i3 + 1] = hy * speed;
        vel[i3 + 2] = (Math.random() - 0.5) * 1.4;
      } else {
        // Spherical glowing peony burst
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 3.2 + Math.random() * 4.5;
        vel[i3] = Math.sin(phi) * Math.cos(theta) * speed;
        vel[i3 + 1] = Math.cos(phi) * speed;
        vel[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      }

      const c = i % 3 === 0 ? goldColor : baseColor;
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.58,
      map: this.textureFactory.getGlowSprite(),
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.group.add(points);

    this.fireworks.push({ points, vel, life: 1.0, decay: 0.42 + Math.random() * 0.14 });
    if (this.isActive) this.audio?.playFireworkBurst();
  }

  update(elapsed, dt) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.heroArch) {
      this.heroArch.rotation.y = Math.sin(elapsed * 0.35) * 0.14;
      const beat = 1 + Math.sin(elapsed * 2.1) * 0.03;
      this.heroArch.scale.setScalar(beat);
    }
    if (this.christmasBanner) {
      this.christmasBanner.position.y = 8.95 + Math.sin(elapsed * 1.1) * 0.16;
    }

    if (this.letterEnvelope && this.letterSeal) {
      const ly = 1.65 + Math.sin(elapsed * 2.0) * 0.12;
      this.letterEnvelope.position.y = ly;
      this.letterEnvelope.rotation.y = Math.sin(elapsed * 0.9) * 0.35;
      this.letterSeal.position.y = ly;
      this.letterSeal.rotation.y = this.letterEnvelope.rotation.y;
    }

    // Rising wish lanterns
    this.wishLanterns.forEach((l) => {
      l.mesh.position.y = ((l.mesh.position.y + dt * l.speed + 2) % 26) - 2;
      l.mesh.position.x = l.baseX + Math.sin(elapsed * 0.6 + l.phase) * 0.9;
    });

    // Rising glowing photo lanterns drifting gently like paper sky lanterns
    const minY = -1.2;
    const maxY = 22.8;
    const spanY = maxY - minY;
    this.photoLanterns.forEach((p) => {
      p.y += dt * p.speed;
      if (p.y > maxY) p.y -= spanY;
      const swayX = Math.sin(elapsed * 0.48 + p.phase) * 1.1;
      const swayZ = Math.cos(elapsed * 0.36 + p.phase) * 0.65;
      p.group.position.set(p.baseX + swayX, p.y, p.baseZ + swayZ);

      // Face gracefully toward the front viewer center while gently rocking in the breeze
      p.group.lookAt(0, p.y + 0.6, 16);
      p.group.rotation.z += Math.sin(elapsed * 0.95 + p.phase) * 0.085;

      // Silky fade-in near horizon & fade-out high among the stars
      const fadeIn = THREE.MathUtils.smoothstep(p.y, minY, minY + 3.0);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(p.y, maxY - 4.2, maxY);
      const alpha = fadeIn * fadeOut;

      p.frameMat.opacity = 0.92 * alpha;
      p.photoMat.opacity = 0.96 * alpha;
      p.haloMat.opacity = 0.38 * alpha * (0.88 + 0.12 * Math.sin(elapsed * 2.5 + p.phase));
      p.flameMat.opacity = 0.95 * alpha;
      p.threadMat.opacity = 0.62 * alpha;
    });

    // Auto-launch 1 glowing heart firework every 1.0 real second (independent of FPS!)
    if (this.isActive && this.autoHeartFireworks && !document.hidden) {
      const now = performance.now();
      if (now - this.lastAutoShotAt >= this.autoHeartIntervalMs) {
        this.lastAutoShotAt = now;
        this.launchRandomHeartFirework();
      }
    }

    // Step active fireworks physics
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life -= dt * fw.decay;
      if (fw.life <= 0) {
        this.group.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(i, 1);
        continue;
      }

      const posAttr = fw.points.geometry.attributes.position;
      const arr = posAttr.array;
      const v = fw.vel;
      for (let j = 0; j < v.length; j += 3) {
        arr[j] += v[j] * dt;
        arr[j + 1] += v[j + 1] * dt;
        arr[j + 2] += v[j + 2] * dt;
        v[j] *= 0.975;
        v[j + 1] = v[j + 1] * 0.975 - 1.9 * dt;
        v[j + 2] *= 0.975;
      }
      posAttr.needsUpdate = true;
      fw.points.material.opacity = Math.pow(fw.life, 1.35);
    }

    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);
  }
}

