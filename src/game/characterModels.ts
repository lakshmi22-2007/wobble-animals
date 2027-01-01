import * as THREE from 'three';
import { type CharacterId, CHARACTER_MAP } from './types';
import {
  createCalicoCatTexture,
  createContactShadowTexture,
  createPlushBumpTexture,
} from './textures';

export interface CharacterTexturePack {
  plushBump: THREE.CanvasTexture;
  calicoFur: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

export function createCharacterTexturePack(): CharacterTexturePack {
  return {
    plushBump: createPlushBumpTexture(),
    calicoFur: createCalicoCatTexture(),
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
  roughness = 0.85,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color,
    map: map ?? null,
    bumpMap: bump,
    bumpScale: 0.022,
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
 * Builds the 4 requested procedural chunky toy animals:
 * 1. Corgi (golden/white with floppy ears & stubby tail)
 * 2. Duck (bright yellow with orange bill & tiny wings)
 * 3. Cat (calico/gray with pointy ears & long tail)
 * 4. Bunny (pink/white with tall ears & cotton tail)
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

  const furMat =
    characterId === 'cat'
      ? register(makePlushMat(spec.furHex, textures.plushBump, textures.calicoFur, 0.86))
      : register(makePlushMat(spec.furHex, textures.plushBump, undefined, 0.82));
  const bellyMat = register(makePlushMat(spec.bellyHex, textures.plushBump, undefined, 0.9));
  const pinkMat = register(makePlushMat(0xf495b3, textures.plushBump, undefined, 0.82));
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf47b20, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6bd48, roughness: 0.25, metalness: 0.82 });
  const collarMat = new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.45 });

  // Chunky rounded torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 18), furMat);
  torso.scale.set(1.0, 1.1, 0.95);
  torso.position.y = 0.14;
  bodyPivot.add(torso);

  // Soft cream belly patch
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

  if (characterId === 'corgi') {
    // Golden/white corgi with floppy ears & stubby wagging tail!
    const blaze = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), bellyMat);
    blaze.scale.set(0.76, 1.85, 0.52);
    blaze.position.set(0, 0.42, 0.38);
    headPivot.add(blaze);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), bellyMat);
    muzzle.scale.set(1.16, 0.78, 0.92);
    muzzle.position.set(0, 0.16, 0.35);
    headPivot.add(muzzle);

    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 12),
      new THREE.MeshPhysicalMaterial({ color: 0x222024, roughness: 0.2, clearcoat: 0.9 }),
    );
    nose.scale.set(1.2, 0.85, 0.9);
    nose.position.set(0, 0.22, 0.58);
    headPivot.add(nose);

    addGlossyEyes(headPivot, 0.36, 0.39, 0.19, 1.05);

    // Cute floppy bent ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 8, 12), furMat);
      ear.position.set(side * 0.44, 0.46, 0.04);
      ear.rotation.z = side * 0.65;
      ear.rotation.x = 0.25;
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 8), bellyMat);
      inner.position.set(side * 0.44, 0.45, 0.09);
      inner.rotation.z = side * 0.65;
      headPivot.add(inner);
    }

    // Royal collar + gold medallion
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 22), collarMat);
    collar.rotation.x = Math.PI * 0.5 + 0.18;
    collar.position.set(0, 0.58, 0.06);
    bodyPivot.add(collar);
    const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), goldMat);
    medal.rotation.x = Math.PI * 0.5;
    medal.position.set(0, 0.48, 0.45);
    bodyPivot.add(medal);

    // Stubby wagging tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.5);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 8, 10), bellyMat);
    tail.rotation.x = -0.8;
    tail.position.z = -0.1;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'duck') {
    // Sunny yellow duck with orange bill & tiny wings!
    const bill = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), orangeMat);
    bill.scale.set(1.25, 0.46, 0.95);
    bill.position.set(0, 0.17, 0.45);
    headPivot.add(bill);

    addGlossyEyes(headPivot, 0.36, 0.41, 0.18, 1.05);

    // Cute fluffy crown tuft
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 8), furMat);
      tuft.position.set(i * 0.08, 0.72, 0.02);
      tuft.rotation.z = -i * 0.28;
      headPivot.add(tuft);
    }

    // Little stubby duck tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.52);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 10), furMat);
    tail.rotation.x = -1.2;
    tailPivot.add(tail);
    bodyPivot.add(tailPivot);
  } else if (characterId === 'cat') {
    // Calico/gray cat with pointy ears & long swinging tail!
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

    // Pointy cat ears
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

    // Long curved swaying cat tail!
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -0.48);
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.18, -0.35),
      new THREE.Vector3(0, 0.52, -0.52),
      new THREE.Vector3(0, 0.72, -0.38),
    ]);
    const longTail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.075, 8, false), furMat);
    tailPivot.add(longTail);
    bodyPivot.add(tailPivot);
  } else {
    // Pink & white Bunny with tall ears & cotton tail!
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), pinkMat);
    nose.position.set(0, 0.22, 0.47);
    headPivot.add(nose);
    addGlossyEyes(headPivot, 0.35, 0.4, 0.19, 1.05);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.52, 8, 12), furMat);
      ear.position.set(side * 0.2, 0.88, -0.02);
      ear.rotation.z = -side * 0.14;
      headPivot.add(ear);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 6, 8), bellyMat);
      inner.position.set(side * 0.2, 0.86, 0.065);
      inner.rotation.z = -side * 0.14;
      headPivot.add(inner);
    }

    // Big fluffy white cotton puff tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.06, -0.5);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), bellyMat);
    tailPivot.add(puff);
    bodyPivot.add(tailPivot);
  }

  // Arms / tiny wings for Duck
  const armMat = characterId === 'duck' ? furMat : furMat;
  const pawMat = characterId === 'corgi' || characterId === 'bunny' ? bellyMat : armMat;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.5, 0.44, 0.04);
  bodyPivot.add(leftArmPivot);
  const leftArm = new THREE.Mesh(
    characterId === 'duck'
      ? new THREE.SphereGeometry(0.2, 12, 10)
      : new THREE.CapsuleGeometry(0.145, 0.34, 8, 12),
    armMat,
  );
  if (characterId === 'duck') {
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
    characterId === 'duck'
      ? new THREE.SphereGeometry(0.2, 12, 10)
      : new THREE.CapsuleGeometry(0.145, 0.34, 8, 12),
    armMat,
  );
  if (characterId === 'duck') {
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

  // Legs (orange webbed feet for Duck!)
  const legMat = characterId === 'duck' ? orangeMat : furMat;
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

  // Dizzy spinning yellow KO stars above head!
  const dizzyStars = new THREE.Group();
  dizzyStars.position.set(0, 1.88, 0);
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

  // Subtle player-color ring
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

  // Extra bright pulsing outer halo ring exclusively for human/local players ("WHO AM I?")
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
