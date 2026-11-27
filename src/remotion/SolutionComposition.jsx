import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

const EASE = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function lerpCamera(frame, keyframes) {
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (frame >= a.f && frame <= b.f) {
      const t = EASE((frame - a.f) / Math.max(1, b.f - a.f));
      return a.vb.map((v, idx) => v + (b.vb[idx] - v) * t);
    }
  }
  return keyframes[keyframes.length - 1].vb;
}

export const SolutionComposition = () => {
  const frame = useCurrentFrame();

  // POV Camera keyframes synced to solution.mp3 (~19s @ 30fps = 570 frames)
  const vb = lerpCamera(frame, [
    { f: 0, vb: [0, 0, 900, 520] },
    { f: 25, vb: [0, 140, 450, 300] },     // Beat 1: 64 KB GDeflate Split on NVMe
    { f: 145, vb: [0, 140, 450, 300] },
    { f: 180, vb: [120, 10, 590, 410] },   // Beat 2: Direct DMA (QD 128) Bypass
    { f: 345, vb: [120, 10, 590, 410] },
    { f: 380, vb: [445, 110, 455, 325] },  // Beat 3: GPU Parallel Shader Cores
    { f: 515, vb: [445, 110, 455, 325] },
    { f: 550, vb: [0, 0, 900, 520] },      // Wide establishing shot
    { f: 600, vb: [0, 0, 900, 520] },
  ]);

  const beat = frame < 165 ? 1 : frame < 365 ? 2 : frame < 535 ? 3 : 4;
  const activeShaders =
    frame < 210 ? 0 : Math.min(8, Math.floor((frame - 210) / 22) + 1);

  const renderPackets = (startFrame, count, gap, dur, pts, label, fill, stroke, w = 36, h = 20) => {
    return Array.from({ length: count }).map((_, i) => {
      const f0 = startFrame + i * gap;
      if (frame < f0 || frame > f0 + dur) return null;
      const t = (frame - f0) / dur;
      const segs = pts.length - 1;
      const scaled = t * segs;
      const idx = Math.min(segs - 1, Math.floor(scaled));
      const lt = scaled - idx;
      const x = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * lt;
      const y = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * lt;
      return (
        <g key={`${label}-${i}`} transform={`translate(${x}, ${y})`}>
          <rect x={-w / 2 - 2} y={-h / 2 - 2} width={w + 4} height={h + 4} rx={5} fill={stroke} opacity={0.22} />
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill={fill} stroke={stroke} strokeWidth={1.6} />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fill="#f8fafc"
            fontSize={9}
            fontWeight={700}
            fontFamily="JetBrains Mono, Consolas, monospace"
          >
            {label}
          </text>
        </g>
      );
    });
  };

  const callout =
    beat === 1
      ? { x: 225, y: 415, text: 'POV 1: Asset split into independent 64 KB GDeflate blocks on M.2 NVMe SSD.' }
      : beat === 2
      ? { x: 415, y: 395, text: 'POV 2: Direct DMA (QD 128) routes 64 KB blocks to GPU — RAM sees only 64 B descriptors!' }
      : beat === 3
      ? { x: 675, y: 415, text: 'POV 3: GPU Shader Cores (10.0 GB/s) unpack all 64 KB chunks simultaneously!' }
      : { x: 450, y: 455, text: 'Result: 77.4 ms Load (17.0× Faster) | CPU ~5% | SHA-256 Bit-Exact Match!' };

  return (
    <AbsoluteFill style={{ backgroundColor: '#070e18', fontFamily: 'Inter, Segoe UI, sans-serif' }}>
      <svg width="100%" height="100%" viewBox={vb.map((n) => n.toFixed(1)).join(' ')} preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="pcb-grid-s" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(16,185,129,0.06)" strokeWidth="1" />
          </pattern>
          <linearGradient id="pcb-dark-s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#162238" />
            <stop offset="100%" stopColor="#0b1322" />
          </linearGradient>
          <linearGradient id="pcb-green-s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f2428" />
            <stop offset="100%" stopColor="#09131b" />
          </linearGradient>
          <linearGradient id="silicon-s" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="gold-s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="steel-s" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        <rect x="-250" y="-120" width="1500" height="760" fill="#070e18" />
        <rect x="-250" y="-120" width="1500" height="760" fill="url(#pcb-grid-s)" />

        {/* Direct Highway Traces */}
        <g fill="none" strokeWidth="2.6" strokeLinecap="round">
          <path d="M 205 274 L 265 274" stroke="#0ea5e9" />
          <path d="M 205 288 L 265 288" stroke="#0ea5e9" />
          <path d="M 425 274 L 485 274" stroke="#0ea5e9" />
          <path d="M 425 288 L 485 288" stroke="#0ea5e9" />
          <path d="M 605 274 L 660 274" stroke="#10b981" />
          <path d="M 605 288 L 660 288" stroke="#10b981" />
        </g>
        <text x="235" y="264" fill="#38bdf8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">PCIe x4</text>
        <text x="455" y="264" fill="#38bdf8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">P2P DMA</text>
        <text x="632" y="264" fill="#34d399" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">x16 Slot</text>

        {/* Tiny 64B Descriptor Line */}
        <path d="M 345 215 L 345 130" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.7" />

        {/* CPU Cores (Calm ~5%) */}
        <g transform="translate(25, 22)">
          <rect width="215" height="108" rx="8" fill="url(#silicon-s)" stroke="#10b981" strokeOpacity="0.55" strokeWidth="1.6" />
          <text x="12" y="22" fill="#f8fafc" fontSize="13" fontWeight="700">CPU Cores</text>
          <text x="203" y="22" fill="#34d399" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">LOAD: ~5%</text>
          <text x="12" y="40" fill="#94a3b8" fontSize="10.5" fontFamily="monospace">Issues Queue Depth 128</text>
          {['QD128', 'IDLE', 'IDLE', 'IDLE'].map((t, i) => (
            <g key={i} transform={`translate(${12 + i * 49}, 50)`}>
              <rect width="42" height="24" rx="3" fill="rgba(16,185,129,0.16)" stroke="#10b981" strokeWidth="1.2" />
              <text x="21" y="16" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">{t}</text>
            </g>
          ))}
          <rect x="12" y="84" width="191" height="10" rx="4" fill="#070b14" stroke="#334155" />
          <rect x="12" y="84" width="12" height="10" rx="4" fill="#10b981" />
        </g>

        {/* System RAM (Bypassed — Only 64B Descriptors) */}
        <g transform="translate(265, 22)">
          <rect width="235" height="108" rx="8" fill="url(#pcb-dark-s)" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.5" />
          <text x="12" y="22" fill="#f8fafc" fontSize="13" fontWeight="700">System RAM (DRAM)</text>
          <text x="223" y="22" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">0.1% TRAFFIC</text>
          <text x="12" y="42" fill="#94a3b8" fontSize="10.5" fontFamily="monospace">Payload Staging Bypassed!</text>
          <rect x="12" y="54" width="211" height="36" rx="4" fill="#091322" stroke="#38bdf8" strokeOpacity="0.4" />
          <text x="117" y="69" fill="#e2e8f0" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">64 B Descriptor / 64 KB Block</text>
          <text x="117" y="83" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">{'{ptr: 0x8F00, len: 65536}'}</text>
        </g>

        {/* NVMe SSD (GDeflate 64 KB) */}
        <g transform="translate(25, 195)">
          <rect x="174" y="62" width="10" height="50" rx="2" fill="url(#gold-s)" />
          <rect width="176" height="175" rx="8" fill="url(#pcb-dark-s)" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1.6" />
          <text x="12" y="22" fill="#f8fafc" fontSize="13" fontWeight="700">NVMe SSD</text>
          <text x="164" y="22" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">7.0 GB/s</text>
          <text x="12" y="42" fill="#cbd5e1" fontSize="11" fontWeight="600">GDeflate 64 KB Blocks</text>
          <g transform="translate(10, 54)">
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={i} transform={`translate(${(i % 4) * 40}, ${Math.floor(i / 4) * 34})`}>
                <rect width="36" height="28" rx="3" fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth="1.2" />
                <text x="18" y="18" fill="#e2e8f0" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">64K</text>
              </g>
            ))}
          </g>
          <text x="88" y="142" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">78 9C ED BD... (M.2)</text>
          <text x="88" y="158" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">Independent Chunks</text>
        </g>

        {/* Direct DMA (QD 128) */}
        <g transform="translate(265, 215)">
          <rect width="160" height="135" rx="8" fill="url(#silicon-s)" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="80" y="24" fill="#f8fafc" fontSize="13" fontWeight="700" textAnchor="middle">Direct DMA</text>
          <text x="80" y="44" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="middle">Queue Depth 128</text>
          <rect x="12" y="54" width="136" height="50" rx="4" fill="#07101d" stroke="#38bdf8" strokeOpacity="0.35" />
          <text x="80" y="74" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">P2P: NVMe → BAR0</text>
          <text x="80" y="92" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">Zero Host RAM Copy</text>
          <text x="80" y="122" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">128 In-Flight Blocks</text>
        </g>

        {/* PCIe 4.0 x16 */}
        <g transform="translate(485, 215)">
          <rect width="120" height="135" rx="8" fill="#0c1526" stroke="#10b981" strokeOpacity="0.55" strokeWidth="1.6" />
          <text x="60" y="24" fill="#f8fafc" fontSize="13" fontWeight="700" textAnchor="middle">PCIe 4.0</text>
          <text x="60" y="44" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="middle">32.0 GB/s</text>
          <rect x="12" y="56" width="96" height="20" rx="3" fill="url(#steel-s)" stroke="#10b981" strokeOpacity="0.7" />
          <rect x="18" y="62" width="84" height="8" rx="1" fill="#070b14" stroke="#34d399" strokeOpacity="0.7" />
          <text x="60" y="98" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">x16 Direct Stream</text>
          <text x="60" y="114" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">Full Bandwidth</text>
        </g>

        {/* GPU VRAM + Parallel Shader Cores */}
        <g transform="translate(660, 152)">
          <rect width="222" height="240" rx="10" fill="url(#pcb-green-s)" stroke="#10b981" strokeWidth="2" />
          <rect x="16" y="234" width="140" height="7" rx="2" fill="url(#gold-s)" />
          <text x="12" y="24" fill="#f8fafc" fontSize="13" fontWeight="700">GPU VRAM + Shaders</text>
          <text x="210" y="24" fill="#34d399" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">10.0 GB/s</text>
          <text x="12" y="44" fill="#cbd5e1" fontSize="11" fontWeight="600">Parallel Shader Cores (SM0–SM7)</text>
          <text x="12" y="60" fill="#94a3b8" fontSize="10.5" fontFamily="monospace">Simultaneous 64 KB Decompression</text>

          <g transform="translate(12, 74)">
            {Array.from({ length: 8 }).map((_, i) => {
              const active = i < activeShaders;
              return (
                <g key={i} transform={`translate(${(i % 4) * 50}, ${Math.floor(i / 4) * 54})`}>
                  <rect
                    width="46"
                    height="48"
                    rx="4"
                    fill={active ? 'rgba(16,185,129,0.38)' : '#081318'}
                    stroke={active ? '#10b981' : '#1e3a3a'}
                    strokeWidth={active ? 1.8 : 1.2}
                  />
                  <text x="23" y="22" fill="#e2e8f0" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">SM{i}</text>
                  <text x="23" y="36" fill={active ? '#a7f3d0' : '#64748b'} fontSize="8" fontFamily="monospace" textAnchor="middle">
                    {active ? '64K✓' : 'IDLE'}
                  </text>
                </g>
              );
            })}
          </g>

          <text x="111" y="216" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">
            {activeShaders >= 8 ? 'SM0–SM7: All 64 KB blocks unpacked!' : 'Ready for parallel unpack'}
          </text>
        </g>

        {/* Animated 64 KB Stream & 64 B Descriptor Sparks */}
        {renderPackets(165, 8, 20, 42, [[185, 281], [345, 281], [545, 281], [675, 281]], '64K', 'rgba(16,185,129,0.34)', '#10b981')}
        {renderPackets(185, 4, 40, 22, [[345, 215], [345, 130]], '64B', 'rgba(56,189,248,0.3)', '#38bdf8', 30, 16)}

        {/* Callout */}
        <g transform={`translate(${callout.x}, ${callout.y})`}>
          <rect x="-300" y="-21" width="600" height="42" rx="21" fill="rgba(10,16,29,0.94)" stroke="#10b981" strokeWidth="1.5" />
          <text x="0" y="5" fill="#a7f3d0" fontSize="12" fontWeight="600" textAnchor="middle">{callout.text}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
