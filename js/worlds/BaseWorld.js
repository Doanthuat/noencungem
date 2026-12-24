import * as THREE from 'three';

export class BaseWorld {
  constructor(meta, deps) {
    this.meta = meta;
    this.textureFactory = deps.textureFactory;
    this.quality = deps.quality;
    this.audio = deps.audio;

    this.group = new THREE.Group();
    this.group.name = meta.id;
    this.interactables = [];
    this.portalDoor = null;
    this.portalHintPos = new THREE.Vector3();
    this.skyUniforms = null;

    this.cameraConfig = {
      position: new THREE.Vector3(0, 7, 19),
      target: new THREE.Vector3(0, 2, 0),
      fov: 48,
      minDistance: 4,
      maxDistance: 40,
      minPolarAngle: 0.15,
      maxPolarAngle: Math.PI * 0.49,
      autoRotateSpeed: 0.38,
      forceAutoOrbit: true
    };
  }

  registerInteractable(item) {
    this.interactables.push(item);
    return item;
  }

  getPortalWorldPosition(target = new THREE.Vector3()) {
    if (!this.portalDoor) return target.set(0, 2, 0);
    return this.portalDoor.getWorldPosition(target).add(new THREE.Vector3(0, 2.0, 0));
  }

  onEnter() {}
  onExit() {}
  onEmptyClick() {}
  update() {}

  dispose() {
    this.group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }
}

