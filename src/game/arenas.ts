import * as THREE from 'three';
import { type MapId, MAP_MAP } from './types';
import {
  createBomberWingTexture,
  createContactShadowTexture,
  createOceanCausticsTexture,
  createSubmarineDeckTexture,
  createToyCrateTexture,
  createToyWoodGridTexture,
} from './textures';

export interface MovableCrate {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  alive: boolean;
}

export interface BouncyBumper {
  mesh: THREE.Group;
  x: number;
  z: number;
  radius: number;
  pulse: number;
}

export interface ArenaBundle {
  mapId: MapId;
  group: THREE.Group;
  shrinkPlatformGroup: THREE.Group;
  edgeTrimMesh: THREE.Mesh | null;
  edgeTrimMat: THREE.MeshStandardMaterial | null;
  hazardRingMesh: THREE.Mesh;
  iceZone: THREE.Mesh;
  iceRadius: number;
  crates: MovableCrate[];
  bumpers: BouncyBumper[];
  propellers: THREE.Object3D[];
  clouds: THREE.Object3D[];
  oceanMesh: THREE.Mesh | null;
  oceanTex: THREE.CanvasTexture | null;
  missileGroup: THREE.Group | null;
  missileSteamRing: THREE.Mesh | null;
  cockpitDino: THREE.Group | null;
  tiltGroup: THREE.Group;
}

/**
 * Builds the flagship floating circular Toy Ring arena (wood/grid deck, colored rim,
 * slippery icy center, wooden crates, bouncy bumpers, cheerful water void & clouds),
 * plus bonus Broken Arrow bomber wing and Typhoon submarine deck arenas.
 */
export function buildArena(mapId: MapId, maxAnisotropy: number, isSoftwareGl: boolean): ArenaBundle {
  const spec = MAP_MAP[mapId];
  const group = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const shrinkPlatformGroup = new THREE.Group();
  tiltGroup.add(shrinkPlatformGroup);
  group.add(tiltGroup);

  const crates: MovableCrate[] = [];
  const bumpers: BouncyBumper[] = [];
  const propellers: THREE.Object3D[] = [];
  const clouds: THREE.Object3D[] = [];
  let oceanMesh: THREE.Mesh | null = null;
  let oceanTex: THREE.CanvasTexture | null = null;
  let missileGroup: THREE.Group | null = null;
  let missileSteamRing: THREE.Mesh | null = null;
  let cockpitDino: THREE.Group | null = null;
  let edgeTrimMesh: THREE.Mesh | null = null;
  let edgeTrimMat: THREE.MeshStandardMaterial | null = null;
  let iceRadius = 2.6;

  // Red glowing Sudden Death perimeter ring
  const hazardRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.94, 1.01, 64),
    new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  hazardRingMesh.rotation.x = -Math.PI * 0.5;
  hazardRingMesh.position.y = 0.055;
  hazardRingMesh.visible = false;
  tiltGroup.add(hazardRingMesh);

  let iceZone: THREE.Mesh;

  if (mapId === 'toy_ring') {
    // 1. Raised circular wooden floating arena platform
    const woodTex = createToyWoodGridTexture(maxAnisotropy);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xf6e0c2,
      map: woodTex,
      roughness: 0.64,
      metalness: 0.02,
    });
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius, spec.radius * 0.94, 1.5, 48),
      deckMat,
    );
    deck.position.y = -0.75;
    deck.receiveShadow = true;
    deck.castShadow = true;
    shrinkPlatformGroup.add(deck);

    // Tapered floating toy underside
    const under = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius * 0.88, spec.radius * 0.45, 1.8, 28),
      new THREE.MeshStandardMaterial({ color: 0x307db0, roughness: 0.65 }),
    );
    under.position.y = -2.35;
    shrinkPlatformGroup.add(under);

    // Bright colored bumper rim trim (turns glowing red during Sudden Death!)
    edgeTrimMat = new THREE.MeshStandardMaterial({
      color: 0xff5f3b,
      roughness: 0.34,
      metalness: 0.08,
    });
    edgeTrimMesh = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, 0.34, 14, 56), edgeTrimMat);
    edgeTrimMesh.rotation.x = Math.PI * 0.5;
    edgeTrimMesh.position.y = -0.04;
    edgeTrimMesh.castShadow = true;
    shrinkPlatformGroup.add(edgeTrimMesh);

    // Slippery icy center patch scaled to the larger 16m arena
    iceRadius = 4.4;
    iceZone = new THREE.Mesh(
      new THREE.CircleGeometry(iceRadius, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xbaf2ff,
        roughness: 0.08,
        metalness: 0.04,
        transparent: true,
        opacity: 0.82,
        clearcoat: 1.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    iceZone.rotation.x = -Math.PI * 0.5;
    iceZone.position.y = 0.015;
    iceZone.receiveShadow = true;
    tiltGroup.add(iceZone);

    // Ice rim sparkle border
    const iceRim = new THREE.Mesh(
      new THREE.RingGeometry(iceRadius - 0.16, iceRadius + 0.08, 40),
      new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.9 }),
    );
    iceRim.rotation.x = -Math.PI * 0.5;
    iceRim.position.y = 0.022;
    tiltGroup.add(iceRim);

    // Movable / destructible wooden toy crates with crisp cross-brace texture
    const crateTex = createToyCrateTexture(maxAnisotropy);
    const propShadowTex = createContactShadowTexture();
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: crateTex,
      roughness: 0.72,
    });
    const crateCoords: Array<[number, number]> = [
      [-8.8, -5.4],
      [8.8, 5.4],
      [5.8, -9.4],
      [-5.8, -9.4],
      [5.8, 9.4],
      [-5.8, 9.4],
    ];
    for (const [cx, cz] of crateCoords) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.12), crateMat);
      m.position.set(cx, 0.56, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      const crateShadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 18),
        new THREE.MeshBasicMaterial({
          map: propShadowTex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        }),
      );
      crateShadow.rotation.x = -Math.PI * 0.5;
      crateShadow.position.y = -0.535;
      m.add(crateShadow);
      tiltGroup.add(m);
      crates.push({ mesh: m, x: cx, y: 0.56, z: cz, vx: 0, vz: 0, hp: 3, alive: true });
    }

    // Springy colorful bouncy bumpers cleanly separated from crates inside the 16m arena
    const bumperCoords: Array<[number, number, number, number]> = [
      [9.4, -4.8, 0xffc824, 0xff6f2b],
      [-9.4, 4.8, 0x26d0b4, 0x188f84],
      [0.0, 10.6, 0xff5295, 0xc72c69],
      [0.0, -10.6, 0x7b9cff, 0x455ed1],
    ];
    for (const [bx, bz, col, ringCol] of bumperCoords) {
      const bg = new THREE.Group();
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.18, 20),
        new THREE.MeshBasicMaterial({
          map: propShadowTex,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI * 0.5;
      shadow.position.y = 0.02;
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.92, 0.34, 20),
        new THREE.MeshStandardMaterial({ color: 0x3b4454, roughness: 0.5 }),
      );
      base.position.y = 0.17;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.78, 0.58, 20),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.08 }),
      );
      cap.position.y = 0.56;
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.75, 0.08, 8, 22),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 }),
      );
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = 0.83;
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.72, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: ringCol, roughness: 0.24, metalness: 0.05 }),
      );
      top.position.y = 0.83;
      const button = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.09, 14),
        new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.2 }),
      );
      button.position.y = 1.5;
      bg.add(shadow, base, cap, collar, top, button);
      bg.position.set(bx, 0, bz);
      bg.traverse((c) => {
        if ((c as THREE.Mesh).isMesh && c !== shadow) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      tiltGroup.add(bg);
      bumpers.push({ mesh: bg, x: bx, z: bz, radius: 0.9, pulse: 0 });
    }

    // Cheerful bright hazard water plane below the arena!
    oceanTex = createOceanCausticsTexture(maxAnisotropy);
    oceanTex.repeat.set(10, 10);
    oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 280),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: oceanTex,
        roughness: 0.24,
        metalness: 0.15,
      }),
    );
    oceanMesh.rotation.x = -Math.PI * 0.5;
    oceanMesh.position.y = -4.6;
    group.add(oceanMesh);

    // Fluffy floating sky clouds around horizon
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
    let seed = 77;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 20; i++) {
      const puff = new THREE.Group();
      const ang = (i / 20) * Math.PI * 2;
      const dist = 34 + rand() * 18;
      for (let j = 0; j < 3; j++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(2.8 + rand() * 2.0, 12, 10), cloudMat);
        s.scale.set(1.4, 0.58, 1.0);
        s.position.set((j - 1) * 2.4, rand() * 0.6, (rand() - 0.5) * 1.4);
        puff.add(s);
      }
      puff.position.set(Math.cos(ang) * dist, 2.0 + rand() * 5, Math.sin(ang) * dist - 6);
      clouds.push(puff);
      group.add(puff);
    }
  } else if (mapId === 'broken_arrow') {
    const wingTex = createBomberWingTexture(maxAnisotropy);
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wingTex,
      roughness: 0.34,
      metalness: 0.68,
    });
    const fuselageMat = new THREE.MeshStandardMaterial({
      color: 0xadb8c9,
      roughness: 0.3,
      metalness: 0.72,
    });
    const yellowTrim = new THREE.MeshStandardMaterial({
      color: 0xf4bd2f,
      roughness: 0.36,
      metalness: 0.18,
    });
    const darkSteel = new THREE.MeshStandardMaterial({
      color: 0x454e5d,
      roughness: 0.45,
      metalness: 0.65,
    });

    const wingDeck = new THREE.Mesh(
      new THREE.BoxGeometry(spec.halfWidth * 2, 1.2, spec.halfDepth * 2),
      wingMat,
    );
    wingDeck.position.set(0, -0.6, 0);
    wingDeck.receiveShadow = true;
    tiltGroup.add(wingDeck);

    const yellowFlap = new THREE.Mesh(
      new THREE.BoxGeometry(spec.halfWidth * 2.02, 0.68, 1.05),
      yellowTrim,
    );
    yellowFlap.position.set(0, -0.24, spec.halfDepth + 0.15);
    yellowFlap.rotation.x = 0.22;
    tiltGroup.add(yellowFlap);

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 8.8, 24), fuselageMat);
    fuselage.rotation.z = Math.PI * 0.5;
    fuselage.position.set(-spec.halfWidth - 4.2, -1.05, -0.3);
    tiltGroup.add(fuselage);

    cockpitDino = new THREE.Group();
    cockpitDino.position.set(-spec.halfWidth - 0.8, 0.82, -0.3);
    const dinoHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0x8ad158, roughness: 0.65 }),
    );
    cockpitDino.add(dinoHead);
    tiltGroup.add(cockpitDino);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.7, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshPhysicalMaterial({
        color: 0xdcf1ff,
        roughness: 0.08,
        transparent: true,
        opacity: isSoftwareGl ? 0.34 : 0.28,
        depthWrite: false,
      }),
    );
    dome.position.set(-spec.halfWidth - 0.8, 0.25, -0.3);
    dome.renderOrder = 3;
    tiltGroup.add(dome);

    for (const px of [-2.4, 5.2]) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 4.6, 20), fuselageMat);
      nacelle.rotation.x = Math.PI * 0.5;
      nacelle.position.set(px, 0.55, -spec.halfDepth - 1.2);
      tiltGroup.add(nacelle);
      const intake = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.28, 10, 20), yellowTrim);
      intake.scale.set(1.25, 0.65, 1);
      intake.position.set(px, 0.32, -spec.halfDepth + 1.18);
      tiltGroup.add(intake);
      const propHub = new THREE.Group();
      propHub.position.set(px, 0.6, -spec.halfDepth - 3.6);
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * Math.PI * 2;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.55, 0.08), darkSteel);
        blade.position.set(Math.cos(ang) * 1.35, Math.sin(ang) * 1.35, 0);
        blade.rotation.z = ang + Math.PI * 0.5;
        propHub.add(blade);
      }
      propellers.push(propHub);
      tiltGroup.add(propHub);
    }

    iceZone = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xc2eeff,
        roughness: 0.14,
        transparent: true,
        opacity: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    iceZone.rotation.x = -Math.PI * 0.5;
    iceZone.position.y = 0.018;
    tiltGroup.add(iceZone);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96 });
    for (let i = 0; i < 20; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(3.8, 12, 10), cloudMat);
      puff.scale.set(1.5, 0.48, 1.1);
      puff.position.set((i - 10) * 6, -8.2 - (i % 3) * 1.5, ((i * 7) % 30) - 15);
      clouds.push(puff);
      group.add(puff);
    }
  } else {
    const deckTex = createSubmarineDeckTexture(maxAnisotropy);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(spec.halfWidth * 2, 1.6, spec.halfDepth * 2),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: deckTex,
        roughness: 0.52,
        metalness: 0.48,
      }),
    );
    deck.position.set(0, -0.8, 0);
    deck.receiveShadow = true;
    tiltGroup.add(deck);

    const hullMat = new THREE.MeshStandardMaterial({ color: 0x3b4458, roughness: 0.56, metalness: 0.52 });
    const bow = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.halfDepth - 0.04, spec.halfDepth - 0.04, 1.56, 24),
      hullMat,
    );
    bow.position.set(-spec.halfWidth, -0.86, 0);
    const stern = bow.clone();
    stern.position.x = spec.halfWidth;
    tiltGroup.add(bow, stern);

    const yellowPipeMat = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.34 });
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(spec.halfWidth * 1.9, 0.08, 0.14), yellowPipeMat);
    railFront.position.set(0, 0.04, spec.halfDepth - 0.55);
    const railBack = railFront.clone();
    railBack.position.z = -spec.halfDepth + 0.55;
    tiltGroup.add(railFront, railBack);

    const hatchGreenMat = new THREE.MeshStandardMaterial({ color: 0x3f8f82, roughness: 0.48 });
    const hatchRim = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.25, 24), hatchGreenMat);
    hatchRim.position.set(-0.6, 0.05, -0.6);
    tiltGroup.add(hatchRim);

    const hatchHole = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 22),
      new THREE.MeshBasicMaterial({ color: 0x16222c }),
    );
    hatchHole.rotation.x = -Math.PI * 0.5;
    hatchHole.position.set(-0.6, 0.19, -0.6);
    tiltGroup.add(hatchHole);

    missileGroup = new THREE.Group();
    missileGroup.position.set(-0.6, -4.6, -0.6);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 4.8, 20), hullMat);
    tube.position.y = 2.4;
    missileGroup.add(tube);
    tiltGroup.add(missileGroup);

    missileSteamRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.55, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xeafaff, transparent: true, opacity: 0.72 }),
    );
    missileSteamRing.rotation.x = Math.PI * 0.5;
    missileSteamRing.position.set(-0.6, 0.35, -0.6);
    missileSteamRing.visible = false;
    tiltGroup.add(missileSteamRing);

    iceZone = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 3.15, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0xaef4ff,
        roughness: 0.12,
        transparent: true,
        opacity: 0.28,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    iceZone.rotation.x = -Math.PI * 0.5;
    iceZone.position.set(-0.6, 0.018, -0.6);
    tiltGroup.add(iceZone);

    oceanTex = createOceanCausticsTexture(maxAnisotropy);
    oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: oceanTex, roughness: 0.24, metalness: 0.18 }),
    );
    oceanMesh.rotation.x = -Math.PI * 0.5;
    oceanMesh.position.y = -1.65;
    group.add(oceanMesh);
  }

  return {
    mapId,
    group,
    shrinkPlatformGroup,
    edgeTrimMesh,
    edgeTrimMat,
    hazardRingMesh,
    iceZone,
    iceRadius,
    crates,
    bumpers,
    propellers,
    clouds,
    oceanMesh,
    oceanTex,
    missileGroup,
    missileSteamRing,
    cockpitDino,
    tiltGroup,
  };
}
