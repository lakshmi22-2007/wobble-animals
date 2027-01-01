import * as THREE from 'three';
import { type CharacterId, CHARACTER_MAP } from './types';
import {
  createContactShadowTexture,
  createOtterFurTexture,
  createPlushBumpTexture,
  createSkullBandanaTexture,
  createTabbyFurTexture,
  createTigerFurTexture,
} from './textures';

export interface CharacterTexturePack {
  plushBump: THREE.CanvasTexture;
  tabbyFur: THREE.CanvasTexture;
  tigerFur: THREE.CanvasTexture;
  otterFur: THREE.CanvasTexture;
  skullBandana: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

export function createCharacterTexturePack(): CharacterTexturePack {
  return {
    plushBump: createPlushBumpTexture(),
    tabbyFur: createTabbyFurTexture(),
    tigerFur: createTigerFurTexture(),
    otterFur: createOtterFurTexture(),
    skullBandana: createSkullBandanaTexture(),
    contactShadow: createContactShadowTexture(),
  };
}

export interface ArticulatedCharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  tailPivot: THREE.Group | null;
  weaponSocket: THREE.Group;
  dizzyStars: THREE.Group;
  contactShadow: THREE.Mesh;
  baseRing: THREE.Mesh;
  playerHalo: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
}

function makePlushMat(
  color: number | string,
  bump: THREE.CanvasTexture,
  map?: THREE.CanvasTexture,
  roughness = 0.84,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color,
    map: map ?? null,
    bumpMap: bump,
    bumpScale: 0.02,
    roughness,
    metalness: 0.0,
  });
}

function addGlossyEyes(head: THREE.Group, y: number, z: number, spacing: number, scale = 1): void {
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e1816,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.082 * scale, 12, 12), eyeMat);
    eye.position.set(side * spacing, y, z);
    eye.scale.set(0.95, 1.12, 0.72);
    head.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 8, 8), glintMat);
    glint.position.set(side * spacing + side * 0.014 * scale, y + 0.03 * scale, z + 0.052 * scale);
    head.add(glint);
  }
}

/**
 * Builds all 10 chunky plushie procedural animal characters with signature accessories:
 * dino, corgi, tiger, cat, otter, moose, duck, croc, bunny, pig.
 */
export function buildCharacterRig(
  characterId: CharacterId,
  ringColor: string,
  textures: CharacterTexturePack,
): ArticulatedCharacterRig {
  const spec = CHARACTER_MAP[characterId];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  root.add(bodyPivot);

  const hitFlashMaterials: THREE.MeshStandardMaterial[] = [];
  const register = (mat: THREE.MeshStandardMaterial) => {
    hitFlashMaterials.push(mat);
    return mat;
  };

  let furMap: THREE.CanvasTexture | undefined;
  if (characterId === 'cat') furMap = textures.tabbyFur;
  else if (characterId === 'tiger') furMap = textures.tigerFur;
  else if (characterId === 'otter') furMap = textures.otterFur;

  const furMat = register(makePlushMat(spec.furHex, textures.plushBump, furMap, 0.8));
  const bellyMat = register(makePlushMat(spec.bellyHex, textures.plushBump, undefined, 0.88));
  const pinkMat = register(makePlushMat(0xf498b4, textures.plushBump, undefined, 0.8));
  const orangeBillMat = new THREE.MeshStandardMaterial({ color: 0xf7ae3b, roughness: 0.36 });
  const redFabricMat = new THREE.MeshStandardMaterial({ color: 0xd8322b, roughness: 0.48 });
  const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x452b1b, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf2c23a, roughness: 0.22, metalness: 0.85 });
  const glossyBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b1a1f,
    roughness: 0.12,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.25 });

  // Chunky rounded torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 18), furMat);
  torso.scale.set(1.0, 1.1, 0.95);
  torso.position.y = 0.14;
  bodyPivot.add(torso);

  // Soft cream/lighter belly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 18), bellyMat);
  belly.scale.set(0.84, 0.94, 0.42);
  belly.position.set(0, 0.09, 0.38);
  bodyPivot.add(belly);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, 0.04);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 18), furMat);
  headMesh.scale.set(1.08, 0.96, 1.0);
  headMesh.position.y = 0.26;
  headPivot.add(headMesh);

  let tailPivot: THREE.Group | null = null;

  if (characterId === 'dino') {
    // 1. Green Dino — rounded snout, spiky back ridge, stubby white teeth, sleepy half-lidded eyes
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), furMat);
    snout.scale.set(1.05, 0.72, 1.32);
    snout.position.set(0, 0.21, 0.4);
    headPivot.add(snout);

    // Nostril dimples
    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkBrownMat);
      nos.position.set(side * 0.11, 0.28, 0.75);
      headPivot.add(nos);
    }

    // Stubby white teeth peeking along smile line
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.095, 8), toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(i * 0.095, 0.08, 0.66 - Math.abs(i) * 0.06);
      headPivot.add(tooth);
    }

    // Sleepy / goofy half-lidded eyes
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), whiteMat);
      sclera.position.set(side * 0.2, 0.42, 0.36);
      headPivot.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), glossyBlackMat);
      pupil.position.set(side * 0.2 + side * 0.015, 0.4, 0.455);
      headPivot.add(pupil);

      // Angled sleepy eyelid cap
      const lid = new THREE.Mesh(
        new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        furMat,
      );
      lid.position.set(side * 0.2, 0.425, 0.36);
      lid.rotation.x = 0.28;
      lid.rotation.z = side * -0.18;
      headPivot.add(lid);
    }

    // Small spiky ridge down head, back & tail
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x62aa2a, roughness: 0.55 });
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), spikeMat);
      sp.position.set(0, 0.72 - i * 0.14, -0.06 - i * 0.22);
      sp.rotation.x = -0.5 - i * 0.2;
      headPivot.add(sp);
    }
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), spikeMat);
      sp.position.set(0, 0.44 - i * 0.24, -0.49);
      sp.rotation.x = -1.2;
      bodyPivot.add(sp);
    }

    // Thick green dino tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.12, -0.46);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 12), furMat);
    tail.rotation.x = -1.35;
    tail.position.set(0, -0.02, -0.25);
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'corgi') {
    // 2. Corgi — golden-orange & white fur, pointy ears, black nose, red collar + round gold medal tag
    const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bellyMat);
    blaze.scale.set(0.76, 1.85, 0.52);
    blaze.position.set(0, 0.42, 0.38);
    headPivot.add(blaze);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), bellyMat);
    muzzle.scale.set(1.16, 0.78, 0.92);
    muzzle.position.set(0, 0.16, 0.35);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), glossyBlackMat);
    nose.scale.set(1.2, 0.85, 0.9);
    nose.position.set(0, 0.22, 0.58);
    headPivot.add(nose);

    addGlossyEyes(headPivot, 0.36, 0.39, 0.19, 1.05);

    // Upright pointy corgi ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 14), furMat);
      ear.position.set(side * 0.32, 0.66, 0.0);
      ear.rotation.z = -side * 0.24;
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 10), bellyMat);
      inner.position.set(side * 0.31, 0.62, 0.06);
      inner.rotation.z = -side * 0.24;
      headPivot.add(inner);
    }

    // Red collar + round gold medal tag
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 22), redFabricMat);
    collar.rotation.x = Math.PI * 0.5 + 0.18;
    collar.position.set(0, 0.58, 0.06);
    bodyPivot.add(collar);
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.045, 18), goldMat);
    medal.rotation.x = Math.PI * 0.5;
    medal.position.set(0, 0.46, 0.46);
    bodyPivot.add(medal);

    // Stubby wagging tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.5);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 8, 10), bellyMat);
    tail.rotation.x = -0.8;
    tail.position.z = -0.1;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'tiger') {
    // 3. Tiger — striped orange & white plush body, round ears, pink nose
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bellyMat);
      cheek.scale.set(1.05, 0.82, 0.72);
      cheek.position.set(side * 0.16, 0.15, 0.35);
      headPivot.add(cheek);

      // Extra dark cheek stripe bars for close-up punch
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), darkBrownMat);
      bar.position.set(side * 0.36, 0.25, 0.31);
      bar.rotation.y = side * 0.7;
      bar.rotation.z = side * -0.12;
      headPivot.add(bar);
    }

    const foreheadStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.06), darkBrownMat);
    foreheadStripe.position.set(0, 0.55, 0.37);
    headPivot.add(foreheadStripe);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), pinkMat);
    nose.scale.set(1.3, 0.85, 0.9);
    nose.position.set(0, 0.21, 0.54);
    headPivot.add(nose);

    addGlossyEyes(headPivot, 0.36, 0.4, 0.19, 1.04);

    // Round tiger ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), darkBrownMat);
      ear.scale.set(1.0, 1.0, 0.55);
      ear.position.set(side * 0.37, 0.59, -0.02);
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), bellyMat);
      inner.scale.set(1.0, 1.0, 0.45);
      inner.position.set(side * 0.37, 0.59, 0.04);
      headPivot.add(inner);
    }

    // Long curved striped tiger tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -0.48);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.15, -0.34),
      new THREE.Vector3(0, 0.48, -0.5),
      new THREE.Vector3(0, 0.66, -0.38),
    ]);
    tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.085, 8, false), furMat));
    bodyPivot.add(tailPivot);
  } else if (characterId === 'cat') {
    // 4. Orange Cat — warm ginger tabby, pointy ears, red collar with shiny red/gold bell
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), bellyMat);
      cheek.scale.set(1.0, 0.8, 0.68);
      cheek.position.set(side * 0.15, 0.16, 0.36);
      headPivot.add(cheek);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), pinkMat);
    nose.position.set(0, 0.22, 0.53);
    headPivot.add(nose);

    addGlossyEyes(headPivot, 0.35, 0.41, 0.2, 1.1);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 14), furMat);
      ear.position.set(side * 0.31, 0.65, -0.02);
      ear.rotation.z = -side * 0.26;
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), pinkMat);
      inner.position.set(side * 0.3, 0.62, 0.05);
      inner.rotation.z = -side * 0.26;
      headPivot.add(inner);
    }

    // Red collar with shiny red/gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 10, 22), redFabricMat);
    collar.rotation.x = Math.PI * 0.5 + 0.18;
    collar.position.set(0, 0.58, 0.06);
    bodyPivot.add(collar);
    const bellMat = new THREE.MeshStandardMaterial({ color: 0xe83b32, roughness: 0.18, metalness: 0.65 });
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), bellMat);
    bell.position.set(0, 0.46, 0.46);
    bodyPivot.add(bell);
    const bellBand = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.018, 6, 16), goldMat);
    bellBand.rotation.x = Math.PI * 0.5;
    bellBand.position.set(0, 0.46, 0.46);
    bodyPivot.add(bellBand);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -0.48);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.18, -0.35),
      new THREE.Vector3(0, 0.52, -0.52),
      new THREE.Vector3(0, 0.72, -0.38),
    ]);
    tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.075, 8, false), furMat));
    bodyPivot.add(tailPivot);
  } else if (characterId === 'otter') {
    // 5. Otter — smooth tan/brown rounded head & body, large dark glossy oval nose, small side ears
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), bellyMat);
    muzzle.scale.set(1.25, 0.85, 0.8);
    muzzle.position.set(0, 0.17, 0.34);
    headPivot.add(muzzle);

    // Big dark glossy oval nose
    const bigNose = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), glossyBlackMat);
    bigNose.scale.set(1.3, 0.88, 0.82);
    bigNose.position.set(0, 0.23, 0.53);
    headPivot.add(bigNose);

    addGlossyEyes(headPivot, 0.36, 0.39, 0.21, 0.96);

    // Small rounded side ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), furMat);
      ear.scale.set(0.85, 0.95, 0.6);
      ear.position.set(side * 0.45, 0.42, -0.02);
      headPivot.add(ear);
    }

    // Thick tapered otter tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.14, -0.45);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.68, 12), furMat);
    tail.rotation.x = -1.42;
    tail.position.z = -0.28;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'moose') {
    // 6. Moose — medium brown body, broad branching dark-brown antlers, big rounded snout, cozy red scarf
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 14), bellyMat);
    snout.scale.set(1.06, 0.92, 1.35);
    snout.position.set(0, 0.16, 0.44);
    headPivot.add(snout);

    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), darkBrownMat);
      nos.position.set(side * 0.12, 0.18, 0.78);
      headPivot.add(nos);
    }

    addGlossyEyes(headPivot, 0.38, 0.39, 0.21, 1.0);

    // Side floppy moose ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 6, 10), furMat);
      ear.position.set(side * 0.48, 0.45, -0.04);
      ear.rotation.z = side * 1.15;
      headPivot.add(ear);
    }

    // Broad dark-brown antlers branching to both sides
    for (const side of [-1, 1]) {
      const mainBeam = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.56, 6, 10), darkBrownMat);
      mainBeam.position.set(side * 0.46, 0.72, -0.02);
      mainBeam.rotation.z = -side * 1.02;
      headPivot.add(mainBeam);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), darkBrownMat);
      palm.scale.set(1.2, 0.55, 0.35);
      palm.position.set(side * 0.68, 0.85, -0.02);
      palm.rotation.z = side * 0.32;
      headPivot.add(palm);

      for (const tineIdx of [-1, 0, 1]) {
        const tine = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), darkBrownMat);
        tine.position.set(side * (0.62 + tineIdx * 0.11), 0.98 - Math.abs(tineIdx) * 0.04, 0);
        tine.rotation.z = -side * (0.18 + tineIdx * 0.25);
        headPivot.add(tine);
      }
    }

    // Cozy red scarf around the neck with dangling tail!
    const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.115, 12, 24), redFabricMat);
    scarfRing.rotation.x = Math.PI * 0.5 + 0.14;
    scarfRing.position.set(0, 0.57, 0.05);
    bodyPivot.add(scarfRing);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.1), redFabricMat);
    scarfTail.position.set(0.24, 0.34, 0.42);
    scarfTail.rotation.z = 0.22;
    scarfTail.rotation.x = -0.25;
    bodyPivot.add(scarfTail);

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -0.5);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), darkBrownMat));
    bodyPivot.add(tailPivot);
  } else if (characterId === 'duck') {
    // 7. White Duck — smooth white body, large flat orange-yellow bill, tiny black head tufts, goofy wide eyes
    const bill = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), orangeBillMat);
    bill.scale.set(1.38, 0.36, 1.05);
    bill.position.set(0, 0.17, 0.48);
    headPivot.add(bill);

    // Goofy wide white eyes with tiny pupils
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    for (const side of [-1, 1]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), whiteMat);
      sclera.position.set(side * 0.19, 0.39, 0.38);
      headPivot.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), glossyBlackMat);
      pupil.position.set(side * 0.19 - side * 0.015, 0.4, 0.485);
      headPivot.add(pupil);
    }

    // Tiny black feather tufts sticking up on top of the head
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.14, 6, 8), glossyBlackMat);
      tuft.position.set(i * 0.06, 0.74, 0.02);
      tuft.rotation.z = -i * 0.42;
      headPivot.add(tuft);
    }

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.52);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 10), furMat);
    tail.rotation.x = -1.2;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'croc') {
    // 8. Cool Crocodile — smooth rounded green snout with white side teeth, black sunglasses, chunky gold chain
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), furMat);
    snout.scale.set(1.06, 0.56, 1.38);
    snout.position.set(0, 0.22, 0.48);
    headPivot.add(snout);

    // Subtle snout nostrils
    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkBrownMat);
      nos.position.set(side * 0.11, 0.3, 0.82);
      headPivot.add(nos);
    }

    // Small white teeth peeking along both sides of the snout
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.092, 6), toothMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(side * 0.27, 0.07, 0.34 + i * 0.17);
        headPivot.add(tooth);
      }
    }

    // Cool black sunglasses
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x101319,
      roughness: 0.06,
      metalness: 0.35,
      clearcoat: 1.0,
    });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), lensMat);
      lens.scale.set(1.12, 0.86, 0.42);
      lens.position.set(side * 0.19, 0.44, 0.38);
      headPivot.add(lens);

      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 16), goldMat);
      frame.scale.set(1.12, 0.86, 1.0);
      frame.position.set(side * 0.19, 0.44, 0.39);
      headPivot.add(frame);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.03), goldMat);
    bridge.position.set(0, 0.47, 0.42);
    headPivot.add(bridge);

    // Thick gold chain necklace + chunky gold medallion sitting proudly in front of the chest
    const chainLinks = 12;
    for (let i = 0; i < chainLinks; i++) {
      const ang = (i / chainLinks) * Math.PI * 2;
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.026, 8, 12), goldMat);
      const zPush = Math.cos(ang) > 0 ? 0.08 * Math.cos(ang) : 0;
      link.position.set(
        Math.sin(ang) * 0.43,
        0.51 - Math.cos(ang) * 0.11,
        Math.cos(ang) * 0.45 + zPush,
      );
      link.rotation.y = ang + Math.PI * 0.3;
      link.rotation.x = 0.25;
      bodyPivot.add(link);
    }
    const bling = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.045, 20), goldMat);
    bling.rotation.x = Math.PI * 0.5 - 0.18;
    bling.position.set(0, 0.31, 0.6);
    bodyPivot.add(bling);
    const blingInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.015, 6, 18),
      new THREE.MeshStandardMaterial({ color: 0xb58312, roughness: 0.3, metalness: 0.7 }),
    );
    blingInner.position.set(0, 0.315, 0.625);
    blingInner.rotation.x = -0.18;
    bodyPivot.add(blingInner);

    // Short ridged croc tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.1, -0.46);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 10), furMat);
    tail.rotation.x = -1.35;
    tail.position.z = -0.24;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'bunny') {
    // 9. White Bunny — fluffy white/light-gray body, tall upright ears with pink inner, chubby cheeks
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bellyMat);
      cheek.scale.set(1.05, 0.88, 0.72);
      cheek.position.set(side * 0.2, 0.18, 0.34);
      headPivot.add(cheek);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), pinkMat);
    nose.position.set(0, 0.22, 0.49);
    headPivot.add(nose);
    addGlossyEyes(headPivot, 0.35, 0.4, 0.19, 1.05);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.54, 8, 12), furMat);
      ear.position.set(side * 0.19, 0.89, -0.02);
      ear.rotation.z = -side * 0.13;
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.38, 6, 8), pinkMat);
      inner.position.set(side * 0.19, 0.87, 0.065);
      inner.rotation.z = -side * 0.13;
      headPivot.add(inner);
    }

    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.5);
    tailPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bellyMat));
    bodyPivot.add(tailPivot);
  } else {
    // 10. Punk Pig — soft pink body & snout, pink mohawk hair crest, black bandana with tiny white skull emblem
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.16, 18), bellyMat);
    snout.rotation.x = Math.PI * 0.5;
    snout.scale.set(1.22, 1.0, 0.82);
    snout.position.set(0, 0.19, 0.45);
    headPivot.add(snout);

    for (const side of [-1, 1]) {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkBrownMat);
      nos.scale.set(0.75, 1.25, 0.7);
      nos.position.set(side * 0.075, 0.19, 0.54);
      headPivot.add(nos);
    }

    addGlossyEyes(headPivot, 0.36, 0.39, 0.21, 1.04);

    // Small pink ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 10), furMat);
      ear.position.set(side * 0.37, 0.59, 0.02);
      ear.rotation.z = -side * 0.55;
      ear.rotation.x = 0.25;
      headPivot.add(ear);
    }

    // Pink mohawk hair crest on top of the head
    const mohawkMat = new THREE.MeshStandardMaterial({ color: 0xe8486c, roughness: 0.55 });
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28 - i * 0.025, 8), mohawkMat);
      spike.position.set(0, 0.74 - i * 0.03, 0.16 - i * 0.13);
      spike.rotation.x = 0.15 - i * 0.16;
      headPivot.add(spike);
    }

    // Black bandana with crisp tiny white skull emblem positioned cleanly in front of the belly
    const bandanaDarkMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.65 });
    const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.08, 10, 24), bandanaDarkMat);
    neckWrap.rotation.x = Math.PI * 0.5 + 0.16;
    neckWrap.position.set(0, 0.55, 0.07);
    bodyPivot.add(neckWrap);

    const triShape = new THREE.Shape();
    triShape.moveTo(-0.34, 0.18);
    triShape.lineTo(0.34, 0.18);
    triShape.lineTo(0, -0.3);
    triShape.closePath();
    const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.06, bevelEnabled: false });
    const bibMesh = new THREE.Mesh(triGeo, bandanaDarkMat);
    bibMesh.position.set(0, 0.37, 0.53);
    bibMesh.rotation.x = 0.08;
    bodyPivot.add(bibMesh);

    // Crisp raised white skull emblem right on front of the black bandana
    const skullWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfafbff, roughness: 0.35 });
    const skullHead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skullWhiteMat);
    skullHead.scale.set(1.0, 0.92, 0.5);
    skullHead.position.set(0, 0.38, 0.61);
    bodyPivot.add(skullHead);
    const skullJaw = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.045), skullWhiteMat);
    skullJaw.position.set(0, 0.305, 0.605);
    bodyPivot.add(skullJaw);
    for (const side of [-1, 1]) {
      const eyeDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), bandanaDarkMat);
      eyeDot.position.set(side * 0.032, 0.385, 0.648);
      bodyPivot.add(eyeDot);
    }

    // Cute curly pink pig tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.5);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.035, 8, 16, Math.PI * 1.65), furMat);
    curl.rotation.y = Math.PI * 0.5;
    tailPivot.add(curl);
    bodyPivot.add(tailPivot);
  }

  // Arms / wings
  const isDuck = characterId === 'duck';
  const pawMat = characterId === 'corgi' || characterId === 'bunny' || characterId === 'tiger' ? bellyMat : furMat;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.5, 0.44, 0.04);
  bodyPivot.add(leftArmPivot);
  const leftArm = new THREE.Mesh(
    isDuck ? new THREE.SphereGeometry(0.2, 12, 10) : new THREE.CapsuleGeometry(0.145, 0.34, 8, 12),
    furMat,
  );
  if (isDuck) {
    leftArm.scale.set(0.6, 1.25, 0.85);
    leftArm.position.set(-0.12, -0.15, 0);
  } else {
    leftArm.position.set(-0.08, -0.22, 0.04);
    leftArm.rotation.z = -0.22;
    const lp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), pawMat);
    lp.position.set(-0.14, -0.44, 0.08);
    leftArmPivot.add(lp);
  }
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.5, 0.44, 0.04);
  bodyPivot.add(rightArmPivot);
  const rightArm = new THREE.Mesh(
    isDuck ? new THREE.SphereGeometry(0.2, 12, 10) : new THREE.CapsuleGeometry(0.145, 0.34, 8, 12),
    furMat,
  );
  if (isDuck) {
    rightArm.scale.set(0.6, 1.25, 0.85);
    rightArm.position.set(0.12, -0.15, 0);
  } else {
    rightArm.position.set(0.08, -0.22, 0.04);
    rightArm.rotation.z = 0.22;
    const rp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), pawMat);
    rp.position.set(0.14, -0.44, 0.08);
    rightArmPivot.add(rp);
  }
  rightArmPivot.add(rightArm);

  const weaponSocket = new THREE.Group();
  weaponSocket.position.set(0.16, -0.38, 0.18);
  weaponSocket.rotation.x = Math.PI * 0.42;
  rightArmPivot.add(weaponSocket);

  // Legs (orange webbed feet for White Duck!)
  const legMat = isDuck ? orangeBillMat : furMat;
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.24, -0.26, 0);
  bodyPivot.add(leftLegPivot);
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.22, 8, 12), legMat);
  leftLeg.position.y = -0.18;
  leftLegPivot.add(leftLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.24, -0.26, 0);
  bodyPivot.add(rightLegPivot);
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.22, 8, 12), legMat);
  rightLeg.position.y = -0.18;
  rightLegPivot.add(rightLeg);

  // Dizzy spinning yellow KO stars above head
  const dizzyStars = new THREE.Group();
  dizzyStars.position.set(0, 1.92, 0);
  dizzyStars.visible = false;
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe454,
    emissive: 0xffb324,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), starMat);
    star.position.set(Math.cos(a) * 0.56, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.56);
    dizzyStars.add(star);
  }
  root.add(dizzyStars);

  // Ground contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 20),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Player-color floor ring
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.84, 32),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  baseRing.rotation.x = -Math.PI * 0.5;
  baseRing.position.y = 0.034;
  root.add(baseRing);

  // Pulsing bright outer halo ring for local human player ("WHO AM I?")
  const playerHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.18, 36),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  playerHalo.rotation.x = -Math.PI * 0.5;
  playerHalo.position.y = 0.038;
  playerHalo.visible = false;
  root.add(playerHalo);

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && child !== contactShadow && child !== baseRing && child !== playerHalo) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return {
    root,
    bodyPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    tailPivot,
    weaponSocket,
    dizzyStars,
    contactShadow,
    baseRing,
    playerHalo,
    hitFlashMaterials,
  };
}
