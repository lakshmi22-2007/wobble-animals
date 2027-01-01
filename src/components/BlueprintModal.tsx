import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { UNITY_BLUEPRINT_SECTIONS } from '../data/unityBlueprint';

interface BlueprintModalProps {
  open: boolean;
  onClose: () => void;
}

export const BlueprintModal: React.FC<BlueprintModalProps> = ({ open, onClose }) => {
  const [activeId, setActiveId] = useState(UNITY_BLUEPRINT_SECTIONS[0].id);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const section =
    UNITY_BLUEPRINT_SECTIONS.find((s) => s.id === activeId) ?? UNITY_BLUEPRINT_SECTIONS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(section.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="flex flex-col w-full max-w-4xl max-h-[86vh] rounded-2xl bg-[#181d26] text-[#e8eef7] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#ffd447]">
              Unity 6 C# Architecture Blueprint
            </h2>
            <p className="text-xs text-white/60">
              Folder structure, rigidbody masses, ConfigurableJoint drives, and copy-ready C# scripts
            </p>
          </div>
          <button
            type="button"
            aria-label="Close blueprint"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-5 py-3 overflow-x-auto border-b border-white/10 bg-[#12161d]">
          {UNITY_BLUEPRINT_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                s.id === activeId
                  ? 'bg-[#ffd447] text-[#1f160a]'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-5 py-2 bg-[#1c222d] text-xs text-white/60">
          <span className="font-mono">{section.filename ?? section.label}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#7ef2a5]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <pre className="flex-1 overflow-auto p-5 text-[12.5px] leading-relaxed font-mono text-[#dce7f7]">
          {section.content}
        </pre>
      </div>
    </div>
  );
};
