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
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
    }
  });
  return group;
}
