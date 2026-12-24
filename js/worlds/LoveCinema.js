import * as THREE from 'three';
import { BaseWorld } from './BaseWorld.js';
import { createCouple } from '../core/CharacterBuilder.js';
import { CINEMA_STORIES } from '../data/loveContent.js';
import {
  createSkyDome,
  createPortalDoor,
  createPineTree,
  createGiftBox,
  createFairyString
} from './WorldShared.js';

export class LoveCinema extends BaseWorld {
  constructor(meta, deps) {
    super(meta, deps);

    // Cozy interior camera aimed cleanly at the giant 16:9 cinema TV screen,
    // orbiting around room center so user stays inside the velvet walls & sees
    // marquee, full 16:9 TV, stage tree/gifts, couple & popcorn table together!
    this.cameraConfig = {
      position: new THREE.Vector3(0.0, 3.15, 5.8),
      target: new THREE.Vector3(0.0, 2.9, -1.5),
      fov: 58,
      minDistance: 2.8,
      maxDistance: 7.7,
      minPolarAngle: 0.48,
      maxPolarAngle: Math.PI * 0.56,
      autoRotateSpeed: 0.18,
      forceAutoOrbit: true
    };

    this.videoEl = document.getElementById('cinema-video') || null;
    this.videoTexture = null;
    this.videoObjectUrl = null;
    this.usingVideoFrame = false;
    this.lastFallbackDraw = -1;
    this.onStateChange = null;
    this.isActive = false;

    this._buildSkyAndLighting();
    this._buildTheaterRoom();
    this._buildGiantTVScreen();
    this._buildSeatingAndSnacks();
    this._buildStageDecor();
    this._buildCouple();
    this._buildPortal();
    this._bindVideoEvents();
  }

  _buildSkyAndLighting() {
    const sky = createSkyDome(this.meta.atmosphere, 90);
    this.skyUniforms = sky.uniforms;
    this.group.add(sky.mesh);

    // Moody velvet theater ambient + gentle warm overhead bounce
    const hemi = new THREE.HemisphereLight(0xffcbe2, 0x221024, 0.72);
    this.group.add(hemi);

    // Ambient glow bounced forward from the giant TV screen onto the couple & sofa
    this.screenGlowLight = new THREE.PointLight(0xffd2b8, 3.8, 18, 1.3);
    this.screenGlowLight.position.set(0, 3.4, -3.8);
    this.group.add(this.screenGlowLight);

    // Cozy warm sconce fill behind seating
    const rearFill = new THREE.PointLight(0xffb878, 1.9, 16, 1.6);
    rearFill.position.set(0, 4.6, 3.8);
    this.group.add(rearFill);
  }

  _buildTheaterRoom() {
    const W = 16.4;
    const D = 14.0;
    const H = 7.5;

    const floorTex = this.textureFactory.getWoodPlankTexture('#462928', '#241214');
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x3b182c,
      roughness: 0.88,
      metalness: 0.08
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: 0x23101d,
      roughness: 0.65,
      metalness: 0.25
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4cf92,
      roughness: 0.3,
      metalness: 0.82
    });

    // Timber plank floor + deep burgundy velvet aisle carpet
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.group.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, D - 0.8),
      new THREE.MeshStandardMaterial({ color: 0x6f1a31, roughness: 0.94 })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.015, 0.2);
    this.group.add(carpet);

    // Glowing golden aisle edge strips
    [-3.15, 3.15].forEach((x) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.025, D - 1.2),
        new THREE.MeshBasicMaterial({ color: 0xffd59c })
      );
      strip.position.set(x, 0.025, 0.2);
      this.group.add(strip);
    });

    // Walls enclosing the private romantic cinema
    const addWall = (w, h, x, y, z, ry = 0) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.24), wallMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = ry;
      this.group.add(mesh);
    };
    addWall(W, H, 0, H / 2, -D / 2, 0);          // Front TV wall
    addWall(W, H, 0, H / 2, D / 2, 0);           // Back wall
    addWall(D, H, -W / 2, H / 2, 0, Math.PI / 2); // Left wall
    addWall(D, H, W / 2, H / 2, 0, -Math.PI / 2); // Right wall (portal side)

    // Raised wooden cinema stage beneath the giant TV
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(13.2, 0.42, 2.3),
      darkTrimMat
    );
    stage.position.set(0, 0.21, -5.85);
    this.group.add(stage);

    const stageEdge = new THREE.Mesh(
      new THREE.BoxGeometry(13.24, 0.04, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xffd59c })
    );
    stageEdge.position.set(0, 0.42, -4.7);
    this.group.add(stageEdge);

    // Ceiling with warm golden cove trim & starry ceiling skylight panel
    const ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ color: 0x190d24, roughness: 0.9 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    this.group.add(ceiling);

    // Acoustic fluted side wall panels + Art-Deco warm wall sconces
    [-1, 1].forEach((side) => {
      [-4.2, -0.6, 3.0].forEach((z) => {
        const sconce = new THREE.Group();
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.16), goldMat);
        const shade = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.13, 0.72, 12),
          new THREE.MeshBasicMaterial({ color: 0xffd99c })
        );
        shade.position.x = side * -0.06;
        sconce.add(bar, shade);
        sconce.position.set(side * (W / 2 - 0.16), 3.3, z);
        this.group.add(sconce);
      });
    });

    // Warm fairy light strings tucked neatly along the high side coves & front cornice
    // (never dangling across the TV screen!)
    this.group.add(createFairyString([
      new THREE.Vector3(-7.6, 7.12, -6.55),
      new THREE.Vector3(0, 7.05, -6.55),
      new THREE.Vector3(7.6, 7.12, -6.55)
    ], 0xffdfa2, 22));
    this.group.add(createFairyString([
      new THREE.Vector3(-7.7, 6.72, -6.0),
      new THREE.Vector3(-7.7, 6.45, 0.0),
      new THREE.Vector3(-7.7, 6.72, 5.5)
    ], 0xffb3d2, 18));
    this.group.add(createFairyString([
      new THREE.Vector3(7.7, 6.72, -6.0),
      new THREE.Vector3(7.7, 6.45, 0.0),
      new THREE.Vector3(7.7, 6.72, 5.5)
    ], 0xffb3d2, 18));
  }

  _buildFallbackCanvasTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 576;
    this.fallbackCanvas = c;
    this.fallbackCtx = c.getContext('2d');
    this.fallbackTex = new THREE.CanvasTexture(c);
    this.fallbackTex.colorSpace = THREE.SRGBColorSpace;
    this._drawFallbackFrame(0);
    return this.fallbackTex;
  }

  _drawFallbackFrame(elapsed) {
    const ctx = this.fallbackCtx;
    const w = 1024, h = 576;

    // Romantic cinema gradient backdrop
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#180d2e');
    g.addColorStop(0.5, '#3b173c');
    g.addColorStop(1, '#181438');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Soft drifting cinema bokeh lights
    for (let i = 0; i < 18; i++) {
      const x = ((i * 173 + elapsed * (10 + (i % 4) * 6)) % (w + 140)) - 70;
      const y = 70 + ((i * 97) % (h - 140)) + Math.sin(elapsed * 0.8 + i) * 18;
      const r = 18 + (i % 5) * 14;
      const bg = ctx.createRadialGradient(x, y, 2, x, y, r);
      bg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 198, 150, 0.25)' : 'rgba(255, 138, 196, 0.22)');
      bg.addColorStop(1, 'rgba(255, 180, 200, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle film frame border
    ctx.strokeStyle = 'rgba(255, 224, 186, 0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Clean romantic title below where the glowing 3D heart play button floats!
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9a8';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('OUR LOVE CINEMA  •  MERRY CHRISTMAS', w / 2, h / 2 + 88);

    ctx.fillStyle = '#fff8f2';
    ctx.font = '600 42px Georgia, serif';
    ctx.fillText('Đoạn Phim Của Hai Ta', w / 2, h / 2 + 142);

    ctx.fillStyle = 'rgba(255, 232, 226, 0.82)';
    ctx.font = '500 21px sans-serif';
    ctx.fillText('Nhấn vào trái tim ♥ trên màn hình để phát video', w / 2, h / 2 + 190);

    this.fallbackTex.needsUpdate = true;
  }

  _buildHeartPlayTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);

    const drawHeartPath = (cx, cy, s) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 1.15 * s);
      ctx.bezierCurveTo(cx - 1.55 * s, cy + 0.18 * s, cx - 1.68 * s, cy - 1.18 * s, cx, cy - 0.56 * s);
      ctx.bezierCurveTo(cx + 1.68 * s, cy - 1.18 * s, cx + 1.55 * s, cy + 0.18 * s, cx, cy + 1.15 * s);
      ctx.closePath();
    };

    // Soft outer luminous halo
    const halo = ctx.createRadialGradient(256, 256, 30, 256, 256, 235);
    halo.addColorStop(0, 'rgba(255, 130, 190, 0.52)');
    halo.addColorStop(0.55, 'rgba(255, 150, 200, 0.18)');
    halo.addColorStop(1, 'rgba(255, 150, 200, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 512, 512);

    // Main plump romantic heart with champagne-gold hairline rim
    ctx.save();
    ctx.shadowColor = 'rgba(255, 96, 168, 0.9)';
    ctx.shadowBlur = 32;
    const grad = ctx.createLinearGradient(256, 110, 256, 400);
    grad.addColorStop(0, '#ffa8d0');
    grad.addColorStop(0.45, '#ff6ca8');
    grad.addColorStop(1, '#e8417c');
    drawHeartPath(256, 258, 128);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    drawHeartPath(256, 258, 128);
    ctx.strokeStyle = 'rgba(255, 238, 210, 0.92)';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Subtle soft glossy top-left sheen
    ctx.save();
    drawHeartPath(256, 258, 114);
    ctx.clip();
    const sheen = ctx.createRadialGradient(195, 185, 8, 210, 195, 120);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(80, 90, 350, 200);
    ctx.restore();

    // Crisp luminous white play triangle centered inside the heart
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fff9f5';
    ctx.beginPath();
    ctx.moveTo(232, 206);
    ctx.lineTo(312, 252);
    ctx.lineTo(232, 298);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildMarqueeTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(28, 14, 34, 0.9)';
    ctx.strokeStyle = 'rgba(255, 212, 160, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 56, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe2b6';
    ctx.font = '600 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦   NOW SHOWING  •  PHIM CỦA HAI TA   ✦', 256, 37);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildGiantTVScreen() {
    const tv = new THREE.Group();
    tv.position.set(0, 3.58, -6.38);

    this.screenWidth = 8.4;
    this.screenHeight = 4.725; // Exact 16:9 cinema TV frame ratio (8.4 / 4.725 = 16 / 9)
    this.screenAspect = this.screenWidth / this.screenHeight;
    const sw = this.screenWidth;
    const sh = this.screenHeight;

    // Sleek dark obsidian outer bezel + champagne-gold inner hairline rim
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(sw + 0.42, sh + 0.42, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x161220, roughness: 0.35, metalness: 0.65 })
    );
    bezel.position.z = -0.1;
    tv.add(bezel);

    const goldRim = new THREE.Mesh(
      new THREE.BoxGeometry(sw + 0.5, sh + 0.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xf4cf94, roughness: 0.28, metalness: 0.85 })
    );
    goldRim.position.z = -0.16;
    tv.add(goldRim);

    // Wall-parallel bias backlight halo behind TV (never tilts into the screen like a Sprite!)
    const tvHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 8.0),
      new THREE.MeshBasicMaterial({
        map: this.textureFactory.getGlowSprite(),
        color: 0xffa6ca,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    tvHalo.position.set(0, 0, -0.26);
    tv.add(tvHalo);

    // Fixed 16:9 matte-black backing inside the bezel (clean letterbox/pillarbox for any video ratio!)
    this.screenBacking = new THREE.Mesh(
      new THREE.PlaneGeometry(sw, sh),
      new THREE.MeshBasicMaterial({ color: 0x090710 })
    );
    this.screenBacking.position.z = 0.02;
    tv.add(this.screenBacking);

    // Screen surface (starts with rich 16:9 animated fallback; auto-fits VideoTexture inside 16:9 frame!)
    this.screenMat = new THREE.MeshBasicMaterial({
      map: this._buildFallbackCanvasTexture()
    });
    this.screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), this.screenMat);
    this.screenMesh.position.z = 0.032;
    tv.add(this.screenMesh);

    // Glowing interactive 3D Heart Play Button floating right in front of the TV screen
    this.heartHovered = false;
    this.heartOpacity = 1.0;
    this.heartTex = this._buildHeartPlayTexture();
    this.heartMat = new THREE.MeshBasicMaterial({
      map: this.heartTex,
      transparent: true,
      opacity: 1.0,
      depthWrite: false
    });
    this.heartPlayBtn = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 2.55), this.heartMat);
    this.heartPlayBtn.position.set(0, 0.34, 0.14);
    tv.add(this.heartPlayBtn);

    // Cinema marquee sign glowing cleanly right above the TV (well below ceiling!)
    const marquee = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 0.62),
      new THREE.MeshBasicMaterial({ map: this._buildMarqueeTexture(), transparent: true })
    );
    marquee.position.set(0, sh * 0.5 + 0.62, 0.08);
    tv.add(marquee);

    // Sleek soundbar & glowing LED dot beneath the TV
    const soundbar = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.2, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x1e1928, roughness: 0.4, metalness: 0.5 })
    );
    soundbar.position.set(0, -sh * 0.5 - 0.36, 0.14);
    this.ledMat = new THREE.MeshBasicMaterial({ color: 0xff8ec2 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), this.ledMat);
    led.position.set(0, -sh * 0.5 - 0.36, 0.28);
    tv.add(soundbar, led);

    this.group.add(tv);

    this.registerInteractable({
      object: this.heartPlayBtn,
      type: 'video-toggle',
      label: 'Nhấn ♥ để phát video',
      tooltipOffsetY: 1.25,
      onHover: (hovered) => {
        this.heartHovered = hovered;
      }
    });

    this.registerInteractable({
      object: this.screenBacking,
      type: 'video-toggle',
      label: 'Phát / Tạm dừng video (16:9)',
      tooltipOffsetY: 0.2
    });
  }

  _buildSeatingAndSnacks() {
    // Plush wide burgundy velvet loveseat facing the giant TV
    const sofa = new THREE.Group();
    sofa.position.set(0, 0, 1.3);

    const velvet = new THREE.MeshStandardMaterial({ color: 0x7c2038, roughness: 0.85 });
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4dec6, roughness: 0.9 });

    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 1.25), velvet);
    seat.position.y = 0.32;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.84, 0.3), velvet);
    back.position.set(0, 0.78, 0.48);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 1.22), velvet);
    armL.position.set(-1.58, 0.6, 0);
    const armR = armL.clone();
    armR.position.x = 1.58;
    sofa.add(seat, back, armL, armR);

    // Knitted plaid blanket draped gently over sofa back
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.62, 0.36),
      new THREE.MeshStandardMaterial({ map: this.textureFactory.getPlaidBlanketTexture(), roughness: 0.92 })
    );
    blanket.position.set(0.45, 0.9, 0.48);
    sofa.add(blanket);

    [-1.12, 1.12].forEach((px, i) => {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.18), pillowMat);
      pillow.position.set(px, 0.78, 0.22);
      pillow.rotation.z = i === 0 ? 0.16 : -0.16;
      sofa.add(pillow);
    });
    this.group.add(sofa);

    // Cute snack coffee table right in front of the loveseat
    const table = new THREE.Group();
    table.position.set(0, 0, -0.35);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x56321e, roughness: 0.55 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.1, 0.82), woodMat);
    top.position.y = 0.48;
    table.add(top);
    [[-0.75, -0.28], [0.75, -0.28], [-0.75, 0.28], [0.75, 0.28]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), woodMat);
      leg.position.set(x, 0.23, z);
      table.add(leg);
    });

    // Popcorn bucket brimming with buttery golden popcorn!
    const popcorn = new THREE.Group();
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.38, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9384e, roughness: 0.55 })
    );
    bucket.position.y = 0.72;
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.225, 0.164, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.7 })
    );
    stripe.position.y = 0.74;
    popcorn.add(bucket, stripe);
    const puffMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, roughness: 0.78 });
    for (let i = 0; i < 8; i++) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), puffMat);
      const a = (i / 8) * Math.PI * 2;
      k.position.set(Math.cos(a) * (i === 0 ? 0 : 0.1), 0.92 + (i % 2) * 0.04, Math.sin(a) * (i === 0 ? 0 : 0.1));
      popcorn.add(k);
    }
    table.add(popcorn);

    // Two drink cups with glowing straws
    [-0.58, 0.58].forEach((cx) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.07, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff0df, roughness: 0.35 })
      );
      cup.position.set(cx, 0.65, 0.06);
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6),
        new THREE.MeshBasicMaterial({ color: 0xff8ec2 })
      );
      straw.position.set(cx + 0.02, 0.82, 0.06);
      straw.rotation.z = -0.18;
      table.add(cup, straw);
    });
    this.group.add(table);

    this.registerInteractable({
      object: popcorn,
      type: 'story',
      label: 'Bắp rang bơ & đồ uống',
      tooltipOffsetY: 1.35,
      data: CINEMA_STORIES.popcorn
    });

    this.registerInteractable({
      object: sofa,
      type: 'story',
      label: 'Ghế đôi tình yêu',
      tooltipOffsetY: 1.4,
      data: CINEMA_STORIES.loveseat
    });
  }

  _buildStageDecor() {
    // Mini glowing Christmas tree on left corner of cinema stage
    this.sideTree = createPineTree({
      height: 3.3,
      radius: 1.05,
      tiers: 4,
      decorated: true,
      snowy: false,
      foliageColor: 0x1a5b42
    });
    this.sideTree.group.position.set(-5.65, 0.42, -5.6);
    this.group.add(this.sideTree.group);

    // Two small wrapped gifts on stage right
    const g1 = createGiftBox({ size: 0.62, boxColor: 0xd13852, ribbonColor: 0xffd78c });
    g1.group.position.set(5.35, 0.42, -5.5);
    g1.group.rotation.y = -0.4;
    const g2 = createGiftBox({ size: 0.46, boxColor: 0x3b9e8d, ribbonColor: 0xffa6ca });
    g2.group.position.set(5.88, 0.42, -5.05);
    this.group.add(g1.group, g2.group);
  }

  _buildCouple() {
    this.couple = createCouple({
      hatMode: 'none',
      pose: 'cozy',
      textureFactory: this.textureFactory
    });
    // Positioned cozily in front of the loveseat/snack table looking straight at the giant TV!
    this.couple.group.position.set(0, 0.02, 0.25);
    this.couple.group.rotation.y = Math.PI;
    this.group.add(this.couple.group);
  }

  _buildPortal() {
    this.portal = createPortalDoor({
      colorA: 0xffd292,
      colorB: 0xff9ec4,
      radius: 1.18,
      height: 2.85
    });
    this.portal.group.position.set(7.25, 0, -1.2);
    this.portal.group.rotation.y = -Math.PI / 2;
    this.group.add(this.portal.group);
    this.portalDoor = this.portal.group;
    this.portalHintPos.set(7.25, 3.4, -1.2);

    this.registerInteractable({
      object: this.portal.group,
      type: 'portal',
      label: 'Tới Forever Together →',
      tooltipOffsetY: 3.3,
      onHover: (hovered) => this.portal.setHover(hovered)
    });
  }

  _bindVideoEvents() {
    if (!this.videoEl) return;

    this.videoEl.addEventListener('loadedmetadata', () => {
      this._fitVideoAspect();
    });
    this.videoEl.addEventListener('loadeddata', () => {
      this._activateVideoTexture();
      this.onStateChange?.();
    });
    this.videoEl.addEventListener('play', () => {
      this._activateVideoTexture();
      this.ledMat.color.setHex(0x66ffb2);
      this.onStateChange?.();
    });
    this.videoEl.addEventListener('pause', () => {
      this.ledMat.color.setHex(0xff8ec2);
      this.onStateChange?.();
    });
    this.videoEl.addEventListener('error', () => {
      this.usingVideoFrame = false;
      this.screenMesh.scale.set(1, 1, 1);
      this.screenMat.map = this.fallbackTex;
      this.screenMat.needsUpdate = true;
      this.onStateChange?.();
    });
  }

  // Keep true video aspect ratio inside the fixed 16:9 frame (no stretching for 9:16, 1:1, 4:3, 21:9)
  _fitVideoAspect() {
    if (!this.screenMesh || !this.videoEl) return;
    const vw = this.videoEl.videoWidth;
    const vh = this.videoEl.videoHeight;
    if (!vw || !vh) {
      this.screenMesh.scale.set(1, 1, 1);
      return;
    }
    const videoAspect = vw / vh;
    if (videoAspect > this.screenAspect) {
      // Wider than 16:9 (e.g. 21:9): fit width, letterbox top/bottom
      this.screenMesh.scale.set(1, this.screenAspect / videoAspect, 1);
    } else {
      // Taller than or equal to 16:9 (e.g. 16:9, 4:3, 1:1, 9:16): fit height, pillarbox left/right
      this.screenMesh.scale.set(videoAspect / this.screenAspect, 1, 1);
    }
  }

  _activateVideoTexture() {
    if (!this.videoEl || this.videoEl.readyState < 2) return;
    if (!this.videoTexture) {
      this.videoTexture = new THREE.VideoTexture(this.videoEl);
      this.videoTexture.colorSpace = THREE.SRGBColorSpace;
      this.videoTexture.minFilter = THREE.LinearFilter;
      this.videoTexture.magFilter = THREE.LinearFilter;
    }
    this._fitVideoAspect();
    this.usingVideoFrame = true;
    this.screenMat.map = this.videoTexture;
    this.screenMat.needsUpdate = true;
  }

  hasVideoSource() {
    if (!this.videoEl) return false;
    const src = this.videoEl.currentSrc || this.videoEl.getAttribute('src') || '';
    return Boolean(src.trim()) && !this.videoEl.error;
  }

  isPlaying() {
    return Boolean(this.videoEl && !this.videoEl.paused && !this.videoEl.ended);
  }

  isMuted() {
    return Boolean(this.videoEl && this.videoEl.muted);
  }

  loadVideoFile(file) {
    if (!file || !this.videoEl) return;
    if (this.videoObjectUrl) URL.revokeObjectURL(this.videoObjectUrl);
    this.videoObjectUrl = URL.createObjectURL(file);
    this.videoEl.src = this.videoObjectUrl;
    this.videoEl.load();
    this.videoEl.muted = false;
    this.videoEl.play().catch(() => {});
  }

  togglePlay() {
    if (!this.videoEl) return false;
    if (!this.hasVideoSource()) {
      return 'no-source';
    }
    if (this.videoEl.paused || this.videoEl.ended) {
      this.videoEl.play().catch(() => {});
      return true;
    }
    this.videoEl.pause();
    return false;
  }

  toggleMute() {
    if (!this.videoEl) return true;
    this.videoEl.muted = !this.videoEl.muted;
    this.onStateChange?.();
    return this.videoEl.muted;
  }

  onEnter() {
    this.isActive = true;
    if (this.videoEl && this.hasVideoSource() && this.videoEl.readyState >= 2) {
      this._activateVideoTexture();
    }
    this.onStateChange?.();
  }

  onExit() {
    this.isActive = false;
    // Pause video cleanly when leaving the theater so sound doesn't keep playing
    if (this.videoEl && !this.videoEl.paused) {
      this.videoEl.pause();
    }
    this.onStateChange?.();
  }

  update(elapsed, dt = 0.016) {
    if (this.skyUniforms) this.skyUniforms.uTime.value = elapsed;
    if (this.sideTree) this.sideTree.update(elapsed);
    if (this.couple) this.couple.update(elapsed);
    if (this.portal) this.portal.update(elapsed);

    if (!this.usingVideoFrame && (this.lastFallbackDraw < 0 || elapsed - this.lastFallbackDraw >= 0.05)) {
      this.lastFallbackDraw = elapsed;
      this._drawFallbackFrame(elapsed);
    }

    // Smoothly show beating heart play button while paused, fade out cleanly while playing
    const playing = this.isPlaying();
    if (this.heartPlayBtn && this.heartMat) {
      const targetOpacity = playing ? 0.0 : 1.0;
      const step = Math.min(1, dt * 8.5);
      this.heartOpacity += (targetOpacity - this.heartOpacity) * step;
      this.heartMat.opacity = this.heartOpacity;
      this.heartPlayBtn.visible = this.heartOpacity > 0.02;

      if (this.heartPlayBtn.visible) {
        const pulse = 1.0 + Math.sin(elapsed * 3.1) * 0.055;
        const hoverBoost = this.heartHovered ? 1.12 : 1.0;
        this.heartPlayBtn.scale.setScalar(pulse * hoverBoost);
        this.heartPlayBtn.position.y = (this.usingVideoFrame ? 0.0 : 0.34) + Math.sin(elapsed * 2.0) * 0.06;
      }
    }

    if (this.screenGlowLight) {
      this.screenGlowLight.intensity = playing
        ? 3.8 + Math.sin(elapsed * 3.1) * 0.45
        : 3.2 + Math.sin(elapsed * 1.4) * 0.3;
    }
  }

  dispose() {
    if (this.videoObjectUrl) URL.revokeObjectURL(this.videoObjectUrl);
    if (this.videoTexture) this.videoTexture.dispose();
    if (this.fallbackTex) this.fallbackTex.dispose();
    if (this.heartTex) this.heartTex.dispose();
    super.dispose();
  }
}

