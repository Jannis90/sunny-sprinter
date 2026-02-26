import { useState, useRef, useEffect, useCallback } from 'react';
import { GameState, Entity, ObstacleType, GroundSegment as GroundSegmentType, Cloud as CloudType, LevelData } from '../types';
import {
    GRAVITY,
    JUMP_FORCE,
    DOUBLE_JUMP_FORCE,
    FLAP_FORCE,
    INITIAL_SPEED,
    MAX_SPEED,
    SPAWN_RATE_INITIAL,
    GROUND_OFFSET,
    CHECKPOINT_INTERVAL,
    PLAYER_WIDTH,
    PLAYER_HEIGHT,
    OBSTACLE_SIZE,
    COIN_SIZE
} from '../constants';

interface UseGameLogicProps {
    mode?: 'ENDLESS' | 'LEVEL';
    levelData?: LevelData | null;
    onLevelComplete?: () => void;
}

export const useGameLogic = ({ mode = 'ENDLESS', levelData, onLevelComplete }: UseGameLogicProps = {}) => {
  // --- STATE ---
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(3);
  const [distance, setDistance] = useState(0);
  const [showCheckpoint, setShowCheckpoint] = useState(false);
  const [dimensions, setDimensions] = useState({ w: window.innerWidth, h: window.innerHeight });

  // --- REFS (Mutable game state for performance) ---
  const requestRef = useRef<number>();
  const frameCountRef = useRef(0);
  const speedRef = useRef(INITIAL_SPEED);
  
  // Audio
  const audioContextRef = useRef<AudioContext | null>(null);

  // Player Position
  const playerXRef = useRef(window.innerWidth * 0.2); 

  // Player Physics
  const playerY = useRef(0);
  const playerVelocity = useRef(0);
  const isJumping = useRef(false);
  const canDoubleJump = useRef(false);
  const canTransformToBird = useRef(false); // Flag for 3rd jump availability
  const isBirdMode = useRef(false); // Flag for active bird mode
  const isDoubleJumping = useRef(false); 
  const playerDead = useRef(false);
  const invulnerable = useRef(0); 
  
  // Respawn Handling
  const lastCheckpointDist = useRef(0);
  const traveledDistance = useRef(0);

  // Entities
  const obstaclesRef = useRef<Entity[]>([]);
  const coinsRef = useRef<Entity[]>([]);
  const groundSegmentsRef = useRef<GroundSegmentType[]>([]);
  const cloudsRef = useRef<CloudType[]>([]);
  
  // Parallax offsets
  const groundOffsetRef = useRef(0); 

  // Derived Ground Y
  const groundY = dimensions.h - GROUND_OFFSET;

  // --- HELPERS ---

  const initAudio = () => {
      if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
  };

  const playCoinSound = () => {
      if (!audioContextRef.current) return;
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(2000, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
  };

  // Initialize Clouds
  useEffect(() => {
      if (mode === 'LEVEL' && levelData) return; // Clouds loaded from level data
      const initialClouds: CloudType[] = [];
      for(let i=0; i<5; i++) {
          initialClouds.push({
              id: Math.random(),
              x: Math.random() * window.innerWidth,
              y: Math.random() * (window.innerHeight / 2),
              scale: 0.5 + Math.random() * 1,
              speed: 0.2 + Math.random() * 0.5
          });
      }
      cloudsRef.current = initialClouds;
  }, [mode, levelData]);

  const toggleFullscreen = () => {
      if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch((e) => {
              console.error(`Error attempting to enable fullscreen mode: ${e.message} (${e.name})`);
          });
      } else {
          if (document.exitFullscreen) {
            document.exitFullscreen();
          }
      }
  };

  const spawnGround = useCallback((startX: number) => {
    if (mode === 'LEVEL') return;

    const lastSegment = groundSegmentsRef.current[groundSegmentsRef.current.length - 1];
    let nextX = startX;
    
    if (lastSegment) {
      nextX = lastSegment.x + lastSegment.width;
    }

    const shouldBeGap = Math.random() < 0.18 && distance > 200 && (!lastSegment || !lastSegment.isGap);
    const currentSpeed = speedRef.current;
    const baseGap = 120;
    const maxGap = currentSpeed * 28; 
    
    const width = shouldBeGap 
        ? Math.random() * (maxGap - baseGap) + baseGap 
        : Math.random() * 800 + 400;

    groundSegmentsRef.current.push({
      id: Date.now() + Math.random(),
      x: nextX,
      width: width,
      isGap: shouldBeGap
    });
  }, [distance, mode]);

  const spawnCrateStructure = (startX: number, baseY: number) => {
      const patterns = [
          [{x:0, y:0}],
          [{x:0, y:0}, {x:0, y:1}],
          [{x:0, y:0}, {x:0, y:1}, {x:0, y:2}],
          [{x:0, y:0}, {x:1, y:0}, {x:1, y:1}, {x:2, y:0}, {x:2, y:1}, {x:2, y:2}],
          [{x:0, y:0}, {x:0, y:1}, {x:1, y:0}, {x:1, y:1}],
          [{x:0, y:0}, {x:1, y:0}, {x:2, y:0}],
      ];

      // Unlocked very fast
      let availablePatterns = [0, 1];
      if (distance > 50) availablePatterns.push(4, 5);
      if (distance > 150) availablePatterns.push(2, 3);

      const patternIndex = availablePatterns[Math.floor(Math.random() * availablePatterns.length)];
      const structure = patterns[patternIndex];

      structure.forEach(block => {
          obstaclesRef.current.push({
              id: Date.now() + Math.random(),
              x: startX + (block.x * OBSTACLE_SIZE),
              y: baseY - OBSTACLE_SIZE - (block.y * OBSTACLE_SIZE),
              width: OBSTACLE_SIZE,
              height: OBSTACLE_SIZE,
              type: ObstacleType.CRATE
          });
      });
  };

  const spawnCoinStructure = (startX: number, baseY: number, patternType?: 'ELLI' | 'RANDOM') => {
      const coinPatterns = {
          line: [{x:0, y:0}, {x:1, y:0}, {x:2, y:0}, {x:3, y:0}],
          arc: [{x:0, y:0}, {x:1, y:1}, {x:2, y:2}, {x:3, y:1}, {x:4, y:0}],
          box: [{x:0, y:0}, {x:1, y:0}, {x:0, y:1}, {x:1, y:1}],
          E: [{x:0, y:0}, {x:1, y:0}, {x:2, y:0}, {x:0, y:1}, {x:0, y:2}, {x:1, y:2}, {x:2, y:2}, {x:0, y:3}, {x:0, y:4}, {x:1, y:4}, {x:2, y:4}],
          L: [{x:0, y:0}, {x:0, y:1}, {x:0, y:2}, {x:0, y:3}, {x:0, y:4}, {x:1, y:4}, {x:2, y:4}],
          I: [{x:0, y:0}, {x:1, y:0}, {x:2, y:0}, {x:1, y:1}, {x:1, y:2}, {x:1, y:3}, {x:0, y:4}, {x:1, y:4}, {x:2, y:4}]
      };

      let coords: {x:number, y:number}[] = [];
      const coinSpacing = COIN_SIZE * 1.2;
      const airY = baseY - 200;

      if (patternType === 'ELLI') {
          let offsetX = 0;
          const addLetter = (letterCoords: {x:number, y:number}[]) => {
              letterCoords.forEach(p => coords.push({ x: p.x + offsetX, y: p.y }));
              offsetX += 4; 
          };
          addLetter(coinPatterns.E);
          addLetter(coinPatterns.L);
          addLetter(coinPatterns.L);
          addLetter(coinPatterns.I);
      } else {
          const keys = ['line', 'arc', 'box'] as const;
          const key = keys[Math.floor(Math.random() * keys.length)];
          coords = coinPatterns[key];
      }

      coords.forEach(pt => {
          coinsRef.current.push({
              id: Date.now() + Math.random(),
              x: startX + (pt.x * coinSpacing),
              y: airY - (pt.y * coinSpacing),
              width: COIN_SIZE,
              height: COIN_SIZE,
              collected: false
          });
      });
  }

  const resetGame = () => {
    playerXRef.current = dimensions.w * 0.2;
    playerY.current = groundY - PLAYER_HEIGHT;
    playerVelocity.current = 0;
    isJumping.current = false;
    canDoubleJump.current = false;
    isDoubleJumping.current = false;
    canTransformToBird.current = false;
    isBirdMode.current = false;
    playerDead.current = false;
    invulnerable.current = 0;
    lastCheckpointDist.current = 0;
    traveledDistance.current = 0;
    
    speedRef.current = INITIAL_SPEED;
    frameCountRef.current = 0;
    groundOffsetRef.current = 0;

    if (mode === 'LEVEL' && levelData) {
        // Load Level Data
        // Clone to avoid mutation of original level data during play
        obstaclesRef.current = levelData.obstacles.map(o => ({...o}));
        coinsRef.current = levelData.coins.map(c => ({...c}));
        groundSegmentsRef.current = levelData.segments.map(s => ({...s}));
        cloudsRef.current = levelData.clouds.map(c => ({...c}));
        
        // Ensure at least one ground segment if none provided?
        if (groundSegmentsRef.current.length === 0) {
             groundSegmentsRef.current.push({ id: 1, x: 0, width: dimensions.w + 500, isGap: false });
        }
    } else {
        // Endless Mode Init
        obstaclesRef.current = [];
        coinsRef.current = [];
        groundSegmentsRef.current = [];
        cloudsRef.current = []; 
        
        groundSegmentsRef.current.push({ id: 1, x: 0, width: dimensions.w + 500, isGap: false });
    }

    setScore(0);
    setCoins(0);
    setLives(3);
    setDistance(0);
    setGameState(GameState.PLAYING);
  };

  const jump = useCallback(() => {
    initAudio(); 
    if (gameState !== GameState.PLAYING || playerDead.current) return;

    if (isBirdMode.current) {
        // Flappy Bird style flap
        playerVelocity.current = FLAP_FORCE;
        return;
    }

    if (!isJumping.current) {
      // 1. Normal Jump
      playerVelocity.current = JUMP_FORCE;
      isJumping.current = true;
      canDoubleJump.current = true;
      canTransformToBird.current = false;
    } else if (canDoubleJump.current) {
      // 2. Double Jump
      playerVelocity.current = DOUBLE_JUMP_FORCE;
      canDoubleJump.current = false;
      isDoubleJumping.current = true;
      canTransformToBird.current = true; // Unlock Bird Transformation
      setTimeout(() => { isDoubleJumping.current = false; }, 600);
    } else if (canTransformToBird.current) {
      // 3. Transform to Bird
      isBirdMode.current = true;
      canTransformToBird.current = false;
      playerVelocity.current = FLAP_FORCE; // Boost up on transform
    }
  }, [gameState]);

  useEffect(() => {
      const handleResize = () => {
          const w = window.innerWidth;
          const h = window.innerHeight;
          setDimensions({ w, h });
          playerXRef.current = w * 0.2;
      };
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
      if (gameState === GameState.MENU) {
          playerY.current = dimensions.h - GROUND_OFFSET - PLAYER_HEIGHT;
      }
  }, [dimensions.h, gameState]);


  // --- GAME LOOP ---
  const update = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;
    
    // Pause updates if player is in "Death Animation" phase (waiting to respawn)
    if (playerDead.current && lives > 0) return;

    const currentGroundY = dimensions.h - GROUND_OFFSET;
    const currentPlayerX = playerXRef.current;

    // 1. Difficulty & Speed
    frameCountRef.current++;
    
    // Speed up very frequently (every 200 frames) - ONLY ENDLESS
    if (mode === 'ENDLESS' && frameCountRef.current % 200 === 0) {
       speedRef.current = Math.min(speedRef.current + 0.5, MAX_SPEED);
    }

    // Update Distance & Checkpoints
    setDistance(prev => {
        const newDist = prev + 1;
        // Checkpoints only in Endless for now? Or milestones in levels?
        if (mode === 'ENDLESS' && newDist > 0 && newDist % CHECKPOINT_INTERVAL === 0) {
            lastCheckpointDist.current = newDist;
            setShowCheckpoint(true);
            setTimeout(() => setShowCheckpoint(false), 2000);
        }
        return newDist;
    });
    setScore(prev => prev + 1);

    // Track real world distance
    traveledDistance.current += speedRef.current;

    // LEVEL COMPLETE CHECK
    if (mode === 'LEVEL' && levelData) {
        if (traveledDistance.current + currentPlayerX >= levelData.goalX) {
            setGameState(GameState.LEVEL_COMPLETE);
            if (onLevelComplete) onLevelComplete();
            return;
        }
    }
    
    // ... rest of physics ...

    // 2. Physics
    playerVelocity.current += GRAVITY;
    playerY.current += playerVelocity.current;

    // 3. Ground Collision
    const playerCenterX = currentPlayerX + PLAYER_WIDTH / 2;
    const currentSegment = groundSegmentsRef.current.find(
      seg => playerCenterX >= seg.x && playerCenterX < seg.x + seg.width
    );

    let onGround = false;
    // Check main ground
    if (currentSegment && !currentSegment.isGap) {
        if (playerY.current + PLAYER_HEIGHT >= currentGroundY) {
            playerY.current = currentGroundY - PLAYER_HEIGHT;
            playerVelocity.current = 0;
            isJumping.current = false;
            canDoubleJump.current = false;
            canTransformToBird.current = false;
            
            // LANDING LOGIC: If bird hits ground, transform back
            if (isBirdMode.current) {
                isBirdMode.current = false;
            }
            
            onGround = true;
        }
    }

    // Death by pit
    if (playerY.current > dimensions.h + 100) {
        handleLifeLost("pit");
    }

    // 4. Movement
    const currentSpeed = speedRef.current;
    
    // Parallax
    groundOffsetRef.current = (groundOffsetRef.current - currentSpeed) % 64;

    // Clouds
    cloudsRef.current.forEach(cloud => {
        cloud.x -= cloud.speed;
        if (cloud.x < -200) {
            cloud.x = dimensions.w + 100;
            cloud.y = Math.random() * (dimensions.h / 2);
        }
    });

    // Ground
    groundSegmentsRef.current.forEach(seg => seg.x -= currentSpeed);
    
    // Remove off-screen segments in Endless? 
    // In Level mode, we might want to keep them if we can backtrack? 
    // But we can't backtrack currently. So removing is fine.
    if (groundSegmentsRef.current[0] && groundSegmentsRef.current[0].x + groundSegmentsRef.current[0].width < -200) {
        groundSegmentsRef.current.shift();
    }
    
    // Endless Spawn
    if (mode === 'ENDLESS') {
        const lastSeg = groundSegmentsRef.current[groundSegmentsRef.current.length - 1];
        if (lastSeg && lastSeg.x + lastSeg.width < dimensions.w + 500) {
            spawnGround(lastSeg.x + lastSeg.width);
        }
    }

    // Obstacles & Coins
    obstaclesRef.current.forEach(obs => obs.x -= currentSpeed);
    obstaclesRef.current = obstaclesRef.current.filter(obs => obs.x > -100);

    coinsRef.current.forEach(coin => coin.x -= currentSpeed);
    coinsRef.current = coinsRef.current.filter(coin => {
        if (coin.collected && coin.collectedTime && Date.now() - coin.collectedTime > 1000) return false;
        return coin.x > -100;
    });

    // 5. Spawning - ONLY ENDLESS
    const spawnRate = Math.max(40, SPAWN_RATE_INITIAL - Math.floor(distance / 50));
    
    if (mode === 'ENDLESS' && frameCountRef.current % spawnRate === 0) {
       const spawnX = dimensions.w + 100;
       
       // Re-getting lastSeg because it might have changed?
       // Actually, optimization: just use what we have or re-query.
       const lastSeg = groundSegmentsRef.current[groundSegmentsRef.current.length - 1];

       if (lastSeg && !lastSeg.isGap && spawnX < lastSeg.x + lastSeg.width - 200 && spawnX > lastSeg.x + 50) {
           const rand = Math.random();
           if (rand > 0.4) {
               const typeRoll = Math.random();
               if (typeRoll > 0.6) {
                   spawnCrateStructure(spawnX, currentGroundY);
               } else if (typeRoll > 0.3) {
                   obstaclesRef.current.push({
                       id: Date.now(),
                       x: spawnX,
                       y: currentGroundY - 140, 
                       width: OBSTACLE_SIZE,
                       height: OBSTACLE_SIZE,
                       type: ObstacleType.BIRD
                   });
                   if (Math.random() > 0.5) spawnCoinStructure(spawnX, currentGroundY);
               } else {
                   obstaclesRef.current.push({
                       id: Date.now(),
                       x: spawnX,
                       y: currentGroundY - OBSTACLE_SIZE,
                       width: OBSTACLE_SIZE,
                       height: OBSTACLE_SIZE,
                       type: ObstacleType.ROCK
                   });
                   if (Math.random() > 0.5) spawnCoinStructure(spawnX, currentGroundY - 80);
               }
           } else {
               if (Math.random() < 0.05) {
                   spawnCoinStructure(spawnX, currentGroundY, 'ELLI');
               } else {
                   spawnCoinStructure(spawnX, currentGroundY, 'RANDOM');
               }
           }
       }
    }

    // 6. Collision
    if (invulnerable.current > 0) invulnerable.current--;

    if (invulnerable.current === 0 && !playerDead.current) {
        // Player hitbox
        const pX = currentPlayerX + 10;
        const pY = playerY.current + 5;
        const pW = PLAYER_WIDTH - 20;
        const pH = PLAYER_HEIGHT - 5;
        
        for (const obs of obstaclesRef.current) {
            const obsX = obs.x + 5;
            const obsY = obs.y + 5;
            const obsW = obs.width - 10;
            const obsH = obs.height - 10;

            const overlapX = Math.min(pX + pW, obsX + obsW) - Math.max(pX, obsX);
            const overlapY = Math.min(pY + pH, obsY + obsH) - Math.max(pY, obsY);

            if (overlapX > 0 && overlapY > 0) {
                // Collision Detected
                if (obs.type === ObstacleType.CRATE) {
                    const playerBottom = playerY.current + PLAYER_HEIGHT;
                    const previousBottom = playerBottom - playerVelocity.current;
                    const isFalling = playerVelocity.current >= 0;

                    // Improved Platform Check:
                    // 1. Must be falling
                    // 2. Either were previously above the crate 
                    // 3. OR the current intersection is very shallow (landed exactly on edge frame)
                    const wasAbove = previousBottom <= obs.y + 10;
                    
                    if (isFalling && wasAbove) {
                         // Land on crate
                        playerY.current = obs.y - PLAYER_HEIGHT;
                        playerVelocity.current = 0;
                        isJumping.current = false;
                        canDoubleJump.current = true; // Can jump again
                        canTransformToBird.current = false;
                        
                        // LANDING LOGIC ON CRATE: Transform back
                        if (isBirdMode.current) {
                            isBirdMode.current = false;
                        }

                        onGround = true;
                    } else {
                        // Hit side/bottom
                        handleLifeLost("hit");
                        break;
                    }
                } else {
                    // Hit dangerous obstacle
                    handleLifeLost("hit");
                    break;
                }
            }
        }
    }

    // Coins
    coinsRef.current.forEach(coin => {
        if (coin.collected) return;
        const playerRect = { x: currentPlayerX, y: playerY.current, w: PLAYER_WIDTH, h: PLAYER_HEIGHT };
        if (
            playerRect.x < coin.x + coin.width &&
            playerRect.x + playerRect.w > coin.x &&
            playerRect.y < coin.y + coin.height &&
            playerRect.y + playerRect.h > coin.y
        ) {
            coin.collected = true;
            coin.collectedTime = Date.now();
            setCoins(prev => prev + 1);
            setScore(prev => prev + 100);
            playCoinSound();
        }
    });

    requestRef.current = requestAnimationFrame(update);
  }, [gameState, distance, dimensions, spawnGround]);

  const handleLifeLost = (reason: string) => {
      if (invulnerable.current > 0 || playerDead.current) return;

      if (lives > 1) {
          setLives(prev => prev - 1);
          playerDead.current = true;
          playerVelocity.current = 0; // Stop moving
          
          // Trigger respawn after delay
          setTimeout(() => {
              respawnAtCheckpoint();
          }, 1500);

      } else {
          playerDead.current = true;
          // Small delay before game over screen so they see the fall
          setTimeout(gameOver, 1000);
      }
  };

  const respawnAtCheckpoint = () => {
      // Clear threats
      obstaclesRef.current = [];
      coinsRef.current = [];
      // Reset position to air drop
      playerY.current = -100;
      playerVelocity.current = 0;
      playerDead.current = false;
      isBirdMode.current = false; // Reset bird mode on respawn
      canTransformToBird.current = false;
      invulnerable.current = 150; // 2.5s invulnerability
      
      // Reset World Gen somewhat to ensure ground under feet?
      // Just ensure there is ground at current Distance?
      // Since we clear obstacles, we should be relatively safe.
      // We might be over a pit though. To be safe, spawn a ground segment right under.
      groundSegmentsRef.current = [
          { id: Date.now(), x: -500, width: dimensions.w + 2000, isGap: false }
      ];
      
      // Set distance back to last checkpoint visually? 
      // The prompt said "respawn at last checkpoint". 
      setDistance(lastCheckpointDist.current);
      
      // Resume update loop is handled by `playerDead.current = false`
      requestRef.current = requestAnimationFrame(update);
  };

  const gameOver = () => {
      setLives(0);
      setGameState(GameState.GAMEOVER);
      if (score > highScore) setHighScore(score);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        jump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump]);

  return {
    gameState,
    score,
    highScore,
    coins,
    lives,
    distance,
    showCheckpoint,
    dimensions,
    playerXRef,
    playerY,
    obstaclesRef,
    coinsRef,
    groundSegmentsRef,
    cloudsRef,
    invulnerable,
    isJumping,
    isDoubleJumping,
    playerDead,
    isBirdMode,
    jump,
    resetGame,
    toggleFullscreen
  };
};
