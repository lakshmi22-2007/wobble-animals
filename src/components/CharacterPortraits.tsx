import React from 'react';
import type { CharacterId } from '../game/types';

export const CHARACTER_PORTRAITS: Record<CharacterId, React.ReactNode> = {
  dino: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#d9efc0" />
      {/* Back spikes */}
      <polygon points="24,14 29,6 35,14" fill="#63a82c" />
      <polygon points="18,22 21,15 26,20" fill="#63a82c" />
      {/* Neck & torso */}
      <ellipse cx="32" cy="54" rx="18" ry="14" fill="#8ed14b" />
      <ellipse cx="33" cy="55" rx="10" ry="10" fill="#e6f5c9" />
      {/* Head & rounded snout */}
      <ellipse cx="30" cy="30" rx="17" ry="18" fill="#8ed14b" />
      <ellipse cx="35" cy="37" rx="17" ry="11" fill="#9bdc56" />
      {/* Smile & stubby white teeth */}
      <path d="M21 41 Q34 48 48 39" stroke="#4f8220" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <polygon points="26,43 29,43 27.5,39" fill="#ffffff" />
      <polygon points="34,45 37,45 35.5,41" fill="#ffffff" />
      <polygon points="41,43 44,43 42.5,39" fill="#ffffff" />
      {/* Nostrils */}
      <circle cx="33" cy="33" r="1.4" fill="#4f8220" />
      <circle cx="41" cy="32" r="1.4" fill="#4f8220" />
      {/* Sleepy half-lidded eyes */}
      <circle cx="24" cy="24" r="5" fill="#ffffff" />
      <circle cx="25" cy="25" r="2.2" fill="#231c1a" />
      <path d="M19 23 Q24 18 29 23 L29 19 L19 19 Z" fill="#8ed14b" />
      <circle cx="38" cy="23" r="5" fill="#ffffff" />
      <circle cx="39" cy="24" r="2.2" fill="#231c1a" />
      <path d="M33 22 Q38 17 43 22 L43 18 L33 18 Z" fill="#8ed14b" />
    </svg>
  ),
  corgi: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#ffe4b8" />
      {/* Pointy upright ears */}
      <polygon points="10,30 14,8 28,22" fill="#f5a136" />
      <polygon points="54,30 50,8 36,22" fill="#f5a136" />
      <polygon points="15,26 17,14 25,22" fill="#fff6e0" />
      <polygon points="49,26 47,14 39,22" fill="#fff6e0" />
      {/* Torso & collar */}
      <ellipse cx="32" cy="56" rx="18" ry="13" fill="#f5a136" />
      <ellipse cx="32" cy="57" rx="12" ry="11" fill="#fff6e0" />
      <path d="M18 46 Q32 53 46 46" stroke="#d93829" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="52" r="5" fill="#f2c23a" stroke="#b58312" strokeWidth="1.2" />
      {/* Head */}
      <circle cx="32" cy="31" r="19" fill="#f5a136" />
      <rect x="28" y="13" width="8" height="17" rx="4" fill="#fff6e0" />
      <ellipse cx="32" cy="38" rx="14" ry="10" fill="#fff6e0" />
      <circle cx="24" cy="27" r="3.4" fill="#231c1a" />
      <circle cx="40" cy="27" r="3.4" fill="#231c1a" />
      <circle cx="25" cy="26" r="1.1" fill="#ffffff" />
      <circle cx="41" cy="26" r="1.1" fill="#ffffff" />
      <ellipse cx="32" cy="35" rx="5" ry="3.8" fill="#231c1a" />
    </svg>
  ),
  tiger: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#f5cfb0" />
      {/* Round ears */}
      <circle cx="15" cy="18" r="8" fill="#4f2c14" />
      <circle cx="49" cy="18" r="8" fill="#4f2c14" />
      <circle cx="15" cy="18" r="4.5" fill="#fff3df" />
      <circle cx="49" cy="18" r="4.5" fill="#fff3df" />
      {/* Body */}
      <ellipse cx="32" cy="56" rx="20" ry="13" fill="#ef8c2e" />
      <ellipse cx="32" cy="57" rx="11" ry="10" fill="#fff3df" />
      {/* Head */}
      <circle cx="32" cy="32" r="20" fill="#ef8c2e" />
      {/* Tiger stripes */}
      <path d="M26 14 L32 23 L38 14" stroke="#3d2210" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 27 L20 29 M12 34 L20 33" stroke="#3d2210" strokeWidth="3" strokeLinecap="round" />
      <path d="M52 27 L44 29 M52 34 L44 33" stroke="#3d2210" strokeWidth="3" strokeLinecap="round" />
      {/* Muzzle & pink nose */}
      <ellipse cx="26" cy="38" rx="9" ry="7" fill="#fff3df" />
      <ellipse cx="38" cy="38" rx="9" ry="7" fill="#fff3df" />
      <circle cx="25" cy="27" r="3.4" fill="#231c1a" />
      <circle cx="39" cy="27" r="3.4" fill="#231c1a" />
      <ellipse cx="32" cy="34" rx="4.5" ry="3" fill="#f498b4" />
    </svg>
  ),
  cat: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#fce1be" />
      {/* Pointy ears */}
      <polygon points="12,28 16,9 28,22" fill="#f39c44" />
      <polygon points="52,28 48,9 36,22" fill="#f39c44" />
      <polygon points="16,25 19,14 25,22" fill="#f6adc2" />
      <polygon points="48,25 45,14 39,22" fill="#f6adc2" />
      {/* Body + red collar & shiny bell */}
      <ellipse cx="32" cy="56" rx="18" ry="13" fill="#f39c44" />
      <ellipse cx="32" cy="57" rx="10" ry="10" fill="#fff4df" />
      <path d="M18 47 Q32 53 46 47" stroke="#d9362b" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="52" r="5" fill="#e83b32" stroke="#f2c23a" strokeWidth="1.6" />
      {/* Head */}
      <circle cx="32" cy="32" r="19" fill="#f39c44" />
      {/* Soft tabby forehead marks */}
      <path d="M27 16 L29 22 M32 15 L32 22 M37 16 L35 22" stroke="#d4721f" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="26" cy="38" rx="8.5" ry="6.5" fill="#fff4df" />
      <ellipse cx="38" cy="38" rx="8.5" ry="6.5" fill="#fff4df" />
      <circle cx="24" cy="29" r="3.5" fill="#231c1a" />
      <circle cx="40" cy="29" r="3.5" fill="#231c1a" />
      <circle cx="25" cy="28" r="1.1" fill="#ffffff" />
      <circle cx="41" cy="28" r="1.1" fill="#ffffff" />
      <ellipse cx="32" cy="35" rx="3.2" ry="2.2" fill="#f498b4" />
    </svg>
  ),
  otter: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#e7dbc8" />
      {/* Small side ears */}
      <circle cx="13" cy="26" r="5.5" fill="#9c7e63" />
      <circle cx="51" cy="26" r="5.5" fill="#9c7e63" />
      {/* Body */}
      <ellipse cx="32" cy="56" rx="18" ry="14" fill="#a8886c" />
      <ellipse cx="32" cy="57" rx="11" ry="11" fill="#efe2cb" />
      {/* Rounded head */}
      <ellipse cx="32" cy="31" rx="19" ry="18" fill="#b39578" />
      <ellipse cx="32" cy="36" rx="14" ry="11" fill="#efe2cb" />
      <circle cx="23" cy="26" r="3.3" fill="#231c1a" />
      <circle cx="41" cy="26" r="3.3" fill="#231c1a" />
      <circle cx="24" cy="25" r="1" fill="#ffffff" />
      <circle cx="42" cy="25" r="1" fill="#ffffff" />
      {/* Big dark glossy oval nose */}
      <ellipse cx="32" cy="34" rx="7.2" ry="5" fill="#2c2019" />
      <ellipse cx="30" cy="32" rx="2.4" ry="1.1" fill="#6b5649" />
    </svg>
  ),
  moose: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#e6d3c7" />
      {/* Broad dark-brown antlers */}
      <path d="M18 22 Q6 18 4 8 M10 15 L12 7 M14 17 L18 11" stroke="#452b1b" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M46 22 Q58 18 60 8 M54 15 L52 7 M50 17 L46 11" stroke="#452b1b" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      {/* Cozy red scarf */}
      <ellipse cx="32" cy="57" rx="18" ry="12" fill="#8d6852" />
      <path d="M14 48 Q32 58 50 48 L48 56 Q32 63 16 56 Z" fill="#d6332f" />
      {/* Head & big rounded snout */}
      <ellipse cx="32" cy="29" rx="16" ry="17" fill="#8d6852" />
      <ellipse cx="32" cy="39" rx="15" ry="11" fill="#6e4b3a" />
      <ellipse cx="26" cy="40" rx="2.1" ry="2.8" fill="#3a2317" />
      <ellipse cx="38" cy="40" rx="2.1" ry="2.8" fill="#3a2317" />
      <circle cx="24" cy="25" r="3" fill="#231c1a" />
      <circle cx="40" cy="25" r="3" fill="#231c1a" />
    </svg>
  ),
  duck: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#dcebf7" />
      {/* Tiny black head feather tufts */}
      <path d="M29 14 L26 6 M32 13 L32 5 M35 14 L38 6" stroke="#1e2229" strokeWidth="2.8" strokeLinecap="round" />
      {/* Smooth white body & head */}
      <ellipse cx="32" cy="56" rx="18" ry="14" fill="#f7f9fc" />
      <ellipse cx="32" cy="32" rx="18" ry="19" fill="#ffffff" />
      {/* Goofy wide eyes */}
      <circle cx="24" cy="27" r="5.5" fill="#ffffff" stroke="#d5dde8" strokeWidth="1.2" />
      <circle cx="40" cy="27" r="5.5" fill="#ffffff" stroke="#d5dde8" strokeWidth="1.2" />
      <circle cx="25.5" cy="27.5" r="2.1" fill="#1e1c1a" />
      <circle cx="38.5" cy="27.5" r="2.1" fill="#1e1c1a" />
      {/* Big flat orange-yellow bill */}
      <ellipse cx="32" cy="41" rx="15" ry="7.2" fill="#f7ad3b" />
      <path d="M19 41 Q32 45 45 41" stroke="#d98218" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </svg>
  ),
  croc: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#cfeac2" />
      {/* Body + chunky gold chain necklace */}
      <ellipse cx="32" cy="56" rx="19" ry="13" fill="#7ac942" />
      <path d="M18 46 Q32 60 46 46" stroke="#f2c23a" strokeWidth="4.8" strokeDasharray="4 2" fill="none" strokeLinecap="round" />
      <circle cx="32" cy="55" r="4.8" fill="#f2c23a" stroke="#b58312" strokeWidth="1.2" />
      {/* Head & snout */}
      <ellipse cx="32" cy="30" rx="17" ry="18" fill="#7ac942" />
      <rect x="13" y="31" width="38" height="14" rx="7" fill="#8ad84e" />
      {/* White side teeth */}
      <polygon points="18,45 21,45 19.5,41" fill="#ffffff" />
      <polygon points="27,45 30,45 28.5,41" fill="#ffffff" />
      <polygon points="35,45 38,45 36.5,41" fill="#ffffff" />
      <polygon points="43,45 46,45 44.5,41" fill="#ffffff" />
      {/* Cool black sunglasses */}
      <ellipse cx="23" cy="24" rx="8.5" ry="6.2" fill="#12161c" stroke="#f2c23a" strokeWidth="1.4" />
      <ellipse cx="41" cy="24" rx="8.5" ry="6.2" fill="#12161c" stroke="#f2c23a" strokeWidth="1.4" />
      <line x1="31.5" y1="23" x2="32.5" y2="23" stroke="#f2c23a" strokeWidth="2.4" />
      <line x1="19" y1="21" x2="23" y2="21" stroke="#5d6b80" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="37" y1="21" x2="41" y2="21" stroke="#5d6b80" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  bunny: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#d9dfe8" />
      {/* Tall upright ears with pink inner */}
      <rect x="17" y="4" width="11" height="27" rx="5.5" fill="#e6eaef" />
      <rect x="36" y="4" width="11" height="27" rx="5.5" fill="#e6eaef" />
      <rect x="20" y="9" width="5" height="17" rx="2.5" fill="#f4a4be" />
      <rect x="39" y="9" width="5" height="17" rx="2.5" fill="#f4a4be" />
      {/* Body */}
      <ellipse cx="32" cy="56" rx="18" ry="13" fill="#e6eaef" />
      <ellipse cx="32" cy="57" rx="11" ry="10" fill="#ffffff" />
      {/* Head + chubby cheeks */}
      <circle cx="32" cy="36" r="18" fill="#e6eaef" />
      <circle cx="20" cy="40" r="8" fill="#ffffff" />
      <circle cx="44" cy="40" r="8" fill="#ffffff" />
      <circle cx="24" cy="33" r="3.4" fill="#231c1a" />
      <circle cx="40" cy="33" r="3.4" fill="#231c1a" />
      <circle cx="25" cy="32" r="1.1" fill="#ffffff" />
      <circle cx="41" cy="32" r="1.1" fill="#ffffff" />
      <ellipse cx="32" cy="39" rx="3" ry="2.2" fill="#f498b4" />
    </svg>
  ),
  pig: (
    <svg viewBox="0 0 64 64" className="w-full h-full">
      <rect width="64" height="64" fill="#e8b8b8" />
      {/* Pink mohawk crest */}
      <polygon points="26,18 32,4 38,18" fill="#e8486c" />
      <polygon points="22,20 26,9 32,19" fill="#d9385a" />
      <polygon points="32,19 38,9 42,20" fill="#d9385a" />
      {/* Small pink ears */}
      <polygon points="12,26 16,13 24,22" fill="#f5a8a8" />
      <polygon points="52,26 48,13 40,22" fill="#f5a8a8" />
      {/* Body + black skull bandana */}
      <ellipse cx="32" cy="56" rx="19" ry="13" fill="#f5a8a8" />
      <polygon points="14,45 50,45 32,62" fill="#1b1d24" />
      <circle cx="32" cy="52" r="4.5" fill="#ffffff" />
      <circle cx="30.5" cy="52" r="1.1" fill="#1b1d24" />
      <circle cx="33.5" cy="52" r="1.1" fill="#1b1d24" />
      {/* Head + oval snout */}
      <circle cx="32" cy="32" r="18" fill="#f5a8a8" />
      <ellipse cx="32" cy="37" rx="9" ry="6.2" fill="#ffd7d7" />
      <ellipse cx="29" cy="37" rx="1.6" ry="2.4" fill="#70363e" />
      <ellipse cx="35" cy="37" rx="1.6" ry="2.4" fill="#70363e" />
      <circle cx="23" cy="27" r="3.2" fill="#231c1a" />
      <circle cx="41" cy="27" r="3.2" fill="#231c1a" />
    </svg>
  ),
};
