import * as THREE from 'three';
import { Engine, detectWebGLSupport } from './core/Engine.js';
import { AudioManager } from './core/AudioManager.js';
import { TextureFactory } from './core/TextureFactory.js';
import { ParticleSystems } from './core/ParticleSystems.js';
import { InteractionManager } from './core/InteractionManager.js';
import { TransitionManager } from './core/TransitionManager.js';

import { WORLDS_META, MEMORIES_DATA, FOREVER_LETTER } from './data/loveContent.js';
import { ChristmasIsland } from './worlds/ChristmasIsland.js';
import { LoveGarden } from './worlds/LoveGarden.js';
import { OurMemories } from './worlds/OurMemories.js';
import { RomanticUniverse } from './worlds/RomanticUniverse.js';
import { LoveCabin } from './worlds/LoveCabin.js';
import { LoveCinema } from './worlds/LoveCinema.js';
import { ForeverTogether } from './worlds/ForeverTogether.js';

const WORLD_CLASSES = [
  ChristmasIsland,
  LoveGarden,
  OurMemories,
  RomanticUniverse,
  LoveCabin,
  LoveCinema,
  ForeverTogether
];

const isInteriorWorldId = (id) => id === 'love-cabin' || id === 'love-cinema';

class LoveUniverseApp {
  constructor() {
    this.dom = this._collectDom();
    this.currentWorldIdx = 0;
    this.visited = new Set([0]);
    this.worlds = [];
    this.activeWorld = null;
    this.currentMemoryIdx = 0;
    this.typewriterTimer = null;
    this.toastTimer = null;
    this.modalCloseTimer = null;
    this.cinemaPromptDismissed = false;
    this.rafId = null;
    this.hasInteracted = false;
    this.portalTempVec = new THREE.Vector3();
    this.camForwardVec = new THREE.Vector3();
    this.toPortalVec = new THREE.Vector3();

    this._init();
  }

  _collectDom() {
    const id = (s) => document.getElementById(s);
    return {
      container: id('canvas-container'),
      hud: id('hud'),
      flash: id('transition-flash'),
      banner: {
        root: id('world-banner'),
        index: id('banner-index'),
        title: id('banner-title'),
        subtitle: id('banner-subtitle')
      },
      tooltip: id('hover-tooltip'),
      tooltipText: id('hover-tooltip-text'),
      spatialHints: id('spatial-hints'),
      hudWorldIndex: id('hud-world-index'),
      hudWorldTag: id('hud-world-tag'),
      hudWorldTitle: id('hud-world-title'),
      hudWorldSubtitle: id('hud-world-subtitle'),
      dragHint: id('drag-hint'),
      dragHintText: id('drag-hint-text'),
      journeyStops: id('journey-stops'),
      journeyFill: id('journey-fill'),
      btnAudio: id('btn-audio'),
      volumeSlider: id('volume-slider'),
      volumePopover: id('volume-popover'),
      customAudioInput: id('custom-audio-input'),
      btnOrbit: id('btn-orbit'),
      btnReset: id('btn-reset'),
      btnGuide: id('btn-guide'),
      btnFullscreen: id('btn-fullscreen'),
      portalSlider: id('portal-slider'),
      portalSliderFill: id('portal-slider-fill'),
      portalSliderLabel: id('portal-slider-label'),
      portalThumb: id('portal-thumb'),
      btnLetter: id('btn-letter'),
      btnFireworks: id('btn-fireworks'),
      btnAutoTour: id('btn-autotour'),
      cinemaPrompt: id('cinema-prompt'),
      cinemaPromptHeart: id('cinema-prompt-heart'),
      toast: id('toast'),
      modalBackdrop: id('modal-backdrop'),
      modalCard: id('modal-card'),
      modalEyebrow: id('modal-eyebrow'),
      modalEmblem: id('modal-emblem'),
      modalTitle: id('modal-title'),
      modalMeta: id('modal-meta'),
      modalBody: id('modal-body'),
      modalActions: id('modal-actions'),
      memoryModal: id('memory-modal'),
      memoryImage: id('memory-image'),
      memoryIndex: id('memory-index'),
      memoryTitle: id('memory-title'),
      memoryDate: id('memory-date'),
      memoryLocation: id('memory-location'),
      memoryStory: id('memory-story'),
      memoryQuote: id('memory-quote'),
      memoryPrev: id('memory-prev'),
      memoryNext: id('memory-next'),
      letterModal: id('letter-modal'),
      letterHeading: id('letter-heading'),
      letterBody: id('letter-body'),
      letterSignature: id('letter-signature'),
      letterFireworkBtn: id('letter-firework-btn'),
      letterReplayBtn: id('letter-replay-btn'),
      loadingScreen: id('loading-screen'),
      loadingProgressWrap: id('loading-progress-wrap'),
      loadingBarFill: id('loading-bar-fill'),
      loadingStatus: id('loading-status'),
      btnEnter: id('btn-enter-universe'),
      webglFallback: id('webgl-fallback')
    };
  }

  _setProgress(pct, text) {
    this.dom.loadingBarFill.style.width = `${pct}%`;
    this.dom.loadingStatus.textContent = text;
  }

  async _init() {
    if (!detectWebGLSupport()) {
      this.dom.loadingScreen.classList.add('done');
      this.dom.webglFallback.classList.remove('hidden');
      return;
    }

    const yieldFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

    this._setProgress(8, 'Đang khởi tạo không gian WebGL 3D…');
    await yieldFrame();

    this.engine = new Engine(this.dom.container);
    this.audio = new AudioManager();
    this.textureFactory = new TextureFactory();
    this.quality = this.engine.getQuality();
    this.particles = new ParticleSystems(this.engine.scene, this.textureFactory, this.quality);
    this.particles.setViewportScale(this.engine.width, this.engine.height, this.engine.getPixelRatio());
    this.engine.onResizeCallbacks.push((w, h, dpr) => {
      this.particles.setViewportScale(w, h, dpr);
      if (this.activeWorld) {
        const isInterior = isInteriorWorldId(this.activeWorld.meta.id);
        const pose = this.engine.getResponsiveCameraPose(this.activeWorld.cameraConfig, isInterior);
        this.engine.controls.maxDistance = pose.maxDistance;
      }
    });

    // Hide Fullscreen button on browsers without Fullscreen API (e.g. iOS Safari)
    const canFullscreen = Boolean(
      document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
    );
    if (!canFullscreen && this.dom.btnFullscreen) {
      this.dom.btnFullscreen.classList.add('hidden');
    }

    this.interactions = new InteractionManager(
      this.engine,
      this.dom.tooltip,
      this.dom.tooltipText,
      (hit) => this._handleInteract(hit),
      (ray) => this.activeWorld?.onEmptyClick(ray)
    );

    this.transitions = new TransitionManager(
      this.engine,
      this.particles,
      this.audio,
      this.dom.flash,
      this.dom.banner
    );

    // Create floating Portal Pin hint DOM element
    this.portalPin = document.createElement('div');
    this.portalPin.className = 'spatial-pin';
    this.portalPin.textContent = 'Cánh cổng';
    this.dom.spatialHints.appendChild(this.portalPin);

    // Build all worlds incrementally so loading bar progresses smoothly
    const deps = {
      textureFactory: this.textureFactory,
      quality: this.quality,
      audio: this.audio
    };

    for (let i = 0; i < WORLDS_META.length; i++) {
      const meta = WORLDS_META[i];
      const pct = Math.round(18 + ((i + 1) / WORLDS_META.length) * 78);
      this._setProgress(pct - 8, `Đang kiến tạo ${meta.title} (${i + 1}/${WORLDS_META.length})…`);
      await yieldFrame();

      const WorldCls = WORLD_CLASSES[i];
      const instance = new WorldCls(meta, deps);
      instance.group.visible = false;
      this.engine.scene.add(instance.group);
      this.worlds.push(instance);
    }

    this._buildJourneyBar();
    this._bindUiEvents();

    // Activate initial World 1 (Christmas Island) behind loading screen so first frame renders live
    this._mountWorldImmediate(0);
    this._setProgress(100, 'Sẵn sàng mở ra vũ trụ tình yêu ✨');

    // Slight pause so user appreciates the completed bar, then reveal Enter CTA
    setTimeout(() => {
      this.dom.loadingProgressWrap.classList.add('hidden');
      this.dom.btnEnter.classList.remove('hidden');
    }, 320);

    this._animate();
  }

  _buildJourneyBar() {
    this.dom.journeyStops.innerHTML = '';
    this.stopButtons = WORLDS_META.map((meta, idx) => {
      const btn = document.createElement('button');
      btn.className = 'journey-stop';
      btn.setAttribute('aria-label', `Đi tới ${meta.title}`);
      btn.title = `${meta.index + 1}. ${meta.title}`;
      btn.innerHTML = `
        <span class="stop-dot">${idx + 1}</span>
        <span class="stop-label">${meta.shortName}</span>
      `;
      btn.addEventListener('click', () => {
        if (idx !== this.currentWorldIdx) this.goToWorld(idx, false);
      });
      this.dom.journeyStops.appendChild(btn);
      return btn;
    });
  }

  _mountWorldImmediate(index) {
    this.currentWorldIdx = index;
    this.visited.add(index);
    this.worlds.forEach((w, i) => {
      w.group.visible = i === index;
    });
    this.activeWorld = this.worlds[index];
    this.activeWorld.onEnter?.();

    const meta = WORLDS_META[index];
    const atm = meta.atmosphere;
    this.particles.applyMode(atm.particleMode, atm.particleColor, atm.particleSize);
    this.engine.scene.fog.color.setHex(atm.fogColor);
    this.engine.scene.fog.density = atm.fogDensity;
    this.engine.setBloomStrength(atm.bloomStrength);

    const cfg = this.activeWorld.cameraConfig;
    const isInterior = isInteriorWorldId(meta.id);
    this.engine.setWorldCameraProfile(cfg.fov, isInterior);
    const pose = this.engine.getResponsiveCameraPose(cfg, isInterior);

    this.engine.camera.fov = pose.fov;
    this.engine.camera.position.copy(pose.position);
    this.engine.camera.updateProjectionMatrix();
    this.engine.controls.target.copy(pose.target);
    this.engine.controls.minDistance = cfg.minDistance;
    this.engine.controls.maxDistance = pose.maxDistance;
    this.engine.controls.minPolarAngle = cfg.minPolarAngle;
    this.engine.controls.maxPolarAngle = cfg.maxPolarAngle;
    this.engine.controls.autoRotateSpeed = cfg.autoRotateSpeed;
    this.engine.controls.autoRotate = true;
    this.engine.controls.update();
    this.dom.btnOrbit?.classList.add('active');

    this.interactions.setInteractables(this.activeWorld.interactables);
    this._syncHud(meta);
  }

  _syncHud(meta) {
    const total = WORLDS_META.length;
    this.dom.hudWorldIndex.textContent = `0${meta.index + 1} / 0${total}`;
    this.dom.hudWorldTag.textContent = meta.tag;
    this.dom.hudWorldTitle.textContent = meta.title;
    this.dom.hudWorldSubtitle.textContent = meta.subtitle;
    this.dom.portalSliderLabel.textContent = `Kéo ♥ ${meta.portalLabel}`;
    this.portalPin.textContent = meta.portalLabel;
    this._resetPortalSliderUI(false);

    // Context buttons for World 3 Auto-Tour, World 6 Cinema & World 7 finale
    const isGallery = meta.index === 2;
    this.dom.btnAutoTour?.classList.toggle('hidden', !isGallery);
    if (!isGallery && this.autoTourTimer) this._stopAutoTour();

    const isCinema = meta.index === 5;
    if (isCinema) {
      this.cinemaPromptDismissed = false;
    }
    this._syncCinemaPrompt();

    const isFinale = meta.index === 6;
    this.dom.btnLetter.classList.toggle('hidden', !isFinale);
    this.dom.btnFireworks.classList.toggle('hidden', !isFinale);
    if (isFinale && this.worlds[6]) {
      const autoOn = this.worlds[6].autoHeartFireworks;
      this.dom.btnFireworks.classList.toggle('active', autoOn);
      this.dom.btnFireworks.setAttribute('aria-pressed', String(autoOn));
    }

    // Update contextual drag hint text (concise on narrow mobile screens)
    const isCompact = window.innerWidth <= 640;
    if (meta.index === 2) {
      this.dom.dragHintText.textContent = isCompact
        ? 'Xoay 360° • Chạm khung ảnh để xem'
        : 'Kéo 360° • Nhấn vào từng khung ảnh để mở rộng kỷ niệm';
    } else if (meta.index === 5) {
      this.dom.dragHintText.textContent = isCompact
        ? 'Chạm trái tim ♥ trên Tivi để phát video'
        : 'Nhấn vào trái tim ♥ trên Tivi để Phát / Tạm dừng • Xoay nhẹ ngắm rạp phim';
    } else if (meta.index === 6) {
      this.dom.dragHintText.textContent = isCompact
        ? 'Chạm bầu trời đêm để bắn pháo hoa tim'
        : 'Nhấn lên bầu trời đêm để bắn pháo hoa trái tim';
    } else if (meta.index === 4) {
      this.dom.dragHintText.textContent = isCompact
        ? 'Xoay trong nhà gỗ • Chạm lò sưởi & quà'
        : 'Kéo để xoay bên trong căn nhà gỗ • Nhấn lò sưởi & hộp quà';
    } else {
      this.dom.dragHintText.textContent = isCompact
        ? 'Xoay 360° • Chụm zoom • Chạm vật sáng'
        : 'Kéo để xoay 360° • Cuộn để zoom • Nhấn vào vật thể phát sáng';
    }

    // Update progress bar & dots
    const progress = (meta.index / (WORLDS_META.length - 1)) * 100;
    this.dom.journeyFill.style.width = `${progress}%`;
    this.stopButtons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === meta.index);
      btn.classList.toggle('visited', this.visited.has(idx));
    });
  }

  async goToWorld(targetIndex, viaPortal = true) {
    if (this.transitions.isTransitioning) return;
    const clampedIdx = (targetIndex + WORLDS_META.length) % WORLDS_META.length;
    if (clampedIdx === this.currentWorldIdx) return;

    this._closeAllModals();
    this.interactions.enabled = false;
    this.interactions.clearHover();
    this.portalPin.style.opacity = '0';

    const fromWorld = this.activeWorld;
    const toWorld = this.worlds[clampedIdx];
    const meta = WORLDS_META[clampedIdx];

    await this.transitions.transitionToWorld({
      fromWorld,
      toWorld,
      meta,
      viaPortal,
      onSwap: () => {
        fromWorld.onExit?.();
        fromWorld.group.visible = false;
        toWorld.group.visible = true;
        toWorld.onEnter?.();
        this.activeWorld = toWorld;
        this.currentWorldIdx = clampedIdx;
        this.visited.add(clampedIdx);
        this.interactions.setInteractables(toWorld.interactables);
        this._syncHud(meta);
      },
      onComplete: () => {
        this.interactions.enabled = true;
        this.dom.btnOrbit.classList.toggle('active', this.engine.controls.autoRotate);
      }
    });
  }

  _handleInteract(hit) {
    if (!hit) return;

    if (hit.type === 'portal') {
      const next = (this.currentWorldIdx + 1) % WORLDS_META.length;
      this.goToWorld(next, true);
    } else if (hit.type === 'gift') {
      this.audio.playGiftOpen();
      const pos = hit.object.getWorldPosition(new THREE.Vector3());
      pos.y += 0.6;
      this.particles.triggerBurst(pos, 0xffd292);
      hit.giftInstance?.open();
      setTimeout(() => {
        this._openStoryModal(hit.data);
      }, 360);
    } else if (hit.type === 'story') {
      if (hit.sound === 'santa') {
        this.worlds[0]?.triggerSantaHoHo?.();
      } else {
        this.audio.playSparkle();
      }
      this._openStoryModal(hit.data);
    } else if (hit.type === 'memory') {
      this.audio.playSparkle();
      if (this.currentWorldIdx === 2) {
        const world = this.worlds[2];
        if (world && typeof world.getFrameFocusPose === 'function') {
          const { camPos, target } = world.getFrameFocusPose(hit.memoryIndex);
          this.transitions.focusCamera(camPos, target, 0.95);
          this.dom.btnOrbit.classList.remove('active');
        }
      }
      this._openMemoryModal(hit.memoryIndex);
    } else if (hit.type === 'video-toggle') {
      this._handleCinemaPlayToggle();
    } else if (hit.type === 'letter') {
      this.audio.playGiftOpen();
      this._openLetterModal();
    }
  }

  _openStoryModal(data) {
    if (!data) return;
    this.dom.modalEyebrow.textContent = data.eyebrow || 'Câu chuyện nhỏ';
    this.dom.modalEmblem.textContent = data.emblem || '✦';
    this.dom.modalTitle.textContent = data.title || '';
    this.dom.modalMeta.textContent = data.meta || '';
    this.dom.modalBody.textContent = data.body || '';
    this.dom.modalActions.innerHTML = '';

    const okBtn = document.createElement('button');
    okBtn.className = 'glass-btn glass-btn-gold';
    okBtn.textContent = 'Tiếp tục khám phá';
    okBtn.addEventListener('click', () => this._closeAllModals());
    this.dom.modalActions.appendChild(okBtn);

    this._showModal(this.dom.modalCard);
  }

  _openGuideModal() {
    this.dom.modalEyebrow.textContent = 'Hướng dẫn tương tác 3D';
    this.dom.modalEmblem.textContent = '✧';
    this.dom.modalTitle.textContent = 'Khám phá Our Love Universe';
    this.dom.modalMeta.textContent = 'Hỗ trợ chuột, bàn phím và cảm ứng 360°';
    this.dom.modalBody.innerHTML = `
      <div class="guide-list">
        <div class="guide-item"><span class="guide-key">Kéo / Vuốt</span><span>Xoay camera 360° quanh thế giới tình yêu</span></div>
        <div class="guide-item"><span class="guide-key">Cuộn / Chụm</span><span>Phóng to, thu nhỏ để ngắm chi tiết 3D</span></div>
        <div class="guide-item"><span class="guide-key">Nhấn vật thể</span><span>Mở hộp quà, xem ảnh kỷ niệm & đọc câu chuyện</span></div>
        <div class="guide-item"><span class="guide-key">Cánh cổng</span><span>Nhấn vào cánh cổng phát sáng để bay sang thế giới kế</span></div>
        <div class="guide-item"><span class="guide-key">Phím 1–7</span><span>Chuyển nhanh giữa 7 thế giới • <b>R</b> đặt lại góc nhìn</span></div>
      </div>
    `;
    this.dom.modalActions.innerHTML = '';
    const close = document.createElement('button');
    close.className = 'glass-btn glass-btn-gold';
    close.textContent = 'Đã hiểu, bắt đầu thôi!';
    close.addEventListener('click', () => this._closeAllModals());
    this.dom.modalActions.appendChild(close);
    this._showModal(this.dom.modalCard);
  }

  _openMemoryModal(index) {
    this.currentMemoryIdx = (index + MEMORIES_DATA.length) % MEMORIES_DATA.length;
    const mem = MEMORIES_DATA[this.currentMemoryIdx];
    const galleryWorld = this.worlds[2];

    this.dom.memoryIndex.textContent = `KỶ NIỆM 0${this.currentMemoryIdx + 1} / 06`;
    this.dom.memoryTitle.textContent = mem.title;
    this.dom.memoryDate.textContent = mem.date;
    this.dom.memoryLocation.textContent = mem.location;
    this.dom.memoryStory.textContent = mem.story;
    this.dom.memoryQuote.textContent = mem.quote;
    this.dom.memoryImage.src = galleryWorld.memoryDataUrls[this.currentMemoryIdx] || '';

    this._showModal(this.dom.memoryModal);
  }

  _openLetterModal() {
    this.dom.letterHeading.textContent = FOREVER_LETTER.heading;
    this.dom.letterSignature.textContent = FOREVER_LETTER.signature;
    this.dom.letterBody.textContent = '';

    if (this.typewriterTimer) clearInterval(this.typewriterTimer);
    const full = FOREVER_LETTER.body;
    let cursor = 0;
    this.typewriterTimer = setInterval(() => {
      cursor += 3;
      this.dom.letterBody.textContent = full.slice(0, cursor);
      if (cursor >= full.length) {
        clearInterval(this.typewriterTimer);
        this.typewriterTimer = null;
      }
    }, 18);

    this._showModal(this.dom.letterModal);
  }

  _showModal(targetEl) {
    if (this.modalCloseTimer) {
      clearTimeout(this.modalCloseTimer);
      this.modalCloseTimer = null;
    }
    this.interactions.enabled = false;
    this.interactions.clearHover();
    this.dom.modalCard.classList.add('hidden');
    this.dom.memoryModal.classList.add('hidden');
    this.dom.letterModal.classList.add('hidden');

    targetEl.classList.remove('hidden');
    this.dom.modalBackdrop.classList.remove('hidden');
    this.dom.modalBackdrop.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => this.dom.modalBackdrop.classList.add('open'));
  }

  _closeAllModals() {
    if (this.typewriterTimer) {
      clearInterval(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    if (this.modalCloseTimer) {
      clearTimeout(this.modalCloseTimer);
      this.modalCloseTimer = null;
    }
    this.dom.modalBackdrop.classList.remove('open');
    this.dom.modalBackdrop.setAttribute('aria-hidden', 'true');
    this.modalCloseTimer = setTimeout(() => {
      this.dom.modalBackdrop.classList.add('hidden');
      this.dom.modalCard.classList.add('hidden');
      this.dom.memoryModal.classList.add('hidden');
      this.dom.letterModal.classList.add('hidden');
      this.modalCloseTimer = null;
    }, 260);
    if (!this.transitions.isTransitioning) {
      this.interactions.enabled = true;
      this._pulsePortalSlider();
    }
  }

  _showToast(message) {
    clearTimeout(this.toastTimer);
    this.dom.toast.textContent = message;
    this.dom.toast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.add('hidden');
    }, 2600);
  }

  _resetCamera() {
    if (!this.activeWorld || this.transitions.isTransitioning) return;
    const isInterior = isInteriorWorldId(this.activeWorld.meta.id);
    const pose = this.engine.getResponsiveCameraPose(this.activeWorld.cameraConfig, isInterior);
    this.transitions.focusCamera(pose.position, pose.target, 1.0);
  }

  _bindUiEvents() {
    // Enter experience button starts audio & reveals 3D world smoothly
    this.dom.btnEnter.addEventListener('click', () => {
      this.audio.start();
      this.audio.playSparkle();
      this.dom.loadingScreen.classList.add('done');
      this.dom.hud.classList.remove('hidden');
      this.transitions.showWorldBanner(WORLDS_META[0]);
      // Gentle responsive welcome camera pull-in
      const pose = this.engine.getResponsiveCameraPose(this.activeWorld.cameraConfig, false);
      this.engine.camera.position.set(pose.position.x + 5, pose.position.y + 4, pose.position.z + 8);
      this.transitions.focusCamera(pose.position, pose.target, 2.2, () => {
        this.engine.controls.autoRotate = true;
        this.dom.btnOrbit.classList.add('active');
      });
    });

    // Pause auto-rotate immediately when user holds/touches the screen or drags/zooms
    const stopAutoRotateOnHoldOrDrag = () => {
      if (!this.hasInteracted) {
        this.hasInteracted = true;
        this.dom.dragHint.classList.add('faded');
      }
      if (this.engine.controls.autoRotate) {
        this.engine.controls.autoRotate = false;
        this.dom.btnOrbit.classList.remove('active');
      }
    };
    this.engine.controls.addEventListener('start', stopAutoRotateOnHoldOrDrag);
    this.engine.renderer.domElement.addEventListener('pointerdown', stopAutoRotateOnHoldOrDrag, { passive: true });

    // Portal swipe-to-unlock slider (arrows removed for cleaner minimalist journey bar)
    this._bindPortalSlider();

    // World 3 Auto-Tour memory reel
    this.dom.btnAutoTour?.addEventListener('click', () => {
      if (this.autoTourTimer) {
        this._stopAutoTour();
        this._showToast('Đã dừng trình chiếu kỷ niệm');
      } else {
        this._startAutoTour();
      }
    });

    // World 6 Love Cinema video sync (auto-pause bg music while video plays with sound!)
    const cinema = this.worlds[5];
    if (cinema) {
      cinema.onStateChange = () => {
        this._syncBgMusicWithCinema();
        this._syncCinemaPrompt();
      };
    }

    this.dom.cinemaPromptHeart?.addEventListener('click', () => {
      const c = this.worlds[5];
      this.audio.start();
      if (c?.videoEl) c.videoEl.muted = false;
      this.cinemaPromptDismissed = true;
      this._syncCinemaPrompt();
      if (c && !c.isPlaying()) {
        this._handleCinemaPlayToggle();
      }
    });

    // World 7 special actions
    this.dom.btnLetter.addEventListener('click', () => {
      this.audio.playGiftOpen();
      this._openLetterModal();
    });
    this.dom.btnFireworks.addEventListener('click', () => {
      const finale = this.worlds[6];
      if (!finale) return;
      const enabled = finale.toggleAutoHeartFireworks();
      this.dom.btnFireworks.classList.toggle('active', enabled);
      this.dom.btnFireworks.setAttribute('aria-pressed', String(enabled));
      this._showToast(
        enabled
          ? 'Tự động bắn pháo hoa tim mỗi 1 giây ♥'
          : 'Đã tạm dừng bắn pháo hoa tự động'
      );
    });

    // Audio controls (touch-friendly popover toggle without requiring hover)
    this.dom.btnAudio.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.start();
      const unmuted = this.audio.toggleMute();
      this.dom.btnAudio.querySelector('.icon-sound-on').classList.toggle('hidden', !unmuted);
      this.dom.btnAudio.querySelector('.icon-sound-off').classList.toggle('hidden', unmuted);
      if (this.engine.isMobile) {
        this.dom.volumePopover.classList.toggle('open', unmuted);
      }
      this._showToast(unmuted ? 'Đã bật nhạc nền Giáng Sinh ♪' : 'Đã tắt âm thanh');
    });

    document.addEventListener('pointerdown', (e) => {
      if (!this.dom.volumePopover.contains(e.target) && e.target !== this.dom.btnAudio) {
        this.dom.volumePopover.classList.remove('open');
      }
    });

    this.dom.volumeSlider.addEventListener('input', (e) => {
      this.audio.start();
      this.audio.setVolume(parseFloat(e.target.value));
    });

    this.dom.customAudioInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      this.audio.start();
      this.audio.loadCustomAudio(file);
      this._showToast(`Đang phát: ${file.name}`);
    });

    // Orbit / Reset / Guide / Fullscreen
    this.dom.btnOrbit.addEventListener('click', () => {
      this.engine.controls.autoRotate = !this.engine.controls.autoRotate;
      this.dom.btnOrbit.classList.toggle('active', this.engine.controls.autoRotate);
      this._showToast(this.engine.controls.autoRotate ? 'Bật tự động xoay nhẹ' : 'Đã dừng tự động xoay');
    });

    this.dom.btnReset.addEventListener('click', () => {
      this._resetCamera();
      this._showToast('Đã đặt lại góc nhìn');
    });

    this.dom.btnGuide.addEventListener('click', () => this._openGuideModal());

    this.dom.btnFullscreen.addEventListener('click', () => {
      const el = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
      }
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this._closeAllModals());
    });
    this.dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.dom.modalBackdrop) this._closeAllModals();
    });

    // Memory modal navigation
    this.dom.memoryPrev.addEventListener('click', () => {
      const next = (this.currentMemoryIdx - 1 + MEMORIES_DATA.length) % MEMORIES_DATA.length;
      if (this.currentWorldIdx === 2) {
        const { camPos, target } = this.worlds[2].getFrameFocusPose(next);
        this.transitions.focusCamera(camPos, target, 0.85);
      }
      this._openMemoryModal(next);
    });
    this.dom.memoryNext.addEventListener('click', () => {
      const next = (this.currentMemoryIdx + 1) % MEMORIES_DATA.length;
      if (this.currentWorldIdx === 2) {
        const { camPos, target } = this.worlds[2].getFrameFocusPose(next);
        this.transitions.focusCamera(camPos, target, 0.85);
      }
      this._openMemoryModal(next);
    });

    // Letter modal actions
    this.dom.letterFireworkBtn.addEventListener('click', () => {
      this._closeAllModals();
      const finale = this.worlds[6];
      finale.launchFirework(new THREE.Vector3(-4, 12.5, -10.5), 'heart', 0xff82bc);
      setTimeout(() => finale.launchFirework(new THREE.Vector3(4, 13.5, -11.5), 'heart', 0xffd78a), 360);
    });
    this.dom.letterReplayBtn.addEventListener('click', () => {
      this._closeAllModals();
      this.goToWorld(0, true);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this._closeAllModals();
        return;
      }
      if (this.dom.loadingScreen && !this.dom.loadingScreen.classList.contains('done')) return;
      if (e.key >= '1' && e.key <= '7') {
        this.goToWorld(parseInt(e.key, 10) - 1, false);
      } else if (e.key === 'ArrowRight') {
        this.goToWorld(this.currentWorldIdx + 1, true);
      } else if (e.key === 'ArrowLeft') {
        this.goToWorld(this.currentWorldIdx - 1, false);
      } else if (e.key.toLowerCase() === 'm') {
        this.dom.btnAudio.click();
      } else if (e.key.toLowerCase() === 'r') {
        this._resetCamera();
      } else if (e.key.toLowerCase() === 'o') {
        this.dom.btnOrbit.click();
      } else if (e.key.toLowerCase() === 'f') {
        this.dom.btnFullscreen.click();
      }
    });
  }

  _syncCinemaPrompt() {
    const el = this.dom.cinemaPrompt;
    if (!el) return;
    const cinema = this.worlds[5];
    const shouldShow =
      this.currentWorldIdx === 5 &&
      Boolean(cinema) &&
      !cinema.isPlaying() &&
      !this.cinemaPromptDismissed;

    if (shouldShow) {
      document.body.classList.add('cinema-prompt-active');
      clearTimeout(this.cinemaPromptHideTimer);
      el.classList.remove('hidden');
      requestAnimationFrame(() => el.classList.add('open'));
    } else {
      document.body.classList.remove('cinema-prompt-active');
      el.classList.remove('open');
      clearTimeout(this.cinemaPromptHideTimer);
      this.cinemaPromptHideTimer = setTimeout(() => {
        if (!el.classList.contains('open')) el.classList.add('hidden');
      }, 360);
    }
  }

  _handleCinemaPlayToggle() {
    const cinema = this.worlds[5];
    if (!cinema) return;
    const res = cinema.togglePlay();
    if (res === 'no-source') {
      this._showToast('Chưa gắn video vào #cinema-video!');
      return;
    }
    this._syncBgMusicWithCinema();
    this._syncCinemaPrompt();
  }

  _syncBgMusicWithCinema() {
    const cinema = this.worlds[5];
    if (!cinema || !this.audio?.bgAudio) return;
    const videoAudible = this.currentWorldIdx === 5 && cinema.isPlaying() && !cinema.isMuted();
    if (videoAudible) {
      if (!this.audio.bgAudio.paused) this.audio.bgAudio.pause();
    } else if (!this.audio.muted && this.audio.started && !this.audio.customAudio && this.audio.bgAudio.paused) {
      this.audio.bgAudio.play().catch(() => {});
    }
  }

  _startAutoTour() {
    if (this.currentWorldIdx !== 2) return;
    this._stopAutoTour();
    let idx = 0;
    this.dom.btnAutoTour.classList.add('active');
    this.dom.btnAutoTour.querySelector('span:last-child').textContent = 'Dừng trình chiếu';
    this.engine.controls.autoRotate = false;
    this.dom.btnOrbit.classList.remove('active');

    const visit = () => {
      if (this.currentWorldIdx !== 2) {
        this._stopAutoTour();
        return;
      }
      const { camPos, target } = this.worlds[2].getFrameFocusPose(idx);
      this.transitions.focusCamera(camPos, target, 1.35);
      this._showToast(`Kỷ niệm 0${idx + 1}/06 • ${MEMORIES_DATA[idx].title}`);
      idx = (idx + 1) % MEMORIES_DATA.length;
    };
    visit();
    this.autoTourTimer = setInterval(visit, 3200);
  }

  _stopAutoTour() {
    if (this.autoTourTimer) {
      clearInterval(this.autoTourTimer);
      this.autoTourTimer = null;
    }
    if (this.dom.btnAutoTour) {
      this.dom.btnAutoTour.classList.remove('active');
      this.dom.btnAutoTour.querySelector('span:last-child').textContent = 'Xem lần lượt';
    }
  }

  _resetPortalSliderUI(animate = true) {
    if (!this.dom.portalSlider) return;
    this.dom.portalSlider.classList.toggle('snapping', animate);
    this.dom.portalSlider.classList.remove('dragging');
    this.dom.portalSlider.setAttribute('aria-valuenow', '0');
    this.dom.portalThumb.style.transform = 'translateY(-50%) translateX(0px)';
    this.dom.portalSliderFill.style.width = '0%';
  }

  _pulsePortalSlider() {
    if (!this.dom.portalSlider) return;
    this.dom.portalSlider.classList.remove('invite-pulse');
    void this.dom.portalSlider.offsetWidth;
    this.dom.portalSlider.classList.add('invite-pulse');
  }

  _bindPortalSlider() {
    const slider = this.dom.portalSlider;
    const thumb = this.dom.portalThumb;
    const fill = this.dom.portalSliderFill;
    if (!slider || !thumb || !fill) return;

    let dragging = false;
    let pointerId = null;
    let lastStep = -1;
    let maxTravel = 0;
    let startClientX = 0;
    let ratio = 0;

    const applyRatio = (r) => {
      ratio = THREE.MathUtils.clamp(r, 0, 1);
      const px = ratio * maxTravel;
      thumb.style.transform = `translateY(-50%) translateX(${px}px)`;
      fill.style.width = `${Math.max(ratio * 100, ratio > 0.02 ? 14 : 0)}%`;
      slider.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));

      // Live-charge the 3D portal vortex, FOV & particle swirl!
      this.transitions.previewPortalCharge(this.activeWorld, ratio);

      const step = Math.floor(ratio * 5);
      if (step > lastStep && step >= 1 && step <= 4) {
        lastStep = step;
        this.audio.playChargeStep(ratio);
      }
    };

    const finishUnlock = () => {
      dragging = false;
      ratio = 0;
      slider.classList.remove('dragging');
      this.audio.playPortalUnlock();
      if (this.activeWorld) {
        const gatePos = this.activeWorld.getPortalWorldPosition(new THREE.Vector3());
        this.particles.triggerBurst(gatePos, WORLDS_META[(this.currentWorldIdx + 1) % WORLDS_META.length].atmosphere.auroraColorA);
      }
      this.goToWorld(this.currentWorldIdx + 1, true);
    };

    slider.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.transitions.isTransitioning) return;
      this.audio.start();
      dragging = true;
      pointerId = e.pointerId;
      lastStep = -1;
      slider.classList.remove('snapping', 'invite-pulse');
      slider.classList.add('dragging');
      try { slider.setPointerCapture?.(pointerId); } catch {}

      const rect = slider.getBoundingClientRect();
      maxTravel = Math.max(1, rect.width - thumb.offsetWidth - 10);
      const clickOffset = e.clientX - rect.left;
      if (clickOffset > thumb.offsetWidth + 24) {
        // Gentle playful nudge when tapping track instead of dragging the heart
        dragging = false;
        slider.classList.remove('dragging');
        try { slider.releasePointerCapture?.(pointerId); } catch {}
        this._pulsePortalSlider();
        this._showToast('Kéo trái tim ♥ sang phải để mở cánh cổng nhé!');
        return;
      }
      startClientX = e.clientX;
      applyRatio(0);
    });

    const onMove = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      e.stopPropagation();
      applyRatio((e.clientX - startClientX) / maxTravel);
      if (ratio >= 0.88) {
        try { slider.releasePointerCapture?.(pointerId); } catch {}
        applyRatio(1);
        finishUnlock();
      }
    };

    const release = (e) => {
      if (!dragging || (e && e.pointerId !== pointerId)) return;
      dragging = false;
      slider.classList.remove('dragging');
      try { slider.releasePointerCapture?.(pointerId); } catch {}
      if (ratio >= 0.84) {
        applyRatio(1);
        finishUnlock();
      } else {
        ratio = 0;
        this._resetPortalSliderUI(true);
        this.transitions.cancelPortalCharge(this.activeWorld);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);

    // Keyboard accessibility (Enter / Space / ArrowRight smoothly charges & opens portal)
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (this.transitions.isTransitioning) return;
        this.audio.start();
        const rect = slider.getBoundingClientRect();
        maxTravel = Math.max(1, rect.width - thumb.offsetWidth - 10);
        slider.classList.add('snapping');
        applyRatio(1);
        setTimeout(() => finishUnlock(), 220);
      }
    });
  }

  _updatePortalPin() {
    if (!this.activeWorld || this.transitions.isTransitioning || !this.interactions.enabled) {
      this.portalPin.style.opacity = '0';
      return;
    }

    this.portalTempVec.copy(this.activeWorld.portalHintPos);
    // True dot-product test so portals behind the camera never project onto screen!
    this.engine.camera.getWorldDirection(this.camForwardVec);
    this.toPortalVec.subVectors(this.portalTempVec, this.engine.camera.position);
    if (this.toPortalVec.dot(this.camForwardVec) <= 0.1) {
      this.portalPin.style.opacity = '0';
      return;
    }
    this.portalTempVec.project(this.engine.camera);
    const inFront = this.portalTempVec.z >= -1 && this.portalTempVec.z <= 1;
    const inBounds = Math.abs(this.portalTempVec.x) <= 0.84 && Math.abs(this.portalTempVec.y) <= 0.78;

    if (!inFront || !inBounds) {
      this.portalPin.style.opacity = '0';
      return;
    }

    const rawX = (this.portalTempVec.x * 0.5 + 0.5) * this.engine.width;
    const rawY = (-this.portalTempVec.y * 0.5 + 0.5) * this.engine.height;
    const marginX = Math.min(108, Math.max(76, this.engine.width * 0.25));
    const x = THREE.MathUtils.clamp(rawX, marginX, this.engine.width - marginX);
    const y = THREE.MathUtils.clamp(rawY, 76, this.engine.height - 150);
    this.portalPin.style.left = `${x}px`;
    this.portalPin.style.top = `${y}px`;
    this.portalPin.style.opacity = '0.9';
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.engine.clock.getDelta(), 0.05);
    this.engine.elapsed += dt;
    const elapsed = this.engine.elapsed;

    if (this.activeWorld) {
      this.activeWorld.update(elapsed, dt);
    }

    this.particles.update(elapsed, dt);
    if (this.engine.controls.enabled) {
      this.engine.controls.update();
    }
    this.interactions.updateTooltipPosition();
    this._updatePortalPin();
    this.engine.render();
  }

  dispose() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.worlds.forEach((w) => w.dispose());
    this.particles.dispose();
    this.interactions.dispose();
    this.textureFactory.dispose();
    this.audio.dispose();
    this.engine.dispose();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__LOVE_UNIVERSE__ = new LoveUniverseApp();
});

