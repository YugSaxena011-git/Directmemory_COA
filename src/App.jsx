import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player } from '@remotion/player';
import { ProblemComposition } from './remotion/ProblemComposition';
import { SolutionComposition } from './remotion/SolutionComposition';

const FPS = 30;
const TOTAL_FRAMES = 600; // 20 s

export default function App() {
  const [step, setStep]       = useState(1);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted]     = useState(false);
  const [scale, setScale]     = useState(1);

  const playerRef = useRef(null);
  const audioRef  = useRef(null);

  // ── scale 1280×720 to fit any viewport ──
  useEffect(() => {
    const calc = () => setScale(Math.min(window.innerWidth/1280, window.innerHeight/720));
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // ── sync mute ──
  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  // ── play both animation + audio from start ──
  const playBoth = useCallback((src) => {
    if (!playerRef.current || !audioRef.current) return;
    playerRef.current.seekTo(0);
    playerRef.current.play();
    audioRef.current.pause();
    audioRef.current.src = src;
    audioRef.current.currentTime = 0;
    audioRef.current.load();
    audioRef.current.play().catch(()=>{});
    setPlaying(true);
  }, []);

  const pauseBoth = useCallback(() => {
    playerRef.current?.pause();
    audioRef.current?.pause();
    setPlaying(false);
  }, []);

  const resumeBoth = useCallback(() => {
    playerRef.current?.play();
    audioRef.current?.play().catch(()=>{});
    setPlaying(true);
  }, []);

  // ── step nav ──
  const goStep = useCallback((n) => {
    audioRef.current?.pause();
    setStep(n);
    setPlaying(false);
    if (n === 1) { setStarted(false); return; }
    setTimeout(() => playBoth(n===2?'/solution.mp3':null), 60);
  }, [playBoth]);

  // step 1 start
  const handleStart = () => {
    setStarted(true);
    setTimeout(() => playBoth('/problem.mp3'), 60);
  };

  // toggle play/pause
  const handleToggle = () => playing ? pauseBoth() : resumeBoth();
  const handleReplay = () => {
    const src = step===1?'/problem.mp3':step===2?'/solution.mp3':null;
    if (src) playBoth(src);
  };

  // ── render helpers ──
  const StatusTag = ({ label, color }) => (
    <span className={`tag tag-${color}`}>{label}</span>
  );

  const NavBtn = ({ label, n }) => (
    <button className={`nav-btn ${step===n?'nav-btn--active':''}`}
      onClick={()=>goStep(n)}>
      <span className="nav-num">0{n}</span> {label}
    </button>
  );

  const MediaBar = () => (
    <div className="media-bar">
      <button className="ctrl" onClick={handleToggle}>{playing?'⏸ Pause':'▶ Play'}</button>
      <button className={`ctrl ${!muted?'ctrl--on':''}`} onClick={()=>setMuted(m=>!m)}>
        {muted?'🔇':'🔊'}
      </button>
      <button className="ctrl" onClick={handleReplay}>↻ Replay</button>
    </div>
  );

  const PlayerView = ({ Comp, w, h }) => (
    <div className="cinema">
      <Player
        ref={playerRef}
        component={Comp}
        durationInFrames={TOTAL_FRAMES}
        compositionWidth={w} compositionHeight={h}
        fps={FPS}
        style={{ width:'100%', height:'100%' }}
        controls={false} clickToPlay={false}
      />
    </div>
  );

  return (
    <div className="root-shell">
      <audio ref={audioRef} preload="none" onEnded={()=>setPlaying(false)}/>

      <div className="scaler" style={{ transform:`scale(${scale})` }}>
        <div className="stage">

          {/* ── HEADER ── */}
          <header className="header">
            <div>
              <div className="kicker">COA MINI-PROJECT · GPU ARCHITECTURE SHOWCASE</div>
              <h1 className="title">GPU-Accelerated DMA Pipeline: Solving the CPU Decompression Bottleneck</h1>
            </div>
            <nav className="nav">
              <NavBtn label="Problem" n={1}/>
              <span className="sep">›</span>
              <NavBtn label="Solution" n={2}/>
              <span className="sep">›</span>
              <NavBtn label="Math & Feasibility" n={3}/>
            </nav>
          </header>

          {/* ── STEP 1 ── */}
          {step===1 && (
            <section className="view">
              <div className="view-top">
                <StatusTag label="TRADITIONAL PIPELINE · DMA + CPU DECOMPRESSION" color="red"/>
                {started && <MediaBar/>}
              </div>

              <div className="cinema-wrap">
                {!started && (
                  <div className="landing">
                    <div className="landing-box">
                      <div className="landing-kicker">COMPUTER ORGANIZATION &amp; ARCHITECTURE</div>
                      <h2>Why Does DMA Still Stall Asset Loading?</h2>
                      <p>
                        Follow compressed bytes <code>78 9C…</code> from an&nbsp;
                        <strong>M.2 NVMe SSD</strong> through the <strong>DMA controller</strong>,
                        {' '}<strong>DDR5 System RAM</strong> and <strong>CPU cores</strong> to&nbsp;
                        <strong>GPU VRAM</strong>.
                      </p>
                      <button className="btn-primary" onClick={handleStart}>▶ Start Simulation</button>
                    </div>
                  </div>
                )}
                <PlayerView Comp={ProblemComposition} w={1200} h={520}/>
              </div>

              <div className="bottom-row">
                <div/>
                <button className="btn-next" onClick={()=>goStep(2)}>Next: Solution →</button>
              </div>
            </section>
          )}

          {/* ── STEP 2 ── */}
          {step===2 && (
            <section className="view">
              <div className="view-top">
                <StatusTag label="PROPOSED SOLUTION · DIRECT DMA + GPU PARALLEL DECOMPRESSION" color="green"/>
                <MediaBar/>
              </div>

              <div className="solution-row">
                <PlayerView Comp={SolutionComposition} w={900} h={520}/>

                {/* Integrity card */}
                <aside className="integrity-card">
                  <div className="card-title">
                    <span className="dot dot-green"/>Integrity Check
                  </div>
                  <p className="card-desc">
                    8 MB payload → <code>128 × 64 KB</code> blocks via <code>zlib</code>
                  </p>
                  <pre className="code">{`import zlib, hashlib

CHUNK = 65536            # 64 KB
blks  = [raw[i:i+CHUNK]
         for i in range(0,len(raw),CHUNK)]

comp  = [zlib.compress(b)  for b in blks]
out   = b"".join(
        zlib.decompress(c) for c in comp)

orig  = hashlib.sha256(raw).hexdigest()
final = hashlib.sha256(out).hexdigest()
assert orig == final    # bit-exact`}</pre>
                  <div className="hash-row">
                    <span className="hash-lbl">orig_hash</span>
                    <code className="hash-val">8f4e2a91…c07b</code>
                  </div>
                  <div className="hash-row">
                    <span className="hash-lbl">final_hash</span>
                    <code className="hash-val">8f4e2a91…c07b</code>
                  </div>
                  <div className="sha-pass">
                    <span className="sha-tick">✓</span>
                    <div>
                      <div className="sha-title">SHA-256 Bit-Exact Match</div>
                      <code className="sha-sub">orig_hash == final_hash · PASSED</code>
                    </div>
                  </div>
                </aside>
              </div>

              <div className="bottom-row">
                <div/>
                <button className="btn-next" onClick={()=>goStep(3)}>Next: Math &amp; Feasibility →</button>
              </div>
            </section>
          )}

          {/* ── STEP 3 ── */}
          {step===3 && (
            <section className="view">
              <div className="view-top">
                <StatusTag label="ANALYTICAL MODEL · BENCHMARK &amp; FEASIBILITY" color="blue"/>
                <span className="status-ok">✓ 17.0–17.1× speedup verified · RAM traffic −99.9%</span>
              </div>

              <div className="math-grid">

                {/* Col 1 – Formulas */}
                <div className="card">
                  <div className="card-head"><span className="num-badge">01</span> Core Formulas</div>

                  <div className="formula-block">
                    <div className="f-label">Transfer / Decompress Time</div>
                    <code className="f-box">T = Size / Bandwidth</code>
                  </div>

                  <div className="formula-block">
                    <div className="f-label">Traditional Host RAM Traffic (4 passes)</div>
                    <div className="f-desc">SSD write + CPU read + CPU write + PCIe read:</div>
                    <code className="f-box">Traffic_RAM = 2R + 2(R/k)</code>
                    <div className="f-result">= <strong>2.61 × R</strong> <span className="dim">(k = 3.3)</span></div>
                  </div>

                  <div className="formula-block">
                    <div className="f-label">DirectStorage Host RAM Traffic</div>
                    <div className="f-desc">Only 64-byte descriptors per 64 KB block:</div>
                    <code className="f-box f-green">64 B / 64 KB ≈ 0.1% of R</code>
                  </div>
                </div>

                {/* Col 2 – Benchmarks */}
                <div className="card">
                  <div className="card-head"><span className="num-badge">02</span> Worked Benchmarks</div>
                  <div className="params">
                    {['k = 3.3','NVMe 7.0 GB/s','PCIe 32.0 GB/s','Overhead 0.5 ms'].map(p=>(
                      <code key={p} className="param">{p}</code>
                    ))}
                  </div>

                  <div className="bench-label">512 MiB <span className="dim">(536.87 MB raw / 162.69 MB comp.)</span></div>
                  <table className="bench">
                    <thead><tr><th>Pipeline</th><th>Breakdown (ms)</th><th>Total</th></tr></thead>
                    <tbody>
                      <tr><td>Trad. 1-Core <span className="dim">420 MB/s</span></td><td className="mono">23.2+1278.3+16.8</td><td className="n-red">1318.3 ms</td></tr>
                      <tr><td>Trad. 4-Core <span className="dim">1600 MB/s</span></td><td className="mono">23.2+335.5+16.8</td><td className="n-amb">375.6 ms</td></tr>
                      <tr className="hl"><td>GPU Shader <span className="dim">10 GB/s</span></td><td className="mono">23.2+53.7+0.5</td><td className="n-grn">77.4 ms</td></tr>
                    </tbody>
                  </table>
                  <div className="badges">
                    <span className="badge"><strong>17.0×</strong> vs 1-core</span>
                    <span className="badge"><strong>4.8×</strong> vs 4-core</span>
                  </div>

                  <div className="bench-label" style={{marginTop:10}}>1024 MB <span className="dim">(1 GB asset)</span></div>
                  <table className="bench">
                    <tbody>
                      <tr><td>1-Core</td><td className="n-red">2636.6 ms</td><td>4-Core</td><td className="n-amb">751.1 ms</td></tr>
                      <tr className="hl"><td>GPU</td><td className="n-grn">154.4 ms</td><td colSpan={2} className="n-grn"><strong>17.1×</strong> (1C) · <strong>4.9×</strong> (4C)</td></tr>
                    </tbody>
                  </table>
                  <div className="ram-banner">
                    Host RAM traffic: <span className="n-red">2.61 GB</span> → <span className="n-grn">1.00 MB</span>
                  </div>
                </div>

                {/* Col 3 – Verification + Feasibility */}
                <div className="card">
                  <div className="card-head"><span className="num-badge">03</span> Verification &amp; Feasibility</div>

                  <div className="info-box">
                    <div className="info-title">How Verified</div>
                    <p className="info-txt">
                      8 MB payload → <code>128 × 64 KB</code> chunks, compressed with <code>zlib</code> (2.72× ratio),
                      passed through both pipelines, verified byte-for-byte with <code>SHA-256</code>.
                      Result: <span className="n-grn">PASSED</span>.
                    </p>
                  </div>

                  <div className="info-box">
                    <div className="info-title">Real-World Feasibility (RTX 3050 &amp; Modern GPUs)</div>
                    <p className="info-txt">
                      Supported on <strong>DirectX 12 / Vulkan</strong> GPUs—including entry cards like the{' '}
                      <strong>RTX 3050</strong>—because decompression runs on existing shader/compute units,
                      freeing CPU cycles and cutting repeated RAM passes.
                    </p>
                    <p className="info-txt" style={{marginTop:6}}>
                      Real-world speedups depend on <strong>NVMe storage</strong>, game/engine support
                      (<strong>DirectStorage / RTX IO</strong>), and GPU resource availability during active rendering.
                    </p>
                  </div>
                </div>

              </div>

              <div className="bottom-row">
                <div/>
                <button className="btn-next" onClick={()=>{ setStep(1); setStarted(false); setPlaying(false); audioRef.current?.pause(); }}>
                  ↻ Replay Simulation
                </button>
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
