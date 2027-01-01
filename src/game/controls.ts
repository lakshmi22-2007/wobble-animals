export type ControlAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'jump'
  | 'punch'
  | 'dropkick'
  | 'grab';

export type PlayerBindings = Record<ControlAction, string>;

export interface ControlConfig {
  p1: PlayerBindings;
  p2: PlayerBindings;
}

export const CONTROL_ACTIONS: Array<{ action: ControlAction; label: string }> = [
  { action: 'up', label: 'Move Up' },
  { action: 'down', label: 'Move Down' },
  { action: 'left', label: 'Move Left' },
  { action: 'right', label: 'Move Right' },
  { action: 'jump', label: 'Jump' },
  { action: 'punch', label: 'Punch' },
  { action: 'dropkick', label: 'Dropkick' },
  { action: 'grab', label: 'Grab / Throw' },
];

export const DEFAULT_CONTROLS: ControlConfig = {
  p1: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    jump: 'Space',
    punch: 'KeyJ',
    dropkick: 'KeyK',
    grab: 'KeyL',
  },
  p2: {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ShiftRight',
    punch: 'Numpad1',
    dropkick: 'Numpad2',
    grab: 'Numpad3',
  },
};

export const CONTROLS_STORAGE_KEY = 'wobble_animals_controls_v1';

export function cloneControls(cfg: ControlConfig): ControlConfig {
  return { p1: { ...cfg.p1 }, p2: { ...cfg.p2 } };
}

export function loadControls(): ControlConfig {
  if (typeof window === 'undefined') return cloneControls(DEFAULT_CONTROLS);
  try {
    const raw = window.localStorage.getItem(CONTROLS_STORAGE_KEY);
    if (!raw) return cloneControls(DEFAULT_CONTROLS);
    const parsed = JSON.parse(raw) as Partial<ControlConfig>;
    const merged = cloneControls(DEFAULT_CONTROLS);
    for (const slot of ['p1', 'p2'] as const) {
      const src = parsed[slot];
      if (!src || typeof src !== 'object') continue;
      for (const { action } of CONTROL_ACTIONS) {
        const val = src[action];
        if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
          merged[slot][action] = val;
        }
      }
    }
    return merged;
  } catch {
    return cloneControls(DEFAULT_CONTROLS);
  }
}

export function saveControls(cfg: ControlConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export function resetControlsToDefaults(): ControlConfig {
  const next = cloneControls(DEFAULT_CONTROLS);
  saveControls(next);
  return next;
}

export interface KeyConflict {
  slot: 'p1' | 'p2';
  action: ControlAction;
  label: string;
}

/** Checks whether a keyboard code is already bound to another action on either player. */
export function findKeyConflict(
  cfg: ControlConfig,
  code: string,
  targetSlot: 'p1' | 'p2',
  targetAction: ControlAction,
): KeyConflict | null {
  for (const slot of ['p1', 'p2'] as const) {
    for (const { action, label } of CONTROL_ACTIONS) {
      if (slot === targetSlot && action === targetAction) continue;
      if (cfg[slot][action] === code) {
        return { slot, action, label };
      }
    }
  }
  return null;
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num ${code.slice(6)}`;
  switch (code) {
    case 'Space':
      return 'Space';
    case 'ArrowUp':
      return 'Up ↑';
    case 'ArrowDown':
      return 'Down ↓';
    case 'ArrowLeft':
      return 'Left ←';
    case 'ArrowRight':
      return 'Right →';
    case 'ShiftLeft':
      return 'L-Shift';
    case 'ShiftRight':
      return 'R-Shift';
    case 'ControlLeft':
      return 'L-Ctrl';
    case 'ControlRight':
      return 'R-Ctrl';
    case 'AltLeft':
      return 'L-Alt';
    case 'AltRight':
      return 'R-Alt';
    case 'Enter':
      return 'Enter';
    case 'Tab':
      return 'Tab';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    default:
      return code;
  }
}

export function formatPlayerControlsSummary(cfg: ControlConfig, mode: '1p' | '2p' | 'online'): string {
  const p1 = cfg.p1;
  const p1Str = `${formatKeyCode(p1.up)}${formatKeyCode(p1.left)}${formatKeyCode(p1.down)}${formatKeyCode(p1.right)} Move · ${formatKeyCode(p1.jump)} Jump · ${formatKeyCode(p1.punch)} Punch · ${formatKeyCode(p1.dropkick)} Dropkick · ${formatKeyCode(p1.grab)} Grab`;
  if (mode !== '2p') return p1Str;
  const p2 = cfg.p2;
  const p2Str = `${formatKeyCode(p2.up)}${formatKeyCode(p2.left)}${formatKeyCode(p2.down)}${formatKeyCode(p2.right)} / ${formatKeyCode(p2.jump)} / ${formatKeyCode(p2.punch)} / ${formatKeyCode(p2.dropkick)} / ${formatKeyCode(p2.grab)}`;
  return `P1: ${p1Str}   |   P2: ${p2Str}`;
}
