import * as THREE from 'three';

export class InteractionManager {
  constructor(engine, tooltipEl, tooltipTextEl, onInteract, onEmptyClick) {
    this.engine = engine;
    this.dom = engine.renderer.domElement;
    this.container = engine.container;
    this.tooltipEl = tooltipEl;
    this.tooltipTextEl = tooltipTextEl;
    this.onInteract = onInteract;
    this.onEmptyClick = onEmptyClick;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.downPos = { x: 0, y: 0 };
    this.isDragging = false;
    this.activePointers = new Set();
    this.pinchOccurred = false;
    this.interactables = [];
    this.hovered = null;
    this.enabled = true;
    this._tempVec = new THREE.Vector3();

    this._bindEvents();
  }

  setInteractables(list) {
    this.interactables = list || [];
    this.clearHover();
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      this.activePointers.add(e.pointerId);
      if (this.activePointers.size > 1) {
        this.pinchOccurred = true;
        this.clearHover();
        return;
      }
      this.pinchOccurred = false;
      this.downPos.x = e.clientX;
      this.downPos.y = e.clientY;
      this.isDragging = false;
      this.container.classList.add('is-grabbing');
    };

    this._onPointerMove = (e) => {
      if (this.activePointers.size > 1) {
        this.pinchOccurred = true;
        return;
      }
      const dx = e.clientX - this.downPos.x;
      const dy = e.clientY - this.downPos.y;
      if (Math.hypot(dx, dy) > 8) {
        this.isDragging = true;
      }
      if (!this.enabled || e.pointerType === 'touch') return;
      this._updatePointer(e);
      this._checkHover();
    };

    this._onPointerUp = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        this.container.classList.remove('is-grabbing');
      }
      // Never fire a click when finishing a two-finger pinch-zoom gesture!
      if (!this.enabled || this.pinchOccurred) {
        if (this.activePointers.size === 0) this.pinchOccurred = false;
        return;
      }
      const tapThreshold = e.pointerType === 'touch' ? 14 : 8;
      const dist = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y);
      if (dist > tapThreshold) return; // drag orbit, not a tap

      this._updatePointer(e);
      const hit = this._pick();
      if (hit) {
        this.onInteract?.(hit);
      } else {
        this.raycaster.setFromCamera(this.pointer, this.engine.camera);
        this.onEmptyClick?.(this.raycaster.ray);
      }
    };

    this._onPointerCancel = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 0) {
        this.pinchOccurred = false;
        this.container.classList.remove('is-grabbing');
      }
    };

    this.dom.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    this.dom.addEventListener('pointerup', this._onPointerUp);
    this.dom.addEventListener('pointercancel', this._onPointerCancel);
  }

  _updatePointer(e) {
    const rect = this.dom.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  _pick() {
    if (!this.interactables.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.engine.camera);
    const roots = this.interactables.map((item) => item.object);
    const hits = this.raycaster.intersectObjects(roots, true);
    if (!hits.length) return null;

    let hitObj = hits[0].object;
    while (hitObj) {
      const match = this.interactables.find((item) => item.object === hitObj);
      if (match) return match;
      hitObj = hitObj.parent;
    }
    return null;
  }

  _checkHover() {
    const hit = this._pick();
    if (hit !== this.hovered) {
      if (this.hovered && this.hovered.onHover) this.hovered.onHover(false);
      this.hovered = hit;
      if (this.hovered && this.hovered.onHover) this.hovered.onHover(true);
    }

    if (this.hovered) {
      this.container.classList.add('is-hovering');
      this.tooltipTextEl.textContent = this.hovered.label || 'Khám phá';
      this.tooltipEl.classList.add('visible');
    } else {
      this.container.classList.remove('is-hovering');
      this.tooltipEl.classList.remove('visible');
    }
  }

  clearHover() {
    if (this.hovered && this.hovered.onHover) {
      this.hovered.onHover(false);
    }
    this.hovered = null;
    this.container.classList.remove('is-hovering');
    this.tooltipEl.classList.remove('visible');
  }

  updateTooltipPosition() {
    if (!this.hovered || !this.enabled) return;
    this.hovered.object.getWorldPosition(this._tempVec);
    this._tempVec.y += this.hovered.tooltipOffsetY ?? 1.4;
    this._tempVec.project(this.engine.camera);

    if (this._tempVec.z > 1) {
      this.tooltipEl.classList.remove('visible');
      return;
    }

    const x = (this._tempVec.x * 0.5 + 0.5) * this.engine.width;
    const y = (-this._tempVec.y * 0.5 + 0.5) * this.engine.height;
    this.tooltipEl.style.left = `${x}px`;
    this.tooltipEl.style.top = `${y}px`;
  }

  dispose() {
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerup', this._onPointerUp);
    this.dom.removeEventListener('pointercancel', this._onPointerCancel);
  }
}

