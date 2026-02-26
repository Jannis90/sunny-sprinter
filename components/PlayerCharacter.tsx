import React from 'react';

interface PlayerCharacterProps {
  isJumping: boolean;
  isDoubleJumping: boolean;
  isDead: boolean;
  isBirdMode: boolean; // New prop
}

export const PlayerCharacter: React.FC<PlayerCharacterProps> = ({ isJumping, isDoubleJumping, isDead, isBirdMode }) => {
  const isRunning = !isJumping && !isDead && !isBirdMode;

  // --- BIRD MODE VISUAL ---
  if (isBirdMode) {
    return (
        <div className={`relative w-full h-full transition-transform duration-100 ${isDead ? 'rotate-90 grayscale' : ''}`}>
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-8">
                 {/* Body */}
                 <div className="absolute inset-0 bg-yellow-400 rounded-full border-2 border-yellow-600 z-10" />
                 
                 {/* Wing (Flapping) */}
                 <div className="absolute top-4 -left-2 w-6 h-4 bg-white rounded-full border border-slate-300 z-20 animate-[spin_0.2s_infinite_alternate]" style={{ transformOrigin: 'right center' }} />
                 
                 {/* Eye */}
                 <div className="absolute top-1 right-2 w-4 h-4 bg-white rounded-full z-20">
                     <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-black rounded-full" />
                 </div>

                 {/* Beak */}
                 <div className="absolute top-3 -right-2 w-4 h-3 bg-orange-500 rounded-full z-0" />
                 
                 {/* Tail */}
                 <div className="absolute top-2 -left-3 w-4 h-4 bg-yellow-500 rounded-full z-0" />
             </div>
        </div>
    );
  }

  // --- NORMAL GIRL VISUAL ---
  return (
    <div className={`relative w-full h-full ${isDoubleJumping ? 'animate-salto' : ''} ${isDead ? 'opacity-50 grayscale rotate-90 transition-all duration-500' : ''}`}>
      
      {/* Back Hair (Ponytail) - Flowing behind */}
      <div className={`absolute top-2 -left-2 w-5 h-8 bg-yellow-300 rounded-full z-0 origin-top-right ${isRunning ? 'animate-pulse' : ''}`} style={{ transform: 'rotate(20deg)' }} />

      {/* Head */}
      <div className="absolute top-0 right-1 w-9 h-9 bg-orange-100 rounded-full z-10 border-2 border-orange-200">
          {/* Eye (Side view) */}
          <div className="absolute top-3 right-1 w-2 h-2 bg-black rounded-full" />
          {/* Blush */}
          <div className="absolute top-5 right-2 w-2 h-1 bg-pink-300 rounded-full opacity-50" />
      </div>

      {/* Hair Top/Bangs */}
      <div className="absolute top-0 right-1 w-9 h-4 bg-yellow-300 rounded-t-full z-10" />
      <div className="absolute top-2 right-6 w-2 h-4 bg-yellow-300 rounded-full z-10 rotate-12" />

      {/* Body / Dress */}
      <div className="absolute top-8 left-2 w-8 h-10 bg-pink-400 z-10 rounded-t-lg" 
           style={{ clipPath: 'polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%)' }}>
      </div>

      {/* Arm (Left/Back) */}
      <div className={`absolute top-9 left-4 w-2 h-8 bg-orange-100 rounded-full z-0 origin-top ${isRunning ? 'animate-run-leg-l' : (isJumping ? '-rotate-90' : 'rotate-12')}`} />

      {/* Leg (Left/Back) */}
      <div className={`absolute top-16 left-3 w-3 h-8 bg-white rounded-b-md z-0 origin-top ${isRunning ? 'animate-run-leg-l' : (isJumping ? '-rotate-12' : '')}`}>
          <div className="absolute bottom-0 left-0 w-full h-2 bg-red-500 rounded-b-md" /> {/* Shoe */}
      </div>

      {/* Body Overlay (to hide back arm/leg top) */}
      <div className="absolute top-8 left-2 w-8 h-10 bg-pink-400 z-10 rounded-t-lg opacity-0" /> {/* Spacer */}

      {/* Leg (Right/Front) */}
      <div className={`absolute top-16 left-5 w-3 h-8 bg-white rounded-b-md z-10 origin-top ${isRunning ? 'animate-run-leg-r' : (isJumping ? 'rotate-12' : '')}`}>
          <div className="absolute bottom-0 left-0 w-full h-2 bg-red-500 rounded-b-md" /> {/* Shoe */}
      </div>

      {/* Arm (Right/Front) */}
      <div className={`absolute top-9 left-5 w-2 h-8 bg-orange-100 rounded-full z-20 origin-top ${isRunning ? 'animate-run-leg-r' : (isJumping ? '-rotate-45' : '-rotate-12')}`} />

    </div>
  );
};