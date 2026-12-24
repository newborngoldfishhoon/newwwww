import * as THREE from 'three';
import { getWoodTexture, getVelvetTexture, getParchmentTexture } from '../utils/proceduralTextures';

export function createGift3DObject(giftId) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e2ba64', roughness: 0.25, metalness: 0.88 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.35, metalness: 0.8 });

  switch (giftId) {
    case 'electronics': {
      // Detailed miniature laptop + PCB motherboard + glowing LED + servo
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.82), darkMetal);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.05), darkMetal);
      screen.position.set(0, 0.38, -0.38);
      screen.rotation.x = -0.22;
      const display = new THREE.Mesh(
        new THREE.PlaneGeometry(1.04, 0.62),
        new THREE.MeshBasicMaterial({ color: '#3ee4b8' })
      );
      display.position.set(0, 0.38, -0.35);
      display.rotation.x = -0.22;

      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.04, 0.54),
        new THREE.MeshStandardMaterial({ color: '#0d5e43', roughness: 0.45, metalness: 0.3 })
      );
      pcb.position.set(0.32, 0.06, 0.22);
      const cpu = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), goldMat);
      cpu.position.set(0.32, 0.09, 0.22);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#ff5263' })
      );
      led.position.set(0.55, 0.11, 0.12);
      group.add(base, screen, display, pcb, cpu, led);
      break;
    }

    case 'chess': {
      // Detailed wooden chessboard with turned 3D Golden King & Ebony Queen
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 0.1, 1.28),
        new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), roughness: 0.42 })
      );
      group.add(frame);
      const lightMat = new THREE.MeshStandardMaterial({ map: getWoodTexture('maple'), roughness: 0.45 });
      const darkMat = new THREE.MeshStandardMaterial({ color: '#2b1b13', roughness: 0.48 });
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), (r + c) % 2 === 0 ? lightMat : darkMat);
          sq.position.set(-0.39 + c * 0.26, 0.06, -0.39 + r * 0.26);
          group.add(sq);
        }
      }
      const kingBody = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.42, 16), goldMat);
      kingBody.position.set(-0.13, 0.28, 0.13);
      const kingCrown = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), goldMat);
      kingCrown.position.set(-0.13, 0.51, 0.13);
      const queenBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 0.36, 16), darkMetal);
      queenBody.position.set(0.16, 0.25, -0.14);
      group.add(kingBody, kingCrown, queenBody);
      break;
    }

    case 'art': {
      // Easel, sketchbook, brushes & palette
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.78, 0.06),
        new THREE.MeshStandardMaterial({ map: getParchmentTexture(), roughness: 0.85 })
      );
      board.position.set(0, 0.36, 0);
      board.rotation.x = -0.28;
      const palette = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.04, 24),
        new THREE.MeshStandardMaterial({ map: getWoodTexture('maple'), roughness: 0.4 })
      );
      palette.position.set(0.32, 0.06, 0.32);
      const paintColors = ['#d93b47', '#eab642', '#337cd1', '#389e6c', '#9248b5'];
      paintColors.forEach((col, i) => {
        const a = (i / paintColors.length) * Math.PI * 1.5;
        const dab = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 10, 10),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 })
        );
        dab.scale.y = 0.5;
        dab.position.set(0.32 + Math.cos(a) * 0.21, 0.09, 0.32 + Math.sin(a) * 0.21);
        group.add(dab);
      });
      const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.85, 8), goldMat);
      brush.rotation.z = 1.1;
      brush.position.set(-0.22, 0.14, 0.35);
      group.add(board, palette, brush);
      break;
    }

    case 'music': {
      // Sculpted honey acoustic guitar + mini piano keys
      const guitarBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.44, 0.16, 22),
        new THREE.MeshStandardMaterial({ map: getWoodTexture('maple'), color: '#c47b3a', roughness: 0.3 })
      );
      guitarBody.rotation.x = Math.PI / 2;
      guitarBody.position.set(0, 0.26, 0);
      const soundHole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.17, 18),
        new THREE.MeshStandardMaterial({ color: '#1b110d', roughness: 0.9 })
      );
      soundHole.rotation.x = Math.PI / 2;
      soundHole.position.set(0, 0.28, 0.01);
      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.85, 0.07),
        new THREE.MeshStandardMaterial({ map: getWoodTexture('walnut'), roughness: 0.4 })
      );
      neck.position.set(0, 0.78, 0);
      group.add(guitarBody, soundHole, neck);
      break;
    }

    case 'finance': {
      // Bullish gold/emerald 3D candlestick bar cluster on dark glass desk
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.85), darkMetal);
      group.add(desk);
      const bars = [
        { x: -0.42, h: 0.34, bull: true },
        { x: -0.21, h: 0.26, bull: false },
        { x: 0.0, h: 0.48, bull: true },
        { x: 0.21, h: 0.56, bull: true },
        { x: 0.42, h: 0.72, bull: true },
      ];
      bars.forEach((b) => {
        const mat = new THREE.MeshStandardMaterial({
          color: b.bull ? '#2bd48f' : '#e45c63',
          emissive: b.bull ? '#116842' : '#581a1f',
          emissiveIntensity: 0.65,
          roughness: 0.3,
        });
        const candle = new THREE.Mesh(new THREE.BoxGeometry(0.12, b.h, 0.12), mat);
        candle.position.set(b.x, b.h / 2 + 0.05, 0);
        group.add(candle);
      });
      break;
    }

    case 'cube': {
      // Detailed 3x3 Rubik's Cube preview
      const cubeColors = ['#d93232', '#e87822', '#269454', '#2364c4', '#f2ede0', '#f0c929'];
      const blackMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.32 });
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const cubie = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.27, 0.27), blackMat);
            cubie.position.set(x * 0.29, 0.4 + y * 0.29, z * 0.29);
            group.add(cubie);
            if (z === 1) {
              const s = new THREE.Mesh(
                new THREE.PlaneGeometry(0.22, 0.22),
                new THREE.MeshStandardMaterial({ color: cubeColors[(x + y + 4) % 6], roughness: 0.2 })
              );
              s.position.set(x * 0.29, 0.4 + y * 0.29, z * 0.29 + 0.138);
              group.add(s);
            }
          }
        }
      }
      break;
    }

    case 'horror': {
      // Vintage brass lantern glowing softly in mist
      const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.12, 12), darkMetal);
      const glassCage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.48, 12),
        new THREE.MeshStandardMaterial({
          color: '#ffcf86',
          emissive: '#ff9d3b',
          emissiveIntensity: 1.2,
          transparent: true,
          opacity: 0.85,
        })
      );
      glassCage.position.y = 0.32;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 12), darkMetal);
      cap.position.y = 0.65;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 18), goldMat);
      handle.position.y = 0.78;
      group.add(lanternBase, glassCage, cap, handle);
      break;
    }

    case 'diary': {
      // Leather-bound diary with gold clasp & fountain pen
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.14, 1.18),
        new THREE.MeshStandardMaterial({ map: getVelvetTexture('#5b1720'), roughness: 0.6 })
      );
      cover.position.y = 0.08;
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.11, 1.1),
        new THREE.MeshStandardMaterial({ map: getParchmentTexture(), roughness: 0.8 })
      );
      pages.position.set(0.02, 0.09, 0);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.18), goldMat);
      clasp.position.set(0.46, 0.09, 0);
      const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.016, 0.95, 12), goldMat);
      pen.rotation.x = Math.PI / 2;
      pen.rotation.z = -0.3;
      pen.position.set(0.55, 0.14, 0.1);
      group.add(cover, pages, clasp, pen);
      break;
    }

    default:
      break;
  }

  return group;
}
