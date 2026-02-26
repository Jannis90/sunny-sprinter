import React from 'react';

interface CloudProps {
    scale: number;
    x: number;
    y: number;
}

export const Cloud: React.FC<CloudProps> = ({ scale, x, y }) => {
    return (
        <div 
            className="absolute bg-white/80 rounded-full blur-md opacity-80"
            style={{
                left: x,
                top: y,
                width: 120 * scale,
                height: 60 * scale,
                transform: `scale(${scale})`
            }}
        />
    );
};
