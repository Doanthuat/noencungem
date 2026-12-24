import * as THREE from 'three';
import gsap from 'gsap';

// Smooth plump 3D heart geometry centered around origin
export function createHeartGeometry(scale = 1, depth = 0.38) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.82);
  s.bezierCurveTo(-0.1, -0.72, -1.05, -0.05, -1.02, 0.56);
  s.bezierCurveTo(-0.98, 1.05, -0.38, 1.18, 0, 0.72);
  s.bezierCurveTo(0.38, 1.18, 0.98, 1.05, 1.02, 0.56);
  s.bezierCurveTo(1.05, -0.05, 0.1, -0.72, 0, -0.82);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 10,
    steps: 2,
    bevelSize: 0.22,
    bevelThickness: 0.22
  });
  geo.center();
  geo.scale(scale, scale, scale);
  geo.computeVertexNormals();
  return geo;
}

// Shader Sky Dome with 3-stop vertical gradient, subtle aurora ribbons & twinkling stars
export function createSkyDome(atmosphere, radius = 140) {
  const uniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color(atmosphere.skyTop) },
    uMid: { value: new THREE.Color(atmosphere.skyMid) },
    uHorizon: { value: new THREE.Color(atmosphere.skyHorizon) },
    uAuroraA: { value: new THREE.Color(atmosphere.auroraColorA) },
    uAuroraB: { value: new THREE.Color(atmosphere.auroraColorB) },
    uAuroraIntensity: { value: 0.42 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uAuroraA;
      uniform vec3 uAuroraB;
      uniform float uAuroraIntensity;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.42, 0.66, h));
        col = mix(col, uTop, smoothstep(0.62, 0.96, h));

        // Soft glowing aurora curtain above horizon
        float band = smoothstep(0.06, 0.28, d.y) * smoothstep(0.76, 0.34, d.y);
        float wave1 = sin(d.x * 5.2 + uTime * 0.22 + sin(d.z * 3.8 - uTime * 0.14) * 1.4);
        float wave2 = sin(d.z * 4.4 - uTime * 0.18 + cos(d.x * 3.2 + uTime * 0.12) * 1.1);
        float ribbon = smoothstep(0.25, 0.95, 0.5 + 0.5 * wave1 * wave2);
        vec3 aurora = mix(uAuroraA, uAuroraB, 0.5 + 0.5 * sin(d.x * 2.5 + uTime * 0.1));
        col += aurora * band * ribbon * uAuroraIntensity;

        // Crisp subtle stars in upper dome
        if (d.y > -0.05) {
          vec2 uv = floor(d.xz / (abs(d.y) + 0.28) * 110.0);
          float star = hash(uv);
          if (star > 0.9965) {
            float twinkle = 0.5 + 0.5 * sin(uTime * 3.0 + star * 628.0);
            col += vec3(1.0, 0.96, 0.92) * twinkle * smoothstep(-0.05, 0.25, d.y) * 0.85;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 28), mat);
  return { mesh, uniforms };
}

// Iconic Glowing Arched 3D Portal Doorway used to travel between worlds
export function createPortalDoor({ colorA = 0xffd29d, colorB = 0xff8ec2, radius = 1.65, height = 3.5 } = {}) {
  const group = new THREE.Group();
  group.name = 'portalDoor';

  // Stone/gold step pedestal
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.55, radius + 0.78, 0.28, 32),
    new THREE.MeshStandardMaterial({ color: 0x2c2842, roughness: 0.45, metalness: 0.45 })
  );
  base.position.y = 0.14;
  base.receiveShadow = true;
  group.add(base);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf94,
    roughness: 0.28,
    metalness: 0.82,
    emissive: colorA,
    emissiveIntensity: 0.22
  });

  // Sculpted Gothic/Romantic Arch frame
  const archGeo = new THREE.TorusGeometry(radius, 0.16, 16, 42, Math.PI);
  const arch = new THREE.Mesh(archGeo, goldMat);
  arch.position.y = height - radius;
  arch.castShadow = true;
  group.add(arch);

  [-1, 1].forEach((side) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, height - radius, 16), goldMat);
    pillar.position.set(side * radius, (height - radius) * 0.5 + 0.14, 0);
    pillar.castShadow = true;
    group.add(pillar);

    // Glowing crystal finial at base
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 1),
      new THREE.MeshBasicMaterial({ color: side < 0 ? colorA : colorB })
    );
    orb.position.set(side * (radius + 0.24), 0.72, 0.22);
    group.add(orb);
  });

  // Swirling energy vortex inside doorway
  const vortexUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(colorA) },
    uColorB: { value: new THREE.Color(colorB) },
    uBoost: { value: 1.0 }
  };

  const vortexMat = new THREE.ShaderMaterial({
    uniforms: vortexUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uBoost;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        p.y -= 0.0;
        float r = length(p);
        float a = atan(p.y, p.x);

        float swirl = sin(a * 5.0 - r * 11.0 + uTime * 3.1) * 0.5 + 0.5;
        float rings = sin(r * 18.0 - uTime * 4.0) * 0.5 + 0.5;
        float core = smoothstep(0.98, 0.12, r);
        vec3 col = mix(uColorB, uColorA, swirl * 0.7 + (1.0 - r) * 0.45);
        col += vec3(1.0, 0.96, 0.9) * smoothstep(0.42, 0.0, r) * 0.9;
        float alpha = core * (0.48 + 0.42 * (swirl * 0.65 + rings * 0.35)) * uBoost;
        gl_FragColor = vec4(col * (1.1 + 0.4 * rings) * uBoost, clamp(alpha, 0.0, 0.95));
      }
    `
  });

  // Arch-shaped vortex plane
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(-radius, height - radius);
  shape.absarc(0, height - radius, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0);
  shape.closePath();

  const innerGeo = new THREE.ShapeGeometry(shape, 32);
  // Normalize UVs cleanly into 0..1
  const posAttr = innerGeo.attributes.position;
  const uvArr = [];
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvArr.push((x + radius) / (radius * 2), y / height);
  }
  innerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));

  const vortex = new THREE.Mesh(innerGeo, vortexMat);
  vortex.position.y = 0.16;
  group.add(vortex);

  // Orbiting miniature sparkle ring around the crest
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.032, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe8bd })
  );
  ring.position.set(0, height + 0.34, 0);
  group.add(ring);

  const portalLight = new THREE.PointLight(colorB, 2.2, 11, 1.8);
  portalLight.position.set(0, height * 0.55, 0.8);
  group.add(portalLight);

  // Invisible generous hit-target plane for effortless tapping
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 2.2, height + 0.5, 0.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = height * 0.52;
  group.add(hitMesh);

  const update = (elapsed) => {
    vortexUniforms.uTime.value = elapsed;
    ring.rotation.y = elapsed * 1.1;
    ring.rotation.x = Math.sin(elapsed * 0.9) * 0.4;
    portalLight.intensity = 2.0 + Math.sin(elapsed * 2.6) * 0.45;
  };

  const setHover = (hovered) => {
    gsap.to(vortexUniforms.uBoost, { value: hovered ? 1.45 : 1.0, duration: 0.3 });
    gsap.to(goldMat, { emissiveIntensity: hovered ? 0.65 : 0.22, duration: 0.3 });
  };

  return { group, update, setHover, vortexUniforms };
}

// Layered festive pine tree with snow caps, optional ornaments, lights & glowing topper
export function createPineTree({
  height = 5.2,
  radius = 1.9,
  tiers = 5,
  decorated = false,
  snowy = true,
  foliageColor = 0x1e5c45
} = {}) {
  const group = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.11, radius * 0.17, height * 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x4d3121, roughness: 0.92 })
  );
  trunk.position.y = height * 0.11;
  trunk.castShadow = true;
  group.add(trunk);

  const pineMat = new THREE.MeshStandardMaterial({
    color: foliageColor,
    roughness: 0.85,
    flatShading: true
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    roughness: 0.68,
    metalness: 0.04
  });

  const bulbs = [];
  const ornamentColors = [0xff4b6e, 0xffd066, 0x7bd8ff, 0xff9ec4, 0xffffff];

  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const r = radius * (1 - t * 0.68);
    const tierH = height * (0.34 - t * 0.032);
    const y = height * 0.24 + i * (height * 0.155);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, tierH, 10), pineMat);
    cone.position.y = y;
    cone.rotation.y = i * 0.45;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);

    if (snowy) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, tierH * 0.38, 10), snowMat);
      cap.position.y = y + tierH * 0.33;
      cap.rotation.y = i * 0.45;
      group.add(cap);
    }

    if (decorated) {
      const count = Math.max(4, Math.floor((tiers - i + 1) * 3.2));
      for (let b = 0; b < count; b++) {
        const angle = (b / count) * Math.PI * 2 + i * 0.5;
        const br = r * 0.86;
        const by = y - tierH * 0.36 + (b % 2) * tierH * 0.18;
        const color = ornamentColors[(b + i) % ornamentColors.length];
        const isLight = b % 2 === 0;
        const mat = isLight
          ? new THREE.MeshBasicMaterial({ color })
          : new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.85 });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(isLight ? 0.075 : 0.115, 10, 10), mat);
        orb.position.set(Math.cos(angle) * br, by, Math.sin(angle) * br);
        group.add(orb);
        if (isLight) {
          bulbs.push({ mesh: orb, phase: Math.random() * Math.PI * 2, base: 1.0 });
        }
      }
    }
  }

  let topper = null;
  if (decorated) {
    // Gleaming 3D golden star topper clearly elevated above the top tier
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 0.62 : 0.25;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else starShape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 });
    starGeo.center();
    topper = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    topper.position.y = height * 1.15;
    group.add(topper);

    // Spiraling warm light ribbon
    const spiralPts = [];
    for (let s = 0; s <= 48; s++) {
      const u = s / 48;
      const a = u * Math.PI * 8.5;
      const sr = radius * (1 - u * 0.82) * 0.96;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * sr, height * 0.18 + u * height * 0.72, Math.sin(a) * sr));
    }
    const curve = new THREE.CatmullRomCurve3(spiralPts);
    const garland = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.032, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xffd78a })
    );
    group.add(garland);
  }

  const update = (elapsed) => {
    if (topper) {
      topper.rotation.y = elapsed * 0.85;
      const s = 1 + Math.sin(elapsed * 2.8) * 0.08;
      topper.scale.setScalar(s);
    }
    bulbs.forEach((b) => {
      const s = 0.85 + 0.35 * Math.sin(elapsed * 3.1 + b.phase);
      b.mesh.scale.setScalar(s);
    });
  };

  return { group, update, topper };
}

// Interactive Gift Box with hinged animated lid & radiant surprise glow
export function createGiftBox({
  size = 0.95,
  boxColor = 0xc93852,
  ribbonColor = 0xf5d08a
} = {}) {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.42, metalness: 0.12 });
  const ribMat = new THREE.MeshStandardMaterial({ color: ribbonColor, roughness: 0.25, metalness: 0.65 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.78, size), boxMat);
  body.position.y = size * 0.39;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Ribbons on body
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.02, size * 0.79, size * 0.18), ribMat);
  r1.position.y = size * 0.39;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.18, size * 0.79, size * 1.02), ribMat);
  r2.position.y = size * 0.39;
  group.add(r1, r2);

  // Surprise golden glow core inside
  const glowCore = new THREE.Mesh(
    new THREE.SphereGeometry(size * 0.24, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe4a8, transparent: true, opacity: 0.0 })
  );
  glowCore.position.y = size * 0.65;
  group.add(glowCore);

  // Hinged lid pivot at rear edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, size * 0.78, -size * 0.5);
  group.add(lidPivot);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.09, size * 0.22, size * 1.09), boxMat);
  lid.position.set(0, size * 0.09, size * 0.5);
  lid.castShadow = true;
  lidPivot.add(lid);

  const lr1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.11, size * 0.23, size * 0.19), ribMat);
  lr1.position.copy(lid.position);
  const lr2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.19, size * 0.23, size * 1.11), ribMat);
  lr2.position.copy(lid.position);
  lidPivot.add(lr1, lr2);

  // Sculpted ribbon bow loops
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(size * 0.18, size * 0.048, 10, 20), ribMat);
    loop.position.set(side * size * 0.16, size * 0.29, size * 0.5);
    loop.rotation.z = side * 0.45;
    loop.rotation.y = side * 0.32;
    lidPivot.add(loop);
  });

  let isOpen = false;
  const open = () => {
    if (isOpen) return;
    isOpen = true;
    gsap.to(lidPivot.rotation, { x: -1.65, duration: 0.85, ease: 'back.out(1.6)' });
    gsap.to(glowCore.material, { opacity: 0.95, duration: 0.5 });
    gsap.to(glowCore.position, { y: size * 1.18, duration: 0.9, ease: 'power2.out' });
    gsap.fromTo(group.scale, { x: 1, y: 1, z: 1 }, { x: 1.08, y: 0.94, z: 1.08, duration: 0.14, yoyo: true, repeat: 1 });
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    gsap.to(lidPivot.rotation, { x: 0, duration: 0.55, ease: 'power2.inOut' });
    gsap.to(glowCore.material, { opacity: 0, duration: 0.35 });
    gsap.to(glowCore.position, { y: size * 0.65, duration: 0.35 });
  };

  const setHover = (hovered) => {
    gsap.to(group.scale, {
      x: hovered ? 1.09 : 1.0,
      y: hovered ? 1.09 : 1.0,
      z: hovered ? 1.09 : 1.0,
      duration: 0.25
    });
  };

  return { group, open, close, setHover, isOpened: () => isOpen };
}

// Sculpted 3D rose bloom cluster
export function createRoseBloom(color = 0xe8426f, scale = 1) {
  const group = new THREE.Group();
  const petalMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.05,
    emissive: color,
    emissiveIntensity: 0.18
  });

  // Core bud
  const bud = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), petalMat);
  bud.position.y = 0.08;
  group.add(bud);

  // Outer petal ring
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), petalMat);
    petal.scale.set(1.2, 0.72, 0.48);
    petal.position.set(Math.cos(a) * 0.11, 0.06, Math.sin(a) * 0.11);
    petal.rotation.y = -a + Math.PI / 2;
    petal.rotation.x = 0.45;
    group.add(petal);
  }

  group.scale.setScalar(scale);
  return group;
}

// Hanging glowing fairy light string along a smooth curve
export function createFairyString(points, bulbColor = 0xffdd9c, bulbCount = 18) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points);
  const wire = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 36, 0.016, 5, false),
    new THREE.MeshBasicMaterial({ color: 0x3b3348 })
  );
  group.add(wire);

  const bulbGeo = new THREE.SphereGeometry(0.065, 8, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: bulbColor });
  for (let i = 1; i < bulbCount; i++) {
    const p = curve.getPoint(i / bulbCount);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(p);
    bulb.position.y -= 0.04;
    group.add(bulb);
  }
  return group;
}

// Warm glowing post lantern
export function createLantern({ height = 2.6, glowColor = 0xffcf88 } = {}) {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x262133, roughness: 0.4, metalness: 0.78 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.095, height, 12), ironMat);
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  group.add(pole);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), ironMat);
  cap.position.y = height + 0.34;
  group.add(cap);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.1, 6), ironMat);
  base.position.y = height - 0.02;
  group.add(base);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.14, 0.36, 6),
    new THREE.MeshBasicMaterial({ color: glowColor })
  );
  glass.position.y = height + 0.14;
  group.add(glass);

  return group;
}

