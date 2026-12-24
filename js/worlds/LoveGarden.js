import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { GARDEN_STORIES } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createHeartGeometry,
  createRoseBloom,
  createFairyString
} from './WorldShared.js';

export class LoveGarden extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    this.cameraConfig = {
      position: new THREE.Vector3(11.5, 7.2, 16.5),
      target: new THREE.Vector3(0, 2.0, -0.5),
      fov: 48,
      minDistance: 5.5,
      maxDistance: 34,
      minPolarAngle: 0.14,
      maxPolarAngle: Math.PI * 0.48,
      autoRotateSpeed: 0.48,
      forceAutoOrbit: true
    };

    this.floatingHearts = [];
    this.lanterns = [];

    this._buildSkyAndLighting();
    this._buildTerraceAndFountain();
    this._buildRoseArchesAndPath();
    this._buildLanternsAndGazebo();
    this._buildFloatingHearts();
    this._buildCouple();
    this._buildPortal();
    this._buildGardenEnhancements();
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 130);
    this.skyUniforms = sky.uniforms;
    this.skyUniforms.uAuroraIntensity.value = 0.48;
    this.group.add(sky.mesh);

    const hemi = new THREE.HemisphereLight(0xffbad4, 0x3b2248, 1.0);
    this.group.add(hemi);

    const key = new THREE.DirectionalLight(0xffd7b8, 1.35);
    key.position.set(12, 20, 14);
    key.castShadow = !this.quality.isLowEnd;
    key.shadow.mapSize.set(this.quality.shadowMapSize, this.quality.shadowMapSize);
    key.shadow.camera.left = -16;
    key.shadow.camera.right = 16;
    key.shadow.camera.top = 16;
    key.shadow.camera.bottom = -16;
    this.group.add(key);

    const roseRim = new THREE.DirectionalLight(0xff7cb8, 0.78);
    roseRim.position.set(-14, 10, -12);
    this.group.add(roseRim);
  }

  _buildTerraceAndFountain() {
    // Ground circular emerald velvet moss garden bed
    const lawn = new THREE.Mesh(
      new THREE.CylinderGeometry(14.5, 13.8, 1.2, 56),
      new THREE.MeshStandardMaterial({ color: 0x245248, roughness: 0.82, metalness: 0.04, emissive: 0x0b1f1c, emissiveIntensity: 0.35 })
    );
    lawn.position.y = -0.6;
    lawn.receiveShadow = true;
    this.group.add(lawn);

    // Ornate floating stone rim ring
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xede2e8, roughness: 0.55, metalness: 0.12 });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(14.2, 0.38, 12, 64), trimMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.05;
    this.group.add(outerRing);

    // Low glowing balustrade pillars around the terrace
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.abs(Math.sin(a) + 1) < 0.08 && Math.cos(a) < 0.1) continue;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.05, 10), trimMat);
      post.position.set(Math.cos(a) * 13.6, 0.52, Math.sin(a) * 13.6);
      this.group.add(post);

      const capOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 10, 10),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffb3d1 : 0xffe0a6 })
      );
      capOrb.position.set(Math.cos(a) * 13.6, 1.18, Math.sin(a) * 13.6);
      this.group.add(capOrb);
    }

    // Central crystal wish fountain with animated ripple shader
    const fountain = new THREE.Group();
    fountain.position.set(0, 0, 0);

    const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.25, 0.62, 42), trimMat);
    basinOuter.position.y = 0.31;
    basinOuter.receiveShadow = true;
    fountain.add(basinOuter);

    this.waterUniforms = {
      uTime: { value: 0 }
    };
    const waterMat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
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
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float ripple = sin(r * 24.0 - uTime * 3.2) * 0.5 + 0.5;
          vec3 deep = vec3(0.18, 0.14, 0.36);
          vec3 glow = vec3(1.0, 0.65, 0.85);
          vec3 col = mix(deep, glow, ripple * 0.42 + smoothstep(0.55, 0.0, r) * 0.45);
          col += vec3(1.0, 0.9, 0.82) * smoothstep(0.18, 0.0, r) * 0.6;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(3.22, 42), waterMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.y = 0.63;
    fountain.add(waterDisc);

    // Sculpted glowing crystal heart statue rising from fountain center
    const heartSculpt = new THREE.Mesh(
      createHeartGeometry(0.85, 0.35),
      new THREE.MeshStandardMaterial({
        color: 0xff7eb3,
        emissive: 0xff5a9d,
        emissiveIntensity: 0.75,
        roughness: 0.16,
        metalness: 0.25
      })
    );
    heartSculpt.position.y = 2.05;
    this.fountainHeart = heartSculpt;
    fountain.add(heartSculpt);

    const fountainGlow = new THREE.PointLight(0xff8dc2, 3.6, 16, 1.5);
    fountainGlow.position.set(0, 2.3, 0);
    fountain.add(fountainGlow);

    this.group.add(fountain);

    this.registerInteractable({
      object: fountain,
      type: 'story',
      label: 'Đài phun ước nguyện',
      tooltipOffsetY: 3.1,
      data: GARDEN_STORIES.fountain
    });
  }

  _buildRoseArchesAndPath() {
    // Illuminated stepping-stone path of light curving from south to north portal
    const pathGroup = new THREE.Group();
    const glowStepMat = new THREE.MeshBasicMaterial({ color: 0xffd7b0 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf0dbe6, roughness: 0.55 });

    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * 0.5 + (i / 17) * Math.PI * 2;
      const r = 5.4;
      const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.1, 14), stoneMat);
      slab.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r);
      slab.receiveShadow = true;
      pathGroup.add(slab);

      const strip = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 16), glowStepMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
      pathGroup.add(strip);
    }
    this.group.add(pathGroup);

    // Three romantic flowering rose archways encircling the garden
    const rosePalette = [0xe83b6e, 0xff7da4, 0xffb3c8, 0xc92a54];
    const archMat = new THREE.MeshStandardMaterial({ color: 0xf4e8e0, roughness: 0.35, metalness: 0.28 });
    const roseClusterGroup = new THREE.Group();

    const archConfigs = [
      { pos: [0, 0, 7.6], rotY: 0 },
      { pos: [7.6, 0, 0], rotY: Math.PI / 2 },
      { pos: [-7.6, 0, 0], rotY: Math.PI / 2 }
    ];

    archConfigs.forEach((cfg) => {
      const archWrap = new THREE.Group();
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 10, 32, Math.PI), archMat);
      arch.position.y = 2.0;
      archWrap.add(arch);

      [-1, 1].forEach((side) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 10), archMat);
        leg.position.set(side * 2.6, 1.0, 0);
        archWrap.add(leg);
      });

      // Climbing 3D sculpted roses across each arch
      for (let r = 0; r < 14; r++) {
        const ang = (r / 13) * Math.PI;
        const rose = createRoseBloom(rosePalette[r % rosePalette.length], 0.9 + Math.random() * 0.45);
        rose.position.set(
          Math.cos(ang) * 2.6 + (Math.random() - 0.5) * 0.25,
          2.0 + Math.sin(ang) * 2.6 + (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 0.3
        );
        archWrap.add(rose);
      }

      archWrap.position.set(...cfg.pos);
      archWrap.rotation.y = cfg.rotY;
      roseClusterGroup.add(archWrap);
    });

    // Lush circular rose beds around the terrace
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x1f4b44, roughness: 0.9 });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const dist = 8.4 + (i % 2) * 1.4;
      if (Math.abs(Math.cos(a)) < 0.28 && Math.sin(a) < -0.5) continue; // Keep portal entrance clear

      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.7 + Math.random() * 0.35, 10, 8), hedgeMat);
      bush.scale.y = 0.72;
      bush.position.set(Math.cos(a) * dist, 0.35, Math.sin(a) * dist);
      roseClusterGroup.add(bush);

      for (let b = 0; b < 3; b++) {
        const rose = createRoseBloom(rosePalette[(i + b) % rosePalette.length], 0.85 + Math.random() * 0.45);
        rose.position.set(
          Math.cos(a) * dist + (Math.random() - 0.5) * 0.85,
          0.65 + Math.random() * 0.28,
          Math.sin(a) * dist + (Math.random() - 0.5) * 0.85
        );
        roseClusterGroup.add(rose);
      }
    }

    this.group.add(roseClusterGroup);

    this.registerInteractable({
      object: roseClusterGroup,
      type: 'story',
      label: 'Vườn hồng phát sáng',
      tooltipOffsetY: 2.2,
      data: GARDEN_STORIES.roses
    });
  }

  _buildLanternsAndGazebo() {
    const lanternGroup = new THREE.Group();
    const lampPosts = [];

    // 8 floating warm glass lanterns gently drifting around the garden
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25;
      const r = 6.3 + (i % 2) * 3.1;
      const baseY = 2.6 + (i % 3) * 1.35;

      const lan = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.22, 0.62, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffcf8a : 0xffa7cb })
      );
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0x3b2434, roughness: 0.45 })
      );
      cap.position.y = 0.36;
      lan.add(body, cap);
      lan.position.set(Math.cos(a) * r, baseY, Math.sin(a) * r);
      lanternGroup.add(lan);

      this.lanterns.push({ mesh: lan, baseY, phase: i * 0.9, radius: r, angle: a });

      if (i % 2 === 0) {
        lampPosts.push(new THREE.Vector3(Math.cos(a) * r, baseY + 0.4, Math.sin(a) * r));
        const pt = new THREE.PointLight(0xffbe88, 1.5, 10, 2);
        pt.position.copy(lan.position);
        lanternGroup.add(pt);
      }
    }

    // Fairy string overhead linking lanterns
    const fairy = createFairyString([...lampPosts, lampPosts[0].clone()], 0xffe0a6, 30);
    lanternGroup.add(fairy);
    this.group.add(lanternGroup);

    this.registerInteractable({
      object: lanternGroup,
      type: 'story',
      label: 'Đèn lồng hoa đăng',
      tooltipOffsetY: 1.0,
      data: GARDEN_STORIES.lanterns
    });

    // Romantic garden bench on west terrace
    const bench = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4338, roughness: 0.72 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a1f2d, metalness: 0.7, roughness: 0.4 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.65), woodMat);
    seat.position.y = 0.56;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 0.1), woodMat);
    back.position.set(0, 0.96, -0.32);
    back.rotation.x = -0.18;
    bench.add(seat, back);
    [-0.85, 0.85].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.58), ironMat);
      leg.position.set(x, 0.28, 0);
      bench.add(leg);
    });
    bench.position.set(-5.8, 0, 2.2);
    bench.rotation.y = 1.15;
    this.group.add(bench);

    this.registerInteractable({
      object: bench,
      type: 'story',
      label: 'Ghế đá hẹn hò',
      tooltipOffsetY: 1.5,
      data: GARDEN_STORIES.bench
    });
  }

  _buildFloatingHearts() {
    const heartGeo = createHeartGeometry(0.28, 0.24);
    const colors = [0xff7cb3, 0xffa8cb, 0xffd2a6, 0xff4f88];
    const count = this.quality.isLowEnd ? 18 : 30;

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.55,
        roughness: 0.25,
        transparent: true,
        opacity: 0.85
      });
      const heart = new THREE.Mesh(heartGeo, mat);
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.8 + Math.random() * 8.5;
      const startY = 1.2 + Math.random() * 8.5;
      heart.position.set(Math.cos(angle) * radius, startY, Math.sin(angle) * radius);
      heart.scale.setScalar(0.55 + Math.random() * 0.9);
      this.group.add(heart);

      this.floatingHearts.push({
        mesh: heart,
        angle,
        radius,
        speed: 0.16 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        baseY: startY
      });
    }
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'beanie',
      pose: 'holdHands',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(1.5, 0.08, 6.1);
    this.couple.group.rotation.y = Math.PI + 0.22;
    this.group.add(this.couple.group);

    // Gentle warm spotlight hugging the couple
    const coupleFill = new THREE.PointLight(0xffd7c2, 2.2, 8, 1.8);
    coupleFill.position.set(2.2, 2.6, 7.6);
    this.group.add(coupleFill);
  }

  _buildPortal() {
    this.portal = createPortalDoor({
      colorA: 0xffa3d0,
      colorB: 0x9987ff,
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
      label: 'Bước vào Our Memories →',
      tooltipOffsetY: 4.0,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  _buildGardenEnhancements() {
    // 1. Arcing crystal fountain water jets splashing softly into the pool!
    const jetCount = this.quality.isLowEnd ? 48 : 84;
    const jetGeo = new THREE.BufferGeometry();
    const jetPos = new Float32Array(jetCount * 3);
    const jetSeeds = [];
    for (let i = 0; i < jetCount; i++) {
      jetSeeds.push({
        branch: i % 8,
        offset: (i / jetCount) * Math.PI * 2,
        phase: Math.random()
      });
    }
    jetGeo.setAttribute('position', new THREE.BufferAttribute(jetPos, 3));
    this.jetPoints = new THREE.Points(
      jetGeo,
      new THREE.PointsMaterial({
        size: 0.24,
        map: this.textureFactory.getGlowSprite(),
        color: 0xdff5ff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.jetSeeds = jetSeeds;
    this.group.add(this.jetPoints);

    // 2. Warm rose-gold fireflies drifting softly above the rose hedges
    const ffCount = this.quality.isLowEnd ? 28 : 54;
    const ffGeo = new THREE.BufferGeometry();
    const ffPos = new Float32Array(ffCount * 3);
    this.fireflySeeds = [];
    for (let i = 0; i < ffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.2 + Math.random() * 8.6;
      const y = 0.8 + Math.random() * 2.8;
      ffPos[i * 3] = Math.cos(a) * r;
      ffPos[i * 3 + 1] = y;
      ffPos[i * 3 + 2] = Math.sin(a) * r;
      this.fireflySeeds.push({ angle: a, radius: r, baseY: y, phase: Math.random() * Math.PI * 2 });
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        size: 0.34,
        map: this.textureFactory.getGlowSprite(),
        color: 0xffe09c,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.group.add(this.fireflies);

    // 3. Scattered glowing rose petals along the circular walkway
    const petalGeo = new THREE.CircleGeometry(0.14, 7);
    const petalColors = [0xff5b8d, 0xff9ec0, 0xffc8d8, 0xd93b68];
    for (let i = 0; i < 48; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.1 + Math.random() * 3.0;
      const petal = new THREE.Mesh(
        petalGeo,
        new THREE.MeshBasicMaterial({
          color: petalColors[i % petalColors.length],
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide
        })
      );
      petal.rotation.x = -Math.PI / 2;
      petal.rotation.z = Math.random() * Math.PI;
      petal.position.set(Math.cos(a) * r, 0.045, Math.sin(a) * r);
      this.group.add(petal);
    }

    // 4. Romantic light-draped pergola canopy behind the love bench
    const pergola = new THREE.Group();
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4e8e2, roughness: 0.45 });
    [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.8, 10), whiteMat);
      col.position.set(px, 1.4, pz);
      pergola.add(col);
    });
    for (let b = -0.6; b <= 0.65; b += 0.4) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.09), whiteMat);
      beam.position.set(0, 2.84, b);
      pergola.add(beam);
    }
    pergola.add(createFairyString([
      new THREE.Vector3(-1.3, 2.75, 0.65),
      new THREE.Vector3(0, 2.45, 0.65),
      new THREE.Vector3(1.3, 2.75, 0.65)
    ], 0xffd2a8, 12));
    pergola.position.set(-5.8, 0, 2.2);
    pergola.rotation.y = 1.15;
    this.group.add(pergola);

    // 5. Soft misty twilight trees / willow light domes around the outer terrace horizon
    const mistMat = new THREE.SpriteMaterial({
      map: this.textureFactory.getGlowSprite(),
      color: 0xa66298,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const mist = new THREE.Sprite(mistMat);
      mist.position.set(Math.cos(a) * 18.5, 2.2, Math.sin(a) * 18.5);
      mist.scale.set(12, 6, 1);
      this.group.add(mist);
    }
  }

  update(elapsed) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.waterUniforms) this.waterUniforms.uTime.value = elapsed;

    if (this.fountainHeart) {
      this.fountainHeart.rotation.y = elapsed * 0.65;
      this.fountainHeart.position.y = 2.05 + Math.sin(elapsed * 1.9) * 0.14;
    }

    this.lanterns.forEach((l) => {
      l.mesh.position.y = l.baseY + Math.sin(elapsed * 1.15 + l.phase) * 0.28;
      l.mesh.rotation.y = elapsed * 0.3 + l.phase;
    });

    this.floatingHearts.forEach((h) => {
      const y = ((h.baseY + elapsed * h.speed * 1.5) % 10.5) + 0.9;
      const a = h.angle + elapsed * 0.08;
      h.mesh.position.set(
        Math.cos(a) * h.radius + Math.sin(elapsed + h.phase) * 0.25,
        y,
        Math.sin(a) * h.radius + Math.cos(elapsed + h.phase) * 0.25
      );
      h.mesh.rotation.y = elapsed * 0.9 + h.phase;
    });

    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);

    // Animate arcing fountain water jets
    if (this.jetPoints) {
      const pos = this.jetPoints.geometry.attributes.position;
      for (let i = 0; i < this.jetSeeds.length; i++) {
        const s = this.jetSeeds[i];
        const u = (elapsed * 0.92 + s.phase) % 1;
        const a = (s.branch / 8) * Math.PI * 2 + elapsed * 0.14;
        const r = 0.28 + u * 2.55;
        const y = 0.68 + Math.sin(u * Math.PI) * 1.95;
        pos.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      pos.needsUpdate = true;
    }

    // Animate glowing garden fireflies
    if (this.fireflies) {
      const fp = this.fireflies.geometry.attributes.position;
      for (let i = 0; i < this.fireflySeeds.length; i++) {
        const f = this.fireflySeeds[i];
        const a = f.angle + Math.sin(elapsed * 0.4 + f.phase) * 0.14;
        const y = f.baseY + Math.sin(elapsed * 1.3 + f.phase) * 0.45;
        fp.setXYZ(i, Math.cos(a) * f.radius, y, Math.sin(a) * f.radius);
      }
      fp.needsUpdate = true;
    }
  }
}

