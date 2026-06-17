import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Link, Sliders, AlertCircle, Check, Loader2, Sparkles, RefreshCw, Settings, HelpCircle } from 'lucide-react';
import { GameAction, ModelClassMapping, PredictionResult } from '../types';

interface TeachableControllerProps {
  onActionChange: (action: GameAction) => void;
}

export default function TeachableController({ onActionChange }: TeachableControllerProps) {
  const [modelUrl, setModelUrl] = useState<string>('');
  const [modelType, setModelType] = useState<'image' | 'pose'>('image');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Model and Webcam references
  const modelRef = useRef<any>(null);
  const webcamRef = useRef<any>(null);
  const requestRef = useRef<number | null>(null);
  
  const [classes, setClasses] = useState<string[]>([]);
  const [mappings, setMappings] = useState<ModelClassMapping[]>([]);
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.80);
  const [isWebcamActive, setIsWebcamActive] = useState<boolean>(false);
  const [predictions, setPredictions] = useState<PredictionResult[]>([]);
  
  const webcamContainerRef = useRef<HTMLDivElement | null>(null);

  // --- Virtual Simulator parameters (fallback if no webcam or model provided) ---
  const [simulatorActive, setSimulatorActive] = useState<boolean>(false);
  const [simulatedClass, setSimulatedClass] = useState<string>('Stand/Idle');
  const simulatorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRequestRef = useRef<number | null>(null);

  // Dynamic injection status
  const [scriptsLoaded, setScriptsLoaded] = useState<boolean>(false);
  const [scriptsLoading, setScriptsLoading] = useState<boolean>(false);

  // Auto-fill a demo model URL for reference
  const loadDemoUrl = () => {
    // Simple placeholder URL structure to guide users
    setModelUrl('https://teachablemachine.withgoogle.com/models/v_YourModelID/');
    setError(null);
  };

  // Helper: Dynamically load Teachable Machine and TensorFlow scripts
  const injectDependencies = (): Promise<void> => {
    if (scriptsLoaded) return Promise.resolve();
    if (scriptsLoading) {
      return new Promise((resolve) => {
        const check = setInterval(() => {
          if (window.hasOwnProperty('tmImage') || window.hasOwnProperty('tmPose')) {
            clearInterval(check);
            resolve();
          }
        }, 100);
      });
    }

    setScriptsLoading(true);
    return new Promise((resolve, reject) => {
      // 1. Load Tensorflow.js
      const tfScript = document.createElement('script');
      tfScript.src = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js';
      tfScript.async = true;

      tfScript.onload = () => {
        // 2. Load Teachable Machine dependencies based on selector
        const tmImageScript = document.createElement('script');
        tmImageScript.src = 'https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8.5/dist/teachablemachine-image.min.js';
        tmImageScript.async = true;

        const tmPoseScript = document.createElement('script');
        tmPoseScript.src = 'https://cdn.jsdelivr.net/npm/@teachablemachine/pose@0.8.5/dist/teachablemachine-pose.min.js';
        tmPoseScript.async = true;

        let loadedCount = 0;
        const checkAllLoaded = () => {
          loadedCount++;
          if (loadedCount === 2) {
            setScriptsLoaded(true);
            setScriptsLoading(false);
            resolve();
          }
        };

        tmImageScript.onload = checkAllLoaded;
        tmPoseScript.onload = checkAllLoaded;

        tmImageScript.onerror = () => reject(new Error('Failed to load TFJS Image module.'));
        tmPoseScript.onerror = () => reject(new Error('Failed to load TFJS Pose module.'));

        document.head.appendChild(tmImageScript);
        document.head.appendChild(tmPoseScript);
      };

      tfScript.onerror = () => reject(new Error('Failed to load standard Tensorflow.js kernel.'));
      document.head.appendChild(tfScript);
    });
  };

  // Connect & Load Teachable Machine JSON Checkpoint Model
  const handleConnectModel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    setIsLoaded(false);

    // Sanitize user inputs
    let cleanUrl = modelUrl.trim();
    if (!cleanUrl) {
      setError('Please provide a valid Teachable Machine share link.');
      setIsLoading(false);
      return;
    }

    if (!cleanUrl.endsWith('/')) {
      cleanUrl += '/';
    }

    try {
      // Load TFJS & TM dependencies dynamically
      await injectDependencies();

      const modelJSONUrl = cleanUrl + 'model.json';
      const metadataJSONUrl = cleanUrl + 'metadata.json';

      let loadedModel: any = null;

      if (modelType === 'image') {
        const tmImage = (window as any).tmImage;
        if (!tmImage) throw new Error('Teachable Machine Image library is not initialized');
        loadedModel = await tmImage.load(modelJSONUrl, metadataJSONUrl);
      } else {
        const tmPose = (window as any).tmPose;
        if (!tmPose) throw new Error('Teachable Machine Pose library is not initialized');
        loadedModel = await tmPose.load(modelJSONUrl, metadataJSONUrl);
      }

      modelRef.current = loadedModel;

      // Extract raw class labels trained by user
      const labels: string[] = loadedModel.getClassLabels();
      setClasses(labels);
      
      // Auto-configure guess mappings based on class name labels
      const initialMappings: ModelClassMapping[] = labels.map((label) => {
        const low = label.toLowerCase();
        let mappedAction: GameAction = 'none';
        
        if (low.includes('jump') || low.includes('up') || low.includes('raised') || low.includes('high')) {
          mappedAction = 'jump';
        } else if (low.includes('crouch') || low.includes('down') || low.includes('squat') || low.includes('duck')) {
          mappedAction = 'crouch';
        }
        
        return { className: label, mappedAction };
      });

      setMappings(initialMappings);
      setIsLoaded(true);
      setSimulatorActive(false); // disable virtual simulator if real model loaded
    } catch (err: any) {
      console.error(err);
      setError(`Failed to read model: Check your URL connection or model types. Make sure you exported your Teachable Machine project as 'Upload share link'.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Manage Webcam state transitions
  const startWebcamConnection = async () => {
    if (!isLoaded || !modelRef.current) return;
    setError(null);
    setIsWebcamActive(true);

    try {
      // Stop old webcam sessions if alive
      if (webcamRef.current) {
        await webcamRef.current.stop();
      }

      const size = 180;
      const flip = true;
      let webcam: any = null;

      if (modelType === 'image') {
        webcam = new (window as any).tmImage.Webcam(size, size, flip);
      } else {
        webcam = new (window as any).tmPose.Webcam(size, size, flip);
      }

      await webcam.setup(); // Triggers browser permissions prompt
      await webcam.play();
      webcamRef.current = webcam;

      // Clear layout container and append new canvas element
      if (webcamContainerRef.current) {
        webcamContainerRef.current.innerHTML = '';
        webcamContainerRef.current.appendChild(webcam.canvas);
      }

      // Begin continuous forecasting loop
      requestRef.current = requestAnimationFrame(predictionLoop);
    } catch (err: any) {
      console.error(err);
      setError('Webcam Access Denied: Please authorize camera permissions in browser settings.');
      setIsWebcamActive(false);
    }
  };

  const stopWebcamConnection = () => {
    setIsWebcamActive(false);
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
    }
    if (webcamRef.current) {
      try {
        webcamRef.current.stop();
      } catch (e) {
        console.warn('Silent clean up of webcam', e);
      }
      webcamRef.current = null;
    }
    if (webcamContainerRef.current) {
      webcamContainerRef.current.innerHTML = '';
    }
    setPredictions([]);
    onActionChange('none');
  };

  // High frame-rate machine learning prediction loops
  const predictionLoop = async () => {
    if (!webcamRef.current || !modelRef.current) return;

    try {
      webcamRef.current.update(); // read latest webcam visual frame

      let predictionResults: PredictionResult[] = [];
      let activeAction: GameAction = 'none';

      if (modelType === 'image') {
        // Run convolutional image classifications
        const rawPredictions = await modelRef.current.predict(webcamRef.current.canvas);
        predictionResults = rawPredictions.map((p: any) => ({
          className: p.className,
          probability: p.probability
        }));
      } else {
        // Run pose keypoint estimation
        const { pose, posenetOutput } = await modelRef.current.estimatePose(webcamRef.current.canvas);
        const rawPredictions = await modelRef.current.predict(posenetOutput);
        predictionResults = rawPredictions.map((p: any) => ({
          className: p.className,
          probability: p.probability
        }));

        // Draw pose bones overlay on webcam canvas if useful
        const ctx = webcamRef.current.canvas.getContext('2d');
        if (ctx && pose) {
          // Re-draw clean frame with skeletal keys
          webcamRef.current.update();
          modelRef.current.drawKeypoints(pose.keypoints, 0.5, ctx);
          modelRef.current.drawSkeleton(pose.keypoints, 0.5, ctx);
        }
      }

      setPredictions(predictionResults);

      // Resolve mapping thresholds to find matches
      // Sort predictions to find the highest-confidence match
      const sorted = [...predictionResults].sort((a, b) => b.probability - a.probability);
      if (sorted.length > 0 && sorted[0].probability >= confidenceThreshold) {
        // Find mapped action for this highest active class
        const matchedMapping = mappings.find(m => m.className === sorted[0].className);
        if (matchedMapping) {
          activeAction = matchedMapping.mappedAction;
        }
      }

      // Propagate selected command up to parent game canvass
      onActionChange(activeAction);

      // Repeat on next frame paint
      requestRef.current = requestAnimationFrame(predictionLoop);
    } catch (e) {
      console.error('Error during tm prediction cycle', e);
    }
  };

  // Clean-up refs on component destroy
  useEffect(() => {
    return () => {
      stopWebcamConnection();
      if (simRequestRef.current) {
        cancelAnimationFrame(simRequestRef.current);
      }
    };
  }, [mappings, confidenceThreshold]);

  // Adjust model actions mappings
  const handleActionMappingChange = (className: string, action: GameAction) => {
    setMappings(prev =>
      prev.map(m => (m.className === className ? { ...m, mappedAction: action } : m))
    );
  };

  // --- VIRTUAL SIMULATOR IMPLEMENTATION (Let players try it instantly) ---
  const launchSimulator = () => {
    stopWebcamConnection();
    setIsLoaded(false);
    setError(null);
    setSimulatorActive(true);
    
    // Set up dummy classes and mapping layout
    const dummyClasses = ['Stand/Idle', 'Hand Up/Jump', 'Low Squat/Crouch'];
    setClasses(dummyClasses);
    setMappings([
      { className: 'Stand/Idle', mappedAction: 'none' },
      { className: 'Hand Up/Jump', mappedAction: 'jump' },
      { className: 'Low Squat/Crouch', mappedAction: 'crouch' }
    ]);
    
    // Inject preset simulated predictions initially
    setPredictions([
      { className: 'Stand/Idle', probability: 0.95 },
      { className: 'Hand Up/Jump', probability: 0.03 },
      { className: 'Low Squat/Crouch', probability: 0.02 }
    ]);
  };

  // Run stick figure simulator animations inside visual canvas container
  useEffect(() => {
    if (!simulatorActive) {
      if (simRequestRef.current) cancelAnimationFrame(simRequestRef.current);
      return;
    }

    const canvas = simulatorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;
    const drawSim = () => {
      tick++;
      ctx.fillStyle = '#0f172a'; // Deep background
      ctx.fillRect(0, 0, 180, 180);

      const color = '#38bdf8'; // Sky blue details
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      // Draw virtual webcam border
      ctx.strokeStyle = '#1e293b';
      ctx.strokeRect(4, 4, 172, 172);

      ctx.strokeStyle = color;
      // Draw stick athlete depending on the active simulated option
      if (simulatedClass === 'Hand Up/Jump') {
        const jumpY = Math.sin(tick * 0.15) * 15 - 10;
        
        // Head
        ctx.beginPath();
        ctx.arc(90, 70 + jumpY, 10, 0, Math.PI * 2);
        ctx.fill();

        // Spine
        ctx.beginPath();
        ctx.moveTo(90, 80 + jumpY);
        ctx.lineTo(90, 120 + jumpY);
        ctx.stroke();

        // Raised Arm of Jump gesture
        ctx.beginPath();
        ctx.moveTo(90, 90 + jumpY);
        ctx.lineTo(120, 50 + jumpY);
        ctx.stroke();

        // Normal left arm
        ctx.beginPath();
        ctx.moveTo(90, 90 + jumpY);
        ctx.lineTo(60, 100 + jumpY);
        ctx.stroke();

        // Hanging legs
        ctx.beginPath();
        ctx.moveTo(90, 120 + jumpY);
        ctx.lineTo(75, 150 + jumpY);
        ctx.moveTo(90, 120 + jumpY);
        ctx.lineTo(105, 150 + jumpY);
        ctx.stroke();

        // Simulated confidence bar text
        ctx.fillStyle = '#4ade80';
        ctx.font = '9px monospace';
        ctx.fillText('DETECTING JUMP', 10, 165);
      } else if (simulatedClass === 'Low Squat/Crouch') {
        // Squat crouched posture
        // Head lower down
        ctx.beginPath();
        ctx.arc(90, 110, 10, 0, Math.PI * 2);
        ctx.fill();

        // Spine
        ctx.beginPath();
        ctx.moveTo(90, 120);
        ctx.lineTo(90, 140);
        ctx.stroke();

        // Bent arms
        ctx.beginPath();
        ctx.moveTo(90, 122);
        ctx.lineTo(110, 120);
        ctx.lineTo(115, 100);
        ctx.stroke();

        // Bent crouching legs on floor
        ctx.beginPath();
        ctx.moveTo(90, 140);
        ctx.lineTo(70, 150);
        ctx.lineTo(70, 170);
        
        ctx.moveTo(90, 140);
        ctx.lineTo(110, 150);
        ctx.lineTo(110, 170);
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.font = '9px monospace';
        ctx.fillText('DETECTING CROUCH', 10, 165);
      } else {
        // Normal Stand / Idle frame
        // Head
        ctx.beginPath();
        ctx.arc(90, 60, 10, 0, Math.PI * 2);
        ctx.fill();

        // Spine
        ctx.beginPath();
        ctx.moveTo(90, 70);
        ctx.lineTo(90, 115);
        ctx.stroke();

        // Low passive arms
        ctx.beginPath();
        ctx.moveTo(90, 85);
        ctx.lineTo(65, 110);
        ctx.moveTo(90, 85);
        ctx.lineTo(115, 110);
        ctx.stroke();

        // Standing legs
        ctx.beginPath();
        ctx.moveTo(90, 115);
        ctx.lineTo(75, 160);
        ctx.moveTo(90, 115);
        ctx.lineTo(105, 160);
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px monospace';
        ctx.fillText('STAND / NEUTRAL', 10, 165);
      }

      simRequestRef.current = requestAnimationFrame(drawSim);
    };

    simRequestRef.current = requestAnimationFrame(drawSim);
    return () => {
      if (simRequestRef.current) cancelAnimationFrame(simRequestRef.current);
    };
  }, [simulatorActive, simulatedClass]);

  // Handle simulator option selections
  const triggerSimulatedState = (className: string) => {
    setSimulatedClass(className);
    
    // Dynamically adjust predictions data for graphs
    const updatedPredictions = classes.map(c => ({
      className: c,
      probability: c === className ? 0.96 : 0.02
    }));
    setPredictions(updatedPredictions);

    // Trigger game events directly
    const matchingMapping = mappings.find(m => m.className === className);
    if (matchingMapping) {
      onActionChange(matchingMapping.mappedAction);
    }
  };

  return (
    <div className="bg-white/90 border border-pink-100 rounded-2xl p-5 flex flex-col gap-5 relative shadow-[0_8px_30px_rgba(253,218,230,0.4)]">
      
      {/* Upper Title */}
      <div className="flex items-center justify-between border-b border-pink-100 pb-3">
        <div className="flex items-center gap-2">
          <Settings className="text-pink-500 rotate-90 animate-pulse" size={18} />
          <h2 className="font-display text-xs font-bold text-pink-600 tracking-wider uppercase">TEACHABLE MACHINE CONTROLLER</h2>
        </div>
        
        <span className="font-mono text-[9px] px-2 py-0.5 rounded-full bg-pink-100 text-pink-600 border border-pink-200 font-bold uppercase tracking-widest">
          AI INTERFACE SENSOR 🎀
        </span>
      </div>

      {/* Model Input Selector */}
      <form onSubmit={handleConnectModel} className="flex flex-col gap-3 p-4 bg-pink-50/20 rounded-2xl border border-pink-100/60 shadow-inner">
        
        {/* Helper Note URL explanation */}
        <div className="flex items-start gap-2.5 bg-white/70 p-3 rounded-xl border border-pink-100/50 text-[11px] text-pink-800/80 font-sans leading-relaxed shadow-sm">
          <HelpCircle className="text-pink-500 flex-shrink-0 mt-0.5" size={15} />
          <div>
            <p className="text-pink-600 font-bold mb-1 uppercase tracking-wider">How to connect trained gestures:</p>
            <ol className="list-decimal pl-4 space-y-1 text-pink-700/60 uppercase tracking-wide text-[10px] font-semibold">
              <li>Visit <a href="https://teachablemachine.withgoogle.com/" target="_blank" rel="noreferrer" className="text-pink-600 underline hover:text-pink-750 font-bold">Teachable Machine</a> and train poses or images.</li>
              <li>Click <strong className="text-pink-800">Export Model</strong> & select <strong className="text-pink-800">Tensorflow.js</strong> format.</li>
              <li>Click <strong className="text-pink-600">"Upload model"</strong> to obtain share URL link.</li>
            </ol>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5 font-sans">
            <label className="font-mono text-[9px] text-pink-500 font-bold tracking-widest uppercase">1. CHOOSE_CAMERA_CLASSIFIER</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setModelType('image')}
                className={`p-2 rounded-xl font-mono text-[10px] font-bold uppercase border cursor-pointer transition-all ${
                  modelType === 'image'
                    ? 'bg-pink-500 border-pink-400 text-white shadow-[0_0_8px_rgba(236,72,153,0.3)] font-black'
                    : 'bg-white border-pink-100 text-pink-300 hover:text-pink-600 hover:bg-pink-50/20'
                }`}
              >
                🎥 Image Model
              </button>
              
              <button
                type="button"
                onClick={() => setModelType('pose')}
                className={`p-2 rounded-xl font-mono text-[10px] font-bold uppercase border cursor-pointer transition-all ${
                  modelType === 'pose'
                    ? 'bg-pink-500 border-pink-400 text-white shadow-[0_0_8px_rgba(236,72,153,0.3)] font-black'
                    : 'bg-white border-pink-100 text-pink-300 hover:text-pink-600 hover:bg-pink-50/20'
                }`}
              >
                🦴 Pose Model
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="font-mono text-[9px] text-pink-500 font-bold tracking-widest uppercase">2. ENTER_SHARE_CHANNELS_URL</label>
              <button
                type="button"
                onClick={loadDemoUrl}
                className="text-[9px] text-pink-600 font-mono font-bold uppercase tracking-wider hover:underline cursor-pointer flex items-center gap-1"
              >
                <Sparkles size={10} /> Load Placeholder
              </button>
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-pink-305 text-pink-400">
                <Link size={14} />
              </div>
              <input
                type="text"
                placeholder="https://teachablemachine.withgoogle.com/models/..."
                value={modelUrl}
                onChange={(e) => setModelUrl(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-pink-100 rounded-xl font-mono text-xs text-pink-805 text-pink-800 placeholder-pink-300/60 focus:outline-none focus:border-pink-400 focus:ring-1 focus:ring-pink-200 transition-all shadow-sm"
              />
            </div>
          </div>
        </div>

        {/* Buttons to load real or start virtual simulator directly */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-pink-100">
          <button
            type="submit"
            disabled={isLoading || !modelUrl}
            className="flex-1 min-w-[140px] py-2 px-4 bg-pink-500 hover:bg-pink-600 disabled:bg-pink-100 disabled:text-pink-300 disabled:border-pink-200 border border-pink-400 text-white rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_4px_12px_rgba(236,72,153,0.3)] font-black"
          >
            {isLoading ? (
              <>
                <Loader2 size={13} className="animate-spin" /> SOLVING & COMPILING...
              </>
            ) : (
              <>
                <RefreshCw size={13} /> CONNECT_GESTURE_ENGINE
              </>
            )}
          </button>

          <button
            type="button"
            onClick={launchSimulator}
            className="px-4 py-2 bg-white hover:bg-pink-50/50 text-pink-600 border border-pink-100 rounded-xl font-mono text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider shadow-sm"
          >
            👾 Launch Virtual Simulator
          </button>
        </div>
      </form>

      {/* Warnings & Errors */}
      {error && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-mono uppercase tracking-wide shadow-sm">
          <AlertCircle className="text-rose-500 mt-0.5 flex-shrink-0" size={14} />
          <p>{error}</p>
        </div>
      )}

      {/* Dynamic resolved layouts if loaded or simulating */}
      {(isLoaded || simulatorActive) && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch animate-fade-in">
          
          {/* Webcam / Simulator feed viewport inside classic 8-bit frame (Col 4) */}
          <div className="md:col-span-4 flex flex-col items-center justify-center bg-pink-50/40 rounded-2xl border border-pink-100/50 p-4 aspect-square shadow-inner">
            <span className="font-mono text-[9px] font-bold text-pink-500 mb-2 border-b border-pink-100/80 pb-1 w-full text-center tracking-widest uppercase">
              {simulatorActive ? '📈 SIMULATOR_DRAW_CYCLE' : '🎥 CURRENT_CAMERA_FEED'}
            </span>

            {/* Webcam / Simulator container viewport */}
            <div className="relative w-[140px] h-[140px] bg-[#280a19] border border-pink-100 overflow-hidden flex items-center justify-center rounded-xl shadow-lg">
              
              {!simulatorActive && (
                <div ref={webcamContainerRef} className="absolute inset-0 w-full h-full flex items-center justify-center scale-x-[-1]" />
              )}

              {simulatorActive && (
                <canvas ref={simulatorCanvasRef} width={180} height={180} className="absolute inset-0 w-full h-full" />
              )}

              {/* Inactive overlay placeholder */}
              {!simulatorActive && !isWebcamActive && (
                <div className="flex flex-col items-center gap-1.5 text-pink-300/40 text-[10px] font-mono p-3 text-center z-10 uppercase tracking-widest">
                  <CameraOff size={22} className="text-pink-300/30 animate-pulse" />
                  <span>CAM_STANDBY</span>
                </div>
              )}
            </div>

            {/* Webcam start toggler */}
            {!simulatorActive && (
              <div className="w-full mt-3">
                {isWebcamActive ? (
                  <button
                    type="button"
                    onClick={stopWebcamConnection}
                    className="w-full py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-205 border-rose-200 text-rose-600 rounded-xl font-mono text-[9px] font-bold tracking-widest uppercase transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CameraOff size={11} /> CUT_CAMERA_STREAM
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startWebcamConnection}
                    className="w-full py-1.5 bg-pink-500 hover:bg-pink-600 border border-pink-400 text-white rounded-xl font-mono text-[9px] font-bold tracking-widest uppercase transition-colors flex items-center justify-center gap-1 cursor-pointer font-bold shadow-[0_0_10px_rgba(236,72,153,0.35)]"
                  >
                    <Camera size={11} /> INITIATE_CAMERA_FEED
                  </button>
                )}
              </div>
            )}

            {/* Simulator action selectors */}
            {simulatorActive && (
              <div className="flex flex-col gap-1.5 w-full mt-3 font-mono">
                <span className="text-[9px] text-pink-500 font-bold uppercase tracking-widest text-center font-bold">Simulate Pose</span>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    onClick={() => triggerSimulatedState('Stand/Idle')}
                    className={`py-1 text-[9px] font-bold tracking-wider border rounded-lg cursor-pointer transition-colors ${
                      simulatedClass === 'Stand/Idle'
                        ? 'bg-pink-100 border-pink-200 text-pink-700 font-bold'
                        : 'bg-white border-pink-100/50 text-pink-300 hover:text-pink-500'
                    }`}
                  >
                    STAND
                  </button>
                  <button
                    onClick={() => triggerSimulatedState('Hand Up/Jump')}
                    className={`py-1 text-[9px] font-bold tracking-wider border rounded-lg cursor-pointer transition-all ${
                      simulatedClass === 'Hand Up/Jump'
                        ? 'bg-pink-500 border-pink-400 text-white font-heavy animate-pulse'
                        : 'bg-white border-pink-100/50 text-pink-300 hover:text-pink-500'
                    }`}
                  >
                    JUMP
                  </button>
                  <button
                    onClick={() => triggerSimulatedState('Low Squat/Crouch')}
                    className={`py-1 text-[9px] font-bold tracking-wider border rounded-lg cursor-pointer transition-all ${
                      simulatedClass === 'Low Squat/Crouch'
                        ? 'bg-rose-500 border-rose-450 text-white font-heavy animate-pulse'
                        : 'bg-white border-pink-100/50 text-pink-300 hover:text-pink-500'
                    }`}
                  >
                    CROUCH
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Model Mapping Configuration & Realtime bar prediction (Col 8) */}
          <div className="md:col-span-8 flex flex-col justify-between gap-4">
            
            {/* Live horizontal chart */}
            <div className="bg-white border border-pink-100 p-4 rounded-2xl flex-1 flex flex-col shadow-sm">
              <div className="flex justify-between items-center border-b border-pink-100/60 pb-2 mb-3">
                <span className="font-mono text-[9px] text-pink-600 font-bold uppercase tracking-widest flex items-center gap-1">
                  <Sliders size={12} className="text-pink-500" /> REAL_TIME_CLASSIFIER_MATRIX
                </span>
                <span className="font-mono text-[9px] text-pink-400 font-bold uppercase tracking-widest">
                  THRESHOLD: {Math.round(confidenceThreshold * 100)}%
                </span>
              </div>

              {/* Confidence bars matching the output probabilities */}
              <div className="flex flex-col gap-2.5 flex-1 justify-center">
                {predictions.length === 0 ? (
                  <div className="h-full py-8 flex flex-col items-center justify-center text-pink-300/50 font-mono text-[9px] text-center uppercase tracking-widest">
                    <Camera size={16} className="mb-1 text-pink-300/30" />
                    <span>Awaiting active predictor stream...</span>
                  </div>
                ) : (
                  predictions.map((p) => {
                    const isAboveThreshold = p.probability >= confidenceThreshold;
                    const percent = Math.round(p.probability * 100);
                    
                    // Match action mappings dynamically
                    const boundMapping = mappings.find(m => m.className === p.className);
                    const actionLabel = boundMapping?.mappedAction === 'jump'
                      ? '🟢 JUMP'
                      : boundMapping?.mappedAction === 'crouch'
                      ? '🟡 CROUCH'
                      : '⚪ RUN';

                    return (
                      <div key={p.className} className="flex flex-col gap-1 font-mono text-[11px]">
                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                          <span className={`${isAboveThreshold ? 'text-pink-650 font-black' : 'text-pink-400/50'}`}>
                            {p.className} <span className="text-pink-300 text-[9px] font-normal font-sans">({actionLabel})</span>
                          </span>
                          <span className={isAboveThreshold ? 'text-pink-600 font-black text-xs' : 'text-pink-400/40'}>
                            {percent}% {isAboveThreshold && '☄️'}
                          </span>
                        </div>
                        
                        {/* Interactive gauge bar */}
                        <div className="h-3 w-full bg-pink-50 border border-pink-150/40 rounded-lg overflow-hidden flex items-center">
                          <div
                            className={`h-full transition-all duration-75 rounded-l ${
                              isAboveThreshold
                                ? boundMapping?.mappedAction === 'jump'
                                  ? 'bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.5)]'
                                  : boundMapping?.mappedAction === 'crouch'
                                  ? 'bg-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.4)]'
                                  : 'bg-pink-300'
                                : 'bg-pink-100/50'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Confidence margin slider */}
              <div className="mt-4 pt-3 border-t border-pink-100/60 flex flex-col gap-1 z-10">
                <div className="flex justify-between items-center font-mono text-[9px] text-pink-400 font-bold mb-1 uppercase tracking-widest">
                  <span>SENSITIVITY THRESHOLD (MINIMUM CONFIDENCE)</span>
                  <span className="text-pink-600 font-bold font-mono text-xs">{Math.round(confidenceThreshold * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="0.95"
                  step="0.05"
                  value={confidenceThreshold}
                  onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                  className="w-full bg-pink-100 h-1.5 rounded-lg appearance-none cursor-pointer accent-pink-500"
                />
              </div>
            </div>

            {/* Actions mapper configuration boxes */}
            <div className="bg-pink-50/30 p-4 rounded-2xl border border-pink-100/60 flex flex-col gap-2.5">
              <span className="font-mono text-[9px] text-pink-550 font-bold uppercase tracking-widest flex items-center gap-1.5 border-b border-pink-100/80 pb-2 mb-1">
                <Check className="text-pink-500 font-bold" size={12} /> Map model classes to jump & crouch triggers
              </span>

              {mappings.length === 0 ? (
                <span className="text-[9px] font-mono text-pink-300 italic uppercase tracking-wider">No active classes detected. Open virtual simulator or load model.</span>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[140px] overflow-y-auto pr-1">
                  {mappings.map((mapping) => (
                    <div key={mapping.className} className="flex justify-between items-center gap-3 p-1.5 bg-white border border-pink-100 rounded-xl font-mono text-[10px] font-bold uppercase tracking-wide shadow-sm">
                      <span className="truncate text-pink-805 text-pink-700 max-w-[130px] pr-1 leading-none">{mapping.className}</span>
                      
                      <select
                        value={mapping.mappedAction}
                        onChange={(e) => handleActionMappingChange(mapping.className, e.target.value as GameAction)}
                        className="p-1 px-2 bg-pink-100 hover:bg-pink-200 border border-pink-200 text-pink-700 font-heavy rounded-lg text-[9px] focus:outline-none focus:border-pink-400 cursor-pointer text-center tracking-wide font-extrabold"
                      >
                        <option value="none">⚪ RUN // STANDBY</option>
                        <option value="jump">🌸 TRIGGER: JUMP</option>
                        <option value="crouch">🎀 TRIGGER: CROUCH</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
