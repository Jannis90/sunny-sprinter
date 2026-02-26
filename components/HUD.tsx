import React from 'react';
import { HeartIcon, CurrencyDollarIcon, ArrowsPointingOutIcon } from '@heroicons/react/24/solid';

interface HUDProps {
    lives: number;
    distance: number;
    score: number;
    coins: number;
    onToggleFullscreen: () => void;
}

export const HUD: React.FC<HUDProps> = ({ lives, distance, score, coins, onToggleFullscreen }) => {
    return (
        <>
            <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start z-50 pointer-events-none">
                <div className="flex flex-col gap-2">
                    <div className="flex gap-1 drop-shadow-lg">
                        {[...Array(3)].map((_, i) => (
                            <HeartIcon 
                                key={i} 
                                className={`w-10 h-10 ${i < lives ? 'text-red-500 animate-pulse' : 'text-slate-400/50'}`} 
                            />
                        ))}
                    </div>
                    <div className="bg-white/60 backdrop-blur px-4 py-1 rounded-full font-bold text-sky-800 border-2 border-white/80 shadow-sm inline-block w-max">
                        {distance} m
                    </div>
                </div>
                
                <div className="flex flex-col items-end gap-2">
                    <div className="text-4xl font-black text-white stroke-sky-800 drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] flex items-center gap-2">
                    <span>{score}</span>
                    </div>
                    <div className="flex items-center gap-2 bg-yellow-400/90 px-4 py-1 rounded-full border-2 border-white shadow-lg">
                        <CurrencyDollarIcon className="w-6 h-6 text-yellow-800" />
                        <span className="font-bold text-yellow-900 text-lg">{coins}</span>
                    </div>
                </div>
            </div>
            
            {/* Fullscreen Button */}
            <div className="absolute bottom-6 right-6 z-50">
                <button onClick={onToggleFullscreen} className="bg-white/30 hover:bg-white/50 p-3 rounded-xl text-white backdrop-blur shadow-lg transition-all active:scale-95">
                    <ArrowsPointingOutIcon className="w-8 h-8" />
                </button>
            </div>
        </>
    );
};
