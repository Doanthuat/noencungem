import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function detectWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl && window.WebGLRenderingContext);
  } catch {
    return false;
  }
}

export class Engine {
  constructor(container) {
    this.container = container;
    this.width = container.clientWidth || window.innerWidth;
    this.height = container.clientHeight || window.innerHeight;

    const ua = navigator.userAgent || '';
    this.isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || Math.min(this.width, this.height) < 680;
    this.isLowEnd = this.isMobile && (navigator.hardwareConcurrency ? navigator.hardwareConcurrency <= 4 : true);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1d2f54, 0.0115);

    this.camera = new THREE.PerspectiveCamera(48, this.width / this.height, 0.1, 420);
    this.camera.position.set(0, 7.5, 22);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isLowEnd;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // 360-degree touch-friendly OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = this.isMobile ? 0.068 : 0.055;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = this.isMobile ? 0.62 : 0.78;
    this.controls.zoomSpeed = this.isMobile ? 0.78 : 0.85;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 48;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.42;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE
    };

    // Callback so app can adjust particle pixelRatio & adaptive camera FOV on resize/rotation
    this.onResizeCallbacks = [];
    this._currentBaseFov = 48;
    this._isInteriorWorld = false;
    this._resizeTimer = null;

    // Selective post-processing bloom (gracefully disabled on ultra low-end mobile)
    this.useBloom = !this.isLowEnd;
    this.composer = null;
    this.bloomPass = null;
    if (this.useBloom) {
      this.composer = new EffectComposer(this.renderer);
      this.renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(this.renderPass);

      const bloomScale = this.isMobile ? 0.5 : 0.72;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(this.width * bloomScale), Math.floor(this.height * bloomScale)),
        0.44,
        0.58,
        0.84
      );
      this.composer.addPass(this.bloomPass);
      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this._onResize = this.resize.bind(this);
    this._onOrientation = () => {
      clearTimeout(this._resizeTimer);
      // iOS Safari reports updated innerWidth/innerHeight slightly after orientationchange fires
      this._resizeTimer = setTimeout(() => this.resize(), 140);
    };
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrientation);

    // WebGL context loss guard
    this._onContextLost = (event) => {
      event.preventDefault();
      this.contextLost = true;
    };
    this._onContextRestored = () => {
      this.contextLost = false;
      this.resize();
      this.render();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored);

    this.contextLost = false;
  }

  // Adaptive Hor+ FOV & camera pullback so portrait phones & tablets never crop the 3D scene!
  getResponsiveFov(baseFov = 48, isInterior = false) {
    const aspect = this.width / Math.max(this.height, 1);
    if (aspect >= 1.25) return baseFov;
    if (isInterior) {
      return THREE.MathUtils.clamp(baseFov * Math.pow(1.25 / Math.max(aspect, 0.42), 0.36), baseFov, 82);
    }
    return THREE.MathUtils.clamp(baseFov * Math.pow(1.25 / Math.max(aspect, 0.42), 0.32), baseFov, 72);
  }

  getResponsiveCameraPose(cameraConfig, isInterior = false) {
    const aspect = this.width / Math.max(this.height, 1);
    const fov = this.getResponsiveFov(cameraConfig.fov ?? 48, isInterior);
    const target = cameraConfig.target.clone();
    const offset = cameraConfig.position.clone().sub(target);

    if (aspect < 1.15 && !isInterior) {
      // Pull camera cleanly back so tree, cabin, rose arches, gallery arc, heart planet & columns stay framed
      const distMult = THREE.MathUtils.clamp(Math.pow(1.15 / Math.max(aspect, 0.42), 0.44), 1.0, 1.56);
      offset.multiplyScalar(distMult);
    }

    return {
      position: target.clone().add(offset),
      target,
      fov,
      maxDistance: (!isInterior && aspect < 1.0)
        ? Math.round((cameraConfig.maxDistance ?? 40) * 1.45)
        : (cameraConfig.maxDistance ?? 40)
    };
  }

  setWorldCameraProfile(baseFov, isInterior = false) {
    this._currentBaseFov = baseFov;
    this._isInteriorWorld = isInterior;
  }

  getPixelRatio() {
    return Math.min(window.devicePixelRatio || 1, this.isLowEnd ? 1.25 : this.isMobile ? 1.5 : 2);
  }

  getQuality() {
    return {
      isMobile: this.isMobile,
      isLowEnd: this.isLowEnd,
      snowCount: this.isLowEnd ? 1100 : this.isMobile ? 2100 : 3800,
      starCount: this.isLowEnd ? 900 : this.isMobile ? 1600 : 2800,
      galaxyCount: this.isLowEnd ? 2200 : this.isMobile ? 4200 : 7500,
      fireworkScale: this.isLowEnd ? 0.55 : this.isMobile ? 0.78 : 1.0,
      shadowMapSize: this.isMobile ? 1024 : 2048
    };
  }

  setBloomStrength(value) {
    if (this.bloomPass) {
      this.bloomPass.strength = value;
    }
  }

  resize() {
    this.width = this.container.clientWidth || window.innerWidth;
    this.height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = this.width / Math.max(this.height, 1);
    this.camera.fov = this.getResponsiveFov(this._currentBaseFov, this._isInteriorWorld);
    this.camera.updateProjectionMatrix();
    const dpr = this.getPixelRatio();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height);
    if (this.composer) {
      this.composer.setSize(this.width, this.height);
      const bloomScale = this.isMobile ? 0.5 : 0.72;
      this.bloomPass.resolution.set(
        Math.floor(this.width * bloomScale),
        Math.floor(this.height * bloomScale)
      );
    }
    this.onResizeCallbacks.forEach((cb) => cb(this.width, this.height, dpr));
  }

  render() {
    if (this.contextLost) return;
    if (this.composer && this.useBloom) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    clearTimeout(this._resizeTimer);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrientation);
    this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored);
    this.controls.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}

