import React, { useState } from 'react';
import Game from './components/Game';
import LevelEditor from './components/LevelEditor';
import { LevelData } from './types';
import { PencilSquareIcon, PlayIcon } from '@heroicons/react/24/solid';

type AppView = 'MENU' | 'EDITOR' | 'GAME';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('MENU');
  const [currentLevel, setCurrentLevel] = useState<LevelData | null>(null);

  const handleLevelSave = (data: LevelData) => {
      // In a real app we would save to disk/localstorage.
      // For now, we just "Play" the level immediately after saving
      console.log("Saved Level:", data);
      setCurrentLevel(data);
      setView('GAME');
  };

  const startEditor = () => {
      setView('EDITOR');
  };

  const startEndless = () => {
      setCurrentLevel(null);
      setView('GAME');
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-sky-300 font-sans text-slate-800">
      
      {view === 'MENU' && (
          <div className="absolute inset-0 z-50 bg-sky-900 flex items-center justify-center">
              <div className="bg-white p-10 rounded-[2rem] shadow-2xl text-center max-w-lg border-8 border-sky-400">
                  <h1 className="text-6xl font-black text-sky-500 mb-2 tracking-tight">Sunny Sprinter</h1>
                  <p className="text-slate-400 mb-10 font-bold text-xl uppercase tracking-widest">Level Edition</p>
                  
                  <div className="flex flex-col gap-4">
                      <button 
                        onClick={startEditor}
                        className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-black py-5 px-8 rounded-2xl shadow-xl flex items-center justify-center gap-3 text-2xl transition-all active:scale-95"
                      >
                          <PencilSquareIcon className="w-8 h-8" />
                          LEVEL EDITOR
                      </button>

                      <div className="relative flex py-5 items-center">
                            <div className="flex-grow border-t border-slate-200"></div>
                            <span className="flex-shrink-0 mx-4 text-slate-300 font-bold text-sm">LEGACY</span>
                            <div className="flex-grow border-t border-slate-200"></div>
                      </div>

                      <button 
                        onClick={startEndless}
                        className="w-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-black py-4 px-8 rounded-2xl shadow-sm flex items-center justify-center gap-3 text-xl transition-all active:scale-95"
                      >
                          <PlayIcon className="w-6 h-6" />
                          Endless Mode
                      </button>
                  </div>
              </div>
          </div>
      )}

      {view === 'EDITOR' && (
          <LevelEditor 
            onSave={handleLevelSave} 
            onClose={() => setView('MENU')} 
          />
      )}

      {view === 'GAME' && (
          <Game 
            mode={currentLevel ? 'LEVEL' : 'ENDLESS'}
            levelData={currentLevel}
            onExit={() => setView('MENU')}
            onLevelComplete={() => {
                // Return to menu or editor?
                // Let's stay in Game but show "Victory" screen which has "Exit" button
            }}
          />
      )}

    </div>
  );
};

export default App;