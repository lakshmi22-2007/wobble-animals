import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import {
  CONTROL_ACTIONS,
  type ControlAction,
  type ControlConfig,
  findKeyConflict,
  formatKeyCode,
  resetControlsToDefaults,
  saveControls,
} from '../game/controls';

interface ControlsModalProps {
  controls: ControlConfig;
  onChange: (next: ControlConfig) => void;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({ controls, onChange, onClose }) => {
  const [listening, setListening] = useState<{ slot: 'p1' | 'p2'; action: ControlAction } | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!listening) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        setConflictMsg(null);
        return;
      }
      const conflict = findKeyConflict(controls, e.code, listening.slot, listening.action);
      if (conflict) {
        const who = conflict.slot === 'p1' ? 'Player 1' : 'Player 2';
        setConflictMsg(`"${formatKeyCode(e.code)}" is already bound to ${who} · ${conflict.label}. Pick another key.`);
        return;
      }
      const next: ControlConfig = {
        p1: { ...controls.p1 },
        p2: { ...controls.p2 },
      };
      next[listening.slot][listening.action] = e.code;
      saveControls(next);
      onChange(next);
      setConflictMsg(null);
      setListening(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listening, controls, onChange]);

  const handleReset = () => {
    const defaults = resetControlsToDefaults();
    onChange(defaults);
    setListening(null);
    setConflictMsg(null);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#fff8e8] p-6 md:p-7 text-[#2c3442] shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#ff6f4a] text-white flex items-center justify-center shadow">
              <Keyboard className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold leading-none">Controls</h2>
              <p className="text-xs font-bold text-[#6e7b8e] mt-1">
                Click any action to rebind · Saved automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close controls"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#e8dcc2] text-[#453a2a] hover:bg-[#dacba9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {conflictMsg && (
          <div className="mt-4 rounded-xl bg-[#ffebe8] px-4 py-2 text-xs font-extrabold text-[#b8281c]">
            {conflictMsg}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['p1', 'p2'] as const).map((slot) => (
            <div key={slot} className="rounded-2xl bg-[#f4ebd4] p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: slot === 'p1' ? '#e39a12' : '#e04f47' }}
                >
                  {slot === 'p1' ? 'Player 1 (YOU)' : 'Player 2 (Local)'}
                </span>
                {slot === 'p1' && (
                  <span className="text-[10px] font-bold text-[#6e6452] whitespace-nowrap">
                    Click · RClick · Q Sprint
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                {CONTROL_ACTIONS.map(({ action, label }) => {
                  const isActive = listening?.slot === slot && listening?.action === action;
                  const code = controls[slot][action];
                  return (
                    <div
                      key={action}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white/80 px-3 py-1.5"
                    >
                      <span className="text-sm font-bold text-[#333c4d]">{label}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConflictMsg(null);
                          setListening(isActive ? null : { slot, action });
                        }}
                        className={`min-w-[116px] rounded-lg px-3 py-1 text-xs font-extrabold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#ff6f4a] text-white ring-2 ring-[#ffc668] animate-pulse'
                            : 'bg-[#e6eef7] text-[#22354d] hover:bg-[#d3e2f2]'
                        }`}
                      >
                        {isActive ? 'Press any key...' : formatKeyCode(code)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-full bg-[#e8dcc2] px-5 py-2.5 text-sm font-extrabold text-[#4c3c27] hover:bg-[#dccba7] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#ff6f4a] px-8 py-2.5 font-display text-lg font-bold text-white shadow-[0_4px_0_#c24426] hover:bg-[#f25d37] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
