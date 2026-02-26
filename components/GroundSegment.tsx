import React from 'react';
import { GROUND_OFFSET } from '../constants';

interface GroundSegmentProps {
    width: number;
    x: number;
}

export const GroundSegment: React.FC<GroundSegmentProps> = ({ width, x }) => {
    return (
        <div
            className="absolute bottom-0 z-10 bg-green-500 border-t-[6px] border-green-400 box-border overflow-hidden shadow-2xl"
            style={{
                left: x,
                width: width + 5, 
                height: GROUND_OFFSET
            }}
        >
            <div className="absolute top-0 left-0 w-full h-3 bg-green-600/30" />
            
            <div className="w-full h-full bg-[#5D4037] mt-3 relative overflow-hidden">
                    <div className="absolute w-full h-full opacity-20" 
                        style={{ backgroundImage: 'radial-gradient(circle, #3E2723 2px, transparent 2.5px)', backgroundSize: '16px 16px' }} 
                    />
            </div>
        </div>
    );
};
