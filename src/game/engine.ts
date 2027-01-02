import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  type CharacterId,
  CHARACTERS,
  CHARACTER_MAP,
  type FighterInput,
  type FighterPhysicsState,
  type GameMode,
  type GamePhase,
  type HudSnapshot,
  type MapId,
  MAP_MAP,
  PHYSICS_CONFIG,
  type ProjectedFighterHUD,
  WEAPON_MAP,
  WEAPONS,
  type WeaponId,
} from './types';
import {
  calculateVelocityDamage,
  clampTotalRounds,
  computeBalanceStrength,
  computeBotInput,
  computeExplosionImpulse,
  computeShrinkRatio,
  evaluateRoundOutcome,
  isEliminatedByBounds,
  isPointOnArena,
  pickDistinctBotCharacters,
  rankMatchStandings,
  stepStamina,
} from './rules';
import {
  type ArticulatedCharacterRig,
  buildCharacterRig,
  createCharacterTexturePack,
  type CharacterTexturePack,
} from './characterModels';
import {
  buildParachuteMesh,
  buildWeaponMesh,
  createWeaponTexturePack,
  type WeaponTexturePack,
} from './weaponModels';
import { type ArenaBundle, buildArena } from './arenas';
import { GameAudio } from './audio';
import { type AudioSettings, saveAudioSettings } from './audioConfig';
import { type ControlConfig, loadControls } from './controls';
import { buildWinnerPodium, type PodiumBundle } from './podium';
import type {
  OnlineRoomInfo,
  PartyNetClient,
  SyncedMatchState,
} from './net';

interface WorldWeapon {
  id: number;
  weaponId: WeaponId;
  mesh: THREE.Group;
  parachute: THREE.Group | null;
  dropShadow: THREE.Mesh | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  durability: number;
  ownerId: number | null;
  fuseTimer: number;
  lastBeepSec: number;
  fallingWithChute: boolean;
}

interface ActiveProjectile {
  kind: 'bolt' | 'boomerang';
  mesh: THREE.Group;
  ownerId: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  age: number;
  returning: boolean;
  hitIds: Set<number>;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface FighterEntity {
  state: FighterPhysicsState;
  rig: ArticulatedCharacterRig;
  heldMesh: THREE.Group | null;
  heldWeaponDurability: number;
  squashX: number;
  squashY: number;
  bodyPitch: number;
  bodyRoll: number;
  fallAngle: number;
  wasGrounded: boolean;
  dustTimer: number;
}

const PARTICLE_POOL_SIZE = 40;
const MAX_DROPPED_WEAPONS = 3;
const MAX_ACTIVE_PROJECTILES = 6;
const _scratchVec = new THREE.Vector3();
const _scratchMat = new THREE.Matrix4();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesiredPos = new THREE.Vector3();
const _zeroColor = new THREE.Color(0xffffff);

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        m.dispose();
      }
    }
  });
}

const SPAWN_POSITIONS: Array<[number, number]> = [
  [-6.8, 2.6],
  [6.8, -2.4],
  [-2.6, 6.2],
  [2.8, -6.2],
];

const PLAYER_RING_COLORS = ['#ffd447', '#ff6d6d', '#58e0ff', '#9bf257'];

export class WobbleAnimalsEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private audio = new GameAudio();

  private charTextures: CharacterTexturePack;
  private weaponTextures: WeaponTexturePack;

  // Showcase stage objects
  private showcaseGroup = new THREE.Group();
  private showcaseRig: ArticulatedCharacterRig | null = null;
  private showcaseLeftRig: ArticulatedCharacterRig | null = null;
  private showcaseRightRig: ArticulatedCharacterRig | null = null;
  private showcaseClouds: THREE.Group[] = [];
  private showcaseFloor: THREE.Mesh;
  private showcasePopScale = 1;
  private pointerNormX = 0;
  private pointerNormY = 0;

  // Festive 3D Winner Podium state
  private podiumBundle: PodiumBundle | null = null;
  private podiumRigs: ArticulatedCharacterRig[] = [];
  private confettiTimer = 0;

  // Editable controls & input buffering
  private controls: ControlConfig = loadControls();
  private inputSuspended = false;
  private jumpBuffer = 0;
  private punchBuffer = 0;
  private dropkickBuffer = 0;
  private grabBuffer = 0;
  private p2JumpBuffer = 0;
  private p2PunchBuffer = 0;
  private p2DropkickBuffer = 0;

  // Online multiplayer room state
  private netClient: PartyNetClient | null = null;
  private onlineRoom: OnlineRoomInfo | null = null;
  private onlineYouId: string | null = null;
  private onlineIsHost = false;
  private onlineLocalSlot: 1 | 2 | 3 | 4 = 1;
  private remoteInputs = new Map<number, FighterInput>();
  private onlineSlotIsHuman = new Map<number, boolean>();
  private onlineSlotNames = new Map<number, string>();
  private netSyncAccum = 0;
  private guestInputAccum = 0;
  private guestTargets = new Map<number, { x: number; y: number; z: number; yaw: number }>();
  private guestWeaponTargets = new Map<number, { x: number; y: number; z: number; rotY: number }>();
  private fighterStatesBuf: FighterPhysicsState[] = [];
  private aliveFightersBuf: FighterEntity[] = [];
  private tickingBombsBuf: Array<{ x: number; z: number }> = [];

  // Active arena state
  private arena: ArenaBundle | null = null;
  private mode: GameMode = '1p';
  private mapId: MapId = 'toy_ring';
  private selectedCharacter: CharacterId = 'corgi';
  private phase: GamePhase = 'title';
  private phaseBeforePause: 'playing' | 'countdown' = 'playing';
  private roundNumber = 1;
  private totalRounds = PHYSICS_CONFIG.totalRounds;
  private matchRosterIds: CharacterId[] = [];
  private countdownTimer = 0;
  private lastCountdownInt = 4;
  private roundElapsed = 0;
  private roundEndTimer = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private hitBanner: string | null = null;
  private hitBannerTimer = 0;
  private roundWinnerName: string | null = null;
  private roundWinnerCharacter: CharacterId | null = null;
  private matchWinnerName: string | null = null;
  private matchWinnerCharacter: CharacterId | null = null;

  // Dynamic entities
  private fighters: FighterEntity[] = [];
  private weapons: WorldWeapon[] = [];
  private projectiles: ActiveProjectile[] = [];
  private nextEntityId = 1;
  private weaponSpawnTimer = 3.2;
  private hazardTimer = 8.0;
  private hazardActive = false;
  private hazardWarning = '';
  private hazardActiveTimer = 0;
  private arenaTiltZ = 0;
  private arenaWindX = 0;
  private suddenDeathAnnounced = false;

  // Zero-GC instanced particle pool
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;

  // Loop & input state
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private hudEmitAccum = 0;
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private mousePunchQueued = false;
  private mouseDropkickQueued = false;
  private resizeObserver: ResizeObserver | null = null;
  private simClock = 0;

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6ec7f7);
    this.scene.fog = new THREE.Fog(0x9bd7f7, 24, 72);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / Math.max(1, height), 0.1, 180);
    this.camera.position.set(0, 2.2, 6.2);

    this.hemiLight = new THREE.HemisphereLight(0xfff9ee, 0x3b96d4, 0.64);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff2d8, 1.52);
    this.keyLight.position.set(8, 16, 11);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 45;
    const sd = 13;
    this.keyLight.shadow.camera.left = -sd;
    this.keyLight.shadow.camera.right = sd;
    this.keyLight.shadow.camera.top = sd;
    this.keyLight.shadow.camera.bottom = -sd;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xd2f1ff, 0.55);
    this.rimLight.position.set(-9, 8, -9);
    this.scene.add(this.rimLight);

    this.charTextures = createCharacterTexturePack();
    this.weaponTextures = createWeaponTexturePack();

    // Instanced particle ring buffer
    const pGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _scratchMat.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _scratchMat);
      this.particleMesh.setColorAt(i, _zeroColor);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Sunny blue-sky slate-wood dock showcase (inspired by classic party brawler key art)
    const deckCanvas = document.createElement('canvas');
    deckCanvas.width = 512;
    deckCanvas.height = 256;
    const dctx = deckCanvas.getContext('2d');
    if (dctx) {
      dctx.fillStyle = '#5a6b82';
      dctx.fillRect(0, 0, 512, 256);
      // Perspective-ready planks running front-to-back with crisp dark seams & sunlit tops
      for (let x = 0; x < 512; x += 64) {
        const shade = (x / 64) % 3 === 0 ? '#5f718a' : (x / 64) % 3 === 1 ? '#6b7e97' : '#566880';
        dctx.fillStyle = shade;
        dctx.fillRect(x, 0, 60, 256);
        // Subtle sunlit warm edge highlight on left bevel of each plank
        dctx.fillStyle = 'rgba(255, 232, 184, 0.24)';
        dctx.fillRect(x, 0, 3, 256);
        // Dark crisp plank seam gap
        dctx.fillStyle = 'rgba(22, 34, 52, 0.62)';
        dctx.fillRect(x + 60, 0, 4, 256);
      }
      // Subtle horizontal plank cross-grain / joints
      dctx.fillStyle = 'rgba(25, 38, 56, 0.14)';
      dctx.fillRect(0, 126, 512, 3);
      // Warm horizon sunlight bounce tapering to rich blue-slate foreground
      const grad = dctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, 'rgba(255, 240, 200, 0.42)');
      grad.addColorStop(0.28, 'rgba(196, 178, 152, 0.16)');
      grad.addColorStop(0.65, 'rgba(62, 78, 102, 0.18)');
      grad.addColorStop(1, 'rgba(38, 52, 72, 0.45)');
      dctx.fillStyle = grad;
      dctx.fillRect(0, 0, 512, 256);
    }
    const deckTex = new THREE.CanvasTexture(deckCanvas);
    deckTex.colorSpace = THREE.SRGBColorSpace;
    deckTex.wrapS = THREE.RepeatWrapping;
    deckTex.wrapT = THREE.ClampToEdgeWrapping;
    deckTex.repeat.set(5, 1);

    this.showcaseFloor = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.5, 10),
      new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.72, metalness: 0.12 }),
    );
    this.showcaseFloor.position.set(0, -0.25, -0.35);
    this.showcaseFloor.receiveShadow = true;
    this.showcaseGroup.add(this.showcaseFloor);

    // Subtle soft contact shadow ovals under the plushie trio for crisp grounding
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x223249,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const contactGeo = new THREE.CircleGeometry(0.62, 20);
    const centerShadow = new THREE.Mesh(contactGeo, contactMat);
    centerShadow.rotation.x = -Math.PI * 0.5;
    centerShadow.scale.set(1.05, 0.55, 1);
    centerShadow.position.set(0, 0.008, 0.72);
    const leftShadow = new THREE.Mesh(contactGeo, contactMat);
    leftShadow.rotation.x = -Math.PI * 0.5;
    leftShadow.scale.set(1.25, 0.5, 1);
    leftShadow.position.set(-1.52, 0.008, -0.18);
    const rightShadow = new THREE.Mesh(contactGeo, contactMat);
    rightShadow.rotation.x = -Math.PI * 0.5;
    rightShadow.scale.set(1.22, 0.5, 1);
    rightShadow.position.set(1.48, 0.008, -0.24);
    this.showcaseGroup.add(centerShadow, leftShadow, rightShadow);

    // Subtle front deck bevel trim
    const deckTrim = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.16, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xe8bc70, roughness: 0.55 }),
    );
    deckTrim.position.set(0, -0.02, 4.48);
    this.showcaseGroup.add(deckTrim);

    // Fluffy drifting 3D sky clouds
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xfefefe, transparent: true, opacity: 0.94 });
    const cloudGeoA = new THREE.SphereGeometry(1.15, 12, 10);
    const cloudGeoB = new THREE.SphereGeometry(0.86, 12, 10);
    const cloudGeoC = new THREE.SphereGeometry(0.68, 10, 8);
    const cloudCoords: Array<[number, number, number, number]> = [
      [-6.8, 3.65, -7.8, 1.38],
      [-2.1, 4.45, -8.8, 1.18],
      [2.9, 3.95, -8.2, 1.42],
      [7.3, 3.35, -7.6, 1.25],
      [-4.6, 1.95, -9.2, 1.05],
      [5.4, 2.15, -9.0, 1.08],
    ];
    this.showcaseClouds = [];
    for (const [cx, cy, cz, sc] of cloudCoords) {
      const cGroup = new THREE.Group();
      const m1 = new THREE.Mesh(cloudGeoA, cloudMat);
      m1.position.set(0, 0.1, 0);
      const m2 = new THREE.Mesh(cloudGeoB, cloudMat);
      m2.position.set(-0.98, -0.16, 0.08);
      const m3 = new THREE.Mesh(cloudGeoB, cloudMat);
      m3.position.set(0.95, -0.14, -0.08);
      const m4 = new THREE.Mesh(cloudGeoC, cloudMat);
      m4.position.set(0.45, 0.38, -0.05);
      cGroup.add(m1, m2, m3, m4);
      cGroup.position.set(cx, cy, cz);
      cGroup.scale.set(sc * 1.48, sc * 0.72, sc * 0.7);
      this.showcaseGroup.add(cGroup);
      this.showcaseClouds.push(cGroup);
    }

    // 3D Carved Sandstone "WOBBLE ANIMALS" Logo Plaque behind the hero trio
    const logoCanvas = document.createElement('canvas');
    logoCanvas.width = 1024;
    logoCanvas.height = 512;
    const lctx = logoCanvas.getContext('2d');
    if (lctx) {
      lctx.clearRect(0, 0, 1024, 512);
      // Rounded organic stone slab silhouette
      lctx.save();
      lctx.beginPath();
      lctx.moveTo(155, 72);
      lctx.quadraticCurveTo(512, 18, 868, 70);
      lctx.lineTo(918, 224);
      lctx.lineTo(966, 266);
      lctx.lineTo(932, 434);
      lctx.quadraticCurveTo(512, 476, 92, 434);
      lctx.lineTo(58, 266);
      lctx.lineTo(106, 224);
      lctx.closePath();

      // Deep beveled brown bottom lip
      lctx.save();
      lctx.translate(0, 20);
      lctx.fillStyle = '#7c4b1a';
      lctx.fill();
      lctx.restore();

      // Golden-tan sandstone gradient fill
      const stoneGrad = lctx.createLinearGradient(0, 36, 0, 464);
      stoneGrad.addColorStop(0, '#f1c774');
      stoneGrad.addColorStop(0.45, '#dc9d49');
      stoneGrad.addColorStop(1, '#bb772c');
      lctx.fillStyle = stoneGrad;
      lctx.fill();
      lctx.lineWidth = 10;
      lctx.strokeStyle = '#8b531c';
      lctx.stroke();

      // Clip interior for subtle rock cracks & warm highlights
      lctx.clip();
      lctx.strokeStyle = 'rgba(116, 65, 16, 0.34)';
      lctx.lineWidth = 5;
      lctx.lineCap = 'round';
      const cracks: Array<Array<[number, number]>> = [
        [[180, 90], [220, 145], [190, 195]],
        [[840, 100], [800, 160], [835, 220]],
        [[140, 320], [210, 355], [185, 420]],
        [[860, 330], [790, 370], [830, 430]],
        [[510, 62], [535, 115], [500, 155]],
      ];
      for (const path of cracks) {
        lctx.beginPath();
        lctx.moveTo(path[0][0], path[0][1]);
        for (let k = 1; k < path.length; k++) lctx.lineTo(path[k][0], path[k][1]);
        lctx.stroke();
      }
      // Subtle top sunlight rim
      const topRim = lctx.createLinearGradient(0, 28, 0, 130);
      topRim.addColorStop(0, 'rgba(255,248,218,0.56)');
      topRim.addColorStop(1, 'rgba(255,248,218,0)');
      lctx.fillStyle = topRim;
      lctx.fillRect(0, 0, 1024, 150);
      lctx.restore();

      // Chunky 3D cream-white "WOBBLE" / "ANIMALS" lettering
      const drawWord = (text: string, y: number, fontSize: number) => {
        lctx.font = `900 ${fontSize}px Fredoka, "Arial Black", Impact, sans-serif`;
        lctx.textAlign = 'center';
        lctx.textBaseline = 'middle';
        lctx.lineJoin = 'round';
        // Thick 3D tan shadow extrusion
        for (let d = 16; d >= 2; d -= 2) {
          lctx.fillStyle = d > 8 ? '#874f16' : '#ba7b32';
          lctx.fillText(text, 512 + d * 0.14, y + d);
        }
        lctx.lineWidth = 10;
        lctx.strokeStyle = '#874f16';
        lctx.strokeText(text, 512, y);
        const txtGrad = lctx.createLinearGradient(0, y - fontSize * 0.45, 0, y + fontSize * 0.45);
        txtGrad.addColorStop(0, '#fffef7');
        txtGrad.addColorStop(1, '#f3e3ba');
        lctx.fillStyle = txtGrad;
        lctx.fillText(text, 512, y);
      };
      drawWord('WOBBLE', 178, 178);
      drawWord('ANIMALS', 346, 186);
    }
    const logoTex = new THREE.CanvasTexture(logoCanvas);
    logoTex.colorSpace = THREE.SRGBColorSpace;
    logoTex.anisotropy = this.maxAnisotropy;
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(6.3, 3.15),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }),
    );
    plaque.position.set(0, 1.98, -1.05);
    this.showcaseGroup.add(plaque);

    this.scene.add(this.showcaseGroup);
    this.setShowcaseCharacter('corgi');

    this.bindEvents();
    this.lastTimeMs = performance.now();
    this.emitHud();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.loop();
  }

  public onAudioSettingsChange?: (settings: AudioSettings) => void;

  public setMuted(muted: boolean): void {
    const next = { ...this.audio.getSettings(), muted };
    this.audio.setSettings(next);
    saveAudioSettings(next);
  }

  public setAudioSettings(settings: AudioSettings): void {
    this.audio.setSettings(settings);
  }

  public previewAudioPreset(): void {
    this.audio.unlock();
    this.audio.playPresetPreview();
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public setSelectedCharacter(id: CharacterId): void {
    this.selectedCharacter = id;
    if (this.phase === 'title') {
      this.setShowcaseCharacter(id);
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.emitHud();
  }

  public setMap(mapId: MapId): void {
    this.mapId = mapId;
    this.emitHud();
  }

  private setShowcaseCharacter(id: CharacterId): void {
    if (this.showcaseRig) {
      this.showcaseGroup.remove(this.showcaseRig.root);
      disposeObject3D(this.showcaseRig.root);
      this.showcaseRig = null;
    }
    if (this.showcaseLeftRig) {
      this.showcaseGroup.remove(this.showcaseLeftRig.root);
      disposeObject3D(this.showcaseLeftRig.root);
      this.showcaseLeftRig = null;
    }
    if (this.showcaseRightRig) {
      this.showcaseGroup.remove(this.showcaseRightRig.root);
      disposeObject3D(this.showcaseRightRig.root);
      this.showcaseRightRig = null;
    }

    const spec = CHARACTER_MAP[id];
    // Centered hero plushie holding the iconic toy Frying Pan (paw face angled toward camera!)
    this.showcaseRig = buildCharacterRig(id, spec.ringColor, this.charTextures);
    this.showcaseRig.root.position.set(0, 0, 0.72);
    this.showcaseRig.root.rotation.y = 0.04;
    this.showcaseRig.baseRing.visible = false;
    const panMesh = buildWeaponMesh('pan', this.weaponTextures);
    panMesh.scale.setScalar(1.06);
    panMesh.position.set(-0.08, 0.64, 0.56);
    panMesh.rotation.set(-0.08, -0.14, -0.92);
    this.showcaseRig.root.add(panMesh);
    // Both arms reaching across the chest to hug the skillet handle
    this.showcaseRig.rightArmPivot.rotation.set(-0.92, 0.35, -0.42);
    this.showcaseRig.leftArmPivot.rotation.set(-0.82, -0.25, 0.52);
    this.showcaseGroup.add(this.showcaseRig.root);

    // Goofy flopped KO'd sidekick tucked snugly on the left under the plaque
    const leftId: CharacterId = id === 'croc' ? 'dino' : 'croc';
    this.showcaseLeftRig = buildCharacterRig(leftId, CHARACTER_MAP[leftId].ringColor, this.charTextures);
    this.showcaseLeftRig.baseRing.visible = false;
    this.showcaseLeftRig.root.position.set(-1.02, 0.34, -0.18);
    this.showcaseLeftRig.root.rotation.set(-0.14, 0.28, 1.5);
    this.showcaseLeftRig.root.scale.setScalar(0.76);
    this.showcaseLeftRig.leftArmPivot.rotation.z = 0.85;
    this.showcaseLeftRig.rightArmPivot.rotation.z = -0.55;
    this.showcaseGroup.add(this.showcaseLeftRig.root);

    // Snoozing plushie sidekick tucked snugly on the right under the plaque
    const rightId: CharacterId = id === 'otter' ? 'bunny' : 'otter';
    this.showcaseRightRig = buildCharacterRig(rightId, CHARACTER_MAP[rightId].ringColor, this.charTextures);
    this.showcaseRightRig.baseRing.visible = false;
    this.showcaseRightRig.root.position.set(1.0, 0.32, -0.24);
    this.showcaseRightRig.root.rotation.set(0.14, -0.28, -1.52);
    this.showcaseRightRig.root.scale.setScalar(0.74);
    this.showcaseRightRig.rightArmPivot.rotation.z = -0.45;
    this.showcaseGroup.add(this.showcaseRightRig.root);

    this.showcasePopScale = 0.84;

    // Bright sunny sky background matching classic outdoor arena look
    this.scene.background = new THREE.Color('#66bff4');
    this.scene.fog = new THREE.Fog('#c2e8fc', 16, 42);
  }

  public setControls(cfg: ControlConfig): void {
    this.controls = cfg;
    this.emitHud();
  }

  public setInputSuspended(suspended: boolean): void {
    this.inputSuspended = suspended;
    if (suspended) {
      this.keys.clear();
      this.justPressed.clear();
      this.clearInputBuffers();
    }
  }

  private clearInputBuffers(): void {
    this.jumpBuffer = 0;
    this.punchBuffer = 0;
    this.dropkickBuffer = 0;
    this.grabBuffer = 0;
    this.p2JumpBuffer = 0;
    this.p2PunchBuffer = 0;
    this.p2DropkickBuffer = 0;
    this.mousePunchQueued = false;
    this.mouseDropkickQueued = false;
  }

  public setTotalRounds(rounds: number): void {
    this.totalRounds = clampTotalRounds(rounds);
    this.emitHud();
  }

  public startMatch(
    characterId?: CharacterId,
    mapId?: MapId,
    mode?: GameMode,
    totalRounds?: number,
  ): void {
    this.audio.unlock();
    this.clearPodium();
    this.netClient = null;
    this.onlineRoom = null;
    this.onlineYouId = null;
    this.onlineIsHost = false;
    this.onlineSlotIsHuman.clear();
    this.onlineSlotNames.clear();
    this.remoteInputs.clear();
    this.guestTargets.clear();

    if (characterId) this.selectedCharacter = characterId;
    if (mapId) this.mapId = mapId;
    if (mode && mode !== 'online') this.mode = mode;
    if (totalRounds !== undefined) this.totalRounds = clampTotalRounds(totalRounds);
    this.roundNumber = 1;
    this.matchWinnerName = null;
    this.matchWinnerCharacter = null;

    this.showcaseGroup.visible = false;
    this.rebuildArena();
    this.spawnFighters(true);
    this.beginRoundCountdown();
    this.keys.clear();
    this.justPressed.clear();
    this.clearInputBuffers();
    this.setBodyState('playing');
    this.emitHud();
  }

  public startOnlineMatch(room: OnlineRoomInfo, youId: string, client: PartyNetClient): void {
    this.audio.unlock();
    this.clearPodium();
    this.mode = 'online';
    this.mapId = room.mapId;
    this.onlineRoom = room;
    this.onlineYouId = youId;
    this.onlineIsHost = room.hostId === youId;
    this.netClient = client;
    this.remoteInputs.clear();
    this.guestTargets.clear();
    this.guestWeaponTargets.clear();
    this.onlineSlotIsHuman.clear();
    this.onlineSlotNames.clear();

    const me = room.players.find((p) => p.id === youId);
    this.onlineLocalSlot = me?.slot ?? 1;
    if (me) this.selectedCharacter = me.characterId;

    for (const p of room.players) {
      this.onlineSlotIsHuman.set(p.slot, true);
      this.onlineSlotNames.set(p.slot, p.name);
    }

    this.roundNumber = 1;
    this.totalRounds = clampTotalRounds(room.totalRounds ?? PHYSICS_CONFIG.totalRounds);
    this.matchWinnerName = null;
    this.matchWinnerCharacter = null;

    this.showcaseGroup.visible = false;
    this.rebuildArena();
    this.spawnFighters(true);
    this.beginRoundCountdown();
    this.keys.clear();
    this.justPressed.clear();
    this.clearInputBuffers();
    this.setBodyState('playing');
    this.emitHud();
  }

  public applyRemoteInput(slot: 1 | 2 | 3 | 4, input: FighterInput): void {
    if (!this.onlineIsHost || !input) return;
    this.remoteInputs.set(slot, input);
  }

  public handlePeerLeft(playerId: string): void {
    if (!this.onlineRoom) return;
    const leaving = this.onlineRoom.players.find((p) => p.id === playerId);
    if (leaving) {
      this.onlineSlotIsHuman.set(leaving.slot, false);
      const fe = this.fighters.find((f) => f.state.playerSlot === leaving.slot);
      if (fe) {
        fe.state.isPlayer = false;
        fe.state.isLocalPlayer = false;
        fe.state.name = `${CHARACTER_MAP[fe.state.characterId].name} (Bot)`;
      }
      this.remoteInputs.delete(leaving.slot);
    }
    this.onlineRoom = {
      ...this.onlineRoom,
      players: this.onlineRoom.players.filter((p) => p.id !== playerId),
    };
  }

  public applySyncedState(state: SyncedMatchState): void {
    if (this.mode !== 'online' || this.onlineIsHost) return;
    const prevMap = this.mapId;
    if (state.mapId && state.mapId !== prevMap) {
      this.mapId = state.mapId;
      this.rebuildArena();
    }
    const prevPhase = this.phase;
    this.phase = state.phase;
    this.roundNumber = state.roundNumber;
    if (typeof state.totalRounds === 'number') {
      this.totalRounds = clampTotalRounds(state.totalRounds);
    }
    this.countdownTimer = state.countdownTimer;
    this.roundElapsed = state.roundElapsed;
    this.hazardActive = state.hazardActive;
    this.hazardWarning = state.hazardWarning;
    this.hitBanner = state.hitBanner;
    this.roundWinnerName = state.roundWinnerName;
    this.roundWinnerCharacter = state.roundWinnerCharacter;
    this.matchWinnerName = state.matchWinnerName;
    this.matchWinnerCharacter = state.matchWinnerCharacter;

    // Ensure matching fighter count & character rigs
    for (const sf of state.fighters) {
      let fe = this.fighters.find((f) => f.state.playerSlot === sf.slot);
      if (!fe) {
        const spec = CHARACTERS[(sf.slot - 1) % CHARACTERS.length];
        const ringColor = PLAYER_RING_COLORS[(sf.slot - 1) % PLAYER_RING_COLORS.length];
        const rig = buildCharacterRig(spec.id, ringColor, this.charTextures);
        this.scene.add(rig.root);
        fe = {
          state: {
            id: sf.id,
            name: this.onlineSlotNames.get(sf.slot) ?? spec.name,
            characterId: spec.id,
            isPlayer: Boolean(this.onlineSlotIsHuman.get(sf.slot)),
            isLocalPlayer: sf.slot === this.onlineLocalSlot,
            playerSlot: sf.slot,
            ringColor,
            x: sf.x,
            y: sf.y,
            z: sf.z,
            vx: sf.vx,
            vy: sf.vy,
            vz: sf.vz,
            yaw: sf.ry,
            grounded: true,
            hp: sf.hp,
            maxHp: 100,
            stamina: sf.stamina,
            maxStamina: 100,
            exhausted: Boolean(sf.ex),
            koTimer: sf.state === 'ko' ? 1 : 0,
            balanceStrength: 1,
            hitFlash: sf.hf ?? 0,
            alive: sf.state !== 'out',
            heldWeaponId: sf.w ?? null,
            grabbedFighterId: sf.g ?? null,
            dropkickTimer: sf.state === 'dropkick' ? 0.25 : 0,
            punchAnim: sf.pa ?? 0,
            grabAnim: sf.ga ?? 0,
            attackCooldown: 0,
            wobblePhase: sf.wp ?? 0,
            wobbleAmp: sf.wa ?? 0,
            roundsWon: sf.rw ?? 0,
            kosDealt: sf.kd ?? 0,
            aiState: 'roam',
            aiDecisionTimer: 0,
            aiTargetId: null,
            aiRoamX: 0,
            aiRoamZ: 0,
          },
          rig,
          heldMesh: null,
          heldWeaponDurability: 0,
          squashX: 1,
          squashY: 1,
          bodyPitch: 0,
          bodyRoll: 0,
          fallAngle: 0,
          wasGrounded: true,
          dustTimer: 0,
        };
        this.fighters.push(fe);
      }
      const st = fe.state;
      st.id = sf.id;
      st.isLocalPlayer = sf.slot === this.onlineLocalSlot;
      st.vx = sf.vx;
      st.vy = sf.vy;
      st.vz = sf.vz;
      st.hp = sf.hp;
      st.stamina = sf.stamina;
      st.exhausted = Boolean(sf.ex);
      st.koTimer = sf.state === 'ko' ? 1 : 0;
      st.hitFlash = sf.hf ?? 0;
      st.alive = sf.state !== 'out';
      st.grabbedFighterId = sf.g ?? null;
      st.dropkickTimer = sf.state === 'dropkick' ? 0.25 : 0;
      st.punchAnim = sf.pa ?? 0;
      st.grabAnim = sf.ga ?? 0;
      st.wobblePhase = sf.wp ?? 0;
      st.wobbleAmp = sf.wa ?? 0;
      st.roundsWon = sf.rw ?? 0;
      st.kosDealt = sf.kd ?? 0;
      const nextWeapon = sf.w ?? null;
      if (st.heldWeaponId !== nextWeapon) {
        this.clearHeldWeapon(fe);
        if (nextWeapon) {
          st.heldWeaponId = nextWeapon;
          fe.heldMesh = buildWeaponMesh(nextWeapon, this.weaponTextures);
          fe.rig.weaponSocket.add(fe.heldMesh);
        }
      }
      this.guestTargets.set(sf.slot, { x: sf.x, y: sf.y, z: sf.z, yaw: sf.ry });
    }

    // Sync world weapons (lightweight diff by id + target interpolation)
    const aliveIds = new Set(state.weapons.map((w) => w.id));
    for (let i = this.weapons.length - 1; i >= 0; i--) {
      if (!aliveIds.has(this.weapons[i].id)) {
        const w = this.weapons[i];
        this.guestWeaponTargets.delete(w.id);
        this.scene.remove(w.mesh);
        disposeObject3D(w.mesh);
        if (w.dropShadow) {
          this.scene.remove(w.dropShadow);
          disposeObject3D(w.dropShadow);
        }
        this.weapons.splice(i, 1);
      }
    }
    for (const sw of state.weapons) {
      let localW = this.weapons.find((w) => w.id === sw.id);
      if (!localW) {
        const mesh = buildWeaponMesh(sw.weaponId, this.weaponTextures);
        mesh.scale.setScalar(1.24);
        let parachute: THREE.Group | null = null;
        let dropShadow: THREE.Mesh | null = null;
        if (sw.fallingWithChute) {
          parachute = buildParachuteMesh();
          mesh.add(parachute);
          dropShadow = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.65, 16),
            new THREE.MeshBasicMaterial({
              color: sw.weaponId === 'bomb' ? 0xff453a : 0x1d2633,
              transparent: true,
              opacity: 0.62,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          dropShadow.rotation.x = -Math.PI * 0.5;
          this.scene.add(dropShadow);
        }
        mesh.position.set(sw.x, sw.y, sw.z);
        mesh.rotation.y = sw.rotY;
        this.scene.add(mesh);
        localW = {
          id: sw.id,
          weaponId: sw.weaponId,
          mesh,
          parachute,
          dropShadow,
          x: sw.x,
          y: sw.y,
          z: sw.z,
          vx: 0,
          vy: 0,
          vz: 0,
          rotY: sw.rotY,
          durability: 1,
          ownerId: null,
          fuseTimer: sw.fuseTimer,
          lastBeepSec: 6,
          fallingWithChute: sw.fallingWithChute,
        };
        this.weapons.push(localW);
      }
      localW.fuseTimer = sw.fuseTimer;
      if (!sw.fallingWithChute && localW.fallingWithChute) {
        localW.fallingWithChute = false;
        if (localW.parachute) {
          localW.mesh.remove(localW.parachute);
          disposeObject3D(localW.parachute);
          localW.parachute = null;
        }
        if (localW.dropShadow) {
          this.scene.remove(localW.dropShadow);
          disposeObject3D(localW.dropShadow);
          localW.dropShadow = null;
        }
      }
      this.guestWeaponTargets.set(sw.id, { x: sw.x, y: sw.y, z: sw.z, rotY: sw.rotY });
    }

    if (prevPhase !== 'gameover' && state.phase === 'gameover') {
      this.enterPodiumShowcase();
      this.setBodyState('gameover');
    } else if (state.phase !== 'gameover' && this.podiumBundle) {
      this.clearPodium();
    }
    this.emitHud();
  }

  public playSyncedSfx(event: string): void {
    switch (event) {
      case 'jump': this.audio.playJump(); break;
      case 'hit': this.audio.playHit(null, false); break;
      case 'hit_pan': this.audio.playHit('pan', true); break;
      case 'dropkick_whoosh': this.audio.playDropkickWhoosh(); break;
      case 'dropkick_hit': this.audio.playHit('dropkick', true); break;
      case 'ko': this.audio.playKO(); break;
      case 'explosion': this.audio.playExplosion(); break;
      case 'victory': this.audio.playVictory(); break;
      case 'boing': this.audio.playBumperBoing(); break;
      case 'pickup': this.audio.playPickup(); break;
      case 'grab': this.audio.playGrab(); break;
      case 'throw': this.audio.playThrow(); break;
    }
  }

  private emitSfx(event: string): void {
    if (this.mode === 'online' && this.onlineIsHost && this.netClient) {
      this.netClient.sendSfxEvent(event);
    }
  }

  public returnToTitle(): void {
    this.clearPodium();
    this.clearArenaEntities();
    if (this.arena) {
      this.scene.remove(this.arena.group);
      this.arena = null;
    }
    this.netClient = null;
    this.onlineRoom = null;
    this.onlineIsHost = false;
    this.phase = 'title';
    this.showcaseGroup.visible = true;
    this.setShowcaseCharacter(this.selectedCharacter);
    this.hemiLight.intensity = 0.64;
    this.keyLight.intensity = 1.52;
    this.setBodyState('title');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.mode === 'online') return; // Online matches cannot pause everyone mid-fight
    if (this.phase === 'playing' || this.phase === 'countdown') {
      this.phaseBeforePause = this.phase;
      this.phase = 'paused';
      this.setBodyState('paused');
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = this.phaseBeforePause;
      this.keys.clear();
      this.clearInputBuffers();
      this.lastTimeMs = performance.now();
      this.setBodyState('playing');
      this.emitHud();
    }
  }

  public restartRound(): void {
    if (this.mode === 'online' && !this.onlineIsHost) return;
    this.audio.unlock();
    this.clearPodium();
    this.rebuildArena();
    this.spawnFighters(false);
    this.beginRoundCountdown();
    this.keys.clear();
    this.justPressed.clear();
    this.clearInputBuffers();
    this.setBodyState('playing');
    this.emitHud();
  }

  private setBodyState(state: string): void {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = state;
    }
    this.audio.setMusicPlaying(state === 'playing');
  }

  private rebuildArena(): void {
    if (this.arena) {
      this.scene.remove(this.arena.group);
      disposeObject3D(this.arena.group);
      this.arena = null;
    }
    this.arena = buildArena(this.mapId, this.maxAnisotropy, this.isSoftwareGl);
    this.scene.add(this.arena.group);

    if (this.mapId === 'toy_ring') {
      this.scene.background = new THREE.Color(0x7acdf7);
      this.scene.fog = new THREE.Fog(0xabe1fc, 28, 86);
      this.hemiLight.color.setHex(0xfff9ee);
      this.hemiLight.groundColor.setHex(0x4a9bd1);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xfff5de);
      this.keyLight.intensity = 1.75;
    } else if (this.mapId === 'broken_arrow') {
      this.scene.background = new THREE.Color(0x9ac6ed);
      this.scene.fog = new THREE.Fog(0xd8e8f7, 26, 78);
      this.hemiLight.color.setHex(0xe8f4ff);
      this.hemiLight.groundColor.setHex(0xffffff);
      this.hemiLight.intensity = 0.85;
      this.keyLight.color.setHex(0xfff7e6);
      this.keyLight.intensity = 1.75;
    } else if (this.mapId === 'ruins') {
      this.scene.background = new THREE.Color(0x9bd6aa);
      this.scene.fog = new THREE.Fog(0xc4e8b7, 30, 92);
      this.hemiLight.color.setHex(0xfff4d4);
      this.hemiLight.groundColor.setHex(0x4b7528);
      this.hemiLight.intensity = 0.68;
      this.keyLight.color.setHex(0xffeec9);
      this.keyLight.intensity = 1.42;
    } else {
      this.scene.background = new THREE.Color(0x5bbfd6);
      this.scene.fog = new THREE.Fog(0x8bd9e6, 24, 72);
      this.hemiLight.color.setHex(0xd4f6ff);
      this.hemiLight.groundColor.setHex(0x285c6c);
      this.hemiLight.intensity = 0.82;
      this.keyLight.color.setHex(0xfff4d6);
      this.keyLight.intensity = 1.7;
    }
  }

  private clearPodium(): void {
    if (this.podiumBundle) {
      this.scene.remove(this.podiumBundle.group);
      disposeObject3D(this.podiumBundle.group);
      this.podiumBundle = null;
    }
    for (const r of this.podiumRigs) {
      this.scene.remove(r.root);
      disposeObject3D(r.root);
    }
    this.podiumRigs = [];
  }

  private enterPodiumShowcase(): void {
    this.clearPodium();
    // Hide arena so the festive 3D Winner Podium takes center stage!
    if (this.arena) this.arena.group.visible = false;
    for (const f of this.fighters) f.rig.root.visible = false;
    for (const w of this.weapons) {
      w.mesh.visible = false;
      if (w.dropShadow) w.dropShadow.visible = false;
    }

    this.podiumBundle = buildWinnerPodium();
    this.scene.add(this.podiumBundle.group);
    this.scene.background = new THREE.Color(0x6ec7f7);
    this.scene.fog = new THREE.Fog(0x9bd7f7, 18, 52);

    const ranked = rankMatchStandings(this.fighters.map((f) => f.state)).slice(0, 3);
    for (let i = 0; i < ranked.length; i++) {
      const f = ranked[i];
      const pos = this.podiumBundle.standPositions[i];
      const rig = buildCharacterRig(f.characterId, f.ringColor, this.charTextures);
      rig.root.position.set(pos.x, pos.y, pos.z);
      rig.root.rotation.y = 0.08 * (i === 1 ? 1 : i === 2 ? -1 : 0);
      rig.contactShadow.position.y = 0.02;
      rig.baseRing.visible = false;
      rig.playerHalo.visible = f.isLocalPlayer;
      rig.playerHalo.position.y = 0.025;
      this.scene.add(rig.root);
      this.podiumRigs.push(rig);
    }
    this.spawnParticles(0, 4.2, 0, 32, 0xffe454, 6.5, 1.4, 1.2);
    this.spawnParticles(0, 4.2, 0, 24, 0xff6f9c, 6.0, 1.3, 1.1);
    this.confettiTimer = 0.55;
  }

  private stepPodiumAnimation(dt: number): void {
    const ranked = rankMatchStandings(this.fighters.map((f) => f.state)).slice(0, 3);
    for (let i = 0; i < this.podiumRigs.length; i++) {
      const rig = this.podiumRigs[i];
      const pos = this.podiumBundle?.standPositions[i];
      if (!pos) continue;
      const bounceSpeed = i === 0 ? 6.2 : 4.8;
      const bounceHeight = i === 0 ? 0.34 : i === 1 ? 0.2 : 0.14;
      const hop = Math.abs(Math.sin(this.simClock * bounceSpeed + i * 1.1)) * bounceHeight;
      rig.root.position.y = pos.y + hop;
      rig.leftArmPivot.rotation.x = -2.4 + Math.sin(this.simClock * 8 + i) * 0.45;
      rig.rightArmPivot.rotation.x = -2.4 - Math.sin(this.simClock * 8 + i) * 0.45;
      if (rig.tailPivot) rig.tailPivot.rotation.y = Math.sin(this.simClock * 9 + i) * 0.45;
      if (ranked[i]?.isLocalPlayer) {
        const pulse = 1 + Math.sin(this.simClock * 6) * 0.08;
        rig.playerHalo.scale.set(pulse, pulse, 1);
      }
    }
    this.confettiTimer -= dt;
    if (this.confettiTimer <= 0) {
      this.confettiTimer = 0.7;
      const colors = [0xffe454, 0xff6f4a, 0x58e0ff, 0x9bf257, 0xff6ea8];
      const col = colors[Math.floor(Math.random() * colors.length)];
      this.spawnParticles((Math.random() - 0.5) * 6, 4.6, (Math.random() - 0.5) * 2, 10, col, 4.5, 1.4, 1.0);
    }
    this.camera.position.lerp(_camDesiredPos.set(0, 3.6, 10.2), 1 - Math.exp(-4 * dt));
    this.camera.lookAt(_camTarget.set(0, 1.85, 0));
  }

  private clearArenaEntities(): void {
    for (const f of this.fighters) {
      this.scene.remove(f.rig.root);
      disposeObject3D(f.rig.root);
    }
    this.fighters = [];
    for (const w of this.weapons) {
      if (w.parachute) w.mesh.remove(w.parachute);
      this.scene.remove(w.mesh);
      disposeObject3D(w.mesh);
      if (w.dropShadow) {
        this.scene.remove(w.dropShadow);
        disposeObject3D(w.dropShadow);
      }
    }
    this.weapons = [];
    this.guestWeaponTargets.clear();
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      disposeObject3D(p.mesh);
    }
    this.projectiles = [];
  }

  private spawnFighters(resetScores: boolean): void {
    const prevWins = new Map<number, { wins: number; kos: number }>();
    if (!resetScores) {
      for (const f of this.fighters) {
        prevWins.set(f.state.id, { wins: f.state.roundsWon, kos: f.state.kosDealt });
      }
    }
    this.clearArenaEntities();

    let poolIds: CharacterId[] = [];
    if (!resetScores && this.matchRosterIds.length === 4) {
      poolIds = [...this.matchRosterIds];
    } else {
      const allIds = CHARACTERS.map((c) => c.id);
      if (this.mode === 'online' && this.onlineRoom) {
        const taken: CharacterId[] = [];
        const bySlot = new Map<number, CharacterId>();
        for (const p of this.onlineRoom.players) {
          bySlot.set(p.slot, p.characterId);
          taken.push(p.characterId);
        }
        const needed = 4 - bySlot.size;
        const randomBots = pickDistinctBotCharacters(taken, allIds, needed);
        let botCursor = 0;
        for (let slot = 1; slot <= 4; slot++) {
          if (bySlot.has(slot)) {
            poolIds.push(bySlot.get(slot)!);
          } else {
            poolIds.push(randomBots[botCursor++] ?? allIds[(slot - 1) % allIds.length]);
          }
        }
      } else {
        const bots = pickDistinctBotCharacters([this.selectedCharacter], allIds, 3);
        poolIds = [this.selectedCharacter, ...bots];
      }
      this.matchRosterIds = [...poolIds];
    }

    for (let i = 0; i < 4; i++) {
      const slot = (i + 1) as 1 | 2 | 3 | 4;
      const charId = poolIds[i];
      const spec = CHARACTER_MAP[charId];
      const ringColor = PLAYER_RING_COLORS[i];
      const rig = buildCharacterRig(charId, ringColor, this.charTextures);
      const [sx, sz] = SPAWN_POSITIONS[i];
      rig.root.position.set(sx, 0.25, sz);
      this.scene.add(rig.root);

      const id = i + 1;
      let isHuman = false;
      let isLocalPlayer = false;
      let label = spec.name;

      if (this.mode === 'online') {
        isHuman = Boolean(this.onlineSlotIsHuman.get(slot));
        isLocalPlayer = slot === this.onlineLocalSlot;
        label = this.onlineSlotNames.get(slot) ?? `${spec.name} (Bot)`;
      } else {
        isHuman = i === 0 || (this.mode === '2p' && i === 1);
        isLocalPlayer = i === 0;
        label = i === 0 ? `${spec.name} P1` : this.mode === '2p' && i === 1 ? `${spec.name} P2` : spec.name;
      }

      const saved = prevWins.get(id);

      this.fighters.push({
        state: {
          id,
          name: label,
          characterId: charId,
          isPlayer: isHuman,
          isLocalPlayer,
          playerSlot: slot,
          ringColor,
          x: sx,
          y: 0.25,
          z: sz,
          vx: 0,
          vy: 0,
          vz: 0,
          yaw: Math.atan2(-sx, -sz),
          grounded: true,
          hp: 100,
          maxHp: 100,
          stamina: 100,
          maxStamina: 100,
          exhausted: false,
          koTimer: 0,
          balanceStrength: 1,
          hitFlash: 0,
          alive: true,
          heldWeaponId: null,
          grabbedFighterId: null,
          attackCooldown: 0,
          dropkickTimer: 0,
          punchAnim: 0,
          grabAnim: 0,
          aiState: 'roam',
          aiDecisionTimer: 0,
          aiTargetId: null,
          aiRoamX: 0,
          aiRoamZ: 0,
          wobblePhase: i * 1.4,
          wobbleAmp: 0,
          roundsWon: saved ? saved.wins : 0,
          kosDealt: saved ? saved.kos : 0,
        },
        rig,
        heldMesh: null,
        heldWeaponDurability: 0,
        squashX: 1,
        squashY: 1,
        bodyPitch: 0,
        bodyRoll: 0,
        fallAngle: 0,
        wasGrounded: true,
        dustTimer: 0,
      });
    }

    // Immediate parachute drop of 3 varied equipment items so players experience the full toy arsenal right away!
    const roundSeed = (this.roundNumber - 1) * 3;
    const starterPool: WeaponId[] = [
      'shovel',
      'racket',
      'crossbow',
      'taser',
      'bat',
      'boomerang',
      'plunger',
      'nunchucks',
      'pan',
      'lollipop',
      'hammer',
      'bomb',
    ];
    const w0 = starterPool[roundSeed % starterPool.length];
    const w1 = starterPool[(roundSeed + 1) % starterPool.length];
    const w2 = starterPool[(roundSeed + 2) % starterPool.length];
    this.spawnWeapon(w0, -4.0, 8.2, -1.6, true);
    this.spawnWeapon(w1, 0.2, 9.6, 2.2, true);
    this.spawnWeapon(w2, 4.2, 8.9, -1.4, true);
  }

  private beginRoundCountdown(): void {
    this.phase = 'countdown';
    this.countdownTimer = 2.4;
    this.lastCountdownInt = 4;
    this.roundElapsed = 0;
    this.roundEndTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.weaponSpawnTimer = 5.5;
    this.hazardTimer = 7.5;
    this.hazardActive = false;
    this.hazardActiveTimer = 0;
    this.hazardWarning = '';
    this.arenaTiltZ = 0;
    this.arenaWindX = 0;
    this.suddenDeathAnnounced = false;
    this.hitBanner = null;
    this.hitBannerTimer = 0;
    this.roundWinnerName = null;
    this.roundWinnerCharacter = null;
    this.clearInputBuffers();
    if (this.arena) {
      this.arena.group.visible = true;
      this.arena.shrinkPlatformGroup.scale.set(1, 1, 1);
      this.arena.shrinkPlatformGroup.position.x = 0;
      this.arena.hazardRingMesh.visible = false;
    }
  }

  private spawnWeapon(
    weaponId: WeaponId,
    x: number,
    y: number,
    z: number,
    withParachute = false,
  ): void {
    const spec = WEAPON_MAP[weaponId];
    const mesh = buildWeaponMesh(weaponId, this.weaponTextures);
    mesh.scale.setScalar(1.24);
    mesh.position.set(x, y, z);

    let parachute: THREE.Group | null = null;
    let dropShadow: THREE.Mesh | null = null;
    if (withParachute) {
      parachute = buildParachuteMesh();
      mesh.add(parachute);

      dropShadow = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.65, 24),
        new THREE.MeshBasicMaterial({
          color: weaponId === 'bomb' ? 0xff453a : 0x1d2633,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      dropShadow.rotation.x = -Math.PI * 0.5;
      dropShadow.position.set(x, 0.04, z);
      this.scene.add(dropShadow);
    }

    this.scene.add(mesh);
    this.weapons.push({
      id: this.nextEntityId++,
      weaponId,
      mesh,
      parachute,
      dropShadow,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      rotY: Math.random() * Math.PI * 2,
      durability: spec.durability,
      ownerId: null,
      fuseTimer: weaponId === 'bomb' ? 5.2 : 0,
      lastBeepSec: 6,
      fallingWithChute: withParachute,
    });
  }

  private spawnParticles(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed: number,
    life = 0.55,
    size = 1.0,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.65;
      const spd = speed * (0.45 + Math.random() * 0.8);
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(theta) * Math.sin(phi) * spd;
      slot.vy = Math.cos(phi) * spd * 0.9 + 1.2;
      slot.vz = Math.sin(theta) * Math.sin(phi) * spd;
      slot.life = life * (0.7 + Math.random() * 0.5);
      slot.maxLife = slot.life;
      slot.scale = size * (0.65 + Math.random() * 0.7);
      slot.color.setHex(colorHex);
    }
  }

  private showBanner(text: string): void {
    this.hitBanner = text;
    this.hitBannerTimer = 1.25;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handlePointerMove);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputSuspended) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    const code = e.code;
    const p1 = this.controls.p1;
    const p2 = this.controls.p2;
    if (
      ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)
    ) {
      e.preventDefault();
    }
    this.audio.unlock();
    if (!this.keys.has(code)) {
      this.justPressed.add(code);
      // Buffer action inputs for crisp, forgiving feel!
      const buf = PHYSICS_CONFIG.inputBufferSec;
      if (code === p1.jump) this.jumpBuffer = buf;
      if (code === p1.punch) this.punchBuffer = buf;
      if (code === p1.dropkick) this.dropkickBuffer = buf;
      if (code === p1.grab || code === 'KeyE') this.grabBuffer = buf;
      if (this.mode === '2p') {
        if (code === p2.jump || code === 'ShiftLeft') this.p2JumpBuffer = buf;
        if (code === p2.punch) this.p2PunchBuffer = buf;
        if (code === p2.dropkick) this.p2DropkickBuffer = buf;
      }
    }
    this.keys.add(code);

    if (code === 'KeyM') {
      const next = { ...this.audio.getSettings(), muted: !this.audio.muted };
      this.audio.setSettings(next);
      saveAudioSettings(next);
      this.onAudioSettingsChange?.(next);
    } else if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'countdown' || this.phase === 'paused') {
        this.togglePause();
      }
    } else if (code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      this.restartRound();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerMove = (e: MouseEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNormX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNormY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.inputSuspended || this.phase !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    this.audio.unlock();
    if (e.button === 0) {
      this.mousePunchQueued = true;
      this.punchBuffer = PHYSICS_CONFIG.inputBufferSec;
    }
    if (e.button === 2) {
      this.mouseDropkickQueued = true;
      this.dropkickBuffer = PHYSICS_CONFIG.inputBufferSec;
    }
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') e.preventDefault();
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.justPressed.clear();
    this.clearInputBuffers();
    this.lastTimeMs = performance.now();
  };

  private readPlayerInput(slot: 1 | 2): FighterInput {
    let moveX = 0;
    let moveZ = 0;
    let jump = false;
    let punch = false;
    let dropkick = false;
    let grab = false;
    let sprint = false;

    if (slot === 1) {
      const b = this.controls.p1;
      if (this.keys.has(b.left) || (this.mode !== '2p' && this.keys.has('ArrowLeft'))) moveX -= 1;
      if (this.keys.has(b.right) || (this.mode !== '2p' && this.keys.has('ArrowRight'))) moveX += 1;
      if (this.keys.has(b.up) || (this.mode !== '2p' && this.keys.has('ArrowUp'))) moveZ -= 1;
      if (this.keys.has(b.down) || (this.mode !== '2p' && this.keys.has('ArrowDown'))) moveZ += 1;
      jump = this.jumpBuffer > 0 || this.justPressed.has(b.jump);
      punch = this.punchBuffer > 0 || this.justPressed.has(b.punch) || this.mousePunchQueued;
      dropkick = this.dropkickBuffer > 0 || this.justPressed.has(b.dropkick) || this.mouseDropkickQueued;
      grab = this.keys.has(b.grab) || this.keys.has('KeyE') || this.grabBuffer > 0;
      sprint = this.keys.has('KeyQ');
      this.mousePunchQueued = false;
      this.mouseDropkickQueued = false;
    } else {
      const b = this.controls.p2;
      if (this.keys.has(b.left)) moveX -= 1;
      if (this.keys.has(b.right)) moveX += 1;
      if (this.keys.has(b.up)) moveZ -= 1;
      if (this.keys.has(b.down)) moveZ += 1;
      jump = this.p2JumpBuffer > 0 || this.justPressed.has(b.jump) || this.justPressed.has('ShiftLeft');
      punch = this.p2PunchBuffer > 0 || this.justPressed.has(b.punch);
      dropkick = this.p2DropkickBuffer > 0 || this.justPressed.has(b.dropkick);
      grab = this.keys.has(b.grab);
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 1) {
      moveX /= len;
      moveZ /= len;
    }
    return { moveX, moveZ, jump, punch, dropkick, grab, sprint };
  }

  private loop = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimeMs) / 1000);
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);
    this.simClock += dt;

    if (this.phase === 'title') {
      this.stepShowcase(dt);
    } else if (this.phase !== 'paused') {
      this.stepArenaFrame(dt);
    }

    this.stepParticles(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.2) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepShowcase(dt: number): void {
    if (!this.showcaseRig) return;
    this.showcasePopScale = THREE.MathUtils.damp(this.showcasePopScale, 1, 10, dt);
    const breath = Math.sin(this.simClock * 2.5) * 0.025;
    this.showcaseRig.root.scale.set(
      this.showcasePopScale * (1 - breath * 0.4),
      this.showcasePopScale * (1 + breath),
      this.showcasePopScale * (1 - breath * 0.4),
    );
    const targetYaw = 0.06 + this.pointerNormX * 0.28;
    this.showcaseRig.root.rotation.y = THREE.MathUtils.damp(
      this.showcaseRig.root.rotation.y,
      targetYaw,
      5,
      dt,
    );
    this.showcaseRig.headPivot.rotation.y = THREE.MathUtils.damp(
      this.showcaseRig.headPivot.rotation.y,
      this.pointerNormX * 0.22,
      7,
      dt,
    );
    this.showcaseRig.headPivot.rotation.x = THREE.MathUtils.damp(
      this.showcaseRig.headPivot.rotation.x,
      this.pointerNormY * 0.1,
      7,
      dt,
    );
    if (this.showcaseRig.tailPivot) {
      this.showcaseRig.tailPivot.rotation.y = Math.sin(this.simClock * 5.2) * 0.35;
    }
    if (this.showcaseLeftRig) {
      const s = 0.76 + Math.sin(this.simClock * 1.8) * 0.018;
      this.showcaseLeftRig.root.scale.set(0.76, s, 0.76);
      this.showcaseLeftRig.headPivot.rotation.z = Math.sin(this.simClock * 2.2) * 0.08;
    }
    if (this.showcaseRightRig) {
      const s = 0.74 + Math.sin(this.simClock * 1.4 + 1.2) * 0.02;
      this.showcaseRightRig.root.scale.set(0.74, s, 0.74);
    }
    for (let i = 0; i < this.showcaseClouds.length; i++) {
      const c = this.showcaseClouds[i];
      c.position.x += dt * (0.28 + (i % 3) * 0.08);
      if (c.position.x > 11) c.position.x = -11;
    }
    // Slight camera parallax looking cleanly across the wooden dock into the sunny sky
    this.camera.position.set(this.pointerNormX * 0.3, 1.24 + this.pointerNormY * -0.08, 5.85);
    this.camera.lookAt(0, 1.08, 0);
  }

  private stepArenaFrame(dt: number): void {
    // Tick input buffers down smoothly
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.punchBuffer = Math.max(0, this.punchBuffer - dt);
    this.dropkickBuffer = Math.max(0, this.dropkickBuffer - dt);
    this.grabBuffer = Math.max(0, this.grabBuffer - dt);
    this.p2JumpBuffer = Math.max(0, this.p2JumpBuffer - dt);
    this.p2PunchBuffer = Math.max(0, this.p2PunchBuffer - dt);
    this.p2DropkickBuffer = Math.max(0, this.p2DropkickBuffer - dt);

    if (this.hitBannerTimer > 0) {
      this.hitBannerTimer -= dt;
      if (this.hitBannerTimer <= 0) this.hitBanner = null;
    }
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    const map = MAP_MAP[this.mapId];

    // Arena ambience (always runs even for online guests!)
    if (this.arena) {
      for (const prop of this.arena.propellers) prop.rotation.z += dt * 18;
      for (const c of this.arena.clouds) {
        c.position.x -= dt * 1.4;
        if (c.position.x < -46) c.position.x = 46;
      }
      if (this.arena.oceanTex) {
        this.arena.oceanTex.offset.x += dt * 0.04;
        this.arena.oceanTex.offset.y += dt * 0.025;
      }
      if (this.arena.cockpitDino) {
        this.arena.cockpitDino.rotation.z = Math.sin(this.simClock * 2.5) * 0.1;
      }
      this.arena.tiltGroup.rotation.z = THREE.MathUtils.damp(
        this.arena.tiltGroup.rotation.z,
        this.arenaTiltZ,
        3.5,
        dt,
      );
    }

    // Online guest mode: send input packets & smoothly interpolate host state!
    if (this.mode === 'online' && !this.onlineIsHost) {
      if (this.phase === 'gameover') {
        this.stepPodiumAnimation(dt);
        return;
      }
      this.guestInputAccum += dt;
      if (this.guestInputAccum >= 0.06 && this.netClient && this.phase === 'playing') {
        this.guestInputAccum = 0;
        const myInput = this.readPlayerInput(1);
        this.netClient.sendInput(myInput);
      }
      const alpha = Math.min(1, dt * 14);
      for (const fe of this.fighters) {
        const tgt = this.guestTargets.get(fe.state.playerSlot);
        if (tgt) {
          fe.state.x = THREE.MathUtils.lerp(fe.state.x, tgt.x, alpha);
          fe.state.y = THREE.MathUtils.lerp(fe.state.y, tgt.y, alpha);
          fe.state.z = THREE.MathUtils.lerp(fe.state.z, tgt.z, alpha);
          let diff = tgt.yaw - fe.state.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          fe.state.yaw += diff * alpha;
        }
      }
      for (const w of this.weapons) {
        const wt = this.guestWeaponTargets.get(w.id);
        if (wt) {
          w.x = THREE.MathUtils.lerp(w.x, wt.x, alpha);
          w.y = THREE.MathUtils.lerp(w.y, wt.y, alpha);
          w.z = THREE.MathUtils.lerp(w.z, wt.z, alpha);
          w.rotY = THREE.MathUtils.lerp(w.rotY, wt.rotY, alpha);
          w.mesh.position.set(w.x, w.y, w.z);
          w.mesh.rotation.y = w.rotY;
          if (w.dropShadow) {
            const s = THREE.MathUtils.clamp(1.3 - w.y * 0.08, 0.5, 1.3);
            w.dropShadow.scale.set(s, s, 1);
            w.dropShadow.position.set(w.x, 0.04, w.z);
          }
        }
      }
      const sr = computeShrinkRatio(this.roundElapsed);
      if (this.arena && map.shape === 'circle') {
        const sc = 1 - sr;
        this.arena.shrinkPlatformGroup.scale.set(sc, 1, sc);
        this.arena.hazardRingMesh.visible = sr > 0;
        this.arena.hazardRingMesh.scale.set(map.radius * sc, map.radius * sc, 1);
      }
      this.animateAllRigs(dt);
      this.updateDynamicCamera(dt);
      this.justPressed.clear();
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateDynamicCamera(dt);
      return;
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const cur = Math.ceil(this.countdownTimer);
      if (cur < this.lastCountdownInt && cur >= 0) {
        this.lastCountdownInt = cur;
        this.audio.playCountdown(cur === 0);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'playing';
        this.showBanner('GO!');
        this.emitHud();
      }
      this.stepWorldWeapons(dt, map);
      this.animateAllRigs(dt);
      this.updateDynamicCamera(dt);
      this.justPressed.clear();
      this.broadcastOnlineState(dt);
      return;
    }

    if (this.phase === 'round_end') {
      this.roundEndTimer -= dt;
      this.animateAllRigs(dt);
      this.updateDynamicCamera(dt);
      if (this.roundEndTimer <= 0) {
        this.roundNumber += 1;
        this.rebuildArena();
        this.spawnFighters(false);
        this.beginRoundCountdown();
        this.emitHud();
      }
      this.broadcastOnlineState(dt);
      return;
    }

    if (this.phase === 'gameover') {
      this.stepPodiumAnimation(dt);
      this.broadcastOnlineState(dt);
      return;
    }

    this.roundElapsed += dt;
    const shrinkRatio = computeShrinkRatio(this.roundElapsed);
    const suddenDeath = shrinkRatio > 0;
    if (suddenDeath && !this.suddenDeathAnnounced) {
      this.suddenDeathAnnounced = true;
      this.showBanner('SUDDEN DEATH!');
      this.trauma = Math.min(1, this.trauma + 0.45);
    }

    if (this.arena) {
      const scale = 1 - shrinkRatio;
      this.arena.hazardRingMesh.visible = suddenDeath;
      if (map.shape === 'circle') {
        const effR = map.radius * scale;
        this.arena.hazardRingMesh.scale.set(effR, effR, 1);
        this.arena.shrinkPlatformGroup.scale.set(scale, 1, scale);
        if (this.arena.edgeTrimMat) {
          if (suddenDeath) {
            const flash = 0.5 + 0.5 * Math.sin(this.simClock * 16);
            this.arena.edgeTrimMat.color.setHex(0xff2a20);
            this.arena.edgeTrimMat.emissive.setHex(0xff2a20);
            this.arena.edgeTrimMat.emissiveIntensity = flash * 1.1;
            this.arena.shrinkPlatformGroup.position.x = Math.sin(this.simClock * 40) * 0.08;
          } else {
            this.arena.edgeTrimMat.color.setHex(0xff5f3b);
            this.arena.edgeTrimMat.emissive.setHex(0x000000);
            this.arena.edgeTrimMat.emissiveIntensity = 0;
            this.arena.shrinkPlatformGroup.position.x = 0;
          }
        }
      } else {
        this.arena.hazardRingMesh.scale.set(map.halfWidth * scale, map.halfDepth * scale, 1);
      }
    }

    this.stepArenaHazard(dt);

    // Periodic parachute drops drawn fairly from all 12 toy equipment items (max 3 active)!
    this.weaponSpawnTimer -= dt;
    if (this.weaponSpawnTimer <= 0 && this.weapons.length < MAX_DROPPED_WEAPONS) {
      this.weaponSpawnTimer = 4.6;
      const roll = Math.random();
      const wid: WeaponId = roll < 0.14 ? 'bomb' : WEAPONS[Math.floor(Math.random() * WEAPONS.length)].id;
      const angle = Math.random() * Math.PI * 2;
      const maxR = (map.shape === 'circle' ? map.radius : Math.min(map.halfWidth, map.halfDepth)) * (1 - shrinkRatio) * 0.65;
      const dist = Math.random() * maxR;
      this.spawnWeapon(wid, Math.cos(angle) * dist, 10.5, Math.sin(angle) * dist, true);
    }

    // Reuse scratch arrays to avoid per-frame GC allocations
    this.tickingBombsBuf.length = 0;
    for (const w of this.weapons) {
      if (w.weaponId === 'bomb' && w.fuseTimer > 0 && !w.fallingWithChute) {
        this.tickingBombsBuf.push({ x: w.x, z: w.z });
      }
    }
    this.fighterStatesBuf.length = 0;
    for (const f of this.fighters) {
      this.fighterStatesBuf.push(f.state);
    }

    const emptyInput: FighterInput = { moveX: 0, moveZ: 0, jump: false, punch: false, dropkick: false, grab: false, sprint: false };

    for (const fe of this.fighters) {
      if (!fe.state.alive) continue;
      let input: FighterInput;
      if (this.mode === 'online') {
        if (fe.state.playerSlot === this.onlineLocalSlot) {
          input = this.readPlayerInput(1);
        } else if (this.onlineSlotIsHuman.get(fe.state.playerSlot)) {
          input = this.remoteInputs.get(fe.state.playerSlot) ?? emptyInput;
        } else {
          const res = computeBotInput(fe.state, this.fighterStatesBuf, map, shrinkRatio, this.tickingBombsBuf);
          input = res.input;
          fe.state.aiState = res.nextState;
          fe.state.aiTargetId = res.nextTargetId;
        }
      } else if (fe.state.isPlayer) {
        input = this.readPlayerInput(fe.state.playerSlot as 1 | 2);
      } else {
        const res = computeBotInput(
          fe.state,
          this.fighterStatesBuf,
          map,
          shrinkRatio,
          this.tickingBombsBuf,
        );
        input = res.input;
        fe.state.aiState = res.nextState;
        fe.state.aiTargetId = res.nextTargetId;
      }
      this.stepFighterPhysics(fe, input, map, shrinkRatio, dt);
    }

    this.stepArenaProps(dt, map, shrinkRatio);
    this.resolveFighterCollisions();
    this.stepWorldWeapons(dt, map);
    this.animateAllRigs(dt);
    this.updateDynamicCamera(dt);
    this.justPressed.clear();
    this.broadcastOnlineState(dt);

    const timeRemaining = Math.max(0, PHYSICS_CONFIG.roundDuration - this.roundElapsed);
    const outcome = evaluateRoundOutcome(
      this.fighters.map((f) => ({
        id: f.state.id,
        alive: f.state.alive,
        hp: f.state.hp,
        roundsWon: f.state.roundsWon,
        kosDealt: f.state.kosDealt,
        isPlayer: f.state.isPlayer,
      })),
      this.roundNumber,
      this.totalRounds,
      timeRemaining,
    );

    if (outcome.finished) {
      const winner = this.fighters.find((f) => f.state.id === outcome.winnerId);
      if (winner) {
        winner.state.roundsWon += 1;
        this.roundWinnerName = winner.state.name;
        this.roundWinnerCharacter = winner.state.characterId;
      }
      this.audio.playVictory();
      this.emitSfx('victory');
      if (outcome.matchFinished) {
        const top = rankMatchStandings(this.fighters.map((f) => f.state))[0];
        this.matchWinnerName = top?.name ?? winner?.state.name ?? 'Champion';
        this.matchWinnerCharacter = top?.characterId ?? winner?.state.characterId ?? 'corgi';
        this.phase = 'gameover';
        this.enterPodiumShowcase();
        this.setBodyState('gameover');
      } else {
        this.phase = 'round_end';
        this.roundEndTimer = 2.6;
      }
      this.emitHud();
      this.broadcastOnlineState(0.1);
    }
  }

  private broadcastOnlineState(dt: number): void {
    if (this.mode !== 'online' || !this.onlineIsHost || !this.netClient) return;
    this.netSyncAccum += dt;
    if (this.netSyncAccum < 0.06) return;
    this.netSyncAccum = 0;
    this.netClient.sendStateSync({
      phase: this.phase,
      mapId: this.mapId,
      roundNumber: this.roundNumber,
      totalRounds: this.totalRounds,
      countdownTimer: r2(this.countdownTimer),
      roundElapsed: r2(this.roundElapsed),
      shrinkRatio: r2(computeShrinkRatio(this.roundElapsed)),
      hazardActive: this.hazardActive,
      hazardWarning: this.hazardWarning,
      hitBanner: this.hitBanner,
      roundWinnerName: this.roundWinnerName,
      roundWinnerCharacter: this.roundWinnerCharacter,
      matchWinnerName: this.matchWinnerName,
      matchWinnerCharacter: this.matchWinnerCharacter,
      fighters: this.fighters.map((f) => {
        const st = f.state;
        return {
          id: st.id,
          slot: st.playerSlot,
          x: r2(st.x),
          y: r2(st.y),
          z: r2(st.z),
          ry: r2(st.yaw),
          vx: r2(st.vx),
          vy: r2(st.vy),
          vz: r2(st.vz),
          state: !st.alive ? 'out' : st.koTimer > 0 ? 'ko' : st.dropkickTimer > 0 ? 'dropkick' : 'idle',
          stamina: Math.round(st.stamina),
          hp: Math.round(st.hp),
          w: st.heldWeaponId,
          g: st.grabbedFighterId,
          pa: st.punchAnim > 0.01 ? r2(st.punchAnim) : 0,
          ga: st.grabAnim > 0.01 ? r2(st.grabAnim) : 0,
          hf: st.hitFlash > 0.01 ? r2(st.hitFlash) : 0,
          wp: r2(st.wobblePhase),
          wa: r2(st.wobbleAmp),
          ex: st.exhausted,
          rw: st.roundsWon,
          kd: st.kosDealt,
        };
      }),
      weapons: this.weapons.map((w) => ({
        id: w.id,
        weaponId: w.weaponId,
        x: r2(w.x),
        y: r2(w.y),
        z: r2(w.z),
        rotY: r2(w.rotY),
        fuseTimer: r2(w.fuseTimer),
        fallingWithChute: w.fallingWithChute,
      })),
    });
  }

  private stepArenaProps(dt: number, map: (typeof MAP_MAP)[MapId], shrinkRatio: number): void {
    if (!this.arena) return;

    // Bouncy bumpers spring animals back with boing!
    for (const b of this.arena.bumpers) {
      b.pulse = Math.max(0, b.pulse - dt * 5);
      const s = 1 + b.pulse * 0.35;
      b.mesh.scale.set(s, 1 - b.pulse * 0.15, s);

      for (const fe of this.fighters) {
        if (!fe.state.alive) continue;
        const dx = fe.state.x - b.x;
        const dz = fe.state.z - b.z;
        const dist = Math.hypot(dx, dz);
        const minD = b.radius + PHYSICS_CONFIG.playerRadius;
        if (dist > 0 && dist < minD && fe.state.y < 1.5) {
          const nx = dx / dist;
          const nz = dz / dist;
          fe.state.x = b.x + nx * minD;
          fe.state.z = b.z + nz * minD;
          fe.state.vx = nx * 13.5;
          fe.state.vz = nz * 13.5;
          fe.state.vy = 5.4;
          fe.state.grounded = false;
          fe.state.wobbleAmp = 0.85;
          b.pulse = 1.0;
          this.audio.playBumperBoing();
          this.spawnParticles(b.x + nx * 0.8, 0.7, b.z + nz * 0.8, 7, 0xffe454, 4.5, 0.4, 0.9);
        }
      }
    }

    // Movable / destructible wooden crates!
    for (const c of this.arena.crates) {
      if (!c.alive) continue;
      c.vx *= Math.max(0, 1 - 4.5 * dt);
      c.vz *= Math.max(0, 1 - 4.5 * dt);
      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.mesh.position.set(c.x, c.y, c.z);

      for (const fe of this.fighters) {
        if (!fe.state.alive) continue;
        const dx = c.x - fe.state.x;
        const dz = c.z - fe.state.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0 && dist < 1.15 && fe.state.y < 1.4) {
          const nx = dx / dist;
          const nz = dz / dist;
          c.vx += nx * 4.5 + fe.state.vx * 0.5;
          c.vz += nz * 4.5 + fe.state.vz * 0.5;
          if (fe.state.dropkickTimer > 0 || fe.state.punchAnim > 0.3) {
            c.hp -= 1;
            this.spawnParticles(c.x, c.y + 0.3, c.z, 8, 0xc98a4b, 5.2, 0.5, 0.9);
            this.audio.playHit(null, false);
            if (c.hp <= 0) {
              c.alive = false;
              c.mesh.visible = false;
              this.spawnParticles(c.x, c.y + 0.4, c.z, 16, 0xd79a5a, 7.0, 0.65, 1.2);
            }
          }
        }
      }

      if (!isPointOnArena(c.x, c.z, map, shrinkRatio)) {
        c.alive = false;
        c.mesh.visible = false;
      }
    }
  }

  private stepArenaHazard(dt: number): void {
    if (!this.arena || this.mapId === 'toy_ring' || this.mapId === 'ruins') return;
    this.hazardTimer -= dt;
    if (!this.hazardActive && this.hazardTimer <= 0) {
      this.hazardActive = true;
      this.hazardActiveTimer = 4.2;
      this.hazardTimer = 11.5;
      if (this.mapId === 'broken_arrow') {
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.arenaTiltZ = dir * 0.085;
        this.arenaWindX = -dir * 4.2;
        this.hazardWarning = dir > 0 ? 'GUST LEFT' : 'GUST RIGHT';
        this.showBanner(this.hazardWarning);
      } else {
        this.hazardWarning = 'MISSILE STEAM';
        this.showBanner('MISSILE BLAST!');
        if (this.arena.missileSteamRing) this.arena.missileSteamRing.visible = true;
        this.spawnParticles(-0.6, 0.5, -0.6, 18, 0xeafaff, 6.2, 0.7, 1.8);
        this.audio.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.55);
      }
    }

    if (this.hazardActive) {
      this.hazardActiveTimer -= dt;
      if (this.mapId === 'typhoon' && this.arena.missileGroup) {
        this.arena.missileGroup.position.y = THREE.MathUtils.damp(
          this.arena.missileGroup.position.y,
          1.6,
          4.5,
          dt,
        );
      }
      if (this.hazardActiveTimer <= 0) {
        this.hazardActive = false;
        this.hazardWarning = '';
        this.arenaTiltZ = 0;
        this.arenaWindX = 0;
        if (this.arena.missileSteamRing) this.arena.missileSteamRing.visible = false;
      }
    } else if (this.mapId === 'typhoon' && this.arena.missileGroup) {
      this.arena.missileGroup.position.y = THREE.MathUtils.damp(
        this.arena.missileGroup.position.y,
        -4.6,
        3.0,
        dt,
      );
    }
  }

  private stepFighterPhysics(
    fe: FighterEntity,
    input: FighterInput,
    map: (typeof MAP_MAP)[MapId],
    shrinkRatio: number,
    dt: number,
  ): void {
    const s = fe.state;
    const spec = CHARACTER_MAP[s.characterId];
    const iceCenterX = this.arena?.iceZone.position.x ?? 0;
    const iceCenterZ = this.arena?.iceZone.position.z ?? 0;
    const onIce =
      s.grounded &&
      Math.hypot(s.x - iceCenterX, s.z - iceCenterZ) < (this.arena?.iceRadius ?? 2.6);

    if (s.attackCooldown > 0) s.attackCooldown = Math.max(0, s.attackCooldown - dt);
    if (s.dropkickTimer > 0) s.dropkickTimer = Math.max(0, s.dropkickTimer - dt);
    if (s.punchAnim > 0) s.punchAnim = Math.max(0, s.punchAnim - dt * 4.5);
    if (s.grabAnim > 0) s.grabAnim = Math.max(0, s.grabAnim - dt * 5.0);
    if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 5);

    if (s.koTimer > 0) {
      s.koTimer = Math.max(0, s.koTimer - dt);
      if (s.koTimer === 0) {
        s.hp = Math.max(46, s.hp);
        s.wobbleAmp = 0.65;
      }
    }

    s.balanceStrength = computeBalanceStrength(s.koTimer, s.dropkickTimer, onIce, s.wobbleAmp);
    s.wobbleAmp = Math.max(0, s.wobbleAmp - dt * 0.7);

    let drain = 0;
    if (input.sprint && Math.hypot(input.moveX, input.moveZ) > 0.2) drain += 20;
    if (s.grabbedFighterId !== null) drain += 22;
    const stamRes = stepStamina(s.stamina, s.maxStamina, s.exhausted, drain, dt);
    s.stamina = stamRes.stamina;
    s.exhausted = stamRes.exhausted;
    if (stamRes.forcedRelease && s.grabbedFighterId !== null) {
      s.grabbedFighterId = null;
    }

    const canAct = s.koTimer <= 0;
    const moveMag = Math.hypot(input.moveX, input.moveZ);
    const speedFactor = input.sprint && !s.exhausted ? PHYSICS_CONFIG.sprintMultiplier : 1.0;
    const maxSpeed = PHYSICS_CONFIG.moveSpeed * spec.speed * speedFactor;

    if (canAct && s.dropkickTimer <= 0) {
      const accel = onIce ? 6.8 : 26.0;
      s.vx += (input.moveX * maxSpeed - s.vx) * Math.min(1, accel * dt);
      s.vz += (input.moveZ * maxSpeed - s.vz) * Math.min(1, accel * dt);

      if (moveMag > 0.14) {
        const targetYaw = Math.atan2(input.moveX, input.moveZ);
        let diff = targetYaw - s.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.yaw += diff * Math.min(1, dt * 10);

        fe.dustTimer -= dt;
        if (s.grounded && fe.dustTimer <= 0) {
          fe.dustTimer = 0.2;
          this.spawnParticles(s.x, 0.08, s.z, 2, onIce ? 0xe0f8ff : 0xfff5e0, 1.3, 0.35, 0.65);
          if (s.isLocalPlayer) {
            const speed = Math.hypot(s.vx, s.vz);
            this.audio.playFootstep(Math.min(1, speed / 6.2));
          }
        }
      }

      if (input.jump && s.grounded) {
        s.vy = PHYSICS_CONFIG.jumpVelocity;
        s.grounded = false;
        fe.squashX = 0.84;
        fe.squashY = 1.22;
        this.audio.playJump();
        this.emitSfx('jump');
        this.spawnParticles(s.x, s.y + 0.1, s.z, 5, 0xffffff, 2.2, 0.35, 0.75);
        if (s.playerSlot === 1) this.jumpBuffer = 0;
        if (s.playerSlot === 2 && this.mode === '2p') this.p2JumpBuffer = 0;
      }

      if (input.dropkick && s.attackCooldown <= 0 && !s.exhausted) {
        s.dropkickTimer = 0.48;
        s.attackCooldown = 0.8;
        s.stamina = Math.max(0, s.stamina - 22);
        s.vx = Math.sin(s.yaw) * PHYSICS_CONFIG.dropkickSpeed;
        s.vz = Math.cos(s.yaw) * PHYSICS_CONFIG.dropkickSpeed;
        s.vy = Math.max(s.vy, PHYSICS_CONFIG.dropkickLift);
        s.grounded = false;
        this.audio.playDropkickWhoosh();
        this.emitSfx('dropkick_whoosh');
        this.spawnParticles(s.x, s.y + 0.3, s.z, 7, 0xfff5d4, 3.0, 0.4, 0.9);
        if (s.playerSlot === 1) this.dropkickBuffer = 0;
        if (s.playerSlot === 2 && this.mode === '2p') this.p2DropkickBuffer = 0;
      } else if (input.punch && s.attackCooldown <= 0) {
        this.performAttack(fe);
        if (s.playerSlot === 1) this.punchBuffer = 0;
        if (s.playerSlot === 2 && this.mode === '2p') this.p2PunchBuffer = 0;
      }

      if (input.grab) {
        s.grabAnim = 1.0;
        this.tryGrabOrThrow(fe);
        if (s.playerSlot === 1) this.grabBuffer = 0;
      } else if (s.grabbedFighterId !== null) {
        const victim = this.fighters.find((f) => f.state.id === s.grabbedFighterId);
        if (victim && victim.state.alive) {
          victim.state.vx = Math.sin(s.yaw) * 9.8;
          victim.state.vy = 5.4;
          victim.state.vz = Math.cos(s.yaw) * 9.8;
          victim.state.y = Math.max(0, victim.state.y);
          victim.state.wobbleAmp = 0.85;
        }
        s.grabbedFighterId = null;
        this.audio.playThrow();
        this.emitSfx('throw');
      }
    } else if (s.koTimer > 0) {
      const drag = s.grounded ? (onIce ? 0.5 : 4.2) : 0.4;
      s.vx *= Math.max(0, 1 - drag * dt);
      s.vz *= Math.max(0, 1 - drag * dt);
      // Drop any grabbed victim cleanly when knocked out!
      if (s.grabbedFighterId !== null) {
        s.grabbedFighterId = null;
      }
    }

    if (this.mapId === 'broken_arrow' && this.hazardActive) {
      s.vx += this.arenaWindX * dt;
    }

    // Sanity guards against NaN or runaway velocities
    if (!Number.isFinite(s.vx)) s.vx = 0;
    if (!Number.isFinite(s.vy)) s.vy = 0;
    if (!Number.isFinite(s.vz)) s.vz = 0;
    s.vx = Math.max(-22, Math.min(22, s.vx));
    s.vz = Math.max(-22, Math.min(22, s.vz));

    if (s.grabbedFighterId !== null) {
      const victim = this.fighters.find((f) => f.state.id === s.grabbedFighterId);
      if (victim && victim.state.alive) {
        victim.state.x = s.x + Math.sin(s.yaw) * 1.15;
        victim.state.y = Math.max(0, s.y + 0.65);
        victim.state.z = s.z + Math.cos(s.yaw) * 1.15;
        victim.state.vx = s.vx;
        victim.state.vy = s.vy;
        victim.state.vz = s.vz;
      } else {
        s.grabbedFighterId = null;
      }
    }

    const prevY = s.y;
    s.vy = Math.max(-24, s.vy + PHYSICS_CONFIG.gravity * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;

    if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z)) {
      s.x = 0;
      s.y = 0.5;
      s.z = 0;
      s.vx = 0;
      s.vy = 0;
      s.vz = 0;
    }

    const onDeck = isPointOnArena(s.x, s.z, map, shrinkRatio);
    // Anti-tunneling floor clamp using previous frame Y
    if (onDeck && prevY >= -0.4 && s.y <= 0 && s.vy <= 0) {
      if (!fe.wasGrounded) {
        fe.squashX = 1.24;
        fe.squashY = 0.78;
        this.spawnParticles(s.x, 0.08, s.z, 4, 0xffffff, 2.0, 0.3, 0.65);
      }
      s.y = 0;
      s.vy = 0;
      s.grounded = true;
    } else if (!onDeck && s.y <= 0) {
      s.grounded = false;
    }
    fe.wasGrounded = s.grounded;

    const horizSpeed = Math.hypot(s.vx, s.vz);
    if (s.grounded && horizSpeed > 0.4) {
      s.wobblePhase += horizSpeed * dt * 2.2;
    }

    if (isEliminatedByBounds(s.y, map)) {
      s.alive = false;
      s.grabbedFighterId = null;
      // Release if anyone else was grabbing this eliminated fighter!
      for (const other of this.fighters) {
        if (other.state.grabbedFighterId === s.id) other.state.grabbedFighterId = null;
      }
      this.spawnParticles(s.x, map.killY + 1.4, s.z, 14, 0xdcf8ff, 6.2, 0.65, 1.3);
      this.showBanner(`${s.name} SPLASH!`);
      this.audio.playKO();
      this.emitSfx('ko');
      this.emitHud();
    }
  }

  private performAttack(attacker: FighterEntity): void {
    const s = attacker.state;
    const weapon = s.heldWeaponId ? WEAPON_MAP[s.heldWeaponId] : null;
    s.punchAnim = 1.0;
    s.attackCooldown = s.heldWeaponId === 'nunchucks' ? 0.22 : 0.35;
    if (weapon) {
      s.stamina = Math.max(0, s.stamina - weapon.staminaCost * 0.4);
    }

    const fwdX = Math.sin(s.yaw);
    const fwdZ = Math.cos(s.yaw);

    // Ranged specials: Crossbow cork bolt & spinning Boomerang throw!
    if (s.heldWeaponId === 'crossbow') {
      const boltMesh = new THREE.Group();
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.78, 8),
        new THREE.MeshStandardMaterial({ color: 0xb97c46, roughness: 0.55 }),
      );
      shaft.rotation.x = Math.PI * 0.5;
      const cork = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xe6d2ad, roughness: 0.6 }),
      );
      cork.position.z = 0.38;
      boltMesh.add(shaft, cork);
      boltMesh.position.set(s.x + fwdX * 0.9, s.y + 0.95, s.z + fwdZ * 0.9);
      boltMesh.rotation.y = s.yaw;
      while (this.projectiles.length >= MAX_ACTIVE_PROJECTILES) {
        const old = this.projectiles.shift()!;
        this.scene.remove(old.mesh);
        disposeObject3D(old.mesh);
      }
      this.scene.add(boltMesh);
      this.projectiles.push({
        kind: 'bolt',
        mesh: boltMesh,
        ownerId: s.id,
        x: boltMesh.position.x,
        y: boltMesh.position.y,
        z: boltMesh.position.z,
        vx: fwdX * 17.5,
        vz: fwdZ * 17.5,
        life: 0.95,
        age: 0,
        returning: false,
        hitIds: new Set(),
      });
      this.audio.playHit('crossbow', false);
      attacker.heldWeaponDurability -= 1;
      if (attacker.heldWeaponDurability <= 0) this.clearHeldWeapon(attacker);
      return;
    }

    if (s.heldWeaponId === 'boomerang') {
      const boomMesh = buildWeaponMesh('boomerang', this.weaponTextures);
      boomMesh.position.set(s.x + fwdX * 0.9, s.y + 0.95, s.z + fwdZ * 0.9);
      boomMesh.rotation.x = Math.PI * 0.5;
      while (this.projectiles.length >= MAX_ACTIVE_PROJECTILES) {
        const old = this.projectiles.shift()!;
        this.scene.remove(old.mesh);
        disposeObject3D(old.mesh);
      }
      this.scene.add(boomMesh);
      this.projectiles.push({
        kind: 'boomerang',
        mesh: boomMesh,
        ownerId: s.id,
        x: boomMesh.position.x,
        y: boomMesh.position.y,
        z: boomMesh.position.z,
        vx: fwdX * 13.5,
        vz: fwdZ * 13.5,
        life: 1.5,
        age: 0,
        returning: false,
        hitIds: new Set(),
      });
      this.audio.playHit('boomerang', false);
      attacker.heldWeaponDurability -= 1;
      if (attacker.heldWeaponDurability <= 0) this.clearHeldWeapon(attacker);
      return;
    }

    s.vx += fwdX * 3.8;
    s.vz += fwdZ * 3.8;

    const reach = weapon ? weapon.reach : PHYSICS_CONFIG.punchReach;
    for (const target of this.fighters) {
      if (target.state.id === s.id || !target.state.alive) continue;
      const dist = Math.hypot(target.state.x - s.x, target.state.z - s.z);
      if (dist <= reach) {
        const relSpeed = 10.6 + Math.hypot(s.vx, s.vz) * 0.45;
        this.applyHit(attacker, target, relSpeed, s.heldWeaponId, false);
        if (s.heldWeaponId === 'taser') {
          target.state.koTimer = Math.max(target.state.koTimer, 1.15);
          this.spawnParticles(target.state.x, target.state.y + 1.0, target.state.z, 12, 0x7ef6ff, 5.8, 0.4, 0.95);
        } else if (s.heldWeaponId === 'racket' || s.heldWeaponId === 'bat' || s.heldWeaponId === 'shovel') {
          target.state.vy = Math.max(target.state.vy, 6.2);
          this.spawnParticles(target.state.x, target.state.y + 0.9, target.state.z, 8, 0xffe454, 5.2, 0.45, 1.0);
        }
        if (weapon) {
          attacker.heldWeaponDurability -= 1;
          if (attacker.heldWeaponDurability <= 0) this.clearHeldWeapon(attacker);
        }
        break;
      }
    }
  }

  private clearHeldWeapon(fe: FighterEntity): void {
    if (fe.heldMesh) {
      fe.rig.weaponSocket.remove(fe.heldMesh);
      disposeObject3D(fe.heldMesh);
      fe.heldMesh = null;
    }
    fe.state.heldWeaponId = null;
    fe.heldWeaponDurability = 0;
  }

  private tryGrabOrThrow(fe: FighterEntity): void {
    const s = fe.state;
    if (s.heldWeaponId === 'bomb') {
      this.clearHeldWeapon(fe);
      const fwdX = Math.sin(s.yaw);
      const fwdZ = Math.cos(s.yaw);
      this.spawnWeapon('bomb', s.x + fwdX * 1.1, s.y + 0.9, s.z + fwdZ * 1.1, false);
      const bomb = this.weapons[this.weapons.length - 1];
      bomb.ownerId = s.id;
      bomb.vx = fwdX * 14.0;
      bomb.vy = 5.5;
      bomb.vz = fwdZ * 14.0;
      bomb.fuseTimer = 2.6;
      bomb.lastBeepSec = 3;
      this.audio.playThrow();
      this.emitSfx('throw');
      return;
    }

    if (!s.heldWeaponId && s.grabbedFighterId === null) {
      let bestIdx = -1;
      let bestDist = 2.1;
      for (let i = 0; i < this.weapons.length; i++) {
        const w = this.weapons[i];
        if (w.fallingWithChute) continue;
        const d = Math.hypot(w.x - s.x, w.z - s.z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        const w = this.weapons.splice(bestIdx, 1)[0];
        this.scene.remove(w.mesh);
        disposeObject3D(w.mesh);
        if (w.dropShadow) {
          this.scene.remove(w.dropShadow);
          disposeObject3D(w.dropShadow);
        }
        s.heldWeaponId = w.weaponId;
        fe.heldWeaponDurability = w.durability;
        fe.heldMesh = buildWeaponMesh(w.weaponId, this.weaponTextures);
        fe.rig.weaponSocket.add(fe.heldMesh);
        this.audio.playPickup();
        return;
      }
    }

    if (s.grabbedFighterId === null) {
      for (const other of this.fighters) {
        if (other.state.id === s.id || !other.state.alive) continue;
        // Skip targets already held by someone else
        if (this.fighters.some((f) => f.state.grabbedFighterId === other.state.id)) continue;
        const d = Math.hypot(other.state.x - s.x, other.state.z - s.z);
        if (d < PHYSICS_CONFIG.grabReach) {
          s.grabbedFighterId = other.state.id;
          this.audio.playGrab();
          this.emitSfx('grab');
          return;
        }
      }
    }
  }

  private applyHit(
    attacker: FighterEntity | null,
    victim: FighterEntity,
    relSpeed: number,
    weaponId: WeaponId | null,
    isHeavy: boolean,
    sfxOverride?: string,
  ): void {
    const out = calculateVelocityDamage(relSpeed, weaponId, victim.state.hp, isHeavy);
    if (out.damage <= 0) return;

    victim.state.hp = Math.max(0, victim.state.hp - out.damage);
    victim.state.hitFlash = 1.0;
    victim.state.wobbleAmp = 1.0;

    const dx = attacker ? victim.state.x - attacker.state.x : victim.state.vx;
    const dz = attacker ? victim.state.z - attacker.state.z : victim.state.vz;
    const len = Math.hypot(dx, dz) || 1;
    const weaponSpec = weaponId ? WEAPON_MAP[weaponId] : null;
    const kb = weaponSpec
      ? weaponSpec.knockback
      : isHeavy
      ? PHYSICS_CONFIG.heavyKnockback
      : PHYSICS_CONFIG.punchKnockback;

    victim.state.vx = (dx / len) * kb;
    victim.state.vy = Math.max(victim.state.vy, isHeavy || out.koTriggered ? 5.8 : 3.6);
    victim.state.vz = (dz / len) * kb;
    victim.state.grounded = false;

    if (out.koTriggered) {
      victim.state.koTimer = Math.max(victim.state.koTimer, PHYSICS_CONFIG.koDurationSec);
      victim.state.grabbedFighterId = null;
      this.clearHeldWeapon(victim);
      if (attacker) attacker.state.kosDealt += 1;
      this.hitstopTimer = PHYSICS_CONFIG.hitstopHeavySec;
      this.trauma = Math.min(1, this.trauma + 0.55);
      this.audio.playKO();
      this.emitSfx('ko');
      this.showBanner(`KO! ${victim.state.name}`);
      this.spawnParticles(victim.state.x, victim.state.y + 1.1, victim.state.z, 18, 0xffe454, 6.8, 0.72, 1.3);
    } else {
      const sfxKey = sfxOverride ?? weaponId;
      this.audio.playHit(sfxKey, out.isHeavyHit);
      this.emitSfx(sfxKey === 'pan' ? 'hit_pan' : sfxKey === 'dropkick' ? 'dropkick_hit' : 'hit');
      this.trauma = Math.min(1, this.trauma + (out.isHeavyHit ? 0.28 : 0.12));
      this.spawnParticles(victim.state.x, victim.state.y + 0.9, victim.state.z, 9, 0xffffff, 4.4, 0.42, 0.9);
    }
  }

  private resolveFighterCollisions(): void {
    const minDist = PHYSICS_CONFIG.playerRadius * 2;
    for (let i = 0; i < this.fighters.length; i++) {
      for (let j = i + 1; j < this.fighters.length; j++) {
        const a = this.fighters[i];
        const b = this.fighters[j];
        if (!a.state.alive || !b.state.alive) continue;
        if (a.state.grabbedFighterId === b.state.id || b.state.grabbedFighterId === a.state.id) continue;

        let dx = b.state.x - a.state.x;
        let dz = b.state.z - a.state.z;
        let dist = Math.hypot(dx, dz);
        if (dist < 0.0001) {
          dx = 0.05;
          dz = 0;
          dist = 0.05;
        }
        if (dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          a.state.x -= nx * overlap;
          a.state.z -= nz * overlap;
          b.state.x += nx * overlap;
          b.state.z += nz * overlap;

          if (a.state.dropkickTimer > 0 && b.state.attackCooldown <= 0.3) {
            this.applyHit(a, b, 13.5, null, true, 'dropkick');
            a.state.dropkickTimer = 0;
          } else if (b.state.dropkickTimer > 0 && a.state.attackCooldown <= 0.3) {
            this.applyHit(b, a, 13.5, null, true, 'dropkick');
            b.state.dropkickTimer = 0;
          }
        }
      }
    }
  }

  private stepWorldWeapons(dt: number, map: (typeof MAP_MAP)[MapId]): void {
    const shrinkRatio = computeShrinkRatio(this.roundElapsed);
    for (let i = this.weapons.length - 1; i >= 0; i--) {
      const w = this.weapons[i];
      if (w.fallingWithChute) {
        w.vy = -2.8;
        w.rotY += dt * 1.4;
        if (w.dropShadow) {
          const s = THREE.MathUtils.clamp(1.3 - w.y * 0.08, 0.5, 1.3);
          w.dropShadow.scale.set(s, s, 1);
          w.dropShadow.position.set(w.x, 0.04, w.z);
        }
      } else {
        w.vy += PHYSICS_CONFIG.gravity * dt;
        w.vx *= Math.max(0, 1 - 2.4 * dt);
        w.vz *= Math.max(0, 1 - 2.4 * dt);
        w.rotY += dt * 0.8;
      }

      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.z += w.vz * dt;

      if (isPointOnArena(w.x, w.z, map, shrinkRatio) && w.y <= 0.25 && w.y > -1.0) {
        w.y = 0.25;
        w.vy = Math.abs(w.vy) > 3.5 && !w.fallingWithChute ? -w.vy * 0.35 : 0;
        if (w.fallingWithChute) {
          w.fallingWithChute = false;
          if (w.parachute) {
            w.mesh.remove(w.parachute);
            disposeObject3D(w.parachute);
            w.parachute = null;
          }
          if (w.dropShadow) {
            this.scene.remove(w.dropShadow);
            disposeObject3D(w.dropShadow);
            w.dropShadow = null;
          }
          this.spawnParticles(w.x, 0.2, w.z, 6, 0xffffff, 2.5, 0.35, 0.8);
        }
      }

      // Blinking red fuse Bomb with ticking audio!
      if (w.weaponId === 'bomb' && w.fuseTimer > 0 && !w.fallingWithChute) {
        w.fuseTimer -= dt;
        const ceilSec = Math.ceil(w.fuseTimer * (w.fuseTimer < 1.5 ? 2 : 1));
        if (ceilSec < w.lastBeepSec && w.fuseTimer > 0) {
          w.lastBeepSec = ceilSec;
          this.audio.playBombTick(w.fuseTimer < 1.5);
        }
        const body = w.mesh.getObjectByName('bomb_body') as THREE.Mesh | undefined;
        if (body) {
          const flashRed = Math.sin(this.simClock * (w.fuseTimer < 1.5 ? 28 : 14)) > 0;
          const mat = body.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(flashRed ? 0xff281c : 0x000000);
          mat.emissiveIntensity = flashRed ? 1.15 : 0;
        }
        const spark = w.mesh.getObjectByName('bomb_spark');
        if (spark) {
          const pulse = 1 + Math.sin(this.simClock * 26) * 0.65;
          spark.scale.set(pulse, pulse, pulse);
        }
        if (w.fuseTimer <= 0) {
          this.detonateBomb(w);
          this.scene.remove(w.mesh);
          disposeObject3D(w.mesh);
          if (w.dropShadow) {
            this.scene.remove(w.dropShadow);
            disposeObject3D(w.dropShadow);
          }
          this.weapons.splice(i, 1);
          continue;
        }
      }

      w.mesh.position.set(w.x, w.y, w.z);
      w.mesh.rotation.y = w.rotY;

      if (w.y < map.killY - 2) {
        this.scene.remove(w.mesh);
        disposeObject3D(w.mesh);
        if (w.dropShadow) {
          this.scene.remove(w.dropShadow);
          disposeObject3D(w.dropShadow);
        }
        this.weapons.splice(i, 1);
      }
    }

    // Step flying Crossbow bolts & spinning returning Boomerangs!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      p.life -= dt;
      if (p.kind === 'boomerang') {
        if (p.age > 0.55) p.returning = true;
        if (p.returning) {
          const owner = this.fighters.find((f) => f.state.id === p.ownerId && f.state.alive);
          if (owner) {
            const dx = owner.state.x - p.x;
            const dz = owner.state.z - p.z;
            const len = Math.hypot(dx, dz) || 1;
            p.vx += ((dx / len) * 15 - p.vx) * Math.min(1, dt * 6);
            p.vz += ((dz / len) * 15 - p.vz) * Math.min(1, dt * 6);
            if (len < 1.1) p.life = 0;
          }
        }
        p.mesh.rotation.z += dt * 18;
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      const attacker = this.fighters.find((f) => f.state.id === p.ownerId) ?? null;
      for (const target of this.fighters) {
        if (!target.state.alive || target.state.id === p.ownerId || p.hitIds.has(target.state.id)) continue;
        if (Math.hypot(target.state.x - p.x, target.state.z - p.z) < 0.95) {
          p.hitIds.add(target.state.id);
          this.applyHit(attacker, target, 12.2, p.kind === 'bolt' ? 'crossbow' : 'boomerang', false);
          this.spawnParticles(p.x, p.y, p.z, 7, 0xffe454, 4.5, 0.35, 0.8);
          if (p.kind === 'bolt') {
            p.life = 0;
            break;
          }
          p.returning = true;
        }
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        disposeObject3D(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateBomb(w: WorldWeapon): void {
    this.audio.playExplosion();
    this.trauma = Math.min(1, this.trauma + 0.9);
    this.hitstopTimer = PHYSICS_CONFIG.hitstopHeavySec;
    this.spawnParticles(w.x, w.y + 0.5, w.z, 28, 0xff7b24, 11.0, 0.72, 1.9);
    this.spawnParticles(w.x, w.y + 0.6, w.z, 16, 0xffe454, 7.6, 0.5, 1.35);
    this.showBanner('BOOM!');

    for (const f of this.fighters) {
      if (!f.state.alive) continue;
      const imp = computeExplosionImpulse(w.x, w.y, w.z, f.state.x, f.state.y, f.state.z, 5.2, 23.0);
      if (imp.falloff > 0) {
        f.state.vx += imp.ix;
        f.state.vy += imp.iy;
        f.state.vz += imp.iz;
        f.state.grounded = false;
        this.applyHit(null, f, 18.0 * imp.falloff + 6, 'bomb', true);
      }
    }
  }

  private animateAllRigs(dt: number): void {
    for (const fe of this.fighters) {
      const s = fe.state;
      fe.rig.root.visible = s.alive;
      if (!s.alive) continue;

      fe.squashX = THREE.MathUtils.damp(fe.squashX, 1, 12, dt);
      fe.squashY = THREE.MathUtils.damp(fe.squashY, 1, 12, dt);
      fe.rig.root.position.set(s.x, s.y, s.z);
      fe.rig.root.rotation.y = s.yaw;
      fe.rig.bodyPivot.scale.set(fe.squashX, fe.squashY, fe.squashX);

      const horizSpeed = Math.hypot(s.vx, s.vz);
      const targetFall = s.koTimer > 0 ? -Math.PI * 0.48 : s.dropkickTimer > 0 ? -Math.PI * 0.42 : 0;
      fe.fallAngle = THREE.MathUtils.damp(fe.fallAngle, targetFall, s.koTimer > 0 ? 11 : 14, dt);

      const leanForward = s.koTimer <= 0 && s.dropkickTimer <= 0 ? Math.min(0.32, horizSpeed * 0.036) : 0;
      const wobbleRoll = s.koTimer <= 0 ? Math.sin(s.wobblePhase) * (0.14 + s.wobbleAmp * 0.25) : 0;
      fe.bodyPitch = THREE.MathUtils.damp(fe.bodyPitch, leanForward + fe.fallAngle, 12, dt);
      fe.bodyRoll = THREE.MathUtils.damp(fe.bodyRoll, wobbleRoll, 10, dt);

      fe.rig.bodyPivot.rotation.x = fe.bodyPitch;
      fe.rig.bodyPivot.rotation.z = fe.bodyRoll;
      fe.rig.bodyPivot.position.y = s.koTimer > 0 ? 0.34 : 0.62 + Math.abs(Math.sin(s.wobblePhase)) * 0.08;

      const legSwing = s.grounded ? Math.sin(s.wobblePhase) * Math.min(0.7, horizSpeed * 0.11) : 0.45;
      fe.rig.leftLegPivot.rotation.x = s.dropkickTimer > 0 ? -1.15 : legSwing;
      fe.rig.rightLegPivot.rotation.x = s.dropkickTimer > 0 ? -1.15 : -legSwing;

      const punchSwing = -s.punchAnim * 1.65;
      const grabRaise = s.grabbedFighterId !== null || s.grabAnim > 0.1 ? -1.3 : 0;
      fe.rig.leftArmPivot.rotation.x = grabRaise || -legSwing * 0.85;
      fe.rig.rightArmPivot.rotation.x = grabRaise || punchSwing || legSwing * 0.85;

      if (fe.rig.tailPivot) {
        fe.rig.tailPivot.rotation.y = Math.sin(this.simClock * 6 + s.id) * 0.38;
      }

      fe.rig.dizzyStars.visible = s.koTimer > 0;
      if (s.koTimer > 0) fe.rig.dizzyStars.rotation.y += dt * 4.8;

      fe.rig.contactShadow.position.y = Math.max(-0.5, -s.y + 0.025);
      fe.rig.baseRing.position.y = Math.max(-0.5, -s.y + 0.034);
      fe.rig.playerHalo.position.y = Math.max(-0.5, -s.y + 0.038);
      fe.rig.contactShadow.visible = s.y > -0.2;
      fe.rig.baseRing.visible = s.y > -0.2;
      fe.rig.playerHalo.visible = s.y > -0.2 && (s.isLocalPlayer || s.isPlayer);
      if (fe.rig.playerHalo.visible) {
        const pulse = 1 + Math.sin(this.simClock * 5.2 + s.id) * 0.09;
        fe.rig.playerHalo.scale.set(pulse, pulse, 1);
      }

      const emissiveVal = s.hitFlash > 0 ? s.hitFlash * 0.72 : 0;
      for (const m of fe.rig.hitFlashMaterials) {
        m.emissive.setRGB(emissiveVal, emissiveVal * 0.9, emissiveVal * 0.75);
      }
    }
  }

  private updateDynamicCamera(dt: number): void {
    this.aliveFightersBuf.length = 0;
    for (const f of this.fighters) {
      if (f.state.alive) this.aliveFightersBuf.push(f);
    }
    if (this.aliveFightersBuf.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const f of this.aliveFightersBuf) {
      minX = Math.min(minX, f.state.x);
      maxX = Math.max(maxX, f.state.x);
      minZ = Math.min(minZ, f.state.z);
      maxZ = Math.max(maxZ, f.state.z);
    }
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const span = Math.max(maxX - minX, (maxZ - minZ) * 1.25, 13.5);
    const dist = THREE.MathUtils.clamp(16.5 + span * 0.65, 18.5, 36.0);

    _camTarget.set(cx * 0.55, 0.85, cz * 0.45);
    _camDesiredPos.set(cx * 0.55, dist * 0.58 + 3.0, cz * 0.4 + dist * 0.88);

    const k = 1 - Math.exp(-5.0 * dt);
    this.camera.position.lerp(_camDesiredPos, k);

    const shake = this.trauma * this.trauma * 0.42;
    if (shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    }
    this.camera.lookAt(_camTarget);
  }

  private stepParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _scratchMat.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _scratchMat);
        continue;
      }
      p.vy -= 14.0 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      const s = p.scale * ratio;
      _scratchScale.set(s, s, s);
      _scratchVec.set(p.x, p.y, p.z);
      _scratchMat.compose(_scratchVec, _scratchQuat, _scratchScale);
      this.particleMesh.setMatrixAt(i, _scratchMat);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private emitHud(): void {
    const p1 =
      this.mode === 'online'
        ? this.fighters.find((f) => f.state.playerSlot === this.onlineLocalSlot)
        : this.fighters.find((f) => f.state.playerSlot === 1);
    const p2 = this.mode === '2p' ? this.fighters.find((f) => f.state.playerSlot === 2) : undefined;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    const projected: ProjectedFighterHUD[] = [];
    if (this.phase !== 'title' && this.phase !== 'gameover') {
      for (const f of this.fighters) {
        if (!f.state.alive) continue;
        _scratchVec.set(f.state.x, f.state.y + 2.35, f.state.z);
        _scratchVec.project(this.camera);
        const visible = _scratchVec.z >= -1 && _scratchVec.z <= 1;
        let badgeLabel: string | null = null;
        if (this.mode === 'online') {
          badgeLabel = f.state.isLocalPlayer ? 'YOU' : f.state.isPlayer ? `P${f.state.playerSlot}` : null;
        } else if (this.mode === '2p') {
          badgeLabel = f.state.playerSlot === 1 ? 'P1' : f.state.playerSlot === 2 ? 'P2' : null;
        } else if (f.state.isLocalPlayer) {
          badgeLabel = 'YOU';
        }
        projected.push({
          id: f.state.id,
          name: f.state.name,
          badgeLabel,
          ringColor: f.state.ringColor,
          screenX: (_scratchVec.x * 0.5 + 0.5) * w,
          screenY: (-_scratchVec.y * 0.5 + 0.5) * h,
          visible,
          isPlayer: f.state.isPlayer,
          isLocalPlayer: f.state.isLocalPlayer,
          playerSlot: f.state.playerSlot,
          alive: f.state.alive,
          hpRatio: f.state.hp / f.state.maxHp,
          staminaRatio: f.state.stamina / f.state.maxStamina,
          isKO: f.state.koTimer > 0,
          exhausted: f.state.exhausted,
          heldWeapon: f.state.heldWeaponId,
        });
      }
    }

    const scoreboard = this.fighters.map((f) => ({
      id: f.state.id,
      name: f.state.name,
      characterId: f.state.characterId,
      ringColor: f.state.ringColor,
      roundsWon: f.state.roundsWon,
      kosDealt: f.state.kosDealt,
      alive: f.state.alive,
      isPlayer: f.state.isPlayer,
      isLocalPlayer: f.state.isLocalPlayer,
      playerSlot: f.state.playerSlot,
    }));

    const p1Weapon = p1?.state.heldWeaponId ?? null;
    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      mapId: this.mapId,
      roundNumber: this.roundNumber,
      totalRounds: this.totalRounds,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      timeRemaining: Math.max(0, PHYSICS_CONFIG.roundDuration - this.roundElapsed),
      suddenDeath: computeShrinkRatio(this.roundElapsed) > 0,
      shrinkRatio: computeShrinkRatio(this.roundElapsed),
      hazardActive: this.hazardActive,
      hazardWarning: this.hazardWarning,
      aliveCount: this.fighters.filter((f) => f.state.alive).length,
      playerHp: p1 ? Math.round(p1.state.hp) : 100,
      playerMaxHp: p1 ? p1.state.maxHp : 100,
      playerStamina: p1 ? Math.round(p1.state.stamina) : 100,
      playerExhausted: p1?.state.exhausted ?? false,
      playerKO: (p1?.state.koTimer ?? 0) > 0,
      playerWeapon: p1Weapon,
      playerWeaponRole: p1Weapon ? WEAPON_MAP[p1Weapon].role : 'Fists · Punch / Grab',
      playerGrabbing: p1?.state.grabbedFighterId !== null && p1?.state.grabbedFighterId !== undefined,
      player2Hp: p2 ? Math.round(p2.state.hp) : null,
      player2Stamina: p2 ? Math.round(p2.state.stamina) : null,
      player2Weapon: p2?.state.heldWeaponId ?? null,
      roundWinnerName: this.roundWinnerName,
      roundWinnerCharacter: this.roundWinnerCharacter,
      matchWinnerName: this.matchWinnerName,
      matchWinnerCharacter: this.matchWinnerCharacter,
      scoreboard,
      podium: rankMatchStandings(scoreboard),
      projectedFighters: projected,
      hitBanner: this.hitBanner,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handlePointerMove);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleBlur);
    this.resizeObserver?.disconnect();
    this.clearArenaEntities();
    this.clearPodium();
    if (this.arena) {
      this.scene.remove(this.arena.group);
      disposeObject3D(this.arena.group);
      this.arena = null;
    }
    disposeObject3D(this.showcaseGroup);
    disposeObject3D(this.particleMesh);
    for (const tex of Object.values(this.charTextures)) {
      if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
        (tex as THREE.Texture).dispose();
      }
    }
    for (const tex of Object.values(this.weaponTextures)) {
      if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
        (tex as THREE.Texture).dispose();
      }
    }
    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
