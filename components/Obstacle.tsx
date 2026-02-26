import React from 'react';
import { ObstacleType } from '../types';

interface ObstacleProps {
    type: ObstacleType;
    width: number;
    height: number;
}

export const Obstacle: React.FC<ObstacleProps> = ({ type, width, height }) => {
    return (
        <>
            {type === ObstacleType.ROCK && (
                <div className="w-full h-full relative">
                        <div className="absolute bottom-0 w-full h-full bg-slate-600 rounded-lg transform rotate-45 border-r-4 border-b-4 border-slate-800" />
                </div>
            )}
            {type === ObstacleType.CRATE && (
                <div className="w-full h-full bg-[#8D6E63] rounded-sm border-[3px] border-[#5D4037] flex items-center justify-center shadow-lg relative overflow-hidden">
                    {/* Wood Planks Texture */}
                    <div className="w-full h-[2px] bg-[#5D4037] absolute top-1/3" />
                    <div className="w-full h-[2px] bg-[#5D4037] absolute top-2/3" />
                    <div className="w-[2px] h-full bg-[#5D4037] absolute left-1/2" />
                    <div className="absolute inset-0 border border-[#A1887F] opacity-50" />
                </div>
            )}
            {type === ObstacleType.BIRD && (
                <div className="w-full h-8 bg-red-500 rounded-full relative animate-pulse shadow-sm">
                    <div className="absolute -left-2 top-2 w-4 h-4 bg-yellow-400 rounded-full" /> 
                    <div className="absolute -top-3 right-4 w-6 h-4 bg-white/80 rounded-full rotate-12 animate-bounce" /> 
                </div>
            )}
        </>
    );
};
