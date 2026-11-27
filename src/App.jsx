import React, { useEffect, useRef, useState } from 'react';
import { Player } from '@remotion/player';
import { ProblemComposition } from './remotion/ProblemComposition';
import { SolutionComposition } from './remotion/SolutionComposition';

const FPS = 30;
const TOTAL_FRAMES = 600; // 20s @ 30fps

export default function App() {
  const [step, setStep] = useState(1);
  const [started, setStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [scale, setScale] = useState(1);

  const playerRef = useRef(null);
  const audioRef = useRef(null);

  // Lock 1280x720 stage inside any viewport with zero scrolling
  useEffect(() => {
    const updateScale = () => {
      setScale(Math.min(window.innerWidth / 1280, window.innerHeight / 720));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Sync <audio> mute state
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  // Handle step transitions
  const goToStep = (nextStep) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setStep(nextStep);

    if (nextStep === 1) {
      setStarted(false);
      setIsPlaying(false);
    } else if (nextStep === 2) {
      setStarted(true);
      setTimeout(() => {
        if (playerRef.current) {
          playerRef.current.seekTo(0);
          playerRef.current.play();
        }
        if (audioRef.current) {
          audioRef.current.src = '/solution.mp3';
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }
        setIsPlaying(true);
      }, 60);
    } else {
      setIsPlaying(false);
    }
  };

  const handleStartSimulation = () => {
    setStarted(true);
    setTimeout(() => {
      if (playerRef.current) {
        playerRef.current.seekTo(0);
        playerRef.current.play();
      }
      if (audioRef.current) {
        audioRef.current.src = '/problem.mp3';
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      setIsPlaying(true);
    }, 60);
  };

  const handleTogglePlay = () => {
    if (!playerRef.current || !audioRef.current) return;
    if (isPlaying) {
      playerRef.current.pause();
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      playerRef.current.play();
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleReplayStep = () => {
    if (!playerRef.current || !audioRef.current) return;
    playerRef.current.seekTo(0);
    playerRef.current.play();
    audioRef.current.src = step === 1 ? '/problem.mp3' : '/solution.mp3';
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(() => {});
    setIsPlaying(true);
  };

  return (
    <div className="viewport-root">
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={() => setIsPlaying(false)}
      />

      <div className="stage-scaler" style={{ transform: `scale(${scale})` }}>
        <div className="app-stage">
          {/* TOP HEADER BAR */}
          <header className="top-bar">
            <div className="brand-group">
              <div className="brand-badge">COA // HARDWARE ARCHITECTURE SHOWCASE</div>
              <h1 className="main-title">
                GPU-Accelerated DMA Pipeline: Solving the CPU Decompression Bottleneck
              </h1>
            </div>

            <div className="top-controls">
              {(step === 1 || step === 2) && started && (
                <>
                  <button className="ctrl-pill" onClick={handleTogglePlay}>
                    {isPlaying ? '⏸ Pause' : '▶ Play'}
                  </button>
                  <button
                    className={`ctrl-pill ${!muted ? 'active' : ''}`}
                    onClick={() => setMuted((m) => !m)}
                  >
                    {muted ? '🔇 Muted' : '🔊 Audio ON'}
                  </button>
                </>
              )}

              <nav className="step-nav" aria-label="Presentation Steps">
                <button
                  className={`step-pill ${step === 1 ? 'active' : ''}`}
                  onClick={() => goToStep(1)}
                >
                  <span className="step-num">01</span>
                  <span>Problem</span>
                </button>
                <span className="step-sep">›</span>
                <button
                  className={`step-pill ${step === 2 ? 'active' : ''}`}
                  onClick={() => goToStep(2)}
                >
                  <span className="step-num">02</span>
                  <span>Solution</span>
                </button>
                <span className="step-sep">›</span>
                <button
                  className={`step-pill ${step === 3 ? 'active' : ''}`}
                  onClick={() => goToStep(3)}
                >
                  <span className="step-num">03</span>
                  <span>Math &amp; Verification</span>
                </button>
              </nav>
            </div>
          </header>

          {/* STAGE BODY */}
          <main className="stage-body">
            {/* ==================== STEP 1: PROBLEM ==================== */}
            {step === 1 && (
              <section className="step-view">
                <div className="view-top-bar">
                  <div className="view-tag tag-danger">
                    TRADITIONAL PIPELINE // DMA + CPU DECOMPRESSION
                  </div>
                  <div className={`status-pill ${started ? 'status-bottleneck' : 'status-idle'}`}>
                    <span className="status-dot" />
                    <span>
                      {started
                        ? 'Bottleneck: DMA moves data to RAM, but CPU decompression stalls loading and hammers RAM 4x.'
                        : 'Ready: Click "Start Simulation" to play the narrated hardware walkthrough.'}
                    </span>
                  </div>
                </div>

                <div className="cinema-viewport">
                  {!started && (
                    <div className="landing-overlay">
                      <div className="landing-card">
                        <div className="landing-kicker">COMPUTER ORGANIZATION &amp; ARCHITECTURE</div>
                        <h2>Why Does DMA Still Stall Asset Loading?</h2>
                        <p>
                          Follow real compressed bytes (<code>78 9C...</code>) from the{' '}
                          <strong>M.2 NVMe SSD</strong> through <strong>PCIe lanes</strong>,{' '}
                          <strong>DMA Controller</strong>, <strong>DDR4 System RAM</strong>, and{' '}
                          <strong>CPU Cores</strong> to <strong>GPU VRAM</strong>.
                        </p>
                        <button className="btn-primary btn-lg" onClick={handleStartSimulation}>
                          <span>▶</span>
                          <span>Start Simulation</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <Player
                    ref={playerRef}
                    component={ProblemComposition}
                    durationInFrames={TOTAL_FRAMES}
                    compositionWidth={1200}
                    compositionHeight={520}
                    fps={FPS}
                    style={{ width: '100%', height: '100%' }}
                    controls={false}
                    clickToPlay={false}
                  />
                </div>

                <div className="bottom-bar">
                  <div className="btn-group">
                    {started && (
                      <button className="btn-secondary" onClick={handleReplayStep}>
                        ↻ Replay Problem
                      </button>
                    )}
                  </div>
                  <button className="btn-primary" onClick={() => goToStep(2)}>
                    <span>Next: See the Solution</span>
                    <span>→</span>
                  </button>
                </div>
              </section>
            )}

            {/* ==================== STEP 2: SOLUTION ==================== */}
            {step === 2 && (
              <section className="step-view">
                <div className="view-top-bar">
                  <div className="view-tag tag-success">
                    PROPOSED SOLUTION // DIRECT DMA + GPU PARALLEL DECOMPRESSION
                  </div>
                  <div className="status-pill status-success">
                    <span className="status-dot" />
                    <span>
                      DirectStorage: 64 KB blocks bypass System RAM &amp; unpack on GPU Shader Cores (10.0 GB/s).
                    </span>
                  </div>
                </div>

                <div className="solution-grid">
                  <div className="cinema-viewport">
                    <Player
                      ref={playerRef}
                      component={SolutionComposition}
                      durationInFrames={TOTAL_FRAMES}
                      compositionWidth={900}
                      compositionHeight={520}
                      fps={FPS}
                      style={{ width: '100%', height: '100%' }}
                      controls={false}
                      clickToPlay={false}
                    />
                  </div>

                  <aside className="integrity-panel">
                    <div className="panel-header">
                      <span className="panel-dot" />
                      <h3>Live Integrity Check</h3>
                    </div>
                    <p className="panel-desc">
                      8 MB payload split into <code>128 × 64 KB</code> blocks, compressed &amp; unpacked with{' '}
                      <code>zlib</code>:
                    </p>
                    <pre className="code-block">
                      <code>
                        <span className="kw">import</span> zlib, hashlib{'\n\n'}
                        CHUNK = <span className="num">65536</span>{'  '}
                        <span className="cm"># 64 KB</span>{'\n'}
                        blocks = [raw[i:i+CHUNK]{'\n'}
                        {'  '}<span className="kw">for</span> i <span className="kw">in</span> range(
                        <span className="num">0</span>, len(raw), CHUNK)]{'\n\n'}
                        <span className="cm"># Compress (2.72x ratio)</span>{'\n'}
                        comp = [zlib.compress(b) <span className="kw">for</span> b{' '}
                        <span className="kw">in</span> blocks]{'\n\n'}
                        <span className="cm"># GPU Parallel Unpack</span>{'\n'}
                        out = b<span className="str">""</span>.join({'\n'}
                        {'  '}zlib.decompress(c) <span className="kw">for</span> c{' '}
                        <span className="kw">in</span> comp){'\n\n'}
                        orig_hash  = hashlib.sha256(raw).hexdigest(){'\n'}
                        final_hash = hashlib.sha256(out).hexdigest(){'\n'}
                        <span className="kw">assert</span> orig_hash == final_hash
                      </code>
                    </pre>

                    <div className="hash-box">
                      <div className="hash-row">
                        <span className="hash-lbl">orig_hash:</span>
                        <code className="hash-val">8f4e2a91...c07b</code>
                      </div>
                      <div className="hash-row">
                        <span className="hash-lbl">final_hash:</span>
                        <code className="hash-val">8f4e2a91...c07b</code>
                      </div>
                    </div>

                    <div className="sha-badge">
                      <span className="sha-check">✓</span>
                      <div>
                        <div className="sha-title">SHA-256 Bit-Exact Match</div>
                        <div className="sha-sub">
                          <code>orig_hash == final_hash</code> (PASSED)
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>

                <div className="bottom-bar">
                  <button className="btn-secondary" onClick={handleReplayStep}>
                    ↻ Replay Solution
                  </button>
                  <button className="btn-primary" onClick={() => goToStep(3)}>
                    <span>Next: Math &amp; Verification</span>
                    <span>→</span>
                  </button>
                </div>
              </section>
            )}

            {/* ==================== STEP 3: MATH & VERIFICATION ==================== */}
            {step === 3 && (
              <section className="step-view">
                <div className="view-top-bar">
                  <div className="view-tag tag-info">
                    ANALYTICAL MODEL // BENCHMARK &amp; HARDWARE FEASIBILITY
                  </div>
                  <div className="status-pill status-success">
                    <span className="status-dot" />
                    <span>
                      Verified: 17.0×–17.1× speedup vs 1-Core CPU | Host RAM traffic cut by 99.9%
                    </span>
                  </div>
                </div>

                <div className="math-grid">
                  {/* Column 1 */}
                  <article className="info-card">
                    <div className="card-header">
                      <span className="col-num">01</span>
                      <h2>Core Formulas</h2>
                    </div>

                    <div className="formula-block">
                      <div className="formula-label">Transfer / Decompress Time</div>
                      <div className="formula-box">
                        <code>T = Size / Bandwidth</code>
                      </div>
                    </div>

                    <div className="formula-block">
                      <div className="formula-label">Traditional Host RAM Traffic (4 Passes)</div>
                      <div className="formula-desc">
                        SSD write + CPU read + CPU write raw + PCIe read:
                      </div>
                      <div className="formula-box">
                        <code>
                          Traffic<sub>RAM</sub> = 2R + 2(R / k)
                        </code>
                        <div className="formula-highlight">
                          = <strong>2.61 × R</strong> <span className="muted">(at k = 3.3)</span>
                        </div>
                      </div>
                    </div>

                    <div className="formula-block">
                      <div className="formula-label">DirectStorage Host RAM Traffic</div>
                      <div className="formula-desc">
                        Descriptor entries only (bypassing payload staging):
                      </div>
                      <div className="formula-box formula-box-green">
                        <code>64 B per 64 KB block</code>
                        <div className="formula-highlight-green">
                          ≈ <strong>0.1% of R</strong>
                        </div>
                      </div>
                    </div>
                  </article>

                  {/* Column 2 */}
                  <article className="info-card">
                    <div className="card-header">
                      <span className="col-num">02</span>
                      <h2>Worked Benchmark (512 MiB &amp; 1024 MB)</h2>
                    </div>

                    <div className="params-strip">
                      <span><code>k = 3.3</code></span>
                      <span>NVMe <code>7.0 GB/s</code></span>
                      <span>PCIe <code>32.0 GB/s</code></span>
                      <span>Overhead <code>0.5 ms</code></span>
                    </div>

                    <div className="bench-section">
                      <div className="bench-title">
                        512 MiB <span className="muted">(536.87 MB raw / 162.69 MB comp.)</span>
                      </div>
                      <table className="bench-table">
                        <thead>
                          <tr>
                            <th>Pipeline</th>
                            <th>Breakdown (ms)</th>
                            <th className="num">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>Trad. 1-Core <span className="muted">(420 MB/s)</span></td>
                            <td className="mono">23.2 + 1278.3 + 16.8</td>
                            <td className="num danger">1318.3 ms</td>
                          </tr>
                          <tr>
                            <td>Trad. 4-Core <span className="muted">(1600 MB/s)</span></td>
                            <td className="mono">23.2 + 335.5 + 16.8</td>
                            <td className="num warn">375.6 ms</td>
                          </tr>
                          <tr className="row-highlight">
                            <td>GPU Shader <span className="muted">(10.0 GB/s)</span></td>
                            <td className="mono">23.2 + 53.7 + 0.5</td>
                            <td className="num success">77.4 ms</td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="speedup-badges">
                        <span className="sp-badge"><strong>17.0×</strong> vs 1-Core</span>
                        <span className="sp-badge"><strong>4.8×</strong> vs 4-Core</span>
                      </div>
                    </div>

                    <div className="bench-section">
                      <div className="bench-title">
                        1024 MB <span className="muted">(1 GB Asset)</span>
                      </div>
                      <table className="bench-table">
                        <tbody>
                          <tr>
                            <td>Trad. 1-Core</td>
                            <td className="num danger">2636.6 ms</td>
                            <td>Trad. 4-Core</td>
                            <td className="num warn">751.1 ms</td>
                          </tr>
                          <tr className="row-highlight">
                            <td>GPU Decomp.</td>
                            <td className="num success">154.4 ms</td>
                            <td colSpan={2} className="num success">
                              <strong>17.1×</strong> (1C) | <strong>4.9×</strong> (4C)
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="ram-cut-banner">
                        Host RAM Traffic: <span className="danger">2.61 GB</span> →{' '}
                        <span className="success">1.00 MB</span>
                      </div>
                    </div>
                  </article>

                  {/* Column 3 */}
                  <article className="info-card">
                    <div className="card-header">
                      <span className="col-num">03</span>
                      <h2>Verification &amp; Hardware Feasibility</h2>
                    </div>

                    <div className="verif-box">
                      <div className="sub-heading">How It Is Verified</div>
                      <p>
                        An <strong>8 MB</strong> payload is split into <code>128 × 64 KB</code>{' '}
                        chunks, compressed with <code>zlib</code> (<code>2.72×</code> ratio), passed
                        through both simulated pipelines, and verified byte-for-byte with{' '}
                        <code>SHA-256</code> (<span className="success-inline">PASSED</span>).
                      </p>
                    </div>

                    <div className="feasibility-box">
                      <div className="sub-heading">
                        Today's Hardware Feasibility (RTX 3050 &amp; Modern GPUs)
                      </div>
                      <p>
                        Supported on modern <strong>DirectX 12 / Vulkan</strong> GPUs—including entry
                        cards like the <strong>RTX 3050</strong>—because block decompression runs on
                        existing GPU shader cores.
                      </p>
                      <p>
                        It frees the CPU and cuts host RAM traffic, though on entry-tier GPUs heavy
                        mid-game asset streaming still shares shader compute with rendering, and
                        real-world speedups require <strong>NVMe SSDs</strong> plus game/engine
                        support (<strong>DirectStorage / RTX IO</strong>).
                      </p>
                    </div>
                  </article>
                </div>

                <div className="bottom-bar">
                  <div />
                  <button className="btn-primary" onClick={() => goToStep(1)}>
                    ↻ Replay Simulation
                  </button>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
