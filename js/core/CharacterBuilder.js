import * as THREE from 'three';

function createCoatLathe(bottomR, waistR, topR, height) {
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(bottomR, 0),
    new THREE.Vector2(bottomR * 0.96, height * 0.2),
    new THREE.Vector2(waistR, height * 0.62),
    new THREE.Vector2(topR, height * 0.94),
    new THREE.Vector2(topR * 0.62, height),
    new THREE.Vector2(0.01, height)
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function buildPerson({
  isFemale = false,
  coatColor = 0x263859,
  scarfColor = 0xd94b5f,
  hairColor = 0x2e211b,
  hatMode = 'beanie', // 'beanie' | 'santa' | 'none'
  hatColor = 0xb92c3f,
  heightScale = 1.0
}) {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffdec7,
    roughness: 0.62,
    metalness: 0.02
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.78,
    metalness: 0.04
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xfff8f0,
    roughness: 0.92,
    metalness: 0.0
  });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: scarfColor,
    roughness: 0.85,
    metalness: 0.0
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.58,
    metalness: 0.08
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: isFemale ? 0x5c362c : 0x2f211c,
    roughness: 0.52,
    metalness: 0.1
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x161114,
    roughness: 0.15,
    metalness: 0.25
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({
    color: 0xff9eb0,
    transparent: true,
    opacity: 0.48
  });

  // Boots & legs
  const legSpread = isFemale ? 0.11 : 0.13;
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.48, 14), bootMat);
    leg.position.set(side * legSpread, 0.28, 0);
    leg.castShadow = true;
    group.add(leg);

    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), bootMat);
    shoe.scale.set(0.95, 0.62, 1.38);
    shoe.position.set(side * legSpread, 0.07, 0.055);
    shoe.castShadow = true;
    group.add(shoe);

    // Fur cuff for female boots
    if (isFemale) {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 10, 18), furMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(side * legSpread, 0.36, 0);
      group.add(cuff);
    }
  });

  // Coat torso (sculpted lathe)
  const coatGeo = isFemale
    ? createCoatLathe(0.46, 0.28, 0.23, 0.92)
    : createCoatLathe(0.37, 0.33, 0.29, 0.98);
  const coat = new THREE.Mesh(coatGeo, coatMat);
  coat.position.y = 0.36;
  coat.castShadow = true;
  coat.receiveShadow = true;
  group.add(coat);

  // Coat buttons
  const btnMat = new THREE.MeshStandardMaterial({ color: 0xf4cf94, roughness: 0.35, metalness: 0.7 });
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), btnMat);
    btn.position.set(0, 0.68 + i * 0.14, isFemale ? 0.26 - i * 0.015 : 0.3 - i * 0.01);
    group.add(btn);
  }

  // Fluffy hem trim on female coat
  if (isFemale) {
    const hemTrim = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.042, 10, 28), furMat);
    hemTrim.rotation.x = Math.PI / 2;
    hemTrim.position.y = 0.38;
    group.add(hemTrim);
  }

  // Scarf wrap + animated trailing end
  const scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 14, 24), scarfMat);
  scarfWrap.rotation.x = Math.PI / 2 + 0.08;
  scarfWrap.position.y = isFemale ? 1.24 : 1.3;
  scarfWrap.castShadow = true;
  group.add(scarfWrap);

  const scarfTail = new THREE.Group();
  scarfTail.position.set(isFemale ? -0.14 : 0.15, isFemale ? 1.22 : 1.28, 0.18);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.045), scarfMat);
  tailMesh.position.y = -0.18;
  tailMesh.rotation.z = isFemale ? -0.22 : 0.2;
  tailMesh.castShadow = true;
  scarfTail.add(tailMesh);
  group.add(scarfTail);

  // Arms (left & right pivots for posing)
  const armPivots = {};
  [-1, 1].forEach((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemale ? 0.25 : 0.31), isFemale ? 1.15 : 1.21, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 8, 14), coatMat);
    arm.position.set(0, -0.22, 0);
    arm.castShadow = true;
    pivot.add(arm);

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 12), furMat);
    mitten.position.set(0, -0.44, 0.02);
    pivot.add(mitten);

    pivot.rotation.z = side * -0.16;
    group.add(pivot);
    armPivots[side < 0 ? 'left' : 'right'] = pivot;
  });

  // Head assembly
  const headPivot = new THREE.Group();
  headPivot.position.y = isFemale ? 1.49 : 1.56;
  group.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.285, 28, 24), skinMat);
  head.scale.set(1.0, 0.96, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Hair sculpted cap + side volume
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.02;
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  headPivot.add(hairCap);

  if (isFemale) {
    // Flowing back hair + side locks
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 18), hairMat);
    backHair.scale.set(1.08, 1.38, 0.82);
    backHair.position.set(0, -0.12, -0.13);
    headPivot.add(backHair);
    [-1, 1].forEach((side) => {
      const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 8, 12), hairMat);
      lock.position.set(side * 0.23, -0.09, 0.06);
      lock.rotation.z = side * 0.14;
      headPivot.add(lock);
    });
  } else {
    // Soft front bangs tuft
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), hairMat);
    bang.scale.set(1.45, 0.52, 0.72);
    bang.position.set(0.03, 0.2, 0.21);
    bang.rotation.z = -0.15;
    headPivot.add(bang);
  }

  // Glossy expressive eyes with blink pivots
  const eyes = [];
  [-1, 1].forEach((side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.105, -0.015, 0.258);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 12), eyeMat);
    eyePivot.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), glintMat);
    glint.position.set(0.012, 0.014, 0.026);
    eyePivot.add(glint);

    headPivot.add(eyePivot);
    eyes.push(eyePivot);

    // Rosy winter blush
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), blushMat);
    blush.position.set(side * 0.165, -0.075, 0.232);
    blush.rotation.y = side * 0.52;
    headPivot.add(blush);
  });

  // Gentle smile arc
  const smileGeo = new THREE.TorusGeometry(0.042, 0.0085, 8, 14, Math.PI);
  const smileMat = new THREE.MeshBasicMaterial({ color: 0x9b4f4d });
  const smile = new THREE.Mesh(smileGeo, smileMat);
  smile.position.set(0, -0.088, 0.266);
  smile.rotation.z = Math.PI;
  headPivot.add(smile);

  // Hat options (consistent seasonal styling!)
  if (hatMode === 'santa') {
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.062, 12, 24), furMat);
    brim.rotation.x = Math.PI / 2 - 0.12;
    brim.position.set(0, 0.17, -0.02);
    headPivot.add(brim);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.27, 0.44, 22),
      new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.78 })
    );
    cone.position.set(isFemale ? -0.04 : 0.04, 0.36, -0.07);
    cone.rotation.z = isFemale ? 0.26 : -0.24;
    cone.rotation.x = -0.26;
    cone.castShadow = true;
    headPivot.add(cone);

    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), furMat);
    pom.position.set(isFemale ? -0.16 : 0.16, 0.52, -0.18);
    headPivot.add(pom);
  } else if (hatMode === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.88 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.305, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      beanieMat
    );
    dome.position.set(0, 0.1, -0.01);
    dome.rotation.x = -0.16;
    headPivot.add(dome);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.045, 10, 24), furMat);
    band.rotation.x = Math.PI / 2 - 0.14;
    band.position.set(0, 0.15, -0.02);
    headPivot.add(band);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), furMat);
    pom.position.set(0, 0.39, -0.09);
    headPivot.add(pom);
  }

  group.scale.setScalar(heightScale);
  return { group, headPivot, scarfTail, armPivots, eyes };
}

export function createCouple(options = {}) {
  const {
    hatMode = 'beanie',
    pose = 'holdHands',
    textureFactory = null
  } = options;

  const root = new THREE.Group();
  root.name = 'couple';

  const him = buildPerson({
    isFemale: false,
    coatColor: 0x243b5e,
    scarfColor: 0xd9485b,
    hairColor: 0x261a14,
    hatMode,
    hatColor: hatMode === 'santa' ? 0xc0293e : 0x8f2d3f,
    heightScale: 1.03
  });
  him.group.position.set(-0.42, 0, 0);
  him.group.rotation.y = 0.24;

  const her = buildPerson({
    isFemale: true,
    coatColor: 0xc9657f,
    scarfColor: 0xfff0dc,
    hairColor: 0x3b2318,
    hatMode,
    hatColor: hatMode === 'santa' ? 0xd93852 : 0xf4cdd6,
    heightScale: 0.94
  });
  her.group.position.set(0.42, 0, 0);
  her.group.rotation.y = -0.26;

  root.add(him.group, her.group);

  // Subtle floating glowing heart aura between them
  let heartSprite = null;
  if (textureFactory) {
    const sMat = new THREE.SpriteMaterial({
      map: textureFactory.getHeartSprite(),
      color: 0xffa8ca,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    heartSprite = new THREE.Sprite(sMat);
    heartSprite.position.set(0, 2.28, 0.08);
    heartSprite.scale.set(0.46, 0.46, 1);
    root.add(heartSprite);
  }

  // Contact shadow disc under feet
  if (textureFactory) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.35),
      new THREE.MeshBasicMaterial({
        map: textureFactory.getContactShadow(),
        transparent: true,
        depthWrite: false,
        opacity: 0.55
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    root.add(shadow);
  }

  // Apply pose
  if (pose === 'holdHands') {
    him.armPivots.right.rotation.z = 0.52;
    her.armPivots.left.rotation.z = -0.52;
  } else if (pose === 'stargaze') {
    him.armPivots.right.rotation.z = 0.48;
    her.armPivots.left.rotation.z = -0.48;
    him.headPivot.rotation.x = -0.34;
    her.headPivot.rotation.x = -0.38;
  } else if (pose === 'embrace') {
    him.group.position.x = -0.3;
    her.group.position.x = 0.3;
    him.group.rotation.y = 0.42;
    her.group.rotation.y = -0.44;
    him.armPivots.right.rotation.z = 0.72;
    him.armPivots.right.rotation.x = -0.4;
    her.armPivots.left.rotation.z = -0.72;
    her.armPivots.left.rotation.x = -0.4;
  } else if (pose === 'cozy') {
    him.group.position.x = -0.36;
    her.group.position.x = 0.36;
    him.headPivot.rotation.z = -0.09;
    her.headPivot.rotation.z = 0.14;
  }

  const baseHeadX = { him: him.headPivot.rotation.x, her: her.headPivot.rotation.x };
  const baseHeadZ = { him: him.headPivot.rotation.z, her: her.headPivot.rotation.z };
  const phase = Math.random() * Math.PI * 2;

  const update = (elapsed) => {
    const t = elapsed + phase;
    // Gentle breathing bob
    him.group.position.y = Math.sin(t * 1.45) * 0.018;
    her.group.position.y = Math.sin(t * 1.45 + 0.5) * 0.018;

    // Affectionate subtle head sway
    him.headPivot.rotation.x = baseHeadX.him + Math.sin(t * 0.85) * 0.035;
    her.headPivot.rotation.x = baseHeadX.her + Math.sin(t * 0.85 + 0.7) * 0.035;
    him.headPivot.rotation.z = baseHeadZ.him - 0.04 + Math.sin(t * 0.55) * 0.035;
    her.headPivot.rotation.z = baseHeadZ.her + 0.05 + Math.cos(t * 0.55) * 0.035;

    // Scarf winter breeze flutter
    him.scarfTail.rotation.x = -0.18 + Math.sin(t * 2.2) * 0.14;
    her.scarfTail.rotation.x = -0.14 + Math.sin(t * 2.4 + 0.9) * 0.15;

    // Periodic cute eye blink
    const blinkCycle = (t % 4.3);
    const blinkScale = blinkCycle > 4.12 ? 0.12 : 1.0;
    him.eyes.forEach((e) => { e.scale.y = blinkScale; });
    const blinkCycle2 = ((t + 1.9) % 4.7);
    const blinkScale2 = blinkCycle2 > 4.52 ? 0.12 : 1.0;
    her.eyes.forEach((e) => { e.scale.y = blinkScale2; });

    // Floating heart beat
    if (heartSprite) {
      heartSprite.position.y = 2.26 + Math.sin(t * 1.7) * 0.11;
      const pulse = 0.42 + Math.pow(Math.max(0, Math.sin(t * 2.6)), 6) * 0.14;
      heartSprite.scale.set(pulse, pulse, 1);
      heartSprite.material.opacity = 0.52 + Math.sin(t * 1.8) * 0.2;
    }
  };

  return { group: root, him, her, heartSprite, update };
}

