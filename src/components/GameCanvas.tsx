import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Flame } from 'lucide-react';
import { GameStats, GameAction } from '../types';

// Pixel Art definition interpreter
type SpriteMatrix = string[];

// --- Sprites definitions ---
const DINO_RUN1: SpriteMatrix = [
  "....######......",
  "....########....",
  "....##.###.##...",
  "....########....",
  "....########....",
  "....###.........",
  "###.#######.....",
  "###.#########...",
  "###.#########...",
  ".##.########....",
  "..##########....",
  "...########.....",
  "....######......",
  ".....##.##......",
  ".....##..##.....",
  ".....###..##...."
];

const DINO_RUN2: SpriteMatrix = [
  "....######......",
  "....########....",
  "....##.###.##...",
  "....########....",
  "....########....",
  "....###.........",
  "###.#######.....",
  "###.#########...",
  "###.#########...",
  ".##.########....",
  "..##########....",
  "...########.....",
  "....######......",
  ".....##.##......",
  "....##...##.....",
  "....##...###...."
];

const DINO_JUMP: SpriteMatrix = [
  "....######......",
  "....########....",
  "....##.###.##...",
  "....########....",
  "....########....",
  "....###.........",
  "###.#######.....",
  "###.#########...",
  "###.#########...",
  ".##.########....",
  "..##########....",
  "...########.....",
  "....######......",
  "....##..##......",
  "....##..##......",
  "....##..##......"
];

const DINO_CROUCH1: SpriteMatrix = [
  "............######..",
  "..........########..",
  "..........##.###.##.",
  "..........##########",
  "..........########..",
  "###.##############..",
  "###.##############..",
  "###.##############..",
  ".#################..",
  "..###############...",
  "...#############....",
  "....###########.....",
  "......##...##.......",
  "......##....##......",
  "......###....##.....",
  "...................."
];

const DINO_CROUCH2: SpriteMatrix = [
  "............######..",
  "..........########..",
  "..........##.###.##.",
  "..........##########",
  "..........########..",
  "###.##############..",
  "###.##############..",
  "###.##############..",
  ".#################..",
  "..###############...",
  "...#############....",
  "....###########.....",
  "......##...##.......",
  ".....##.....##......",
  ".....##.....###.....",
  "...................."
];

const DINO_DEAD: SpriteMatrix = [
  "....######......",
  "....########....",
  "....#.##.#.##...",
  "....########....",
  "....########....",
  "....###.........",
  "###.#######.....",
  "###.#########...",
  "###.#########...",
  ".##.########....",
  "..##########....",
  "...########.....",
  "....######......",
  ".....##.##......",
  ".....####.......",
  "....##..##......"
];

const CACTUS_SMALL: SpriteMatrix = [
  "....###....",
  "....###....",
  "..#.###.#..",
  "..#.###.#..",
  "..#####.#..",
  "....###....",
  "....###....",
  "....###....",
  "....###....",
  "....###...."
];

const CACTUS_LARGE: SpriteMatrix = [
  ".....####.....",
  ".....####.....",
  ".....####.....",
  "..##.####.##..",
  "..##.####.##..",
  "..########..#.",
  ".....####...#.",
  ".....####.....",
  ".....####.....",
  ".....####.....",
  ".....####.....",
  ".....####.....",
  ".....####.....",
  ".....####.....",
  ".....####....."
];

const BIRD_UP: SpriteMatrix = [
  "......####..",
  "....######..",
  "...#######..",
  "########.#..",
  "##########..",
  ".####..###..",
  ".#..........",
  "............"
];

const BIRD_DOWN: SpriteMatrix = [
  "......####..",
  "....######..",
  "...#######..",
  "########.#..",
  "##########..",
  ".####..###..",
  "......#.....",
  ".....###...."
];

const CLOUD_SPRITE: SpriteMatrix = [
  "......#####......",
  "....#########....",
  "##.############.#",
  "#################",
  "#################",
  ".###############."
];

// 8-bit retro sound synthesizer
class SoundSynth {
  private ctx: AudioContext | null = null;
  private isEnabled: boolean = true;

  constructor() {}

  init() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch (e) {
        console.error('AudioContext not supported');
      }
    }
  }

  toggle(enabled: boolean) {
    this.isEnabled = enabled;
  }

  playJump() {
    if (!this.isEnabled) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.setValueAtTime(300, this.ctx.currentTime + 0.04);
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.16);
  }

  playCrouch() {
    if (!this.isEnabled) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(250, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + 0.10);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.10);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.11);
  }

  playDeath() {
    if (!this.isEnabled) return;
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(20, this.ctx.currentTime + 0.5);
    
    gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.51);
  }

  playMilestone() {
    if (!this.isEnabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    const playBeep = (freq: number, start: number, duration: number) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.06, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(start);
      osc.stop(start + duration + 0.01);
    };
    
    playBeep(587.33, now, 0.06); // D5
    playBeep(880.00, now + 0.08, 0.15); // A5
  }
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'cactus_small' | 'cactus_large' | 'bird';
  frame: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface BackgroundCloud {
  x: number;
  y: number;
  speed: number;
}

interface GameCanvasProps {
  externalAction: GameAction;
}

export default function GameCanvas({ externalAction }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const synth = useMemo(() => new SoundSynth(), []);

  // Persistent Stats local storage
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: parseInt(localStorage.getItem('8bit_runner_highscore') || '0', 10),
    obstaclesDodged: 0,
    speedMultiplier: 1,
    gameState: 'idle'
  });

  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [isPlayingLocal, setIsPlayingLocal] = useState<boolean>(false);

  // Constants & Scale coordinates inside 800x250 physics box
  const V_WIDTH = 800;
  const V_HEIGHT = 250;
  const GROUND_Y = 200;

  // Real-time engine states (kept inside Refs for raw speed & 60fps frame calculations)
  const engineRef = useRef({
    // Game loops
    frameId: 0,
    lastTime: 0,
    scoreTimer: 0,
    
    // Player coordinates & dynamics
    playerY: 0,
    playerVY: 0,
    isJumping: false,
    isCrouching: false,
    playerFrame: 0,
    playerAnimTimer: 0,
    
    // Level difficulty
    speed: 6.5,
    maxSpeed: 14.0,
    score: 0,
    highScore: stats.highScore,
    obstaclesDodged: 0,
    gameState: 'idle' as 'idle' | 'playing' | 'gameover',
    
    // Entites arrays
    obstacles: [] as Obstacle[],
    clouds: [] as BackgroundCloud[],
    particles: [] as Particle[],
    obstacleTimer: 0,
    
    // Background Scrolling offsets
    groundOffset: 0,
    stars: [] as { x: number; y: number; opacity: number }[],
    
    // Day-Night theme toggler (false = Day, true = Night)
    isNight: false,
    themeTransition: 0, // opacity multiplier for transitions
  });

  // Keep synth toggle synchronized
  useEffect(() => {
    synth.toggle(soundOn);
  }, [soundOn, synth]);

  // Handle external jump or crouch command from Teachable Machine
  useEffect(() => {
    if (engineRef.current.gameState === 'playing') {
      if (externalAction === 'jump' && !engineRef.current.isJumping && !engineRef.current.isCrouching) {
        triggerJump();
      } else if (externalAction === 'crouch') {
        engineRef.current.isCrouching = true;
      } else if (externalAction === 'none' || externalAction === 'jump') {
        // Stopped crouching or none
        engineRef.current.isCrouching = false;
      }
    }
  }, [externalAction]);

  // Handle physical keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        if (engineRef.current.gameState === 'playing') {
          triggerJump();
        } else if (engineRef.current.gameState === 'idle') {
          startGame();
        } else if (engineRef.current.gameState === 'gameover') {
          restartGame();
        }
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        if (engineRef.current.gameState === 'playing' && !engineRef.current.isJumping) {
          if (!engineRef.current.isCrouching) {
            synth.playCrouch();
          }
          engineRef.current.isCrouching = true;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        engineRef.current.isCrouching = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Set up initial clouds and stars
  useEffect(() => {
    const engine = engineRef.current;
    
    // Star cluster
    const newStars: { x: number; y: number; opacity: number }[] = [];
    for (let i = 0; i < 30; i++) {
      newStars.push({
        x: Math.random() * V_WIDTH,
        y: Math.random() * (GROUND_Y - 60),
        opacity: Math.random()
      });
    }
    engine.stars = newStars;

    // Background clouds
    engine.clouds = [
      { x: 100, y: 40, speed: 0.3 },
      { x: 350, y: 60, speed: 0.25 },
      { x: 600, y: 30, speed: 0.4 },
      { x: 900, y: 50, speed: 0.3 }
    ];

    // Trigger main draw frame for 'idle' status
    requestAnimationFrame(renderFrameOnly);
  }, []);

  const triggerJump = () => {
    const engine = engineRef.current;
    if (!engine.isJumping && !engine.isCrouching) {
      engine.isJumping = true;
      engine.playerVY = -12.5; // Jump velocity impulse
      synth.init();
      synth.playJump();
    }
  };

  const startGame = () => {
    synth.init();
    const engine = engineRef.current;
    engine.gameState = 'playing';
    engine.score = 0;
    engine.speed = 6.0;
    engine.playerY = 0;
    engine.playerVY = 0;
    engine.isJumping = false;
    engine.isCrouching = false;
    engine.obstacles = [];
    engine.particles = [];
    engine.isNight = false;
    engine.themeTransition = 0;
    engine.obstacleTimer = 40; // Quick initial spawn
    
    setStats({
      score: 0,
      highScore: engine.highScore,
      obstaclesDodged: 0,
      speedMultiplier: 1,
      gameState: 'playing'
    });
    setIsPlayingLocal(true);

    engine.lastTime = performance.now();
    engine.frameId = requestAnimationFrame(gameLoop);
  };

  const restartGame = () => {
    startGame();
  };

  const pauseGame = () => {
    const engine = engineRef.current;
    if (engine.gameState === 'playing') {
      cancelAnimationFrame(engine.frameId);
      engine.gameState = 'idle';
      setStats(prev => ({ ...prev, gameState: 'idle' }));
      setIsPlayingLocal(false);
    }
  };

  const resumeGame = () => {
    const engine = engineRef.current;
    if (engine.gameState === 'idle') {
      engine.gameState = 'playing';
      setStats(prev => ({ ...prev, gameState: 'playing' }));
      setIsPlayingLocal(true);
      engine.lastTime = performance.now();
      engine.frameId = requestAnimationFrame(gameLoop);
    }
  };

  // Main high-frequency continuous physics engine
  const gameLoop = (timestamp: number) => {
    const engine = engineRef.current;
    if (engine.gameState !== 'playing') return;

    const elapsed = timestamp - engine.lastTime;
    engine.lastTime = timestamp;

    // Cap excessive delta-times to avoid warping through obstacles
    const dt = Math.min(elapsed / 16.66, 2.5);

    // Update Score
    engine.scoreTimer += dt;
    if (engine.scoreTimer >= 5) {
      engine.score += 1;
      engine.scoreTimer = 0;

      // Celebrate 100 pt intervals
      if (engine.score > 0 && engine.score % 100 === 0) {
        synth.playMilestone();
        // Dynamically toggle Day-Night mode at modulo 500
        if (engine.score % 500 === 0) {
          engine.isNight = !engine.isNight;
        }

        // Slowly scale player speed to make it challenging
        engine.speed = Math.min(engine.speed + 0.3, engine.maxSpeed);
      }

      if (engine.score > engine.highScore) {
        engine.highScore = engine.score;
        localStorage.setItem('8bit_runner_highscore', engine.highScore.toString());
      }
    }

    // Physics - Player kinetics (Gravity forces)
    if (engine.isJumping) {
      engine.playerVY += 0.58 * dt; // Gravity
      engine.playerY += engine.playerVY * dt;

      // Detect ground crash
      if (engine.playerY >= 0) {
        engine.playerY = 0;
        engine.playerVY = 0;
        engine.isJumping = false;
      }
    }

    // Animated feet cycles
    engine.playerAnimTimer += dt;
    if (engine.playerAnimTimer > 5) {
      engine.playerFrame = (engine.playerFrame + 1) % 2;
      engine.playerAnimTimer = 0;
    }

    // Parallax Scrolling components
    engine.groundOffset = (engine.groundOffset + engine.speed * dt) % V_WIDTH;

    // Scroll stars (only moving if loaded)
    if (engine.isNight && engine.themeTransition < 1) {
      engine.themeTransition = Math.min(engine.themeTransition + 0.01 * dt, 1);
    } else if (!engine.isNight && engine.themeTransition > 0) {
      engine.themeTransition = Math.max(engine.themeTransition - 0.01 * dt, 0);
    }

    engine.clouds.forEach(cloud => {
      cloud.x -= cloud.speed * engine.speed * 0.15 * dt;
      if (cloud.x < -100) {
        cloud.x = V_WIDTH + Math.random() * 200;
        cloud.y = 20 + Math.random() * 80;
      }
    });

    // Handle runner running dust particle clouds
    if (!engine.isJumping && !engine.isCrouching && Math.random() < 0.2) {
      engine.particles.push({
        x: 65,
        y: GROUND_Y - 4,
        vx: -(engine.speed * 0.5) - Math.random() * 2,
        vy: -Math.random() * 1.5,
        life: 0,
        maxLife: 20 + Math.random() * 15,
        color: engine.isNight ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.15)'
      });
    }

    // Process general particles physics
    engine.particles = engine.particles.filter(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      return p.life < p.maxLife;
    });

    // Spawning logic for Obstacles
    engine.obstacleTimer -= dt;
    if (engine.obstacleTimer <= 0) {
      const chance = Math.random();
      let type: 'cactus_small' | 'cactus_large' | 'bird' = 'cactus_small';
      let obstacleHeight = GROUND_Y;
      let ow = 20;
      let oh = 35;

      if (chance > 0.65 && engine.score > 150) {
        // High, medium, or low bird
        type = 'bird';
        const birdLevels = [GROUND_Y - 18, GROUND_Y - 50, GROUND_Y - 80];
        obstacleHeight = birdLevels[Math.floor(Math.random() * birdLevels.length)];
        ow = 24;
        oh = 18;
      } else if (chance > 0.35) {
        type = 'cactus_large';
        obstacleHeight = GROUND_Y - 45;
        ow = 28;
        oh = 45;
      } else {
        type = 'cactus_small';
        obstacleHeight = GROUND_Y - 30;
        ow = 18;
        oh = 30;
      }

      engine.obstacles.push({
        x: V_WIDTH + 50,
        y: obstacleHeight,
        width: ow,
        height: oh,
        type,
        frame: 0
      });

      // Random wait before next obstacle spawn
      engine.obstacleTimer = 75 + Math.random() * 70 - (engine.speed * 2);
    }

    // Collision Check & Logic loop
    let colTriggered = false;
    engine.obstacles = engine.obstacles.filter(obs => {
      obs.x -= engine.speed * dt;

      // Animate bird wings
      if (obs.type === 'bird') {
        obs.frame = Math.floor(timestamp / 150) % 2;
      }

      // Hitbox configuration (incorporate tight 8-bit margins for leniency)
      const px = 50;
      const py = GROUND_Y - Math.abs(engine.playerY) - (engine.isCrouching ? 22 : 36);
      const pw = engine.isCrouching ? 35 : 24;
      const ph = engine.isCrouching ? 22 : 36;

      // AABB overlap check
      if (
        px < obs.x + obs.width - 4 &&
        px + pw - 4 > obs.x &&
        py < obs.y + obs.height - 4 &&
        py + ph - 4 > obs.y
      ) {
        colTriggered = true;
      }

      const passed = obs.x > -50;
      if (!passed) {
        engine.obstaclesDodged += 1;
      }
      return passed;
    });

    if (colTriggered) {
      handleGameOver();
      return;
    }

    // Write render variables back to canvas
    drawAll(dt);

    engine.frameId = requestAnimationFrame(gameLoop);
  };

  const handleGameOver = () => {
    const engine = engineRef.current;
    cancelAnimationFrame(engine.frameId);
    engine.gameState = 'gameover';
    synth.playDeath();

    // Spawn rich pixel death particle explosion
    const px = 55;
    const py = GROUND_Y - Math.abs(engine.playerY) - 20;
    for (let i = 0; i < 35; i++) {
      engine.particles.push({
        x: px + (Math.random() - 0.5) * 30,
        y: py + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 10,
        vy: -Math.random() * 6 - 2,
        life: 0,
        maxLife: 40 + Math.random() * 40,
        color: engine.isNight ? '#ffffff' : '#333333'
      });
    }

    // Force React State updates to update dashboards
    setStats({
      score: engine.score,
      highScore: engine.highScore,
      obstaclesDodged: engine.obstaclesDodged,
      speedMultiplier: parseFloat((engine.speed / 6.0).toFixed(2)),
      gameState: 'gameover'
    });
    setIsPlayingLocal(false);

    // Final paint frame showing dead state
    drawAll(0);
  };

  // Helper render when idle (does not run loop, saves CPU/power)
  const renderFrameOnly = () => {
    drawAll(0);
  };

  // Highly robust custom matrix painter
  const drawSpritePixelated = (
    ctx: CanvasRenderingContext2D,
    sprite: SpriteMatrix,
    x: number,
    y: number,
    pixelSize: number,
    primaryColor: string
  ) => {
    for (let row = 0; row < sprite.length; row++) {
      const line = sprite[row];
      for (let col = 0; col < line.length; col++) {
        if (line[col] !== '.') {
          ctx.fillStyle = line[col] === 'X' ? '#ff3b30' : primaryColor; // 'X' marks the spot / eyes
          ctx.fillRect(x + col * pixelSize, y + row * pixelSize, pixelSize, pixelSize);
        }
      }
    }
  };

  // Global canvas draw routine
  const drawAll = (dt: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = engineRef.current;

    // Responsive auto-scaling elements
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.imageSmoothingEnabled = false;

    // Work on local scaling from virtual 800x250 coordinate systems
    const localScaleX = rect.width / V_WIDTH;
    const localScaleY = rect.height / V_HEIGHT;
    ctx.scale(localScaleX, localScaleY);

    // Colors dynamic theme transitions
    // Day style: Background: Soft light blossom (#ffedf2)
    // Night style: Background: Deep velvet dark plum (#400c24)
    // Day Elements: Sweet strawberry magenta (#8f124d)
    // Night Elements: Glowing pastel pink (#ff8ebc)
    const dayBg = [255, 237, 242];
    const nightBg = [64, 12, 36];
    const dayEl = [143, 18, 77];
    const nightEl = [255, 142, 188];

    const rBg = Math.round(dayBg[0] + (nightBg[0] - dayBg[0]) * engine.themeTransition);
    const gBg = Math.round(dayBg[1] + (nightBg[1] - dayBg[1]) * engine.themeTransition);
    const bBg = Math.round(dayBg[2] + (nightBg[2] - dayBg[2]) * engine.themeTransition);

    const rEl = Math.round(dayEl[0] + (nightEl[0] - dayEl[0]) * engine.themeTransition);
    const gEl = Math.round(dayEl[1] + (nightEl[1] - dayEl[1]) * engine.themeTransition);
    const bEl = Math.round(dayEl[2] + (nightEl[2] - dayEl[2]) * engine.themeTransition);

    const activeBgColor = `rgb(${rBg}, ${gBg}, ${bBg})`;
    const activeElColor = `rgb(${rEl}, ${gEl}, ${bEl})`;

    // Paint Canvas Background
    ctx.fillStyle = activeBgColor;
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

    // --- RENDER BACKGROUND LAYER ---

    // Draw Twinkling Stars (Only visible during transitions)
    if (engine.themeTransition > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${engine.themeTransition * 0.85})`;
      engine.stars.forEach(star => {
        // Random slight flicker
        if (Math.random() < 0.05) star.opacity = Math.random();
        ctx.fillRect(star.x, star.y, 2, 2);
      });

      // 8-Bit Pixel Moon
      ctx.fillStyle = `rgba(230, 230, 230, ${engine.themeTransition})`;
      ctx.fillRect(680, 30, 20, 16);
      ctx.fillRect(676, 34, 28, 8);
      // Eclipse overlay for crescent effect
      ctx.fillStyle = activeBgColor;
      ctx.fillRect(670, 30, 12, 16);
    }

    // Paint retro pixel clouds
    ctx.fillStyle = engine.isNight ? `rgba(255, 255, 255, 0.15)` : `rgba(0, 0, 0, 0.06)`;
    engine.clouds.forEach(cloud => {
      drawSpritePixelated(ctx, CLOUD_SPRITE, cloud.x, cloud.y, 2, ctx.fillStyle as string);
    });

    // Ground retro coordinates line
    ctx.fillStyle = activeElColor;
    ctx.fillRect(0, GROUND_Y, V_WIDTH, 1.5);

    // Scattered Ground details scrolling along
    const dotCount = 15;
    for (let i = 0; i < dotCount; i++) {
      const dotX = (i * (V_WIDTH / dotCount) - engine.groundOffset + V_WIDTH) % V_WIDTH;
      ctx.fillRect(dotX, GROUND_Y + 5 + (i % 3) * 4, 3, 1.5);
      ctx.fillRect(dotX + 6, GROUND_Y + 7 + (i % 2) * 5, 1.5, 1.5);
    }

    // --- RENDER ENTITIES ---

    // Paint Particle Clouds
    engine.particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    });

    // Paint Obstacles
    engine.obstacles.forEach(obs => {
      if (obs.type === 'cactus_small') {
        drawSpritePixelated(ctx, CACTUS_SMALL, obs.x, obs.y, 1.8, activeElColor);
      } else if (obs.type === 'cactus_large') {
        drawSpritePixelated(ctx, CACTUS_LARGE, obs.x, obs.y, 1.9, activeElColor);
      } else if (obs.type === 'bird') {
        const wingSprite = obs.frame === 0 ? BIRD_UP : BIRD_DOWN;
        drawSpritePixelated(ctx, wingSprite, obs.x, obs.y, 1.6, activeElColor);
      }
    });

    // Determine current runner sprite based on states
    let runnerSprite: SpriteMatrix = DINO_RUN1;

    if (engine.gameState === 'gameover') {
      runnerSprite = DINO_DEAD;
    } else if (engine.isJumping) {
      runnerSprite = DINO_JUMP;
    } else if (engine.isCrouching) {
      runnerSprite = engine.playerFrame === 0 ? DINO_CROUCH1 : DINO_CROUCH2;
    } else {
      runnerSprite = engine.playerFrame === 0 ? DINO_RUN1 : DINO_RUN2;
    }

    // Offset position for crouch coordinates to feel naturally grounded
    const px = 50;
    const py = GROUND_Y - Math.abs(engine.playerY) - (engine.isCrouching ? 22 : 32);
    // Draw the runner!
    drawSpritePixelated(ctx, runnerSprite, px, py, 2.0, activeElColor);

    // --- INTERACTIVE UI OVERLAY OVER CANVAS ---

    // Render High Scores and Current Score on classic arcade box
    ctx.fillStyle = activeElColor;
    ctx.font = '10px "Courier New", Courier, monospace';
    ctx.textAlign = 'right';
    
    // Display metrics
    const pad = (num: number) => String(num).padStart(5, '0');
    const scoreText = `HI ${pad(engine.highScore)}  ${pad(engine.score)}`;
    ctx.fillText(scoreText, V_WIDTH - 20, 25);

    // If game has not started yet (idle status)
    if (engine.gameState === 'idle') {
      // background shading dims screen
      ctx.fillStyle = 'rgba(57,11,32,0.6)';
      ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

      ctx.fillStyle = '#fff0f5';
      ctx.font = 'bold 12px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🌸 CHERRY COZY RUNNER 🌸', V_WIDTH / 2, V_HEIGHT / 2 - 35);
      
      ctx.font = '10px "Courier New", Courier, monospace';
      ctx.fillStyle = '#ff8ebc';
      ctx.fillText('PRESS [SPACEBAR] OR [ARROW UP] TO PLAY', V_WIDTH / 2, V_HEIGHT / 2 - 10);
      
      ctx.fillStyle = '#fbcfe8';
      ctx.fillText('USE [ARROW DOWN] OPTION TO CROUCH', V_WIDTH / 2, V_HEIGHT / 2 + 12);
      ctx.fillText('MAP JUMP/CROUCH TO YOUR WEBCAM BELOW!', V_WIDTH / 2, V_HEIGHT / 2 + 32);

      // Cute drawing of mini idle dino running styled pink
      drawSpritePixelated(ctx, DINO_RUN1, V_WIDTH / 2 - 16, V_HEIGHT / 2 - 80, 2, '#ff4fa8');
    }

    // If game loaded but paused
    if (engine.gameState === 'playing' && !isPlayingLocal) {
      ctx.fillStyle = 'rgba(57,11,32,0.65)';
      ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

      ctx.fillStyle = '#ffffff';
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('GAME PAUSED', V_WIDTH / 2, V_HEIGHT / 2 - 10);
      ctx.fillText('CLICK RESUME OR PRESS JUMP TO RETUNE', V_WIDTH / 2, V_HEIGHT / 2 + 10);
    }

    // Paint gameover details
    if (engine.gameState === 'gameover') {
      ctx.fillStyle = 'rgba(40,10,25,0.75)';
      ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

      ctx.fillStyle = '#ff4fa8';
      ctx.font = 'bold 16px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🎀 G A M E   O V E R 🎀', V_WIDTH / 2, V_HEIGHT / 2 - 30);

      ctx.fillStyle = '#ffffff';
      ctx.font = '11px "Courier New", Courier, monospace';
      ctx.fillText(`OBSTACLES DODGED: ${engine.obstaclesDodged}`, V_WIDTH / 2, V_HEIGHT / 2 - 5);
      ctx.fillText(`FINAL SCORE: ${engine.score}`, V_WIDTH / 2, V_HEIGHT / 2 + 15);

      ctx.fillStyle = '#ff8ebc';
      ctx.fillText('PRESS [SPACEBAR] OR [CLICK RESTART] BELOW', V_WIDTH / 2, V_HEIGHT / 2 + 40);
    }
  };

  // Adjust canvas ratios during live resizes
  useEffect(() => {
    const handleResize = () => {
      drawAll(0);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="bg-white/90 border border-pink-100 rounded-2xl p-4 shadow-xl relative overflow-hidden flex flex-col gap-4 shadow-[0_8px_30px_rgba(253,218,230,0.4)]">
      
      {/* CRT Scanline styling effect */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,rgba(253,237,242,0.1)_0%,rgba(57,11,32,0.15)_100%)] z-10" />
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_bottom,rgba(255,255,255,0.01)_50%,rgba(0,0,0,0.02)_50%)] bg-[length:100%_4px] z-10" />

      {/* Screen Frame Controls */}
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-pink-100 pb-2 z-20">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-pink-500 animate-pulse shadow-[0_0_8px_rgba(236,72,153,0.8)]" />
          <span className="font-mono text-xs font-bold text-pink-600 tracking-wider">🌸 SWEET_RUNNER // CONTROLLER 🌸</span>
        </div>
        
        {/* Controls block */}
        <div className="flex items-center gap-2">
          {stats.gameState === 'playing' ? (
            isPlayingLocal ? (
              <button
                onClick={pauseGame}
                className="p-1 px-3 bg-pink-50 hover:bg-pink-100 text-pink-600 rounded-xl font-mono text-xs flex items-center gap-1.5 transition-colors border border-pink-200 cursor-pointer font-bold"
              >
                <Pause size={12} /> PAUSE_SYSTEM
              </button>
            ) : (
              <button
                onClick={resumeGame}
                className="p-1 px-3 bg-pink-500 hover:bg-pink-600 text-white rounded-xl font-mono text-xs flex items-center gap-1.5 transition-colors border border-pink-400 cursor-pointer font-bold"
              >
                <Play size={12} /> RESUME_ENGINE
              </button>
            )
          ) : (
            <button
              onClick={startGame}
              className="p-1 px-3 bg-pink-500 hover:bg-pink-600 text-white rounded-xl font-mono text-xs flex items-center gap-1.5 transition-colors border border-pink-450 cursor-pointer font-bold animate-pulse shadow-[0_0_12px_rgba(236,72,153,0.4)]"
            >
              <Play size={12} /> POWER_ON // RUN 🎀
            </button>
          )}

          {stats.gameState === 'gameover' && (
            <button
              onClick={restartGame}
              className="p-1 px-3 bg-rose-500 hover:bg-rose-650 text-white rounded-xl font-mono text-xs flex items-center gap-1.5 transition-colors border border-rose-450 cursor-pointer font-bold uppercase shadow-[0_0_8px_rgba(244,63,94,0.4)]"
            >
              <RotateCcw size={12} /> RESTORE_SYSTEM
            </button>
          )}

          {/* Sound Synthesizer button */}
          <button
            onClick={() => setSoundOn(!soundOn)}
            className="p-1.5 bg-pink-50 hover:bg-pink-100 text-pink-600 rounded-xl border border-pink-200 cursor-pointer transition-colors"
            title={soundOn ? 'Turn Audio Muted' : 'Turn Audio Enabled'}
          >
            {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      {/* Main Canvas Container for physics rendering */}
      <div className="relative w-full aspect-[8/2.5] min-h-[160px] bg-[#280a19] rounded-2xl border border-pink-100 overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          className="w-full h-full block cursor-pointer"
          onClick={() => {
            if (stats.gameState === 'idle') startGame();
            else if (stats.gameState === 'gameover') restartGame();
          }}
        />
        
        {/* Real-time incoming trigger tags over the Screen */}
        <div className="absolute left-3 bottom-3 flex gap-2 font-mono text-[10px] pointer-events-none z-10">
          <span className={`px-2 py-0.5 rounded-lg border transition-colors ${
            externalAction === 'jump'
              ? 'bg-pink-500 text-white border-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.5)] font-bold'
              : 'bg-black/40 border-pink-900/30 text-pink-300/40'
          }`}>
            🌸 JUMP {externalAction === 'jump' && '◀'}
          </span>
          <span className={`px-2 py-0.5 rounded-lg border transition-colors ${
            externalAction === 'crouch'
              ? 'bg-rose-550 bg-rose-500 text-white border-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.5)] font-bold'
              : 'bg-black/40 border-pink-900/30 text-pink-300/40'
          }`}>
            🎀 CROUCH {externalAction === 'crouch' && '◀'}
          </span>
        </div>
      </div>

      {/* Retro dashboard metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-1 py-1 font-mono text-center text-pink-700/80 text-xs border-t border-pink-100 pt-3">
        <div className="bg-pink-50/50 p-2 rounded-xl border border-pink-100/60">
          <span className="block text-pink-500 font-bold text-[9px] uppercase tracking-wider">Live score</span>
          <span className="text-sm font-black text-pink-700">{String(stats.score).padStart(5, '0')}</span>
        </div>
        
        <div className="bg-pink-50/50 p-2 rounded-xl border border-pink-100/60">
          <span className="block text-pink-500 font-bold text-[9px] uppercase tracking-wider">All-time record</span>
          <span className="text-sm font-black text-pink-600">{String(stats.highScore).padStart(5, '0')}</span>
        </div>

        <div className="bg-pink-50/50 p-2 rounded-xl border border-pink-100/60">
          <span className="block text-pink-500 font-bold text-[9px] uppercase tracking-wider">Danger Velocity</span>
          <span className="text-sm font-black text-rose-500 flex items-center justify-center gap-1">
            <Flame size={12} className="text-rose-450 text-rose-500 animate-pulse" />
            {stats.speedMultiplier}x
          </span>
        </div>

        <div className="bg-pink-50/50 p-2 rounded-xl border border-pink-100/60">
          <span className="block text-pink-500 font-bold text-[9px] uppercase tracking-wider">Dodges completed</span>
          <span className="text-sm font-black text-pink-700">{stats.obstaclesDodged}</span>
        </div>
      </div>

      {/* Microcontroller emulation actions */}
      <div className="flex flex-col gap-2 p-3 bg-pink-50/20 rounded-xl border border-pink-100/60 select-none">
        <span className="font-mono text-[9px] font-bold text-pink-500 tracking-widest uppercase">INPUT OVERRIDES // TELEMETRY MANUAL ACTION</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            onMouseDown={() => {
              if (stats.gameState === 'playing') {
                engineRef.current.isCrouching = false; // reset crouch
                triggerJump();
              }
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              if (stats.gameState === 'playing') {
                engineRef.current.isCrouching = false;
                triggerJump();
              }
            }}
            className="p-2.5 bg-white hover:bg-pink-50 active:bg-pink-500 text-pink-700 active:text-white rounded-xl border border-pink-100 font-mono text-xs font-bold transition-all flex flex-col items-center cursor-pointer justify-center shadow-sm"
          >
            <span className="uppercase tracking-wider">🌸 JUMP (SPACEBAR)</span>
            <span className="text-[9px] text-pink-400 font-normal mt-0.5 lowercase">Simulate high peak trigger</span>
          </button>
          
          <button
            onMouseDown={() => {
              if (stats.gameState === 'playing') {
                engineRef.current.isCrouching = true;
                synth.playCrouch();
              }
            }}
            onMouseUp={() => {
              engineRef.current.isCrouching = false;
            }}
            onMouseLeave={() => {
              engineRef.current.isCrouching = false;
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              if (stats.gameState === 'playing') {
                engineRef.current.isCrouching = true;
                synth.playCrouch();
              }
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              engineRef.current.isCrouching = false;
            }}
            className="p-2.5 bg-white hover:bg-pink-50 active:bg-pink-500 text-pink-700 active:text-white rounded-xl border border-pink-100 font-mono text-xs font-bold transition-all flex flex-col items-center cursor-pointer justify-center shadow-sm"
          >
            <span className="uppercase tracking-wider">🎀 CROUCH (HOLD KEY)</span>
            <span className="text-[9px] text-pink-400 font-normal mt-0.5 lowercase">Simulate low squat trigger</span>
          </button>
        </div>
      </div>
    </div>
  );
}
