import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Entity, GroundSegment, ObstacleType, LevelData, Cloud as CloudType } from '../types';
import { GroundSegment as GroundSegmentComponent } from './GroundSegment';
import { Obstacle } from './Obstacle';
import { Coin } from './Coin';
import { Cloud } from './Cloud';
import { 
    OBSTACLE_SIZE, 
    PLAYER_HEIGHT, 
    GROUND_OFFSET, 
    COIN_SIZE 
} from '../constants';
import { TEXT } from '../translations';
import { 
    PlusIcon, 
    ArrowUturnLeftIcon,     
} from '@heroicons/react/24/solid';

interface LevelEditorProps {
    onSave: (data: LevelData) => void;
    onClose: () => void;
}

const LevelEditor: React.FC<LevelEditorProps> = ({ onSave, onClose }) => {
    const [scrollX, setScrollX] = useState(0);
    const [segments, setSegments] = useState<GroundSegment[]>([
        { id: 1, x: 0, width: 2000, isGap: false }
    ]);
    const [obstacles, setObstacles] = useState<Entity[]>([]);
    const [coins, setCoins] = useState<Entity[]>([]);
    const [clouds, setClouds] = useState<CloudType[]>([]);
    const [goalX, setGoalX] = useState(2000);
    const [selectedTool, setSelectedTool] = useState<'NONE' | 'GROUND' | 'GAP' | 'CRATE' | 'ROCK' | 'BIRD' | 'COIN' | 'GOAL' | 'DELETE'>('NONE');
    const [isDragging, setIsDragging] = useState(false);

    const viewportRef = useRef<HTMLDivElement>(null);

    // Initial Clouds
    useEffect(() => {
        const initialClouds: CloudType[] = [];
        for(let i=0; i<10; i++) {
            initialClouds.push({
                id: Math.random(),
                x: Math.random() * 2000,
                y: Math.random() * 300,
                scale: 0.5 + Math.random() * 1,
                speed: 0.2 + Math.random() * 0.5
            });
        }
        setClouds(initialClouds);
    }, []);

    const handleWheel = (e: React.WheelEvent) => {
        setScrollX(prev => Math.max(0, prev + e.deltaY));
    };

    const placeEntity = useCallback((absoluteX: number, absoluteY: number) => {
        if (selectedTool === 'DELETE') {
            setObstacles(prev => prev.filter(o => 
                !(absoluteX >= o.x && absoluteX <= o.x + o.width && absoluteY >= o.y && absoluteY <= o.y + o.height)
            ));
            setCoins(prev => prev.filter(c => 
                !(absoluteX >= c.x && absoluteX <= c.x + c.width && absoluteY >= c.y && absoluteY <= c.y + c.height)
            ));
            return;
        }

        if (selectedTool === 'CRATE' || selectedTool === 'ROCK' || selectedTool === 'BIRD') {
             const snapX = Math.floor(absoluteX / OBSTACLE_SIZE) * OBSTACLE_SIZE;
             const snapY = Math.floor(absoluteY / OBSTACLE_SIZE) * OBSTACLE_SIZE;
             
             setObstacles(prev => {
                 // Prevent duplicate placement on same spot
                 if (prev.some(o => o.x === snapX && o.y === snapY)) return prev;
                 return [...prev, {
                     id: Date.now() + Math.random(),
                     x: snapX,
                     y: snapY,
                     width: OBSTACLE_SIZE,
                     height: OBSTACLE_SIZE,
                     type: selectedTool as ObstacleType
                 }];
             });
        }
        
        if (selectedTool === 'COIN') {
             setCoins(prev => {
                  const x = absoluteX - COIN_SIZE/2;
                  const y = absoluteY - COIN_SIZE/2;
                  // Simple proximity check to avoid stacking coins too close
                  if (prev.some(c => Math.abs(c.x - x) < 10 && Math.abs(c.y - y) < 10)) return prev;

                  return [...prev, {
                     id: Date.now() + Math.random(),
                     x: x,
                     y: y,
                     width: COIN_SIZE,
                     height: COIN_SIZE
                  }];
             });
        }

        if (selectedTool === 'GOAL') {
            setGoalX(absoluteX);
        }

        // Click-only tools (no drag)
        if (!isDragging) {
             if (selectedTool === 'GROUND') {
                  const last = segments[segments.length-1];
                  const newX = last ? last.x + last.width : 0;
                  setSegments(prev => [...prev, {
                      id: Date.now(),
                      x: newX,
                      width: 500,
                      isGap: false
                  }]);
             }
             
             if (selectedTool === 'GAP') {
                  const last = segments[segments.length-1];
                  const newX = last ? last.x + last.width : 0;
                  setSegments(prev => [...prev, {
                      id: Date.now(),
                      x: newX,
                      width: 200,
                      isGap: true
                  }]);
             }
        }
    }, [selectedTool, isDragging, segments]);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        if (!viewportRef.current) return;
        const rect = viewportRef.current.getBoundingClientRect();
        const absoluteX = e.clientX - rect.left + scrollX;
        const absoluteY = e.clientY - rect.top;
        placeEntity(absoluteX, absoluteY);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        if (!viewportRef.current) return;
        const rect = viewportRef.current.getBoundingClientRect();
        const absoluteX = e.clientX - rect.left + scrollX;
        const absoluteY = e.clientY - rect.top;
        
        // Rate limit dragging placement? relying on React updates might be enough for now
        // For grid based items it naturally strictly limits.
        placeEntity(absoluteX, absoluteY);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleSave = () => {
        onSave({
            name: `Level ${new Date().toLocaleTimeString()}`,
            segments,
            obstacles,
            coins,
            clouds,
            goalX
        });
    };
    
    const extendLevel = () => {
        setGoalX(prev => prev + 1000);
    }

    const ToolButton = ({ tool, label, icon }: { tool: string, label: string, icon?: React.ReactNode }) => (
        <button
            onClick={() => setSelectedTool(tool as any)}
            className={`p-2 rounded-lg flex flex-col items-center justify-center w-20 h-20 border-2 transition-all ${
                selectedTool === tool 
                ? 'bg-sky-100 border-sky-500 shadow-inner' 
                : 'bg-slate-700 border-slate-600 hover:bg-slate-600'
            }`}
            title={label}
        >
            <div className="flex-grow flex items-center justify-center">
                {icon}
            </div>
            <span className={`text-[10px] font-bold uppercase mt-1 ${selectedTool === tool ? 'text-sky-700' : 'text-slate-300'}`}>
                {label}
            </span>
        </button>
    );

    return (
        <div className="relative w-full h-full bg-slate-900 text-white overflow-hidden flex flex-col">
            {/* Toolbar */}
            <div className="h-28 bg-slate-800 flex items-center px-4 gap-2 border-b border-slate-700 z-50 overflow-x-auto shadow-xl">
                <button onClick={onClose} className="px-3 py-2 bg-slate-700 rounded hover:bg-slate-600 flex flex-col items-center gap-1 text-xs font-bold text-slate-300">
                    <ArrowUturnLeftIcon className="w-5 h-5" />
                    {TEXT.BACK}
                </button>
                <div className="h-16 w-px bg-slate-600 mx-2" />
                
                <ToolButton tool="GROUND" label={TEXT.TOOL_GROUND} icon={<div className="w-12 h-4 bg-green-500 border-t-4 border-green-400" />} />
                <ToolButton tool="GAP" label={TEXT.TOOL_GAP} icon={<div className="w-12 h-4 border-2 border-dashed border-slate-500" />} />
                
                <div className="h-16 w-px bg-slate-600 mx-2" />
                
                <ToolButton tool="CRATE" label={TEXT.TOOL_CRATE} icon={<Obstacle type="CRATE" width={30} height={30} />} />
                <ToolButton tool="ROCK" label={TEXT.TOOL_ROCK} icon={<Obstacle type="ROCK" width={30} height={30} />} />
                <ToolButton tool="BIRD" label={TEXT.TOOL_BIRD} icon={<Obstacle type="BIRD" width={30} height={30} />} />
                
                <div className="h-16 w-px bg-slate-600 mx-2" />
                
                <ToolButton tool="COIN" label={TEXT.TOOL_COIN} icon={<Coin collected={false} />} />
                <ToolButton tool="GOAL" label={TEXT.TOOL_GOAL} icon={<div className="w-4 h-8 bg-slate-800 border border-white relative"><div className="absolute top-0 right-0 w-4 h-3 bg-red-600" /></div>} />
                <ToolButton tool="DELETE" label={TEXT.TOOL_DELETE} icon={<div className="w-8 h-8 text-red-500 font-black text-2xl">X</div>} />

                <div className="flex-grow" />
                
                <div className="flex flex-col items-end gap-2">
                     <button onClick={extendLevel} className="flex items-center gap-2 px-3 py-1 bg-sky-700 hover:bg-sky-600 rounded text-xs font-bold">
                        <PlusIcon className="w-4 h-4" />
                        {TEXT.EXTEND_LEVEL}
                     </button>
                     <div className="text-slate-400 text-xs font-mono">
                        {TEXT.POSITION}: {Math.round(scrollX)} / {Math.round(goalX)}
                     </div>
                </div>

                <div className="h-16 w-px bg-slate-600 mx-2" />

                <button onClick={handleSave} className="px-6 py-4 bg-green-600 hover:bg-green-500 rounded-xl font-black shadow-lg hover:scale-105 transition-transform text-sm uppercase tracking-wide">
                    {TEXT.SAVE_AND_PLAY}
                </button>
            </div>

            {/* Editor Canvas */}
            <div 
                className="flex-grow relative overflow-hidden bg-sky-300 cursor-crosshair select-none"
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                ref={viewportRef}
            >
                 <div className="absolute inset-0 pointer-events-none" style={{ transform: `translateX(${-scrollX}px)` }}>
                    
                    {/* Background */}
                    <div className="absolute inset-0 bg-gradient-to-b from-sky-400 to-sky-200" style={{ width: Math.max(goalX + 2000, 10000) }} />
                    <div className="absolute top-8 left-[30vw] w-24 h-24 bg-yellow-300 rounded-full blur-[2px] shadow-[0_0_40px_rgba(253,224,71,0.8)] z-0" />
                    
                    {/* Clouds */}
                    {clouds.map(cloud => (
                        <Cloud key={cloud.id} scale={cloud.scale} x={cloud.x} y={cloud.y} />
                    ))}

                    {/* Goal Line */}
                    <div className="absolute top-0 bottom-0 w-1 bg-white/50 z-0" style={{ left: goalX }} />
                    <div className="absolute bottom-32 w-4 h-64 bg-slate-800 z-10" style={{ left: goalX }}>
                        <div className="absolute top-0 right-0 w-24 h-16 bg-red-600 animate-pulse origin-left skew-y-6" />
                    </div>

                    {/* Player Start Marker */}
                    <div className="absolute bottom-32 left-[20vw] opacity-50 border-2 border-dashed border-black w-[50px] h-[50px] flex items-center justify-center">
                        START
                    </div>

                    {/* Segments */}
                    {segments.map(seg => !seg.isGap && (
                        <GroundSegmentComponent key={seg.id} width={seg.width} x={seg.x} />
                    ))}

                    {/* Obstacles */}
                    {obstacles.map(obs => (
                        <div
                            key={obs.id}
                            className="absolute z-20 flex items-center justify-center border border-white/30"
                            style={{
                                left: obs.x,
                                top: obs.y,
                                width: obs.width,
                                height: obs.height
                            }}
                        >
                            <Obstacle type={obs.type!} width={obs.width} height={obs.height} />
                        </div>
                    ))}

                    {/* Coins */}
                    {coins.map(coin => (
                        <div
                            key={coin.id}
                            className="absolute z-20 flex items-center justify-center opacity-80"
                            style={{
                                left: coin.x,
                                top: coin.y,
                                width: coin.width,
                                height: coin.height
                            }}
                        >
                            <Coin collected={false} />
                        </div>
                    ))}
                    
                    {/* Grid Hint (optional) */}
                    <div className="absolute inset-0 z-50 pointer-events-none opacity-10" 
                        style={{ 
                            backgroundImage: `linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)`,
                            backgroundSize: `${OBSTACLE_SIZE}px ${OBSTACLE_SIZE}px`
                        }} 
                    />

                 </div>
                 
                 {/* Hints */}
                 <div className="absolute bottom-4 right-4 bg-black/50 text-white px-2 py-1 rounded text-xs pointer-events-none flex flex-col items-end">
                     <div>{TEXT.SCROLL_HINT}</div>
                     <div>{TEXT.EDITOR_HINT}</div>
                 </div>
            </div>
        </div>
    );
};

export default LevelEditor;
