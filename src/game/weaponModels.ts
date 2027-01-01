import * as THREE from 'three';
import type { WeaponId } from './types';
import {
  createHammer1000TTexture,
  createLollipopSwirlTexture,
  createPanPawTexture,
} from './textures';

export interface WeaponTexturePack {
  hammer1000T: THREE.CanvasTexture;
  panPaw: THREE.CanvasTexture;
  lollipopSwirl: THREE.CanvasTexture;
}

export function createWeaponTexturePack(): WeaponTexturePack {
  return {
    hammer1000T: createHammer1000TTexture(),
    panPaw: createPanPawTexture(),
    lollipopSwirl: createLollipopSwirlTexture(),
  };
}

/** Colorful toy parachute attached to falling weapon drops. */
export function buildParachuteMesh(): THREE.Group {
  const g = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xff6b57,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const segCount = 6;
  for (let i = 0; i < segCount; i++) {
    const start = (i / segCount) * Math.PI * 2;
    const len = Math.PI * 2 / segCount;
    const gore = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 6, 8, start, len, 0, Math.PI * 0.48),
      i % 2 === 0 ? canopyMat : stripeMat,
    );
    gore.position.y = 1.65;
    g.add(gore);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.08, 8, 20), stripeMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 1.69;
  g.add(ring);

  const cordMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 4), cordMat);
    cord.position.set(Math.cos(a) * 0.42, 1.0, Math.sin(a) * 0.42);
    cord.rotation.z = Math.cos(a) * 0.42;
    cord.rotation.x = -Math.sin(a) * 0.42;
    g.add(cord);
  }
  return g;
}

/** Builds composite 3D weapon models (Frying Pan, Bomb, 1000T Hammer, Lollipop). */
export function buildWeaponMesh(id: WeaponId, textures: WeaponTexturePack): THREE.Group {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3f4756, roughness: 0.36, metalness: 0.78 });

  switch (id) {
    case 'pan': {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.62, 10), darkMetal);
      handle.position.y = 0.25;
      group.add(handle);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.13, 20), darkMetal);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0, 0.84, 0);
      group.add(rim);

      const pawFace = new THREE.Mesh(
        new THREE.CircleGeometry(0.34, 20),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: textures.panPaw,
          roughness: 0.42,
          metalness: 0.72,
        }),
      );
      pawFace.position.set(0, 0.84, 0.07);
      group.add(pawFace);

      const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), darkMetal);
      knobL.position.set(-0.4, 0.84, 0);
      const knobR = knobL.clone();
      knobR.position.x = 0.4;
      group.add(knobL, knobR);
      break;
    }

    case 'bomb': {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x262a34,
        roughness: 0.32,
        metalness: 0.62,
      });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), bodyMat);
      body.name = 'bomb_body';
      body.position.y = 0.36;
      group.add(body);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.15, 0.13, 12),
        new THREE.MeshStandardMaterial({ color: 0xd9a83e, roughness: 0.3, metalness: 0.8 }),
      );
      collar.position.y = 0.7;
      group.add(collar);

      const fuse = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8),
        new THREE.MeshStandardMaterial({ color: 0xd7c19e, roughness: 0.9 }),
      );
      fuse.position.set(0.05, 0.84, 0);
      fuse.rotation.z = -0.35;
      group.add(fuse);

      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffd34d,
          emissive: 0xff3b1f,
          emissiveIntensity: 2.2,
        }),
      );
      spark.name = 'bomb_spark';
      spark.position.set(0.1, 0.94, 0);
      group.add(spark);
      break;
    }

    case 'hammer': {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.075, 0.92, 12),
        new THREE.MeshStandardMaterial({ color: 0x454a5c, roughness: 0.55, metalness: 0.4 }),
      );
      handle.position.y = 0.42;
      group.add(handle);

      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.82, 18),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: textures.hammer1000T,
          roughness: 0.42,
          metalness: 0.55,
        }),
      );
      head.rotation.z = Math.PI * 0.5;
      head.position.y = 0.98;
      group.add(head);
      break;
    }

    case 'lollipop': {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.06, 0.95, 10),
        new THREE.MeshStandardMaterial({ color: 0xb82e45, roughness: 0.35 }),
      );
      stick.position.y = 0.42;
      group.add(stick);

      const candy = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 18, 16),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.lollipopSwirl,
          roughness: 0.14,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        }),
      );
      candy.position.y = 1.02;
      group.add(candy);
      break;
    }

    case 'shovel': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xd49c68, roughness: 0.62 });
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0x627084,
        roughness: 0.32,
        metalness: 0.72,
      });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.48, metalness: 0.35 });

      // D-handle grip at base
      const handleL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), gripMat);
      handleL.position.set(-0.08, 0.06, 0);
      handleL.rotation.z = -0.35;
      const handleR = handleL.clone();
      handleR.position.x = 0.08;
      handleR.rotation.z = 0.35;
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.22, 8), gripMat);
      topBar.rotation.z = Math.PI * 0.5;
      topBar.position.y = -0.02;
      group.add(handleL, handleR, topBar);

      // Collar + wooden shaft
      const lowerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.14, 10), gripMat);
      lowerCollar.position.y = 0.18;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.76, 10), woodMat);
      shaft.position.y = 0.58;
      const upperCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.056, 0.18, 10), bladeMat);
      upperCollar.position.y = 0.96;
      group.add(lowerCollar, shaft, upperCollar);

      // Rounded scooped steel spade blade
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.24, 0);
      bladeShape.lineTo(0.24, 0);
      bladeShape.quadraticCurveTo(0.28, 0.26, 0.2, 0.42);
      bladeShape.quadraticCurveTo(0, 0.58, -0.2, 0.42);
      bladeShape.quadraticCurveTo(-0.28, 0.26, -0.24, 0);
      const blade = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bladeShape, {
          depth: 0.045,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.015,
          bevelSegments: 2,
        }),
        bladeMat,
      );
      blade.position.set(0, 1.0, -0.02);
      group.add(blade);
      // Spine ridge down the center
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 0.28, 8), bladeMat);
      ridge.position.set(0, 1.12, 0.045);
      group.add(ridge);
      break;
    }

    case 'racket': {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.34, metalness: 0.58 });
      const limeMat = new THREE.MeshStandardMaterial({ color: 0x6cd44a, roughness: 0.38 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b424e, roughness: 0.72 });
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xf0f4f8 });

      // Butt cap & taped handle
      const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.06, 10), limeMat);
      butt.position.y = 0.02;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.42, 10), gripMat);
      grip.position.y = 0.24;
      const topWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.055, 10), limeMat);
      topWrap.position.y = 0.45;
      group.add(butt, grip, topWrap);

      // Triangular throat yoke
      for (const side of [-1, 1]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.32, 8), frameMat);
        strut.position.set(side * 0.085, 0.6, 0);
        strut.rotation.z = side * -0.45;
        group.add(strut);
      }

      // Oval silver head frame + lime green bumper arcs
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 10, 26), frameMat);
      rim.scale.set(0.84, 1.15, 0.72);
      rim.position.y = 1.08;
      group.add(rim);

      for (const side of [-1, 1]) {
        const accent = new THREE.Mesh(
          new THREE.TorusGeometry(0.325, 0.046, 8, 14, Math.PI * 0.48),
          limeMat,
        );
        accent.scale.set(0.84, 1.15, 0.75);
        accent.position.y = 1.08;
        accent.rotation.z = side < 0 ? Math.PI * 0.76 : -Math.PI * 0.24;
        group.add(accent);
      }

      // Criss-cross string grid
      for (let i = -2; i <= 2; i++) {
        const vStr = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.62 - Math.abs(i) * 0.07, 4),
          stringMat,
        );
        vStr.position.set(i * 0.085, 1.08, 0);
        group.add(vStr);

        const hStr = new THREE.Mesh(
          new THREE.CylinderGeometry(0.008, 0.008, 0.48 - Math.abs(i) * 0.06, 4),
          stringMat,
        );
        hStr.rotation.z = Math.PI * 0.5;
        hStr.position.set(0, 1.08 + i * 0.11, 0);
        group.add(hStr);
      }
      break;
    }

    case 'plunger': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xdba574, roughness: 0.6 });
      const rubberMat = new THREE.MeshPhysicalMaterial({
        color: 0xdc5268,
        roughness: 0.28,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
      });

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.94, 10), woodMat);
      handle.position.y = 0.48;
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), woodMat);
      tipCap.position.y = 0.01;
      group.add(handle, tipCap);

      // Authentic curved rubber suction cup via LatheGeometry
      const profile = [
        new THREE.Vector2(0.04, 0.0),
        new THREE.Vector2(0.11, 0.02),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.27, 0.28),
        new THREE.Vector2(0.32, 0.36),
        new THREE.Vector2(0.29, 0.4),
        new THREE.Vector2(0.24, 0.36),
        new THREE.Vector2(0.14, 0.18),
        new THREE.Vector2(0.04, 0.14),
      ];
      const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 22), rubberMat);
      cup.position.y = 0.9;
      group.add(cup);
      break;
    }

    case 'taser': {
      const yellowMat = new THREE.MeshPhysicalMaterial({
        color: 0xf7d22d,
        roughness: 0.28,
        clearcoat: 0.55,
      });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.7 });
      const prongMat = new THREE.MeshStandardMaterial({ color: 0xd5dde8, roughness: 0.2, metalness: 0.9 });

      // Handle grip + rubber side inlays
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.46, 0.26), yellowMat);
      grip.position.set(0, 0.24, -0.05);
      grip.rotation.x = 0.22;
      const gripPad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.16), gripMat);
      gripPad.position.set(0, 0.22, -0.09);
      gripPad.rotation.x = 0.22;
      group.add(grip, gripPad);

      // Upper chunky body
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.58), yellowMat);
      body.position.set(0, 0.54, 0.1);
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.26, 12), gripMat);
      topCap.rotation.z = Math.PI * 0.5;
      topCap.position.set(0, 0.62, 0.32);
      group.add(body, topCap);

      // Trigger guard bump
      const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.14), gripMat);
      trigger.position.set(0, 0.36, 0.14);
      group.add(trigger);

      // Twin silver stun electrode prongs
      for (const side of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.16, 8), prongMat);
        prong.rotation.x = Math.PI * 0.5;
        prong.position.set(side * 0.06, 0.58, 0.48);
        group.add(prong);
      }
      // Subtle electric spark dot
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x7ef6ff }),
      );
      spark.position.set(0, 0.58, 0.56);
      group.add(spark);
      break;
    }

    case 'nunchucks': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc28a5c, roughness: 0.52 });
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.26, metalness: 0.85 });

      const buildBaton = () => {
        const b = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.58, 12), woodMat);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.06, 12), metalMat);
        cap.position.y = 0.3;
        const end = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), woodMat);
        end.position.y = -0.29;
        b.add(shaft, cap, end);
        return b;
      };

      const b1 = buildBaton();
      b1.position.set(0, 0.32, 0);
      group.add(b1);

      // Short 3-link silver metal chain
      for (let i = 0; i < 3; i++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 6, 12), metalMat);
        link.position.set(i * 0.045, 0.72 + i * 0.05, 0);
        link.rotation.y = i % 2 === 0 ? 0 : Math.PI * 0.5;
        link.rotation.z = -0.3;
        group.add(link);
      }

      const b2 = buildBaton();
      b2.position.set(0.28, 1.02, 0);
      b2.rotation.z = -0.68;
      group.add(b2);
      break;
    }

    case 'boomerang': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xdba058, roughness: 0.48 });
      const tapeMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd6, roughness: 0.78 });

      const boomShape = new THREE.Shape();
      boomShape.moveTo(-0.46, 0.08);
      boomShape.quadraticCurveTo(-0.1, 0.16, 0.0, 0.42);
      boomShape.quadraticCurveTo(0.1, 0.16, 0.46, 0.08);
      boomShape.quadraticCurveTo(0.56, -0.02, 0.42, -0.1);
      boomShape.quadraticCurveTo(0.08, 0.0, 0.0, 0.14);
      boomShape.quadraticCurveTo(-0.08, 0.0, -0.42, -0.1);
      boomShape.quadraticCurveTo(-0.56, -0.02, -0.46, 0.08);

      const wing = new THREE.Mesh(
        new THREE.ExtrudeGeometry(boomShape, {
          depth: 0.065,
          bevelEnabled: true,
          bevelThickness: 0.025,
          bevelSize: 0.02,
          bevelSegments: 2,
        }),
        woodMat,
      );
      wing.position.set(0, 0.58, -0.032);
      group.add(wing);

      // White grip tape wraps on both wings
      for (const side of [-1, 1]) {
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.21, 0.12), tapeMat);
        tape.position.set(side * 0.3, 0.61, 0);
        tape.rotation.z = side * -0.35;
        group.add(tape);
      }
      break;
    }

    case 'bat': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xd9a26d, roughness: 0.46 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x4c3024, roughness: 0.82 });

      const profile = [
        new THREE.Vector2(0.072, 0.0),
        new THREE.Vector2(0.078, 0.04),
        new THREE.Vector2(0.044, 0.07),
        new THREE.Vector2(0.048, 0.38),
        new THREE.Vector2(0.088, 0.78),
        new THREE.Vector2(0.115, 1.12),
        new THREE.Vector2(0.105, 1.24),
        new THREE.Vector2(0.02, 1.28),
      ];
      const bat = new THREE.Mesh(new THREE.LatheGeometry(profile, 18), woodMat);
      group.add(bat);

      // Dark brown wrapped grip overlay
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.32, 12), gripMat);
      grip.position.y = 0.22;
      group.add(grip);
      break;
    }

    case 'crossbow': {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb97c46, roughness: 0.56 });
      const gripMat = new THREE.MeshStandardMaterial({ color: 0x5d351e, roughness: 0.72 });
      const limeMat = new THREE.MeshStandardMaterial({ color: 0x76c947, roughness: 0.4 });
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xf4f6f0 });
      const corkMat = new THREE.MeshStandardMaterial({ color: 0xe6d2ad, roughness: 0.65 });

      // Tiller / stock running forward (+Z)
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.92), woodMat);
      stock.position.set(0, 0.48, 0.15);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.16), gripMat);
      handle.position.set(0, 0.28, -0.18);
      handle.rotation.x = 0.32;
      group.add(stock, handle);

      // Lime green center bracket
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.2), limeMat);
      bracket.position.set(0, 0.5, 0.48);
      group.add(bracket);

      // Curved wooden bow limbs + lime green limb tips + taut string
      for (const side of [-1, 1]) {
        const limb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.12), woodMat);
        limb.position.set(side * 0.29, 0.5, 0.44);
        limb.rotation.y = side * -0.32;
        group.add(limb);

        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.14), limeMat);
        tip.position.set(side * 0.54, 0.5, 0.35);
        tip.rotation.y = side * -0.32;
        group.add(tip);

        // Bowstring from tip back to center latch
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.62, 5), stringMat);
        str.rotation.z = Math.PI * 0.5;
        str.rotation.y = side * 0.46;
        str.position.set(side * 0.27, 0.54, 0.19);
        group.add(str);
      }

      // Loaded cork-tipped wooden bolt resting on top!
      const boltShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), woodMat);
      boltShaft.rotation.x = Math.PI * 0.5;
      boltShaft.position.set(0, 0.58, 0.34);
      const cork = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), corkMat);
      cork.position.set(0, 0.58, 0.68);
      const corkBand = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 10), new THREE.MeshStandardMaterial({ color: 0xe04f3d, roughness: 0.45 }));
      corkBand.rotation.x = Math.PI * 0.5;
      corkBand.position.set(0, 0.58, 0.61);
      group.add(boltShaft, cork, corkBand);
      break;
    }
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
    }
  });
  return group;
}
