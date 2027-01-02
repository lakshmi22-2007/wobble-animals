export type SoundPreset = 'playful' | 'retro' | 'soft';

export interface AudioSettings {
  muted: boolean;
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  preset: SoundPreset;
}

export const AUDIO_STORAGE_KEY = 'wobble_animals_audio_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  sfxVolume: 0.8,
  musicVolume: 0.35,
  preset: 'playful',
};

export const SOUND_PRESETS: Array<{ id: SoundPreset; label: string }> = [
  { id: 'playful', label: 'Playful' },
  { id: 'retro', label: 'Retro 8-Bit' },
  { id: 'soft', label: 'Soft' },
];

export const VALID_SOUND_PRESETS = new Set<SoundPreset>(['playful', 'retro', 'soft']);

export function clampUnitVolume(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

export function sanitizeAudioSettings(raw: unknown): AudioSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const preset = VALID_SOUND_PRESETS.has(obj.preset as SoundPreset)
    ? (obj.preset as SoundPreset)
    : DEFAULT_AUDIO_SETTINGS.preset;
  return {
    muted: Boolean(obj.muted),
    sfxVolume: clampUnitVolume(obj.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
    musicVolume: clampUnitVolume(obj.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    preset,
  };
}

export function loadAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    return sanitizeAudioSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(sanitizeAudioSettings(settings)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Per-sound rate-limit gate preventing rapid collisions from stacking or distorting.
 */
export function shouldPlayWithCooldown(
  lastPlayedMs: Map<string, number>,
  key: string,
  nowMs: number,
  cooldownMs = 60,
): boolean {
  const prev = lastPlayedMs.get(key);
  if (prev !== undefined && nowMs - prev < cooldownMs) {
    return false;
  }
  lastPlayedMs.set(key, nowMs);
  return true;
}
