import * as THREE from 'three';

function createRankBadgeTexture(rank: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.fillStyle = fg;
  ctx.font = 'bold 138px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rank, 128, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PodiumBundle {
  group: THREE.Group;
  standPositions: Array<{ x: number; y: number; z: number }>; // [1st, 2nd, 3rd]
}

/**
 * Festive 3D stepped Winner Podium with 1st (Gold), 2nd (Silver), and 3rd (Bronze) boxes!
 */
export function buildWinnerPodium(): PodiumBundle {
  const group = new THREE.Group();

  // Wide toy stage floor beneath the stepped podium
  const stage = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.2, 0.45, 40),
    new THREE.MeshStandardMaterial({ color: 0xffe4a8, roughness: 0.58 }),
  );
  stage.position.y = -0.225;
  stage.receiveShadow = true;
  group.add(stage);

  const stageRim = new THREE.Mesh(
    new THREE.TorusGeometry(5.65, 0.16, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0xff623b, roughness: 0.34 }),
  );
  stageRim.rotation.x = Math.PI * 0.5;
  stageRim.position.y = -0.02;
  group.add(stageRim);

  // [1st Place Center, 2nd Place Left, 3rd Place Right]
  const boxes = [
    { x: 0, h: 2.35, w: 2.25, color: 0xffd038, badge: '#e8a214', fg: '#ffffff', rank: '1' },
    { x: -2.4, h: 1.65, w: 2.05, color: 0xcbd8e6, badge: '#8fa4ba', fg: '#ffffff', rank: '2' },
    { x: 2.4, h: 1.15, w: 2.05, color: 0xe08d52, badge: '#b8642c', fg: '#ffffff', rank: '3' },
  ];

  const standPositions: Array<{ x: number; y: number; z: number }> = [];

  for (const b of boxes) {
    const tex = createRankBadgeTexture(b.rank, b.badge, b.fg);
    const sideMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.32, metalness: 0.12 });
    const frontMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.3, metalness: 0.08 });
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, 2.0),
      [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat],
    );
    box.position.set(b.x, b.h * 0.5, 0);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    // Glossy white top cap
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.12, 0.14, 2.12),
      new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.25 }),
    );
    cap.position.set(b.x, b.h + 0.04, 0);
    cap.receiveShadow = true;
    group.add(cap);

    standPositions.push({ x: b.x, y: b.h + 0.11, z: 0 });
  }

  return { group, standPositions };
}
