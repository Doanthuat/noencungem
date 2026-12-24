import gsap from 'gsap';
import * as THREE from 'three';

export class TransitionManager {
  constructor(engine, particles, audio, flashEl, bannerEls) {
    this.engine = engine;
    this.particles = particles;
    this.audio = audio;
    this.flashEl = flashEl;
    this.bannerEls = bannerEls;
    this.isTransitioning = false;
  }

  // Live interactive preview while the user drags the Heart-to-Portal slider (0..1)
  previewPortalCharge(activeWorld, ratio) {
    if (this.isTransitioning) return;
    const r = THREE.MathUtils.clamp(ratio, 0, 1);
    const cam = this.engine.camera;
    const isInterior = activeWorld?.meta?.id === 'love-cabin' || activeWorld?.meta?.id === 'love-cinema';
    const baseFov = this.engine.getResponsiveFov(
      activeWorld?.cameraConfig?.fov ?? 48,
      isInterior
    );
    gsap.killTweensOf(cam);
    gsap.killTweensOf(this.particles.uniforms.uSwirl);

    cam.fov = baseFov + r * 9.5;
    cam.updateProjectionMatrix();
    this.particles.uniforms.uSwirl.value = r * 0.56;

    const uBoost = activeWorld?.portal?.vortexUniforms?.uBoost;
    if (uBoost) uBoost.value = 1.0 + r * 1.45;

    if (this.engine.bloomPass && activeWorld?.meta?.atmosphere) {
      this.engine.bloomPass.strength = activeWorld.meta.atmosphere.bloomStrength + r * 0.42;
    }
  }

  cancelPortalCharge(activeWorld) {
    if (this.isTransitioning) return;
    const cam = this.engine.camera;
    const isInterior = activeWorld?.meta?.id === 'love-cabin' || activeWorld?.meta?.id === 'love-cinema';
    const baseFov = this.engine.getResponsiveFov(
      activeWorld?.cameraConfig?.fov ?? 48,
      isInterior
    );
    gsap.to(cam, {
      fov: baseFov,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => cam.updateProjectionMatrix()
    });
    gsap.to(this.particles.uniforms.uSwirl, { value: 0, duration: 0.45, ease: 'power2.out' });
    const uBoost = activeWorld?.portal?.vortexUniforms?.uBoost;
    if (uBoost) gsap.to(uBoost, { value: 1.0, duration: 0.45, ease: 'power2.out' });
    if (this.engine.bloomPass && activeWorld?.meta?.atmosphere) {
      gsap.to(this.engine.bloomPass, {
        strength: activeWorld.meta.atmosphere.bloomStrength,
        duration: 0.45,
        ease: 'power2.out'
      });
    }
  }

  // Smooth camera glide to inspect a 3D object (memory frame, gift, story prop)
  focusCamera(camPos, targetPos, duration = 1.15, onComplete = null) {
    if (this.isTransitioning) return;
    const cam = this.engine.camera;
    const ctrl = this.engine.controls;
    ctrl.autoRotate = false;

    gsap.killTweensOf(cam.position);
    gsap.killTweensOf(ctrl.target);

    gsap.to(cam.position, {
      x: camPos.x,
      y: camPos.y,
      z: camPos.z,
      duration,
      ease: 'power3.inOut'
    });
    gsap.to(ctrl.target, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => ctrl.update(),
      onComplete: () => onComplete?.()
    });
  }

  // True 3D portal fly-through + particle dissolve + atmosphere morph transition!
  async transitionToWorld({
    fromWorld,
    toWorld,
    meta,
    viaPortal = true,
    onSwap,
    onComplete
  }) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    const cam = this.engine.camera;
    const ctrl = this.engine.controls;
    ctrl.enabled = false;
    ctrl.autoRotate = false;

    gsap.killTweensOf(cam.position);
    gsap.killTweensOf(cam);
    gsap.killTweensOf(ctrl.target);
    gsap.killTweensOf(this.particles.uniforms.uSwirl);
    gsap.killTweensOf(this.flashEl);

    this.audio.playPortalWhoosh();

    const portalTarget = viaPortal && fromWorld?.portalDoor
      ? fromWorld.getPortalWorldPosition(new THREE.Vector3())
      : ctrl.target.clone().add(new THREE.Vector3(0, 1.5, 0));

    // Approach direction pushing straight through portal doorway
    const dir = portalTarget.clone().sub(cam.position).normalize();
    const rushPoint = portalTarget.clone().addScaledVector(dir, 1.8);

    // Burst vortex particles at portal gate
    this.particles.triggerBurst(portalTarget, meta.atmosphere.auroraColorA);

    // Phase 1: Fly into the glowing portal with FOV warp & particle dissolve swirl
    await new Promise((resolve) => {
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(cam.position, {
        x: rushPoint.x,
        y: Math.max(rushPoint.y, 1.4),
        z: rushPoint.z,
        duration: 0.92,
        ease: 'power3.in'
      }, 0);
      tl.to(ctrl.target, {
        x: portalTarget.x,
        y: portalTarget.y,
        z: portalTarget.z,
        duration: 0.85,
        ease: 'power2.in',
        onUpdate: () => ctrl.update()
      }, 0);
      tl.to(cam, {
        fov: 76,
        duration: 0.85,
        ease: 'power2.in',
        onUpdate: () => cam.updateProjectionMatrix()
      }, 0);
      tl.to(this.particles.uniforms.uSwirl, {
        value: 1.0,
        duration: 0.88,
        ease: 'power2.in'
      }, 0);
      tl.to(this.flashEl, {
        opacity: 0.95,
        duration: 0.42,
        ease: 'power2.in'
      }, 0.5);
      if (this.engine.bloomPass) {
        tl.to(this.engine.bloomPass, {
          strength: 1.45,
          duration: 0.65,
          ease: 'power2.in'
        }, 0.25);
      }
    });

    // Phase 2: Morph world, sky, fog, particles & audio at the peak of portal light
    onSwap?.();
    const atm = meta.atmosphere;
    this.particles.applyMode(atm.particleMode, atm.particleColor, atm.particleSize);
    this.engine.scene.fog.color.setHex(atm.fogColor);
    this.engine.scene.fog.density = atm.fogDensity;
    this.audio.setMood(atm.audioMood);

    // Prepare responsive entry camera behind arrival shot for cinematic fly-in
    const isInterior = meta.id === 'love-cabin' || meta.id === 'love-cinema';
    this.engine.setWorldCameraProfile(toWorld.cameraConfig.fov ?? 48, isInterior);
    const pose = this.engine.getResponsiveCameraPose(toWorld.cameraConfig, isInterior);
    const destCam = pose.position;
    const destTarget = pose.target;
    const entryDir = new THREE.Vector3().subVectors(destCam, destTarget).normalize();
    const startCam = destTarget.clone().addScaledVector(entryDir, destCam.distanceTo(destTarget) * (isInterior ? 1.05 : 1.32));
    startCam.y += isInterior ? 0.4 : 2.0;

    cam.position.copy(startCam);
    ctrl.target.copy(destTarget);
    ctrl.update();

    this.particles.triggerBurst(destTarget.clone().add(new THREE.Vector3(0, 2, 0)), atm.auroraColorB);

    // Show cinematic world arrival banner
    this.showWorldBanner(meta);

    // Phase 3: Emerge out of portal vortex into the new world with smooth settle
    await new Promise((resolve) => {
      const tl = gsap.timeline({ onComplete: resolve });
      tl.to(this.flashEl, {
        opacity: 0,
        duration: 0.85,
        ease: 'power2.out'
      }, 0);
      tl.to(cam.position, {
        x: destCam.x,
        y: destCam.y,
        z: destCam.z,
        duration: 1.55,
        ease: 'power3.out'
      }, 0);
      tl.to(cam, {
        fov: pose.fov,
        duration: 1.35,
        ease: 'power3.out',
        onUpdate: () => cam.updateProjectionMatrix()
      }, 0);
      tl.to(this.particles.uniforms.uSwirl, {
        value: 0.0,
        duration: 1.25,
        ease: 'power3.out'
      }, 0);
      if (this.engine.bloomPass) {
        tl.to(this.engine.bloomPass, {
          strength: atm.bloomStrength,
          duration: 1.15,
          ease: 'power2.out'
        }, 0);
      }
    });

    // Apply destination camera bounds & enable gentle auto-rotate on every world entry
    ctrl.minDistance = toWorld.cameraConfig.minDistance ?? 4;
    ctrl.maxDistance = pose.maxDistance;
    ctrl.minPolarAngle = toWorld.cameraConfig.minPolarAngle ?? 0.14;
    ctrl.maxPolarAngle = toWorld.cameraConfig.maxPolarAngle ?? Math.PI * 0.49;
    ctrl.autoRotateSpeed = toWorld.cameraConfig.autoRotateSpeed ?? 0.38;
    ctrl.autoRotate = true;
    ctrl.enabled = true;
    ctrl.update();

    this.isTransitioning = false;
    onComplete?.();
  }

  showWorldBanner(meta) {
    const { root, index, title, subtitle } = this.bannerEls;
    if (!root) return;
    index.textContent = meta.roman;
    title.textContent = meta.title;
    subtitle.textContent = meta.subtitle;

    gsap.killTweensOf(root);
    gsap.fromTo(
      root,
      { opacity: 0, scale: 0.94, y: 12 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.65,
        ease: 'power3.out',
        onComplete: () => {
          gsap.to(root, {
            opacity: 0,
            scale: 1.03,
            y: -10,
            delay: 1.35,
            duration: 0.75,
            ease: 'power2.in'
          });
        }
      }
    );
  }
}

