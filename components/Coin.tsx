import React from 'react';

interface CoinProps {
    collected: boolean;
}

export const Coin: React.FC<CoinProps> = ({ collected }) => {
    return (
        <div
            className={`w-full h-full rounded-full bg-yellow-400 border-4 border-yellow-200 shadow-[0_0_15px_rgba(250,204,21,0.6)] flex items-center justify-center ${collected ? 'animate-coin-pop' : 'animate-bounce'}`}
        >
            {!collected && <span className="text-yellow-700 font-bold opacity-50">$</span>}
        </div>
    );
};
