import * as THREE from 'three';
import { type MapId, MAP_MAP } from './types';
import {
  createBomberWingTexture,
  createContactShadowTexture,
  createMeadowGrassTexture,
  createMossyStoneTileTexture,
  createOceanCausticsTexture,
  createRunePillarTexture,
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
  } else if (mapId === 'typhoon') {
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
  } else {
    // mapId === 'ruins': Sunlit Ancient Mossy Ruins Courtyard inspired by reference image
    iceRadius = 0; // Solid stone footing — no invisible ice slip!
    iceZone = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.1),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    iceZone.visible = false;
    tiltGroup.add(iceZone);

    const tileTex = createMossyStoneTileTexture(maxAnisotropy);
    const pillarTex = createRunePillarTexture(maxAnisotropy);
    const grassTex = createMeadowGrassTexture(maxAnisotropy);
    const crateTex = createToyCrateTexture(maxAnisotropy);
    const propShadowTex = createContactShadowTexture();

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa4ab9b, roughness: 0.82 });
    const stoneDarkMat = new THREE.MeshStandardMaterial({ color: 0x767d6e, roughness: 0.88 });
    const runeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: pillarTex, roughness: 0.8 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5d351b, roughness: 0.78 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9c6d2c, roughness: 0.34, metalness: 0.74 });
    const bronzeDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a14, roughness: 0.65, metalness: 0.35 });
    const ivyMat = new THREE.MeshStandardMaterial({ color: 0x417a21, roughness: 0.76 });
    const ivyLightMat = new THREE.MeshStandardMaterial({ color: 0x67a82f, roughness: 0.7 });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0x1f5c6e,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x2e5b23, roughness: 0.84 });
    const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x41762c, roughness: 0.8 });

    // Raised sunlit mossy limestone fighting platform
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tileTex,
      roughness: 0.72,
    });
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(spec.halfWidth * 2, 1.5, spec.halfDepth * 2),
      [stoneMat, stoneMat, deckMat, stoneDarkMat, stoneMat, stoneMat],
    );
    deck.position.y = -0.75;
    deck.receiveShadow = true;
    deck.castShadow = true;
    shrinkPlatformGroup.add(deck);

    // Subtle stone perimeter curb trim (turns glowing red during Sudden Death!)
    edgeTrimMat = new THREE.MeshStandardMaterial({ color: 0xb8c2aa, roughness: 0.72 });
    edgeTrimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(spec.halfWidth * 2 + 0.36, 0.28, spec.halfDepth * 2 + 0.36),
      edgeTrimMat,
    );
    edgeTrimMesh.position.y = -0.18;
    shrinkPlatformGroup.add(edgeTrimMesh);

    // Decorative low stone ledges along left/right back edges + crumbling ramp on front-left
    const backTrimL = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.56, 0.75), stoneMat);
    backTrimL.position.set(-spec.halfWidth + 2.9, 0.28, -spec.halfDepth + 0.38);
    const backTrimR = backTrimL.clone();
    backTrimR.position.x = spec.halfWidth - 2.9;
    tiltGroup.add(backTrimL, backTrimR);

    const sideLowWallL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 8.2), stoneMat);
    sideLowWallL.position.set(-spec.halfWidth + 0.38, 0.26, -spec.halfDepth + 4.5);
    const sideLowWallR = sideLowWallL.clone();
    sideLowWallR.position.x = spec.halfWidth - 0.38;
    tiltGroup.add(sideLowWallL, sideLowWallR);

    // Fallen crumbling plank ramp & scattered rubble on left edge
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.88), stoneMat);
    ramp.position.set(-spec.halfWidth - 0.9, -0.58, 3.6);
    ramp.rotation.z = 0.42;
    ramp.rotation.y = 0.14;
    tiltGroup.add(ramp);
    for (const [rx, ry, rz, rs] of [
      [-spec.halfWidth - 1.1, -1.05, 5.1, 0.65],
      [-spec.halfWidth - 0.7, -1.02, 2.2, 0.52],
      [-spec.halfWidth - 1.5, -1.08, 4.1, 0.44],
    ]) {
      const rock = new THREE.Mesh(new THREE.BoxGeometry(rs, rs * 0.75, rs * 0.9), stoneDarkMat);
      rock.position.set(rx, ry, rz);
      rock.rotation.set(0.2, rx * 0.6, 0.15);
      tiltGroup.add(rock);
    }

    // Center Back Wall: Tall Carved Rune Pillars & Recessed Ancient Gate Rubble
    const backZ = -spec.halfDepth - 0.65;
    for (const sx of [-3.3, 3.3]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.2, 2.0), runeMat);
      pillar.position.set(sx, 2.2, backZ);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      tiltGroup.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.55, 2.35), stoneMat);
      cap.position.set(sx, 5.45, backZ);
      const topStep = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.5), stoneMat);
      topStep.position.set(sx, 6.02, backZ);
      tiltGroup.add(cap, topStep);
    }
    const centerWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.4, 1.5), stoneDarkMat);
    centerWall.position.set(0, 1.35, backZ - 0.4);
    tiltGroup.add(centerWall);
    // Stone entry steps + rubble blocks
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.34, 1.2 - s * 0.2), stoneMat);
      step.position.set(0, 0.17 + s * 0.3, backZ + 1.0 - s * 0.35);
      tiltGroup.add(step);
    }
    for (const [rx, ry, rz] of [
      [-1.1, 1.45, backZ + 0.5],
      [0.6, 1.6, backZ + 0.65],
      [1.35, 1.35, backZ + 0.55],
      [-0.3, 1.9, backZ + 0.4],
    ]) {
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.78), stoneMat);
      chunk.position.set(rx, ry, rz);
      chunk.rotation.set(0.35, rx * 0.8, 0.25);
      tiltGroup.add(chunk);
    }

    // Twin Bronze Bull-Head Relief Gates with ivy vines flanking the rune pillars!
    const buildBullGate = (gx: number) => {
      const gate = new THREE.Group();
      gate.position.set(gx, 0, backZ);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 0.9), woodMat);
      frame.position.y = 1.6;
      gate.add(frame);

      const innerPlank = new THREE.Mesh(
        new THREE.BoxGeometry(4.9, 3.2, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x52311b, roughness: 0.82 }),
      );
      innerPlank.position.set(0, 1.6, 0.32);
      gate.add(innerPlank);

      // Horizontal wood bars
      for (const by of [0.85, 1.65, 2.45]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.16, 0.18), woodMat);
        bar.position.set(0, by, 0.6);
        gate.add(bar);
      }

      // Sculpted bronze bull head relief
      const bullHead = new THREE.Mesh(new THREE.SphereGeometry(1.12, 16, 14), bronzeMat);
      bullHead.scale.set(0.95, 1.05, 0.72);
      bullHead.position.set(0, 1.65, 0.78);
      gate.add(bullHead);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.65), bronzeMat);
      snout.position.set(0, 1.18, 1.2);
      gate.add(snout);

      // Brow ridge & fierce recessed bronze eyes + sweeping curved horns
      const brow = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 0.38), bronzeMat);
      brow.position.set(0, 2.08, 1.32);
      gate.add(brow);
      for (const side of [-1, 1]) {
        const socket = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), bronzeDarkMat);
        socket.position.set(side * 0.44, 1.84, 1.32);
        gate.add(socket);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bronzeMat);
        eye.position.set(side * 0.44, 1.84, 1.49);
        gate.add(eye);

        const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.3, 10), bronzeMat);
        hornBase.position.set(side * 1.18, 2.38, 1.02);
        hornBase.rotation.z = -side * 1.02;
        hornBase.rotation.x = 0.25;
        gate.add(hornBase);

        const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.88, 10), bronzeMat);
        hornTip.position.set(side * 1.62, 2.95, 1.16);
        hornTip.rotation.z = -side * 0.28;
        gate.add(hornTip);
      }

      // Big hanging bronze nose ring
      const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.1, 10, 20), bronzeMat);
      noseRing.position.set(0, 0.66, 1.48);
      gate.add(noseRing);

      // Lush green climbing ivy clusters draped around sides & over top corners
      for (let i = 0; i < 20; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const leaf = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.34 + (i % 3) * 0.12, 0),
          i % 3 === 0 ? ivyLightMat : ivyMat,
        );
        const topSpread = i >= 16 ? (i - 16) * 0.52 : 0;
        leaf.position.set(
          i >= 16 ? side * (1.25 - topSpread * 0.35) : side * (1.68 + (i % 4) * 0.28),
          i >= 16 ? 3.15 + (i % 2) * 0.25 : 0.35 + (i % 5) * 0.72,
          0.6 + (i % 2) * 0.24,
        );
        gate.add(leaf);
      }

      // Outer stone pillar framing the gate
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.75, 4.4, 1.75), stoneMat);
      outer.position.set(gx < 0 ? -3.6 : 3.6, 1.6, 0);
      outer.castShadow = true;
      gate.add(outer);

      tiltGroup.add(gate);
    };
    buildBullGate(-7.2);
    buildBullGate(7.2);

    // Outer courtyard sunlit green meadow ground (visual backdrop below the drop-off!)
    const meadow = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassTex, roughness: 0.92 }),
    );
    meadow.rotation.x = -Math.PI * 0.5;
    meadow.position.y = -1.65;
    meadow.receiveShadow = true;
    group.add(meadow);

    // Low outer mossy courtyard garden walls framing the sunlit meadow
    const outerWalls: Array<[number, number, number, number]> = [
      [-18.8, 0, 1.2, 26],
      [18.8, 0, 1.2, 26],
      [0, -14.2, 39, 1.2],
      [0, 13.6, 39, 1.2],
    ];
    for (const [wx, wz, ww, wd] of outerWalls) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 2.2, wd), stoneMat);
      w.position.set(wx, -0.55, wz);
      w.receiveShadow = true;
      group.add(w);
    }
    for (const [px, pz] of [
      [-18.8, -14.2],
      [18.8, -14.2],
      [-18.8, 13.6],
      [18.8, 13.6],
    ]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 2.1), stoneMat);
      col.position.set(px, -0.05, pz);
      col.castShadow = true;
      group.add(col);
    }

    // Teal-blue hanging courtyard banners on wooden poles
    for (const [bx, bz, rot] of [
      [-13.8, -8.2, 0.3],
      [14.2, -3.5, -0.35],
    ]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8), woodMat);
      pole.position.set(bx, 1.6, bz);
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 8), woodMat);
      crossbar.rotation.z = Math.PI * 0.5;
      crossbar.rotation.y = rot;
      crossbar.position.set(bx, 3.9, bz);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.8), bannerMat);
      flag.position.set(bx, 2.45, bz);
      flag.rotation.y = rot;
      group.add(pole, crossbar, flag);
    }

    // Stylized tall pine/evergreen trees framing the sunlit forest background
    const buildPineTree = (tx: number, tz: number, scale: number) => {
      const tree = new THREE.Group();
      tree.position.set(tx, -1.65, tz);
      tree.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.52, 3.2, 10), woodMat);
      trunk.position.y = 1.6;
      tree.add(trunk);
      for (let tier = 0; tier < 4; tier++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(2.9 - tier * 0.52, 3.0, 9),
          tier % 2 === 0 ? pineMat1 : pineMat2,
        );
        cone.position.y = 3.2 + tier * 1.85;
        cone.castShadow = !isSoftwareGl;
        tree.add(cone);
      }
      group.add(tree);
    };
    buildPineTree(17.2, -11.2, 1.55);
    buildPineTree(11.8, -17.5, 1.3);
    buildPineTree(-17.8, -11.8, 1.45);
    buildPineTree(-12.5, -17.8, 1.2);
    buildPineTree(21.5, -2.5, 1.15);
    buildPineTree(-22.0, -3.2, 1.25);

    // Movable wooden toy crates inside the courtyard for smashing & throwing
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: crateTex,
      roughness: 0.72,
    });
    for (const [cx, cz] of [
      [-9.8, 4.0],
      [9.8, 4.0],
      [-9.6, -4.6],
      [9.6, -4.6],
    ]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.12), crateMat);
      m.position.set(cx, 0.56, cz);
      m.castShadow = true;
      m.receiveShadow = true;
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(0.95, 18),
        new THREE.MeshBasicMaterial({
          map: propShadowTex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        }),
      );
      sh.rotation.x = -Math.PI * 0.5;
      sh.position.y = -0.535;
      m.add(sh);
      tiltGroup.add(m);
      crates.push({ mesh: m, x: cx, y: 0.56, z: cz, vx: 0, vz: 0, hp: 3, alive: true });
    }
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
