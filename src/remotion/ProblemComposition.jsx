import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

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

export const ProblemComposition = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // POV Camera keyframes synced to problem.mp3 (~19s @ 30fps = 570 frames)
  const vb = lerpCamera(frame, [
    { f: 0, vb: [0, 0, 1200, 520] },
    { f: 25, vb: [10, 135, 760, 340] },     // Beat 1: NVMe -> DMA -> RAM
    { f: 160, vb: [10, 135, 760, 340] },
    { f: 195, vb: [385, 0, 500, 420] },     // Beat 2-3: RAM <-> CPU
    { f: 380, vb: [385, 0, 500, 420] },
    { f: 415, vb: [500, 135, 700, 340] },   // Beat 4: RAM -> PCIe -> GPU VRAM
    { f: 520, vb: [500, 135, 700, 340] },
    { f: 555, vb: [0, 0, 1200, 520] },      // Wide establishing shot
    { f: 600, vb: [0, 0, 1200, 520] },
  ]);

  const beat =
    frame < 175 ? 1 : frame < 285 ? 2 : frame < 395 ? 3 : frame < 540 ? 4 : 5;

  // CPU stress calculation
  const cpuStressed = frame >= 180 && frame <= 545;
  const cpuLoad = cpuStressed
    ? Math.round(94 + 5 * Math.abs(Math.sin(frame * 0.25)))
    : frame > 545
    ? 18
    : 6;

  // RAM pass state (1..4)
  const ramPass =
    frame < 40 ? 0 : frame < 180 ? 1 : frame < 285 ? 2 : frame < 395 ? 3 : 4;

  // Packets helper
  const renderPackets = (startFrame, count, gap, dur, pts, label, fill, stroke) => {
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
          <rect x={-25} y={-14} width={50} height={28} rx={6} fill={stroke} opacity={0.22} />
          <rect x={-22} y={-11} width={44} height={22} rx={4} fill={fill} stroke={stroke} strokeWidth={1.6} />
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

  const vramFilledCount =
    frame < 430 ? 0 : Math.min(4, Math.floor((frame - 430) / 26) + 1);

  const pulseAlpha = cpuStressed ? 0.55 + 0.4 * Math.sin(frame * 0.35) : 0;

  const callout =
    beat === 1
      ? { x: 390, y: 445, text: 'POV 1: DMA moves compressed bytes (78 9C...) from M.2 SSD into RAM (Pass 1/4).' }
      : beat === 2 || beat === 3
      ? { x: 635, y: 408, text: 'POV 2–3: CPU pulls ZIP (Pass 2), stalls at ~98% running INFLATE, writes RAW (Pass 3)!' }
      : beat === 4
      ? { x: 850, y: 445, text: 'POV 4: Unpacked RAW texels exit RAM (Pass 4/4) across PCIe x16 into GPU VRAM.' }
      : { x: 600, y: 455, text: 'Bottleneck: 4× Host RAM Passes (2.61×R) & 1318.3 ms 1-Core Load Time!' };

  const enterScale = spring({ frame, fps, config: { damping: 18 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#070d19', fontFamily: 'Inter, Segoe UI, sans-serif' }}>
      <svg
        width="100%"
        height="100%"
        viewBox={vb.map((n) => n.toFixed(1)).join(' ')}
        preserveAspectRatio="xMidYMid meet"
        style={{ transform: `scale(${0.98 + 0.02 * enterScale})` }}
      >
        <defs>
          <pattern id="pcb-grid-p" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(56,189,248,0.05)" strokeWidth="1" />
          </pattern>
          <linearGradient id="pcb-dark-p" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#162238" />
            <stop offset="100%" stopColor="#0b1322" />
          </linearGradient>
          <linearGradient id="silicon-p" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="gold-p" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="steel-p" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="50%" stopColor="#475569" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        <rect x="-250" y="-120" width="1700" height="760" fill="#070d19" />
        <rect x="-250" y="-120" width="1700" height="760" fill="url(#pcb-grid-p)" />

        {/* PCB Traces */}
        <g stroke={beat === 1 ? '#f59e0b' : '#334155'} strokeWidth={2.6} fill="none">
          <path d="M 236 270 L 305 270" />
          <path d="M 236 285 L 305 285" />
          <path d="M 236 300 L 305 300" />
          <path d="M 455 275 L 518 275" />
          <path d="M 455 290 L 518 290" />
        </g>
        <text x="270" y="258" fill="#94a3b8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">PCIe x4</text>
        <text x="486" y="264" fill="#94a3b8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="middle">DMA Bus</text>

        <g stroke={beat === 2 || beat === 3 ? '#ef4444' : '#334155'} strokeWidth={2.6} fill="none">
          <path d="M 592 200 L 592 150" />
          <path d="M 602 200 L 602 150" />
          <path d="M 658 150 L 658 200" />
          <path d="M 668 150 L 668 200" />
        </g>
        <text x="572" y="178" fill="#94a3b8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="end">CH-A Read</text>
        <text x="684" y="178" fill="#94a3b8" fontSize="9.5" fontWeight="700" fontFamily="monospace" textAnchor="start">CH-B Write</text>

        <g stroke={beat === 4 ? '#f59e0b' : '#334155'} strokeWidth={2.6} fill="none">
          <path d="M 744 275 L 800 275" />
          <path d="M 744 290 L 800 290" />
          <path d="M 936 275 L 986 275" />
          <path d="M 936 290 L 986 290" />
        </g>

        {/* 1. M.2 NVMe SSD */}
        <g transform="translate(26, 200)">
          <rect x="200" y="54" width="14" height="62" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
          <rect x="196" y="60" width="8" height="50" rx="1" fill="url(#gold-p)" />
          <rect width="198" height="170" rx="8" fill="url(#pcb-dark-p)" stroke="#334155" strokeWidth="1.8" />
          <circle cx="13" cy="85" r="6" fill="#070b14" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="26" y="42" width="44" height="58" rx="3" fill="url(#silicon-p)" stroke="#475569" strokeWidth="1.2" />
          <text x="48" y="68" fill="#94a3b8" fontSize="10" fontWeight="700" fontFamily="monospace" textAnchor="middle">NVMe</text>
          <text x="48" y="81" fill="#fbbf24" fontSize="9" fontWeight="700" fontFamily="monospace" textAnchor="middle">CTRL</text>
          <rect x="78" y="42" width="54" height="58" rx="3" fill="#09101d" stroke="#475569" strokeWidth="1.2" />
          <text x="105" y="60" fill="#94a3b8" fontSize="10" fontWeight="700" fontFamily="monospace" textAnchor="middle">NAND 0</text>
          <text x="105" y="76" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">78 9C ED</text>
          <rect x="138" y="42" width="52" height="58" rx="3" fill="#09101d" stroke="#475569" strokeWidth="1.2" />
          <text x="164" y="60" fill="#94a3b8" fontSize="10" fontWeight="700" fontFamily="monospace" textAnchor="middle">NAND 1</text>
          <text x="164" y="76" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">1C 49 96</text>
          <text x="12" y="24" fill="#f8fafc" fontSize="13" fontWeight="700">NVMe SSD</text>
          <text x="186" y="24" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">7.0 GB/s</text>
          <rect x="12" y="112" width="174" height="44" rx="4" fill="#070b14" stroke="#1e293b" />
          <text x="99" y="130" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">M.2 Key-M Connector</text>
          <text x="99" y="146" fill="#7dd3fc" fontSize="9" fontFamily="monospace" textAnchor="middle">162.7 MB Compressed (k=3.3)</text>
        </g>

        {/* 2. DMA Controller */}
        <g transform="translate(305, 220)">
          <rect width="150" height="126" rx="8" fill="url(#silicon-p)" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1.6" />
          <text x="75" y="22" fill="#f8fafc" fontSize="13" fontWeight="700" textAnchor="middle">DMA Controller</text>
          <rect x="10" y="34" width="130" height="58" rx="4" fill="#070c16" stroke="#334155" />
          <text x="75" y="50" fill="#cbd5e1" fontSize="11" fontWeight="600" textAnchor="middle">Descriptor Ring</text>
          <text x="75" y="66" fill="#7dd3fc" fontSize="9" fontFamily="monospace" textAnchor="middle">src: NVMe LBA 0x40</text>
          <text x="75" y="80" fill="#7dd3fc" fontSize="9" fontFamily="monospace" textAnchor="middle">dst: RAM 0x1000</text>
          <text x="75" y="112" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">Skips CPU Copy Loop</text>
        </g>

        {/* 3. CPU Cores Die */}
        <g transform="translate(495, 14)">
          <rect x="-6" y="-6" width="272" height="142" rx="12" fill="none" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 3" />
          <rect width="260" height="130" rx="10" fill="url(#silicon-p)" stroke={cpuStressed ? '#ef4444' : '#64748b'} strokeWidth={cpuStressed ? 2.4 : 2} />
          <rect x="-4" y="-4" width="268" height="138" rx="12" fill="none" stroke="#ef4444" strokeWidth="2.5" opacity={pulseAlpha} />
          <text x="14" y="22" fill="#f8fafc" fontSize="13" fontWeight="700">CPU Cores (LGA Die)</text>
          <text x="246" y="22" fill={cpuStressed ? '#f87171' : '#94a3b8'} fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">
            LOAD: {cpuLoad}%
          </text>
          <text x="14" y="38" fill="#94a3b8" fontSize="10.5" fontFamily="monospace">420 MB/s (1-Core) | 1600 MB/s (4-Core)</text>

          {['INFLATE', 'HUFF_DEC', 'LZ77_CPY', 'CRC32'].map((op, i) => (
            <g key={op} transform={`translate(${14 + i * 60}, 48)`}>
              <rect
                width="54"
                height="42"
                rx="4"
                fill={cpuStressed ? 'rgba(239,68,68,0.42)' : '#0f172a'}
                stroke={cpuStressed ? '#ef4444' : '#475569'}
                strokeWidth={cpuStressed ? 1.6 : 1.2}
              />
              <text x="27" y="17" fill="#e2e8f0" fontSize="10" fontWeight="700" fontFamily="monospace" textAnchor="middle">CORE {i}</text>
              <text x="27" y="33" fill="#7dd3fc" fontSize="8.5" fontWeight="600" fontFamily="monospace" textAnchor="middle">
                {cpuStressed ? op : 'IDLE'}
              </text>
            </g>
          ))}

          <rect x="14" y="100" width="232" height="14" rx="4" fill="#070b14" stroke="#334155" />
          <rect x="14" y="100" width={Math.round(232 * (cpuLoad / 100))} height="14" rx="4" fill={cpuStressed ? '#ef4444' : '#38bdf8'} />
        </g>

        {/* 4. System RAM (DRAM) */}
        <g transform="translate(518, 200)">
          <rect width="226" height="202" rx="8" fill="url(#pcb-dark-p)" stroke="#475569" strokeWidth="1.8" />
          <rect x="14" y="196" width="198" height="7" rx="2" fill="url(#gold-p)" />
          <text x="12" y="22" fill="#f8fafc" fontSize="13" fontWeight="700">System RAM (DRAM)</text>
          <text x="214" y="22" fill="#fbbf24" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">
            {ramPass} / 4 PASSES
          </text>

          <g transform="translate(12, 32)">
            {Array.from({ length: 8 }).map((_, i) => (
              <rect
                key={i}
                x={i * 26}
                width="22"
                height="16"
                rx="2"
                fill={
                  ramPass === 2 || ramPass === 3
                    ? 'rgba(239,68,68,0.45)'
                    : ramPass > 0
                    ? 'rgba(245,158,11,0.42)'
                    : '#09101d'
                }
                stroke={ramPass === 2 || ramPass === 3 ? '#ef4444' : ramPass > 0 ? '#f59e0b' : '#334155'}
              />
            ))}
          </g>

          <rect x="12" y="54" width="202" height="22" rx="4" fill="#070b14" stroke="#334155" />
          <text x="113" y="69" fill="#7dd3fc" fontSize="9" fontWeight="600" fontFamily="monospace" textAnchor="middle">
            {ramPass === 0
              ? '0x1000: [ EMPTY BUFFER ]'
              : ramPass < 3
              ? '0x1000: 78 9C ED BD 07 60 [ZIP]'
              : '0x8000: FF A2 1C 00 8B [RAW]'}
          </text>

          {[
            '1. SSD DMA Write (78 9C...)',
            '2. CPU Read (Compressed)',
            '3. CPU Write (Raw RGBA8)',
            '4. PCIe DMA Read (Raw)',
          ].map((label, idx) => {
            const pNum = idx + 1;
            const active = ramPass === pNum;
            const done = ramPass > pNum;
            return (
              <g key={label} transform={`translate(12, ${82 + idx * 27})`}>
                <rect
                  width="202"
                  height="23"
                  rx="4"
                  fill={active ? 'rgba(239,68,68,0.26)' : done ? 'rgba(245,158,11,0.16)' : '#0a111f'}
                  stroke={active ? '#ef4444' : done ? '#f59e0b' : '#334155'}
                  strokeWidth={active ? 1.5 : 1}
                />
                <text x="8" y="15" fill="#cbd5e1" fontSize="10.5" fontFamily="monospace">{label}</text>
              </g>
            );
          })}
        </g>

        {/* 5. PCIe 4.0 x16 Slot */}
        <g transform="translate(800, 220)">
          <rect width="136" height="126" rx="8" fill="#0c1526" stroke="#475569" strokeWidth="1.6" />
          <text x="68" y="24" fill="#f8fafc" fontSize="13" fontWeight="700" textAnchor="middle">PCIe 4.0 Bus</text>
          <text x="68" y="44" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="middle">32.0 GB/s</text>
          <rect x="12" y="56" width="112" height="20" rx="3" fill="url(#steel-p)" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="18" y="62" width="100" height="8" rx="1" fill="#070b14" stroke="#fbbf24" strokeOpacity="0.7" />
          <text x="68" y="96" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">x16 Steel Slot</text>
          <text x="68" y="112" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">Waits on CPU</text>
        </g>

        {/* 6. GPU VRAM */}
        <g transform="translate(986, 196)">
          <rect width="190" height="174" rx="10" fill="url(#pcb-dark-p)" stroke="#475569" strokeWidth="1.8" />
          <rect x="16" y="168" width="120" height="7" rx="2" fill="url(#gold-p)" />
          <text x="12" y="24" fill="#f8fafc" fontSize="13" fontWeight="700">GPU VRAM</text>
          <text x="178" y="24" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace" textAnchor="end">GDDR6</text>
          <g transform="translate(14, 40)">
            {[0, 1, 2, 3].map((i) => {
              const filled = i < vramFilledCount;
              return (
                <rect
                  key={i}
                  x={(i % 2) * 86}
                  y={Math.floor(i / 2) * 46}
                  width="74"
                  height="38"
                  rx="4"
                  fill={filled ? 'rgba(245,158,11,0.25)' : '#080e1a'}
                  stroke={filled ? '#f59e0b' : '#334155'}
                  strokeWidth={filled ? 1.6 : 1.2}
                  strokeDasharray={filled ? undefined : '3 2'}
                />
              );
            })}
          </g>
          <text x="95" y="148" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" textAnchor="middle">
            {vramFilledCount >= 4 ? 'Loaded (4× RAM Passes)' : 'Waiting for raw texels...'}
          </text>
        </g>

        {/* Animated Packets */}
        {renderPackets(20, 4, 28, 45, [[180, 285], [380, 285], [560, 285]], '78 9C', 'rgba(245,158,11,0.35)', '#f59e0b')}
        {renderPackets(190, 4, 30, 32, [[597, 200], [597, 148]], '78 9C', 'rgba(245,158,11,0.35)', '#f59e0b')}
        {renderPackets(285, 4, 28, 34, [[663, 148], [663, 200]], 'FF A2', 'rgba(239,68,68,0.4)', '#ef4444')}
        {renderPackets(405, 4, 26, 40, [[730, 285], [868, 285], [1015, 285]], 'FF A2', 'rgba(245,158,11,0.35)', '#f59e0b')}

        {/* Floating Callout */}
        <g transform={`translate(${callout.x}, ${callout.y})`}>
          <rect x="-320" y="-21" width="640" height="42" rx="21" fill="rgba(10,16,29,0.94)" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="0" y="5" fill="#fde68a" fontSize="12.5" fontWeight="600" textAnchor="middle">{callout.text}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};
