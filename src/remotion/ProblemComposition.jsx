import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

// ----- helpers -----
const ease = (t) => (t < 0.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2);

function lerp(a, b, t) { return a + (b-a)*t; }

function camVB(frame, kfs) {
  for (let i = 0; i < kfs.length-1; i++) {
    const a = kfs[i], b = kfs[i+1];
    if (frame >= a.f && frame <= b.f) {
      const t = ease((frame-a.f)/Math.max(1,b.f-a.f));
      return a.vb.map((v,idx) => lerp(v, b.vb[idx], t));
    }
  }
  return kfs[kfs.length-1].vb;
}

// flat packet moving along waypoints
function Packet({ frame, startF, dur, pts, label, color }) {
  if (frame < startF || frame > startF+dur) return null;
  const t = (frame-startF)/dur;
  const segs = pts.length-1;
  const s = t*segs, idx = Math.min(segs-1,Math.floor(s)), lt = s-idx;
  const x = lerp(pts[idx][0], pts[idx+1][0], lt);
  const y = lerp(pts[idx][1], pts[idx+1][1], lt);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-24} y={-11} width={48} height={22} rx={3} fill={color} />
      <text x={0} y={4} textAnchor="middle" fill="#fff"
        fontSize={9} fontWeight={700} fontFamily="monospace">{label}</text>
    </g>
  );
}

// ----- flat hardware blocks -----
// Label chip—plain rect + text, no glow
function Block({ x, y, w, h, title, badge, children, accent }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={w} height={h} rx={6}
        fill="#1a2233" stroke={accent||'#2d3f5a'} strokeWidth={1.5} />
      <rect width={w} height={28} rx={6} fill={accent ? accent+'22' : '#20304a'} />
      <rect y={20} width={w} height={8} fill={accent ? accent+'22' : '#20304a'} />
      <text x={12} y={18} fill="#e2e8f0" fontSize={12} fontWeight={700}>{title}</text>
      {badge && <text x={w-10} y={18} fill="#7ea8d8" fontSize={10}
        fontWeight={600} textAnchor="end" fontFamily="monospace">{badge}</text>}
      {children}
    </g>
  );
}

function HexLine({ x, y, text }) {
  return <text x={x} y={y} fill="#4e9eff" fontSize={9} fontFamily="monospace">{text}</text>;
}

function SubText({ x, y, text, dim }) {
  return <text x={x} y={y} fill={dim?'#4a5e7a':'#8fa8cc'} fontSize={10} fontFamily="monospace">{text}</text>;
}

// flat bus trace—just a plain dark line
function Trace({ pts, active }) {
  const d = pts.map((p,i) => `${i===0?'M':'L'}${p[0]},${p[1]}`).join(' ');
  return <path d={d} fill="none"
    stroke={active ? '#4e9eff' : '#2d3f5a'}
    strokeWidth={active ? 3 : 2}
    strokeLinecap="round" />;
}

function ArrowHead({ x, y, dir='right', color }) {
  const pts = dir==='right'
    ? [[x,y-5],[x+10,y],[x,y+5]]
    : [[x-5,y],[x,y-10],[x+5,y]];
  return <polygon points={pts.map(p=>p.join(',')).join(' ')} fill={color||'#2d3f5a'} />;
}

// RAM pass row
function PassRow({ y, label, state }) {
  const bg   = state==='active' ? '#1e3a5a' : state==='done' ? '#1a2d1a' : '#141e2e';
  const bdr  = state==='active' ? '#4e9eff' : state==='done' ? '#3a7a3a' : '#2d3f5a';
  const fill = state==='active' ? '#4e9eff' : state==='done' ? '#3d9e3d' : '#2d3f5a';
  return (
    <g transform={`translate(0,${y})`}>
      <rect width={196} height={22} rx={3} fill={bg} stroke={bdr} strokeWidth={1} />
      <rect x={6} y={8} width={5} height={5} rx={1} fill={fill} />
      <text x={18} y={15} fill="#8fa8cc" fontSize={9.5} fontFamily="monospace">{label}</text>
    </g>
  );
}

export function ProblemComposition() {
  const frame = useCurrentFrame();

  // Camera keyframes: synced to problem.mp3 narration beats
  // 0–50: wide  51–180: zoom SSD→DMA→RAM  181–360: pan up CPU (bottleneck)  361–510: pan right PCIe→VRAM  511+: wide
  const vb = camVB(frame, [
    { f:0,   vb:[0,0,1200,520] },
    { f:40,  vb:[20,140,780,350] },   // Beat 1 – SSD→DMA→RAM
    { f:170, vb:[20,140,780,350] },
    { f:200, vb:[400,0,480,430] },   // Beat 2+3 – CPU bottleneck
    { f:355, vb:[400,0,480,430] },
    { f:390, vb:[510,140,690,350] }, // Beat 4 – PCIe→VRAM
    { f:510, vb:[510,140,690,350] },
    { f:545, vb:[0,0,1200,520] },    // wide
    { f:600, vb:[0,0,1200,520] },
  ]);

  // State derived from frame
  const phase =
    frame < 50  ? 0 :
    frame < 180 ? 1 :   // DMA → RAM
    frame < 200 ? 1 :
    frame < 365 ? 2 :   // CPU (bottleneck)
    frame < 395 ? 2 :
    frame < 525 ? 3 :   // PCIe → VRAM
    4;                  // done

  const cpuLoad = phase < 2 ? 6 : phase === 2 ? Math.round(94 + 5*Math.abs(Math.sin(frame*0.3))) : 18;
  const cpuHot  = phase === 2;
  const ramPass = phase < 1 ? 0 : phase < 2 ? 1 : phase < 3 ? 2 : phase < 4 ? 3 : 4;

  const vramFilled = phase < 3 ? 0 : Math.min(4, Math.floor((frame-430)/20)+1);

  // Callout text
  const callouts = [
    '',
    'DMA transfers compressed bytes (78 9C…) from M.2 NVMe into DDR5 RAM — data still compressed.',
    'CPU bottleneck: cores run INFLATE / HUFF_DEC at ~98% — data crawls through 4 RAM passes.',
    'PCIe 4.0 x16 uploads unpacked raw texels to GPU VRAM — finally usable by the GPU.',
    'Result: 1318 ms (1-core) · 4 × RAM passes · 2.61 × host-RAM traffic.',
  ];
  const callout = callouts[Math.min(phase, 4)];

  // Packet streams
  const pkts1 = [0,10,20,30].map(off => ({ sf: 48+off, dur:52,
    pts:[[175,283],[350,283],[550,283]], label:'78 9C', color:'#2a5080' }));
  const pktsUp = [210,235,260,285].map((sf,i) => ({ sf, dur:28,
    pts:[[598,200],[598,148]], label:'ZIP', color:'#2a5080' }));
  const pktsDn = [245,270,295,320].map(sf => ({ sf, dur:30,
    pts:[[662,148],[662,200]], label:'RAW', color:'#7a3030' }));
  const pkts4 = [400,418,436,454].map(sf => ({ sf, dur:46,
    pts:[[734,283],[862,283],[1010,283]], label:'RAW', color:'#2a5080' }));

  return (
    <AbsoluteFill style={{ background:'#0d1520' }}>
      <svg width="100%" height="100%"
        viewBox={vb.map(n=>n.toFixed(1)).join(' ')}
        preserveAspectRatio="xMidYMid meet"
        style={{ display:'block' }}>

        {/* Background grid */}
        <defs>
          <pattern id="g" width={28} height={28} patternUnits="userSpaceOnUse">
            <path d="M28 0L0 0 0 28" fill="none" stroke="#141f30" strokeWidth={1}/>
          </pattern>
        </defs>
        <rect x={-200} y={-100} width={1700} height={800} fill="#0d1520"/>
        <rect x={-200} y={-100} width={1700} height={800} fill="url(#g)"/>

        {/* Bus traces */}
        <Trace pts={[[195,283],[305,283]]} active={phase===1} />
        <text x={245} y={272} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="middle">PCIe x4</text>
        <Trace pts={[[455,283],[548,283]]} active={phase===1} />
        <text x={500} y={272} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="middle">DMA Bus</text>
        <Trace pts={[[598,200],[598,148]]} active={cpuHot} />
        <text x={580} y={176} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="end">CH-A</text>
        <Trace pts={[[662,148],[662,200]]} active={cpuHot} />
        <text x={680} y={176} fill="#3a5a7a" fontSize={9} fontFamily="monospace">CH-B</text>
        <Trace pts={[[744,283],[800,283]]} active={phase===3} />
        <Trace pts={[[936,283],[985,283]]} active={phase===3} />
        <text x={860} y={272} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="middle">PCIe 4.0 x16 · 32 GB/s</text>

        {/* 1 — NVMe SSD */}
        <Block x={25} y={200} w={210} h={160} title="NVMe SSD" badge="7.0 GB/s" accent="#2d6a9a">
          <HexLine x={12} y={48} text="NAND 0 · 78 9C ED BD…"/>
          <HexLine x={12} y={62} text="NAND 1 · 1C 49 96 A4…"/>
          <SubText x={12} y={80} text="Controller: Phison E18"/>
          <SubText x={12} y={95} text="M.2 2280 Key-M PCIe 4 x4"/>
          <SubText x={12} y={115} text="162.7 MB compressed  (k=3.3)" dim/>
        </Block>

        {/* 2 — DMA Controller */}
        <Block x={305} y={218} w={150} h={118} title="DMA Controller" accent="#2d5a8a">
          <SubText x={12} y={50} text="Bus-master DMA"/>
          <HexLine x={12} y={66} text="src: LBA 0x40"/>
          <HexLine x={12} y={80} text="dst: 0x1000_0000"/>
          <SubText x={12} y={98} text="No CPU involvement" dim/>
        </Block>

        {/* 3 — CPU Cores */}
        <Block x={495} y={14} w={260} h={130} title="CPU Cores (LGA Socket)"
          accent={cpuHot ? '#7a2020' : '#2d4a6a'}>
          <text x={246} y={18} fill={cpuHot?'#e05050':'#5a7a9a'} fontSize={10}
            fontWeight={700} fontFamily="monospace" textAnchor="end">LOAD: {cpuLoad}%</text>
          <SubText x={12} y={42} text="420 MB/s 1-core · 1600 MB/s 4-core" dim/>
          {/* 4 cores */}
          {[0,1,2,3].map(i => (
            <g key={i} transform={`translate(${12+i*58},50)`}>
              <rect width={52} height={40} rx={3}
                fill={cpuHot?'#3a1010':'#141e2e'}
                stroke={cpuHot?'#7a2020':'#2d3f5a'} strokeWidth={1}/>
              <text x={26} y={16} fill="#6a8aaa" fontSize={9} fontWeight={700}
                fontFamily="monospace" textAnchor="middle">C{i}</text>
              <text x={26} y={30} fill={cpuHot?'#e05050':'#3a5a7a'} fontSize={8}
                fontFamily="monospace" textAnchor="middle">
                {cpuHot ? ['INFLATE','HUFF_DC','LZ77_CP','CRC32'][i] : 'IDLE'}
              </text>
            </g>
          ))}
          {/* load bar */}
          <rect x={12} y={100} width={236} height={12} rx={3} fill="#0d1520"/>
          <rect x={12} y={100} width={Math.round(236*(cpuLoad/100))} height={12} rx={3}
            fill={cpuHot?'#c03030':'#2d6aaa'}/>
        </Block>

        {/* 4 — System RAM */}
        <Block x={518} y={200} w={226} h={196} title="System RAM (DDR5)"
          accent={ramPass>0 ? '#2d5a8a' : '#2d3f5a'}>
          <text x={214} y={18} fill="#7ea8d8" fontSize={10} fontWeight={700}
            fontFamily="monospace" textAnchor="end">{ramPass}/4 PASSES</text>
          {/* DRAM ICs strip */}
          {[0,1,2,3,4,5,6,7].map(i=>(
            <rect key={i} x={12+i*25} y={32} width={20} height={14} rx={2}
              fill={ramPass>0?'#1e3a5a':'#141e2e'} stroke={ramPass>0?'#2d6aaa':'#2d3f5a'}/>
          ))}
          {/* hex buffer */}
          <rect x={12} y={52} width={202} height={20} rx={3} fill="#0d1520"/>
          <HexLine x={16} y={66}
            text={ramPass<3?'0x1000: 78 9C ED… [ZIP]':'0x8000: FF A2 1C… [RAW]'}/>
          {/* 4 pass rows */}
          {[
            '1. SSD DMA Write (compressed)',
            '2. CPU Read  (compressed)',
            '3. CPU Write (raw)',
            '4. PCIe DMA Read (raw)',
          ].map((lbl,i)=>(
            <g key={i} transform={`translate(12,${78+i*26})`}>
              <PassRow y={0} label={lbl}
                state={ramPass===i+1?'active':ramPass>i+1?'done':'idle'}/>
            </g>
          ))}
        </Block>

        {/* 5 — PCIe 4.0 */}
        <Block x={800} y={218} w={136} h={118} title="PCIe 4.0 x16" badge="32 GB/s" accent="#2d5a3a">
          {/* slot visual */}
          <rect x={12} y={50} width={112} height={18} rx={2} fill="#141e2e" stroke="#3a7a4a" strokeWidth={1}/>
          <rect x={18} y={56} width={100} height={6} rx={1} fill="#0d1520"/>
          <SubText x={12} y={88} text="Steel-reinf. x16 slot" dim/>
          <SubText x={12} y={102} text="Waits on CPU" dim/>
        </Block>

        {/* 6 — GPU VRAM */}
        <Block x={986} y={196} w={188} h={170} title="GPU VRAM" badge="GDDR6" accent="#2d4a6a">
          {/* gold edge */}
          <rect x={14} y={164} width={120} height={6} rx={1} fill="#8a6a10"/>
          <text x={12} y={42} fill="#4a6a8a" fontSize={10} fontFamily="monospace">Frame buffer slots:</text>
          {[0,1,2,3].map(i=>(
            <rect key={i} x={12+(i%2)*88} y={48+Math.floor(i/2)*40}
              width={76} height={32} rx={3}
              fill={i<vramFilled?'#1a2e1a':'#0d1520'}
              stroke={i<vramFilled?'#3a7a3a':'#2d3f5a'} strokeWidth={1}/>
          ))}
          <text x={94} y={144} fill="#4a6a8a" fontSize={10} fontFamily="monospace" textAnchor="middle">
            {vramFilled>=4?'Loaded':'Waiting…'}
          </text>
        </Block>

        {/* Animated packets */}
        {pkts1.map((p,i)=><Packet key={`p1${i}`} frame={frame} {...p}/>)}
        {pktsUp.map((p,i)=><Packet key={`pu${i}`} frame={frame} {...p}/>)}
        {pktsDn.map((p,i)=><Packet key={`pd${i}`} frame={frame} {...p}/>)}
        {pkts4.map((p,i)=><Packet key={`p4${i}`} frame={frame} {...p}/>)}

        {/* Callout bar */}
        {callout && (
          <g transform="translate(600,455)">
            <rect x={-330} y={-18} width={660} height={36} rx={4} fill="#111c2d"/>
            <text x={0} y={5} textAnchor="middle" fill="#8fa8cc" fontSize={12}>{callout}</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
}
