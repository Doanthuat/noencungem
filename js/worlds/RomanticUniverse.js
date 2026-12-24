import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { UNIVERSE_STORIES } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createHeartGeometry,
  createLantern
} from './WorldShared.js';

export class RomanticUniverse extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    this.cameraConfig = {
      position: new THREE.Vector3(6.5, 4.6, 13.8),
      target: new THREE.Vector3(0, 2.5, -2.5),
      fov: 52,
      minDistance: 4.5,
      maxDistance: 38,
      minPolarAngle: 0.14,
      maxPolarAngle: Math.PI * 0.62,
      autoRotateSpeed: 0.44,
      forceAutoOrbit: true
    };

    this.moons = [];
    this.shootingStars = [];

    this._buildSkyAndLighting();
    this._buildSpiralGalaxy();
    this._buildStarfield();
    this._buildHeartPlanet();
    this._buildLittlePlanetoid();
    this._buildShootingStars();
    this._buildCouple();
    this._buildPortal();
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 160);
    this.skyUniforms = sky.uniforms;
    this.skyUniforms.uAuroraIntensity.value = 0.25;
    this.group.add(sky.mesh);

    const hemi = new THREE.HemisphereLight(0xb2c8ff, 0x3b1f54, 0.78);
    this.group.add(hemi);

    // Rose nebula bounce light from the giant heart planet
    const planetKey = new THREE.PointLight(0xff84bc, 5.2, 65, 1.15);
    planetKey.position.set(0, 7.5, -11);
    this.group.add(planetKey);

    const rimCyan = new THREE.DirectionalLight(0x88dcff, 1.05);
    rimCyan.position.set(-16, 14, 10);
    this.group.add(rimCyan);
  }

  _buildSpiralGalaxy() {
    const count = this.quality.galaxyCount;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const cInner = new THREE.Color(0xffe0b2);
    const cMid = new THREE.Color(0xff7cb8);
    const cOuter = new THREE.Color(0x6bd4ff);
    const branches = 4;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = Math.pow(Math.random(), 0.72) * 58 + 4;
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const spin = r * 0.11;
      const spread = (Math.random() - 0.5) * (0.45 + r * 0.085);
      const spreadY = (Math.random() - 0.5) * (1.8 + r * 0.09);

      pos[i3] = Math.cos(branchAngle + spin) * r + spread * 3.2;
      pos[i3 + 1] = spreadY;
      pos[i3 + 2] = Math.sin(branchAngle + spin) * r + (Math.random() - 0.5) * (0.45 + r * 0.085) * 3.2;

      const t = Math.min(r / 58, 1);
      const color = t < 0.45
        ? cInner.clone().lerp(cMid, t / 0.45)
        : cMid.clone().lerp(cOuter, (t - 0.45) / 0.55);

      col[i3] = color.r;
      col[i3 + 1] = color.g;
      col[i3 + 2] = color.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.32,
      map: this.textureFactory.getGlowSprite(),
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.galaxy = new THREE.Points(geo, mat);
    this.galaxy.position.set(0, 6.2, -16.5);
    this.galaxy.rotation.x = 0.46;
    this.galaxy.rotation.z = -0.22;
    this.group.add(this.galaxy);
  }

  _buildStarfield() {
    const count = this.quality.starCount;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tints = [0xffffff, 0xffe4c4, 0xcbe8ff, 0xffc4e0];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const r = 42 + Math.random() * 88;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i3 + 1] = r * Math.cos(phi);
      pos[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = new THREE.Color(tints[i % tints.length]);
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.textureFactory.getGlowSprite(),
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.starfield = new THREE.Points(geo, mat);
    this.group.add(this.starfield);
  }

  _buildHeartPlanet() {
    this.heartPlanetGroup = new THREE.Group();
    this.heartPlanetGroup.position.set(0, 6.2, -16.5);

    this.planetUniforms = {
      uTime: { value: 0 }
    };

    const planetMat = new THREE.ShaderMaterial({
      uniforms: this.planetUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          vec4 mv = viewMatrix * wp;
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vPos;
        varying vec3 vViewDir;
        void main() {
          float swirl = sin(vPos.x * 1.15 + uTime * 0.45) * cos(vPos.y * 0.95 - uTime * 0.35);
          float band = sin(vPos.y * 1.8 + swirl * 1.8 + uTime * 0.25) * 0.5 + 0.5;
          vec3 coreA = vec3(0.76, 0.12, 0.42);
          vec3 coreB = vec3(1.0, 0.38, 0.64);
          vec3 gold = vec3(1.0, 0.82, 0.58);

          float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.2);
          float diffuse = max(dot(vNormal, normalize(vec3(0.4, 0.6, 0.9))), 0.18);
          vec3 col = mix(coreA, coreB, band) * (0.48 + 0.58 * diffuse);
          col = mix(col, gold, fresnel * 0.62);
          float heartbeat = 0.88 + 0.08 * pow(max(sin(uTime * 2.4), 0.0), 6.0);
          gl_FragColor = vec4(col * heartbeat, 1.0);
        }
      `
    });

    const heartMesh = new THREE.Mesh(createHeartGeometry(3.85, 1.25), planetMat);
    this.heartPlanetGroup.add(heartMesh);
    this.heartPlanetMesh = heartMesh;

    // Soft radiant planetary aura sprite
    const aura = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: 0xff8ec6,
        transparent: true,
        opacity: 0.46,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    aura.scale.set(22, 22, 1);
    this.heartPlanetGroup.add(aura);

    // Tilted luminous planetary rings
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd5aa,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide
    });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(6.2, 7.3, 84), ringMat);
    r1.rotation.x = Math.PI / 2 - 0.36;
    r1.rotation.y = 0.22;
    const r2 = new THREE.Mesh(new THREE.RingGeometry(7.65, 7.9, 84), new THREE.MeshBasicMaterial({
      color: 0x99e0ff,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    }));
    r2.rotation.copy(r1.rotation);
    this.heartPlanetGroup.add(r1, r2);

    // Orbiting sparkling dust particles running directly along the tilted planetary rings!
    const rdCount = this.quality.isLowEnd ? 110 : 220;
    const rdPos = new Float32Array(rdCount * 3);
    const rdCol = new Float32Array(rdCount * 3);
    const cG = new THREE.Color(0xffe0b2);
    const cC = new THREE.Color(0x9be6ff);
    for (let i = 0; i < rdCount; i++) {
      const a = (i / rdCount) * Math.PI * 2;
      const rad = 6.25 + Math.random() * 1.65;
      rdPos[i * 3] = Math.cos(a) * rad;
      rdPos[i * 3 + 1] = Math.sin(a) * rad;
      rdPos[i * 3 + 2] = (Math.random() - 0.5) * 0.22;
      const c = i % 2 === 0 ? cG : cC;
      rdCol[i * 3] = c.r;
      rdCol[i * 3 + 1] = c.g;
      rdCol[i * 3 + 2] = c.b;
    }
    const rdGeo = new THREE.BufferGeometry();
    rdGeo.setAttribute('position', new THREE.BufferAttribute(rdPos, 3));
    rdGeo.setAttribute('color', new THREE.BufferAttribute(rdCol, 3));
    this.ringDust = new THREE.Points(
      rdGeo,
      new THREE.PointsMaterial({
        size: 0.28,
        map: this.textureFactory.getGlowSprite(),
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.ringDust.rotation.copy(r1.rotation);
    this.heartPlanetGroup.add(this.ringDust);

    // Delicate glowing Heart Constellation etched in deep sky to the upper-left of the planet
    const cPts = [];
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.24 - 11.5;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.24 + 10.5;
      cPts.push(new THREE.Vector3(hx, hy, -20.5));
    }
    const constLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(cPts),
      new THREE.LineBasicMaterial({ color: 0xffd7b0, transparent: true, opacity: 0.42 })
    );
    const constStars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(cPts),
      new THREE.PointsMaterial({
        size: 0.65,
        map: this.textureFactory.getGlowSprite(),
        color: 0xffeef8,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.group.add(constLine, constStars);

    // Two orbiting miniature moons
    const moonSpecs = [
      { radius: 8.8, speed: 0.42, size: 0.52, color: 0xffd6a6, tilt: 0.25 },
      { radius: 10.6, speed: -0.28, size: 0.38, color: 0x8be2ff, tilt: -0.35 }
    ];
    moonSpecs.forEach((m, idx) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(m.size, 18, 16),
        new THREE.MeshStandardMaterial({
          color: m.color,
          emissive: m.color,
          emissiveIntensity: 0.55,
          roughness: 0.4
        })
      );
      this.heartPlanetGroup.add(mesh);
      this.moons.push({ mesh, ...m, phase: idx * 2.1 });
    });

    this.group.add(this.heartPlanetGroup);

    this.registerInteractable({
      object: this.heartPlanetGroup,
      type: 'story',
      label: 'Hành tinh Trái Tim',
      tooltipOffsetY: 5.5,
      data: UNIVERSE_STORIES.heartPlanet
    });
    this.registerInteractable({
      object: this.moons[0].mesh,
      type: 'story',
      label: 'Vệ tinh Lời Hứa',
      tooltipOffsetY: 1.0,
      data: UNIVERSE_STORIES.constellation
    });
  }

  _buildLittlePlanetoid() {
    // Charming foreground curved asteroid planetoid where the couple stands
    this.planetoid = new THREE.Group();
    const ground = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 36, 28),
      new THREE.MeshStandardMaterial({
        color: 0x3b3564,
        roughness: 0.78,
        metalness: 0.14
      })
    );
    ground.scale.set(1.0, 0.88, 1.0);
    ground.position.y = -4.95;
    ground.receiveShadow = true;
    this.planetoid.add(ground);

    // Shimmering stardust rim cap
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.9, 0.35, 36),
      new THREE.MeshStandardMaterial({
        color: 0x5c4d8a,
        roughness: 0.65,
        emissive: 0x2c1f50,
        emissiveIntensity: 0.35
      })
    );
    cap.position.y = 0.04;
    this.planetoid.add(cap);

    // Warm golden rim accent ring & soft lower fill light so the planetoid gleams richly
    const pRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.24, 0.055, 8, 56),
      new THREE.MeshBasicMaterial({ color: 0xffd5a6, transparent: true, opacity: 0.72 })
    );
    pRim.rotation.x = Math.PI / 2;
    pRim.position.y = 0.22;
    this.planetoid.add(pRim);

    const bellyFill = new THREE.PointLight(0x8868d6, 2.8, 16, 1.5);
    bellyFill.position.set(0, -4.2, 6.2);
    this.planetoid.add(bellyFill);

    // Scattered glowing starlight rose crystals & tiny blossoms across the planetoid cap
    const miniMatA = new THREE.MeshBasicMaterial({ color: 0xff9bc8 });
    const miniMatB = new THREE.MeshBasicMaterial({ color: 0x9ce6ff });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 2.8 + (i % 3) * 0.45;
      const bud = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11 + (i % 2) * 0.04, 0),
        i % 2 === 0 ? miniMatA : miniMatB
      );
      bud.position.set(Math.cos(a) * r, 0.26, Math.sin(a) * r);
      this.planetoid.add(bud);
    }

    // Luminous crystal cluster (message bottle crystal)
    const crystalGroup = new THREE.Group();
    const crystMat = new THREE.MeshStandardMaterial({
      color: 0x8be4ff,
      emissive: 0x58bfff,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      metalness: 0.3,
      transparent: true,
      opacity: 0.88
    });
    [
      [0, 0.55, 0, 0.24, 1.25, 0.1],
      [0.32, 0.36, 0.15, 0.16, 0.82, -0.35],
      [-0.28, 0.32, -0.1, 0.14, 0.72, 0.4]
    ].forEach(([x, y, z, r, h, rz]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), crystMat);
      c.position.set(x, y, z);
      c.rotation.z = rz;
      crystalGroup.add(c);
    });
    crystalGroup.position.set(-2.35, 0.16, 0.85);
    this.planetoid.add(crystalGroup);

    this.registerInteractable({
      object: crystalGroup,
      type: 'story',
      label: 'Tinh thể thông điệp',
      tooltipOffsetY: 1.5,
      data: UNIVERSE_STORIES.crystal
    });

    // Vintage brass telescope aimed at the giant Heart Planet
    const scope = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xebb972, roughness: 0.3, metalness: 0.82 });
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.45, 1.1, 3), new THREE.MeshStandardMaterial({ color: 0x3b2c40, roughness: 0.6 }));
    tripod.position.y = 0.55;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.25, 14), brassMat);
    tube.position.set(0, 1.25, -0.15);
    tube.rotation.x = Math.PI / 2 - 0.36;
    scope.add(tripod, tube);
    scope.position.set(2.35, 0.18, 0.6);
    scope.rotation.y = 0.28;
    this.planetoid.add(scope);

    this.registerInteractable({
      object: scope,
      type: 'story',
      label: 'Kính thiên văn tương lai',
      tooltipOffsetY: 1.8,
      data: UNIVERSE_STORIES.telescope
    });

    // Charming little planet lamppost
    const lamp = createLantern({ height: 2.35, glowColor: 0xffd79e });
    lamp.position.set(-1.65, 0.12, -1.65);
    this.planetoid.add(lamp);
    const lpt = new THREE.PointLight(0xffcf88, 2.2, 9, 2);
    lpt.position.set(-1.65, 2.6, -1.65);
    this.planetoid.add(lpt);

    this.group.add(this.planetoid);
  }

  _buildShootingStars() {
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(3.8, 1.8, 0)
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xfff0d4,
        transparent: true,
        opacity: 0
      });
      const line = new THREE.Line(geo, mat);
      this.group.add(line);
      this.shootingStars.push({
        line,
        delay: i * 3.1,
        duration: 1.4,
        startPos: new THREE.Vector3(-18 + i * 11, 20 + i * 2, -26 - i * 4)
      });
    }
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'none',
      pose: 'stargaze',
      textureFactory: this.textureFactory
    });
    this.couple.group.position.set(0, 0.22, 0.65);
    this.couple.group.rotation.y = Math.PI; // Facing straight toward the giant Heart Planet!
    this.planetoid.add(this.couple.group);
  }

  _buildPortal() {
    this.portal = createPortalDoor({
      colorA: 0xffb878,
      colorB: 0x74d8ff,
      radius: 1.25,
      height: 2.95
    });
    this.portal.group.position.set(2.55, 0.16, -2.3);
    this.portal.group.rotation.y = -0.58;
    this.planetoid.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(2.55, 3.6, -2.3);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Bước vào Love Cabin →',
      tooltipOffsetY: 3.4,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  update(elapsed) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.planetUniforms) this.planetUniforms.uTime.value = elapsed;

    if (this.galaxy) this.galaxy.rotation.y = elapsed * 0.032;
    if (this.starfield) this.starfield.rotation.y = -elapsed * 0.008;
    if (this.ringDust) this.ringDust.rotation.z = elapsed * 0.14;

    if (this.heartPlanetMesh) {
      this.heartPlanetMesh.rotation.y = elapsed * 0.18;
      const beat = 1 + Math.pow(Math.max(Math.sin(elapsed * 2.4), 0), 8) * 0.045;
      this.heartPlanetMesh.scale.setScalar(beat);
    }

    this.moons.forEach((m) => {
      const a = elapsed * m.speed + m.phase;
      m.mesh.position.set(
        Math.cos(a) * m.radius,
        Math.sin(a) * m.radius * Math.sin(m.tilt),
        Math.sin(a) * m.radius * Math.cos(m.tilt)
      );
    });

    // Periodic shooting stars streaking past the galaxy
    this.shootingStars.forEach((s) => {
      const cycle = (elapsed + s.delay) % 9.5;
      if (cycle < s.duration) {
        const u = cycle / s.duration;
        s.line.position.set(
          s.startPos.x + u * 26,
          s.startPos.y - u * 12,
          s.startPos.z
        );
        s.line.material.opacity = Math.sin(u * Math.PI) * 0.9;
      } else {
        s.line.material.opacity = 0;
      }
    });

    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);
  }
}

