import * as THREE from 'three';

export class ParticleSystems {
  constructor(scene, textureFactory, quality) {
    this.scene = scene;
    this.textureFactory = textureFactory;
    this.count = quality.snowCount;
    this.radius = 48;
    this.height = 38;

    this._buildAmbientParticles();
    this._buildPortalBurst(quality.isLowEnd ? 400 : 900);
  }

  _buildAmbientParticles() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.count * 3);
    const seeds = new Float32Array(this.count * 3);
    const sizes = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * this.radius * 2;
      positions[i3 + 1] = Math.random() * this.height - 6;
      positions[i3 + 2] = (Math.random() - 0.5) * this.radius * 2;

      seeds[i3] = Math.random() * Math.PI * 2; // phase
      seeds[i3 + 1] = 0.5 + Math.random() * 1.4; // fall speed factor
      seeds[i3 + 2] = Math.random(); // color mix seed
      sizes[i] = 7 + Math.random() * 14;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTexture: { value: this.textureFactory.getSnowflakeSprite() },
      uColor: { value: new THREE.Color(0xffffff) },
      uSecondaryColor: { value: new THREE.Color(0xffd2e4) },
      uSizeScale: { value: 1.0 },
      uOpacity: { value: 0.88 },
      uDirection: { value: -1.0 }, // -1 falling snow, +1 rising embers/gold
      uSwirl: { value: 0.0 },      // ramped up during portal transition dissolve!
      uSpeed: { value: 1.0 },
      uHeight: { value: this.height }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uSizeScale;
        uniform float uDirection;
        uniform float uSwirl;
        uniform float uSpeed;
        uniform float uHeight;
        varying float vTwinkle;
        varying float vMix;
        varying float vAlpha;

        void main() {
          vec3 p = position;
          float t = uTime * aSeed.y * uSpeed;

          // Continuous wrapped vertical drift
          float span = uHeight;
          p.y = mod(p.y + uDirection * t * 1.65 + 6.0, span) - 6.0;

          // Gentle winter wind sway
          p.x += sin(uTime * 0.45 + aSeed.x + p.y * 0.16) * (0.9 + uSwirl * 2.2);
          p.z += cos(uTime * 0.38 + aSeed.x * 1.3 + p.y * 0.14) * (0.9 + uSwirl * 2.2);

          // Portal dissolve vortex pull during transitions
          if (uSwirl > 0.001) {
            float angle = uSwirl * 2.6 * (0.5 + aSeed.z);
            float c = cos(angle);
            float s = sin(angle);
            p.xz = mat2(c, -s, s, c) * p.xz;
            p *= mix(1.0, 0.42 + aSeed.z * 0.85, uSwirl * 0.65);
          }

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = max(-mvPosition.z, 1.2);
          gl_PointSize = aSize * uSizeScale * uPixelRatio * (18.0 / dist);
          gl_PointSize = clamp(gl_PointSize, 1.5, 42.0);
          gl_Position = projectionMatrix * mvPosition;

          vTwinkle = 0.58 + 0.42 * sin(uTime * 2.4 + aSeed.x * 5.0);
          vMix = aSeed.z;
          vAlpha = smoothstep(48.0, 14.0, dist);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexture;
        uniform vec3 uColor;
        uniform vec3 uSecondaryColor;
        uniform float uOpacity;
        varying float vTwinkle;
        varying float vMix;
        varying float vAlpha;

        void main() {
          vec4 tex = texture2D(uTexture, gl_PointCoord);
          if (tex.a < 0.02) discard;
          vec3 col = mix(uColor, uSecondaryColor, vMix * 0.42);
          gl_FragColor = vec4(col, tex.a * uOpacity * vTwinkle * vAlpha);
        }
      `
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.scene.add(this.points);
  }

  _buildPortalBurst(burstCount) {
    this.burstCount = burstCount;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(burstCount * 3);
    const vel = new Float32Array(burstCount * 3);
    const colors = new Float32Array(burstCount * 3);
    const palette = [
      new THREE.Color(0xffe0ad),
      new THREE.Color(0xff99c4),
      new THREE.Color(0xbce8ff),
      new THREE.Color(0xffffff)
    ];

    for (let i = 0; i < burstCount; i++) {
      const i3 = i * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2 + Math.random() * 11;
      pos[i3] = 0;
      pos[i3 + 1] = 0;
      pos[i3 + 2] = 0;
      vel[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i3 + 1] = Math.cos(phi) * speed * 0.7;
      vel[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.burstVelocities = vel;
    this.burstLife = 0;
    this.burstActive = false;

    const mat = new THREE.PointsMaterial({
      size: 0.42,
      map: this.textureFactory.getGlowSprite(),
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.burstPoints = new THREE.Points(geo, mat);
    this.burstPoints.visible = false;
    this.scene.add(this.burstPoints);
  }

  triggerBurst(origin, colorTint = null) {
    this.burstPoints.position.copy(origin);
    this.burstPoints.visible = true;
    this.burstActive = true;
    this.burstLife = 1.0;

    const posAttr = this.burstPoints.geometry.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < arr.length; i++) arr[i] = 0;
    posAttr.needsUpdate = true;

    if (colorTint) {
      const colAttr = this.burstPoints.geometry.attributes.color;
      const tint = new THREE.Color(colorTint);
      for (let i = 0; i < this.burstCount; i++) {
        const i3 = i * 3;
        colAttr.array[i3] = THREE.MathUtils.lerp(tint.r, 1, Math.random() * 0.45);
        colAttr.array[i3 + 1] = THREE.MathUtils.lerp(tint.g, 1, Math.random() * 0.45);
        colAttr.array[i3 + 2] = THREE.MathUtils.lerp(tint.b, 1, Math.random() * 0.45);
      }
      colAttr.needsUpdate = true;
    }
  }

  setViewportScale(width, height, dpr) {
    this.uniforms.uPixelRatio.value = dpr;
    const isPortrait = height > width;
    this._viewportFactor = isPortrait ? 0.78 : 1.0;
    this.uniforms.uSizeScale.value = (this._baseSizeScale ?? 1.0) * this._viewportFactor;
  }

  applyMode(mode, primaryHex, sizeScale = 1.0) {
    if (mode === 'petals') {
      this.uniforms.uTexture.value = this.textureFactory.getHeartSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xffe1c4);
      this.uniforms.uDirection.value = 0.46;
      this.uniforms.uOpacity.value = 0.42;
      this.uniforms.uSpeed.value = 0.68;
    } else if (mode === 'stardust') {
      this.uniforms.uTexture.value = this.textureFactory.getGlowSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xffb5d8);
      this.uniforms.uDirection.value = 0.2;
      this.uniforms.uOpacity.value = 0.56;
      this.uniforms.uSpeed.value = 0.48;
    } else if (mode === 'cosmic') {
      this.uniforms.uTexture.value = this.textureFactory.getGlowSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xff8ec6);
      this.uniforms.uDirection.value = 0.08;
      this.uniforms.uOpacity.value = 0.52;
      this.uniforms.uSpeed.value = 0.32;
    } else if (mode === 'embers') {
      this.uniforms.uTexture.value = this.textureFactory.getGlowSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xfff0d0);
      this.uniforms.uDirection.value = 0.78;
      this.uniforms.uOpacity.value = 0.46;
      this.uniforms.uSpeed.value = 0.58;
    } else if (mode === 'gold') {
      this.uniforms.uTexture.value = this.textureFactory.getGlowSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xffa7d0);
      this.uniforms.uDirection.value = 0.5;
      this.uniforms.uOpacity.value = 0.54;
      this.uniforms.uSpeed.value = 0.65;
    } else {
      // Classic crystalline snowfall
      this.uniforms.uTexture.value = this.textureFactory.getSnowflakeSprite();
      this.uniforms.uSecondaryColor.value.setHex(0xd2e8ff);
      this.uniforms.uDirection.value = -1.0;
      this.uniforms.uOpacity.value = 0.78;
      this.uniforms.uSpeed.value = 1.0;
    }
    this._baseSizeScale = sizeScale;
    this.uniforms.uColor.value.setHex(primaryHex);
    this.uniforms.uSizeScale.value = sizeScale * (this._viewportFactor ?? 1.0);
  }

  update(elapsed, dt) {
    this.uniforms.uTime.value = elapsed;

    if (this.burstActive) {
      this.burstLife -= dt * 0.78;
      if (this.burstLife <= 0) {
        this.burstActive = false;
        this.burstPoints.visible = false;
        this.burstPoints.material.opacity = 0;
      } else {
        const posAttr = this.burstPoints.geometry.attributes.position;
        const arr = posAttr.array;
        const v = this.burstVelocities;
        for (let i = 0; i < this.burstCount; i++) {
          const i3 = i * 3;
          arr[i3] += v[i3] * dt;
          arr[i3 + 1] += v[i3 + 1] * dt;
          arr[i3 + 2] += v[i3 + 2] * dt;
          v[i3 + 1] -= 2.2 * dt; // soft gravity
        }
        posAttr.needsUpdate = true;
        this.burstPoints.material.opacity = Math.pow(this.burstLife, 1.4);
      }
    }
  }

  dispose() {
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.scene.remove(this.burstPoints);
    this.burstPoints.geometry.dispose();
    this.burstPoints.material.dispose();
  }
}

