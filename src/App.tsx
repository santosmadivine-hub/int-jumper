import React, { useState } from 'react';
import { GameAction } from './types';
import GameCanvas from './components/GameCanvas';
import TeachableController from './components/TeachableController';
import { Sparkles, Gamepad2, Info, ArrowUp, ArrowDown, MoveRight, Eye } from 'lucide-react';

export default function App() {
  const [activeAction, setActiveAction] = useState<GameAction>('none');

  return (
    <div className="min-h-screen bg-[#fff0f6] bg-[radial-gradient(ellipse_at_top,rgba(255,241,242,1)_0%,rgba(253,218,230,1)_100%)] text-[#4d0a25] flex flex-col justify-between font-sans selection:bg-[#f472b6] selection:text-white p-4 md:p-6 lg:p-8">
      
      {/* Upper Tech-Header */}
      <header className="max-w-6xl w-full mx-auto mb-6 flex flex-col gap-2 border border-pink-100 bg-white/80 p-6 rounded-2xl shadow-[0_8px_30px_rgb(253,218,230,0.5)] backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-pink-100 border border-pink-200 flex items-center justify-center shadow-[0_0_15px_rgba(244,114,182,0.4)]">
              <Gamepad2 className="text-pink-500" size={22} />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-lg md:text-xl tracking-tight text-pink-600 flex items-center gap-2">
                🌸 CHERRY_RUNNER // CUTE_ENGINE <span className="text-[10px] bg-pink-100/70 text-pink-650 px-2 py-0.5 rounded border border-pink-200 font-bold uppercase tracking-widest leading-none">🌸 SWEET EDITION v4.2.0</span>
              </h1>
              <p className="text-xs text-pink-500/80 font-medium tracking-wide mt-1">REAL-TIME MACHINE LEARNING RETRO RUNNER</p>
            </div>
          </div>

          {/* Dynamic Feed status indicator */}
          <div className="flex items-center gap-3 bg-pink-50/60 p-2 px-3 border border-pink-100 rounded-lg font-mono text-[11px]">
            <span className="text-pink-500/80 font-bold tracking-wider uppercase">ACTIVE STATE:</span>
            <div className={`p-1 px-2.5 rounded font-bold transition-all ${
              activeAction === 'jump'
                ? 'bg-pink-500 text-white border border-pink-400 shadow-[0_0_10px_rgba(236,72,153,0.4)] animate-bounce'
                : activeAction === 'crouch'
                ? 'bg-rose-400 text-white border border-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.3)]'
                : 'bg-pink-100/50 text-pink-400 border border-pink-200/50'
            }`}>
              {activeAction === 'jump' && '🌸 JUMPING // SUPER_UP'}
              {activeAction === 'crouch' && '🎀 CROUCHED // DUCK_DOWN'}
              {activeAction === 'none' && '☁️ IDLE_WAITING'}
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid Content */}
      <main className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side Game Board Column (Col 8) */}
        <section className="lg:col-span-8 flex flex-col gap-6 w-full">
          {/* Section: The Game Console */}
          <GameCanvas externalAction={activeAction} />

          {/* Section: Teachable Controller */}
          <TeachableController onActionChange={setActiveAction} />
        </section>

        {/* Right Side Info/Guide Column (Col 4) */}
        <section className="lg:col-span-4 flex flex-col gap-6 w-full">
          
          {/* Setup Guide Panel */}
          <div className="bg-white/90 border border-pink-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_4px_20px_rgba(253,218,230,0.3)]">
            <h3 className="font-display font-bold text-xs text-pink-600 tracking-widest uppercase flex items-center gap-2 border-b border-pink-100 pb-2">
              <Info size={14} className="text-pink-500" /> TRAINING_PRESETS_TUTOR
            </h3>

            <p className="text-xs text-pink-800/80 leading-relaxed font-sans font-medium">
              To trigger comfortable jumps and crouching maneuvers using Teachable Machine, we recommend training three distinct classes.
            </p>

            {/* Gesture recommendations Cards */}
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3 p-3 bg-pink-50/30 rounded-xl border border-pink-100/55">
                <div className="h-6 w-6 rounded bg-pink-100 border border-pink-200 flex items-center justify-center flex-shrink-0 text-pink-600 font-mono text-xs font-bold">
                  A
                </div>
                <div>
                  <h4 className="font-mono text-xs font-bold text-pink-800 flex items-center gap-1.5">
                    Class 1: Neutral Stand
                  </h4>
                  <p className="text-[10px] text-pink-700/60 mt-1 uppercase tracking-wider leading-relaxed">
                    Stand in front of raw camera field. Map to <strong className="text-pink-900/80">Neutral (Run)</strong> to keep your player running on the ground safely.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-pink-50/30 rounded-xl border border-pink-100/55">
                <div className="h-6 w-6 rounded bg-pink-500 border border-pink-400 flex items-center justify-center flex-shrink-0 font-mono text-xs text-white font-bold">
                  B
                </div>
                <div>
                  <h4 className="font-mono text-xs font-bold text-pink-600 flex items-center gap-1.5">
                    Class 2: Raise Hand
                  </h4>
                  <p className="text-[10px] text-pink-700/60 mt-1 uppercase tracking-wider leading-relaxed">
                    Raise your arm high. Name class <strong className="text-pink-900/80">"Jump"</strong>. High sensory probability will trigger instant runner launch.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-pink-50/30 rounded-xl border border-pink-100/55">
                <div className="h-6 w-6 rounded bg-rose-400 border border-rose-300 flex items-center justify-center flex-shrink-0 font-mono text-xs text-white font-bold">
                  C
                </div>
                <div>
                  <h4 className="font-mono text-xs font-bold text-rose-500 flex items-center gap-1.5">
                    Class 3: Squat Low
                  </h4>
                  <p className="text-[10px] text-pink-700/60 mt-1 uppercase tracking-wider leading-relaxed">
                    Squat or duck down. Name class <strong className="text-pink-900/80">"Crouch"</strong>. Hold to maintain slider crouch and duck lower flying birds.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-pink-50/80 p-2.5 rounded-xl border border-pink-100 text-[10px] text-pink-500 font-mono text-center flex items-center justify-center gap-1.5 mt-1 font-bold">
              <Eye size={12} className="text-pink-500 animate-pulse" />
              <span className="uppercase tracking-widest">FPS STATUS ENFORCED: 60 FPS</span>
            </div>
          </div>

          {/* Quick FAQ / Specs Sheet */}
          <div className="bg-white/90 border border-pink-100 rounded-2xl p-5 flex flex-col gap-3 font-mono text-xs shadow-[0_4px_20px_rgba(253,218,230,0.3)]">
            <span className="text-[10px] font-bold text-pink-600 uppercase tracking-widest">SYSTEM_DIAGRAM // TELEMETRY</span>
            
            <div className="flex flex-col gap-2 text-[10px] text-pink-700/70 uppercase tracking-wider">
              <div className="flex justify-between items-center bg-pink-50/40 p-1.5 px-2 border border-pink-100/50 rounded-xl">
                <span>Webcam Capture</span>
                <span className="text-pink-500 font-bold">🌸 STREAM_READY</span>
              </div>
              
              <div className="flex justify-center text-pink-300">
                <ArrowDown size={12} />
              </div>

              <div className="flex justify-between items-center bg-pink-50/40 p-1.5 px-2 border border-pink-100/50 rounded-xl">
                <span>Core Tensor Logic</span>
                <span className="text-pink-500 font-bold">🧠 CLASSIFICATION_ENGINE</span>
              </div>

              <div className="flex justify-center text-pink-300">
                <ArrowDown size={12} />
              </div>

              <div className="flex justify-between items-center bg-pink-50/40 p-1.5 px-2 border border-pink-100/50 rounded-xl">
                <span>Action Mapper Matcher</span>
                <span className="text-pink-500 font-bold">🎯 MAPPER_INFERENCE</span>
              </div>

              <div className="flex justify-center text-pink-300">
                <ArrowDown size={12} />
              </div>

              <div className="flex justify-between items-center bg-pink-50/40 p-1.5 px-2 border border-pink-100/50 rounded-xl">
                <span>8-Bit Runner Canvas</span>
                <span className="text-pink-500 font-bold">🕹️ DRAW_CYCLES</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl w-full mx-auto mt-8 pt-4 border-t border-pink-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] font-mono text-pink-400 uppercase tracking-[0.2em] font-semibold">
        <div className="flex items-center gap-1.5">
          <span>Input Source: HD_WEB_CAM_01</span>
          <MoveRight size={12} className="text-pink-300" />
          <span>© 2026 CHERRY_RUNNER LABS</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-bold flex items-center gap-1 text-pink-500">
            <Sparkles size={11} className="text-[#db2777] animate-pulse" /> Zero Server Latency Mode
          </span>
        </div>
      </footer>
    </div>
  );
}
