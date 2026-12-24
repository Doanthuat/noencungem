import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export class TextureFactory {
  constructor() {
    this.cache = new Map();
    this.memoryDataUrls = new Map();
  }

  _remember(key, tex) {
    this.cache.set(key, tex);
    return tex;
  }

  getGlowSprite() {
    if (this.cache.has('glow')) return this.cache.get('glow');
    const c = createCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, 'rgba(255,248,242,0.88)');
    g.addColorStop(0.5, 'rgba(255,232,222,0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    return this._remember('glow', tex);
  }

  getSnowflakeSprite() {
    if (this.cache.has('snow')) return this.cache.get('snow');
    const c = createCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.translate(64, 64);

    // Soft core halo
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 58);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(232,244,255,0.75)');
    g.addColorStop(0.7, 'rgba(210,235,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 6-branch crystalline arms
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -44);
      ctx.stroke();

      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-10, -34);
      ctx.moveTo(0, -24);
      ctx.lineTo(10, -34);
      ctx.moveTo(0, -14);
      ctx.lineTo(-7, -21);
      ctx.moveTo(0, -14);
      ctx.lineTo(7, -21);
      ctx.stroke();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    return this._remember('snow', tex);
  }

  getHeartSprite() {
    if (this.cache.has('heart')) return this.cache.get('heart');
    const c = createCanvas(128, 128);
    const ctx = c.getContext('2d');
    ctx.translate(64, 68);
    const g = ctx.createRadialGradient(0, -6, 6, 0, -4, 52);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,165,202,0.95)');
    g.addColorStop(1, 'rgba(255,105,160,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(-48, 8, -56, -34, -24, -40);
    ctx.bezierCurveTo(-8, -42, 0, -28, 0, -18);
    ctx.bezierCurveTo(0, -28, 8, -42, 24, -40);
    ctx.bezierCurveTo(56, -34, 48, 8, 0, 38);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    return this._remember('heart', tex);
  }

  getSnowBumpTexture() {
    if (this.cache.has('snowBump')) return this.cache.get('snowBump');
    const c = createCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 6 + Math.random() * 28;
      const v = Math.floor(110 + Math.random() * 45);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${v},${v},${v},0.28)`);
      g.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sparkle flecks
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.45})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return this._remember('snowBump', tex);
  }

  getWoodPlankTexture(baseHex = '#6c452b', darkHex = '#3e2515') {
    const key = `wood_${baseHex}_${darkHex}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = createCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const shade = (Math.random() - 0.5) * 18;
      ctx.fillStyle = `rgba(${shade > 0 ? 255 : 0},${shade > 0 ? 210 : 0},${shade > 0 ? 170 : 0},${Math.abs(shade) / 255})`;
      ctx.fillRect(0, y, 512, plankH);

      // Wood grain lines
      for (let g = 0; g < 22; g++) {
        ctx.strokeStyle = g % 3 === 0 ? 'rgba(30,14,6,0.18)' : 'rgba(255,212,170,0.06)';
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        const gy = y + Math.random() * plankH;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 10, 340, gy + (Math.random() - 0.5) * 10, 512, gy);
        ctx.stroke();
      }
      // Plank seam
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, y, 512, 3);
      const jointX = ((row * 193) % 440) + 40;
      ctx.fillRect(jointX, y, 3, plankH);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return this._remember(key, tex);
  }

  getStoneWallTexture() {
    if (this.cache.has('stone')) return this.cache.get('stone');
    const c = createCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#332f2e';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 === 0 ? 0 : -45;
      while (x < 512) {
        const w = 72 + Math.random() * 58;
        const lum = 88 + Math.floor(Math.random() * 44);
        const warm = Math.floor(Math.random() * 14);
        ctx.fillStyle = `rgb(${lum + warm},${lum},${lum - 6})`;
        ctx.beginPath();
        ctx.roundRect(x + 4, r * rh + 4, w - 8, rh - 8, 9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,240,225,0.09)';
        ctx.lineWidth = 2;
        ctx.stroke();
        x += w;
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return this._remember('stone', tex);
  }

  getRugTexture() {
    if (this.cache.has('rug')) return this.cache.get('rug');
    const c = createCanvas(512, 384);
    const ctx = c.getContext('2d');
    const bg = ctx.createRadialGradient(256, 192, 20, 256, 192, 290);
    bg.addColorStop(0, '#962f42');
    bg.addColorStop(0.7, '#6f1f31');
    bg.addColorStop(1, '#4c1422');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 384);

    // Ornate cream/gold Nordic border
    ctx.strokeStyle = '#f1d4b0';
    ctx.lineWidth = 8;
    ctx.strokeRect(20, 20, 472, 344);
    ctx.strokeStyle = '#d49a6a';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, 440, 312);

    // Diamond motif row
    ctx.fillStyle = 'rgba(255, 224, 186, 0.42)';
    for (let x = 64; x <= 448; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x + 12, 72);
      ctx.lineTo(x, 84);
      ctx.lineTo(x - 12, 72);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, 300);
      ctx.lineTo(x + 12, 312);
      ctx.lineTo(x, 324);
      ctx.lineTo(x - 12, 312);
      ctx.closePath();
      ctx.fill();
    }

    // Center snowflake medallion
    ctx.save();
    ctx.translate(256, 192);
    ctx.strokeStyle = 'rgba(255, 232, 200, 0.52)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -68);
      ctx.moveTo(0, -36);
      ctx.lineTo(-14, -52);
      ctx.moveTo(0, -36);
      ctx.lineTo(14, -52);
      ctx.stroke();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this._remember('rug', tex);
  }

  getContactShadow() {
    if (this.cache.has('shadow')) return this.cache.get('shadow');
    const c = createCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    g.addColorStop(0, 'rgba(6, 10, 26, 0.52)');
    g.addColorStop(0.55, 'rgba(6, 10, 26, 0.18)');
    g.addColorStop(1, 'rgba(6, 10, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return this._remember('shadow', new THREE.CanvasTexture(c));
  }

  // Illustrated romantic paintings for the 6 floating 3D gallery frames in World 3
  getMemoryPainting(theme, title, date) {
    const key = `mem_${theme}`;
    if (this.cache.has(key)) {
      return {
        texture: this.cache.get(key),
        dataUrl: this.memoryDataUrls.get(key)
      };
    }

    const w = 800;
    const h = 600;
    const c = createCanvas(w, h);
    const ctx = c.getContext('2d');

    const drawCoupleSilhouette = (cx, baseY, scale = 1, tint = '#171127') => {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.scale(scale, scale);
      ctx.fillStyle = tint;
      // Him (slightly taller left)
      ctx.beginPath();
      ctx.arc(-22, -138, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-48, -116, 52, 92, 22);
      ctx.fill();
      ctx.fillRect(-40, -32, 16, 38);
      ctx.fillRect(-18, -32, 16, 38);
      // Her (slightly right, leaning in)
      ctx.beginPath();
      ctx.arc(24, -124, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -102);
      ctx.quadraticCurveTo(24, -110, 44, -100);
      ctx.lineTo(54, -22);
      ctx.lineTo(-4, -22);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(8, -24, 12, 28);
      ctx.fillRect(28, -24, 12, 28);
      // Holding hands glow
      const hg = ctx.createRadialGradient(2, -62, 1, 2, -62, 26);
      hg.addColorStop(0, 'rgba(255, 224, 198, 0.92)');
      hg.addColorStop(1, 'rgba(255, 160, 200, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(2, -62, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawBokeh = (count, colors) => {
      for (let i = 0; i < count; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const r = 6 + Math.random() * 28;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (theme === 'sunset-meet') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2a1d4f');
      g.addColorStop(0.45, '#b85b7c');
      g.addColorStop(0.8, '#ffaf7b');
      g.addColorStop(1, '#3c2142');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Street lamps perspective
      ctx.fillStyle = '#24142b';
      ctx.fillRect(0, 440, w, 160);
      for (let i = 0; i < 6; i++) {
        const lx = 90 + i * 124;
        const ly = 150 + Math.abs(i - 2.5) * 26;
        ctx.fillStyle = '#1b1124';
        ctx.fillRect(lx - 3, ly, 6, 300 - (ly - 150));
        const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 78);
        lg.addColorStop(0, 'rgba(255,244,210,0.95)');
        lg.addColorStop(0.4, 'rgba(255,190,140,0.35)');
        lg.addColorStop(1, 'rgba(255,190,140,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 78, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBokeh(28, ['rgba(255,232,190,0.2)', 'rgba(255,155,193,0.18)']);
      drawCoupleSilhouette(400, 480, 1.05, '#190f22');
    } else if (theme === 'rainy-cafe') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1e2039');
      g.addColorStop(0.55, '#593545');
      g.addColorStop(1, '#26171d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Cozy cafe window arch
      ctx.fillStyle = '#2c1e2e';
      ctx.fillRect(80, 60, 640, 390);
      const wg = ctx.createLinearGradient(0, 60, 0, 450);
      wg.addColorStop(0, '#3e2d54');
      wg.addColorStop(0.6, '#d98f6c');
      wg.addColorStop(1, '#58333a');
      ctx.fillStyle = wg;
      ctx.fillRect(110, 85, 580, 340);
      drawBokeh(35, ['rgba(255,220,150,0.32)', 'rgba(255,170,180,0.22)', 'rgba(180,220,255,0.18)']);
      // Rain streaks
      ctx.strokeStyle = 'rgba(220,238,255,0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 65; i++) {
        const rx = 115 + Math.random() * 570;
        const ry = 85 + Math.random() * 310;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 36);
        ctx.stroke();
      }
      // Two glowing coffee mugs on foreground table
      ctx.fillStyle = '#241418';
      ctx.fillRect(0, 445, w, 155);
      [330, 470].forEach((mx) => {
        ctx.fillStyle = '#fff0df';
        ctx.beginPath();
        ctx.roundRect(mx - 30, 392, 60, 62, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,244,230,0.55)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(mx, 382);
        ctx.bezierCurveTo(mx - 16, 342, mx + 16, 322, mx - 4, 286);
        ctx.stroke();
      });
    } else if (theme === 'golden-sea') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2a2258');
      g.addColorStop(0.36, '#9c4e7c');
      g.addColorStop(0.58, '#ff9f78');
      g.addColorStop(0.64, '#ffe1a8');
      g.addColorStop(1, '#262149');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Giant glowing sun
      const sg = ctx.createRadialGradient(400, 340, 12, 400, 340, 190);
      sg.addColorStop(0, 'rgba(255,252,226,1)');
      sg.addColorStop(0.3, 'rgba(255,204,142,0.75)');
      sg.addColorStop(1, 'rgba(255,130,150,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(400, 340, 190, 0, Math.PI * 2);
      ctx.fill();
      // Shimmering ocean reflections
      for (let i = 0; i < 42; i++) {
        const y = 370 + i * 5.2;
        const span = 180 + Math.sin(i * 0.7) * 90;
        ctx.fillStyle = `rgba(255,224,180,${0.48 - i * 0.008})`;
        ctx.fillRect(400 - span * 0.5, y, span, 2.5);
      }
      drawCoupleSilhouette(400, 505, 1.0, '#1e132d');
    } else if (theme === 'starry-hill') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#070a22');
      g.addColorStop(0.55, '#1c2458');
      g.addColorStop(1, '#3b2c5c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Milky way ribbon
      ctx.save();
      ctx.translate(400, 200);
      ctx.rotate(-0.32);
      const mg = ctx.createLinearGradient(-460, 0, 460, 0);
      mg.addColorStop(0, 'rgba(130,110,255,0)');
      mg.addColorStop(0.5, 'rgba(210,180,255,0.28)');
      mg.addColorStop(1, 'rgba(255,160,210,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(-460, -70, 920, 140);
      ctx.restore();
      // Stars
      for (let i = 0; i < 160; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * 410;
        const r = 0.8 + Math.random() * 2.4;
        ctx.fillStyle = `rgba(255,248,240,${0.45 + Math.random() * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Shooting star
      ctx.strokeStyle = 'rgba(255,248,220,0.92)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(640, 92);
      ctx.lineTo(480, 168);
      ctx.stroke();
      // Curved hill
      ctx.fillStyle = '#0e1026';
      ctx.beginPath();
      ctx.moveTo(0, 470);
      ctx.quadraticCurveTo(400, 355, 800, 480);
      ctx.lineTo(800, 600);
      ctx.lineTo(0, 600);
      ctx.closePath();
      ctx.fill();
      drawCoupleSilhouette(400, 430, 0.92, '#0a0b1c');
    } else if (theme === 'first-winter') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0f2042');
      g.addColorStop(0.55, '#2b4775');
      g.addColorStop(1, '#dce8f8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Giant glowing pine silhouette with warm bulbs
      ctx.fillStyle = '#12313b';
      for (let t = 0; t < 4; t++) {
        const y = 130 + t * 72;
        const hw = 48 + t * 44;
        ctx.beginPath();
        ctx.moveTo(220, y - 62);
        ctx.lineTo(220 - hw, y + 60);
        ctx.lineTo(220 + hw, y + 60);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 34; i++) {
        const bx = 135 + Math.random() * 170;
        const by = 140 + Math.random() * 240;
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        bg.addColorStop(0, i % 2 === 0 ? 'rgba(255,220,140,1)' : 'rgba(255,155,190,1)');
        bg.addColorStop(1, 'rgba(255,200,150,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      // Snow ground
      ctx.fillStyle = '#e7f0fb';
      ctx.beginPath();
      ctx.moveTo(0, 460);
      ctx.quadraticCurveTo(400, 420, 800, 465);
      ctx.lineTo(800, 600);
      ctx.lineTo(0, 600);
      ctx.closePath();
      ctx.fill();
      drawCoupleSilhouette(520, 470, 1.0, '#1f2340');
      // Falling snow
      for (let i = 0; i < 95; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.55})`;
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1.5 + Math.random() * 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // forever-promise
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0a0b24');
      g.addColorStop(0.5, '#351f58');
      g.addColorStop(1, '#c9789d');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Giant luminous heart halo behind couple
      ctx.save();
      ctx.translate(400, 270);
      const hg = ctx.createRadialGradient(0, 0, 20, 0, 0, 250);
      hg.addColorStop(0, 'rgba(255,224,204,0.85)');
      hg.addColorStop(0.45, 'rgba(255,130,185,0.38)');
      hg.addColorStop(1, 'rgba(255,130,185,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, 250, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 198, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 100);
      ctx.bezierCurveTo(-150, 15, -170, -108, -72, -120);
      ctx.bezierCurveTo(-24, -126, 0, -82, 0, -54);
      ctx.bezierCurveTo(0, -82, 24, -126, 72, -120);
      ctx.bezierCurveTo(170, -108, 150, 15, 0, 100);
      ctx.stroke();
      ctx.restore();
      drawBokeh(42, ['rgba(255,232,175,0.32)', 'rgba(255,165,205,0.28)']);
      drawCoupleSilhouette(400, 498, 1.08, '#170f2b');
    }

    // Clean museum-grade illustration with subtle edge vignette (no overlapping text)
    const vg = ctx.createLinearGradient(0, h - 100, 0, h);
    vg.addColorStop(0, 'rgba(8, 8, 22, 0)');
    vg.addColorStop(1, 'rgba(8, 8, 22, 0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, h - 100, w, 100);

    // Delicate inner champagne hairline frame
    ctx.strokeStyle = 'rgba(255, 224, 186, 0.36)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const dataUrl = c.toDataURL('image/jpeg', 0.9);
    this.memoryDataUrls.set(key, dataUrl);
    this._remember(key, tex);
    return { texture: tex, dataUrl };
  }

  // Primary memory loader backed by real <img data-memory-index="..."> elements in index.html
  getMemoryTextureFromImg(index, theme, title, date) {
    const key = `mem_img_${index}`;
    const imgEl = document.querySelector(`#memory-photos img[data-memory-index="${index}"]`);
    if (imgEl) {
      if (this.cache.has(key)) {
        return {
          texture: this.cache.get(key),
          dataUrl: imgEl.currentSrc || imgEl.src
        };
      }
      const tex = new THREE.Texture(imgEl);
      tex.colorSpace = THREE.SRGBColorSpace;
      const syncLoaded = () => {
        if (imgEl.naturalWidth > 0) {
          tex.image = imgEl;
          tex.needsUpdate = true;
        }
      };
      if (imgEl.complete && imgEl.naturalWidth > 0) {
        syncLoaded();
      } else {
        imgEl.addEventListener('load', syncLoaded, { once: true });
        imgEl.addEventListener('error', () => {
          // Graceful fallback to procedural painting if an asset path is missing
          const fb = this.getMemoryPainting(theme, title, date);
          tex.image = fb.texture.image;
          tex.needsUpdate = true;
        }, { once: true });
      }
      this.memoryDataUrls.set(key, imgEl.getAttribute('src') || imgEl.src);
      this._remember(key, tex);
      return { texture: tex, dataUrl: imgEl.getAttribute('src') || imgEl.src };
    }
    return this.getMemoryPainting(theme, title, date);
  }

  getPlaidBlanketTexture() {
    if (this.cache.has('plaid')) return this.cache.get('plaid');
    const c = createCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a62639';
    ctx.fillRect(0, 0, 256, 256);
    // Warm cream & forest green tartan stripes
    ctx.fillStyle = 'rgba(255, 240, 222, 0.42)';
    for (let i = 0; i < 256; i += 64) {
      ctx.fillRect(i, 0, 12, 256);
      ctx.fillRect(0, i, 256, 12);
    }
    ctx.fillStyle = 'rgba(26, 86, 62, 0.55)';
    for (let i = 28; i < 256; i += 64) {
      ctx.fillRect(i, 0, 20, 256);
      ctx.fillRect(0, i, 256, 20);
    }
    ctx.fillStyle = 'rgba(244, 206, 132, 0.65)';
    for (let i = 18; i < 256; i += 64) {
      ctx.fillRect(i, 0, 3, 256);
      ctx.fillRect(0, i, 256, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return this._remember('plaid', tex);
  }

  getCelestialFloorTexture() {
    if (this.cache.has('celestial_floor')) return this.cache.get('celestial_floor');
    const c = createCanvas(1024, 1024);
    const ctx = c.getContext('2d');
    const cx = 512, cy = 512;

    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
    bg.addColorStop(0, '#443782');
    bg.addColorStop(0.42, '#282158');
    bg.addColorStop(0.85, '#19143d');
    bg.addColorStop(1, '#120f30');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle concentric star-chart rings
    [130, 240, 360, 465].forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(255, 218, 168, 0.55)' : 'rgba(255, 166, 210, 0.42)';
      ctx.lineWidth = idx === 1 ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    // 12-point zodiac compass rays
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(65, 0);
      ctx.lineTo(465, 0);
      ctx.stroke();
    }
    // Central delicate 8-point compass star
    ctx.fillStyle = 'rgba(255, 226, 178, 0.58)';
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(i % 2 === 0 ? 115 : 74, 0);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Scattered stardust flecks on floor mosaic
    for (let i = 0; i < 240; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 450;
      ctx.fillStyle = `rgba(255, 240, 224, ${0.25 + Math.random() * 0.55})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.4 + Math.random() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this._remember('celestial_floor', tex);
  }

  getBannerTexture(text = 'MERRY CHRISTMAS') {
    const key = `banner_${text}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = createCanvas(1024, 192);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 1024, 192);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 160, 206, 0.95)';
    ctx.shadowBlur = 24;

    const grad = ctx.createLinearGradient(160, 0, 864, 0);
    grad.addColorStop(0, '#ffe4be');
    grad.addColorStop(0.5, '#ffffff');
    grad.addColorStop(1, '#ffb8da');
    ctx.fillStyle = grad;
    ctx.font = '600 74px Georgia, "Times New Roman", serif';
    ctx.fillText(text, 512, 92);

    ctx.shadowBlur = 12;
    ctx.fillStyle = 'rgba(255, 224, 180, 0.9)';
    ctx.font = '500 22px sans-serif';
    ctx.fillText('✦   OUR LOVE UNIVERSE   ✦', 512, 148);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this._remember(key, tex);
  }

  getDateBadgeTexture(dateText) {
    const key = `date_${dateText}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const c = createCanvas(256, 80);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(28, 22, 60, 0.85)';
    ctx.strokeStyle = 'rgba(255, 218, 174, 0.78)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(10, 10, 236, 60, 30);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffe5c4';
    ctx.font = '600 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dateText, 128, 41);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this._remember(key, tex);
  }

  dispose() {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}

