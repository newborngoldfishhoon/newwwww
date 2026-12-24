import * as THREE from 'three';

const textureCache = new Map();

function makeCanvas(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getWoodTexture(tone = 'walnut') {
  const key = `wood-${tone}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const base = tone === 'maple' ? '#d8b98b' : tone === 'mahogany' ? '#4a1d17' : '#5b3722';
  const grain = tone === 'maple' ? '#b8905c' : tone === 'mahogany' ? '#2c0f0c' : '#351d10';
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.strokeStyle = grain;
      ctx.globalAlpha = 0.08 + ((y * 17) % 10) * 0.015;
      ctx.lineWidth = 1 + ((y * 7) % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.025 + y * 0.04) * 3.5);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function getVelvetTexture(color = '#8b1523') {
  const key = `velvet-${color}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const x = (i * 73) % w;
      const y = (i * 139) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
      ctx.fillRect(x, y, 2, 2);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function getSnowTexture() {
  const key = 'snow';
  if (textureCache.has(key)) return textureCache.get(key);
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#eef5fc');
    grad.addColorStop(0.5, '#dbe9f7');
    grad.addColorStop(1, '#e8f1fb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5500; i++) {
      const x = (i * 97) % w;
      const y = (i * 193) % h;
      ctx.fillStyle = i % 7 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(175,200,228,0.16)';
      ctx.fillRect(x, y, i % 7 === 0 ? 2 : 3, i % 7 === 0 ? 2 : 3);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  textureCache.set(key, tex);
  return tex;
}

export function getWrappingPaperTexture(palette = 'crimson') {
  const key = `wrap-${palette}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const palettes = {
    crimson: { bg: '#7f1624', accent: '#d8b46a' },
    emerald: { bg: '#154434', accent: '#e2c179' },
    midnight: { bg: '#152546', accent: '#dfc287' },
    plum: { bg: '#3e1b3b', accent: '#e4be7b' },
    gold: { bg: '#8a6220', accent: '#f7e5b4' },
    pine: { bg: '#1d362d', accent: '#d9ae63' },
    burgundy: { bg: '#5a1628', accent: '#e7c57c' },
    slate: { bg: '#1c2b3c', accent: '#e1be7c' },
  };
  const { bg, accent } = palettes[palette] || palettes.crimson;
  const tex = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.5;
    for (let i = -w; i < w * 2; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = accent;
    for (let y = 16; y < h; y += 32) {
      for (let x = 16; x < w; x += 32) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function getParchmentTexture() {
  const key = 'parchment';
  if (textureCache.has(key)) return textureCache.get(key);
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const x = (i * 113) % w;
      const y = (i * 211) % h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(170,138,92,0.08)' : 'rgba(255,250,240,0.22)';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(116, 136, 168, 0.24)';
    ctx.lineWidth = 1;
    for (let y = 56; y < h - 24; y += 28) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(w - 28, y);
      ctx.stroke();
    }
  });
  textureCache.set(key, tex);
  return tex;
}

export function getSnowflakeSpriteTexture() {
  const key = 'snowflake-sprite';
  if (textureCache.has(key)) return textureCache.get(key);
  const tex = makeCanvas(64, 64, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(235, 245, 255, 0.78)');
    grad.addColorStop(1, 'rgba(210, 230, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  textureCache.set(key, tex);
  return tex;
}
