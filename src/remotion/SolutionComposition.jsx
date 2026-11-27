import React, { useEffect, useRef, useState } from 'react';

const FPS = 30;
const TOTAL = 600;

const ease = (t) => (t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2);
const lerp  = (a, b, t) => a + (b-a)*t;

function camVB(frame, kfs) {
  for (let i=0; i<kfs.length-1; i++) {
    const a=kfs[i], b=kfs[i+1];
    if (frame>=a.f && frame<=b.f) {
      const t=ease((frame-a.f)/Math.max(1,b.f-a.f));
      return a.vb.map((v,idx)=>lerp(v,b.vb[idx],t));
    }
  }
  return kfs[kfs.length-1].vb;
}

function Packet({ frame, startF, dur, pts, label, color, w=36, h=20 }) {
  if (frame<startF || frame>startF+dur) return null;
  const t=(frame-startF)/dur;
  const segs=pts.length-1, s=t*segs, idx=Math.min(segs-1,Math.floor(s)), lt=s-idx;
  const x=lerp(pts[idx][0],pts[idx+1][0],lt), y=lerp(pts[idx][1],pts[idx+1][1],lt);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-w/2} y={-h/2} width={w} height={h} rx={3} fill={color}/>
      <text x={0} y={4} textAnchor="middle" fill="#fff"
        fontSize={9} fontWeight={700} fontFamily="monospace">{label}</text>
    </g>
  );
}

function Block({ x, y, w, h, title, badge, children, accent }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect width={w} height={h} rx={6} fill="#1a2233" stroke={accent||'#2d3f5a'} strokeWidth={1.5}/>
      <rect width={w} height={28} rx={6} fill={accent?accent+'22':'#20304a'}/>
      <rect y={20} width={w} height={8} fill={accent?accent+'22':'#20304a'}/>
      <text x={12} y={18} fill="#e2e8f0" fontSize={12} fontWeight={700}>{title}</text>
      {badge&&<text x={w-10} y={18} fill="#7ea8d8" fontSize={10}
        fontWeight={600} textAnchor="end" fontFamily="monospace">{badge}</text>}
      {children}
    </g>
  );
}

const HexLine = ({x,y,text}) => (
  <text x={x} y={y} fill="#4e9eff" fontSize={9} fontFamily="monospace">{text}</text>
);
const SubText = ({x,y,text,dim,green}) => (
  <text x={x} y={y} fill={green?'#4aba6a':dim?'#4a5e7a':'#8fa8cc'}
    fontSize={10} fontFamily="monospace">{text}</text>
);
const Trace = ({pts,active,green}) => {
  const d=pts.map((p,i)=>`${i===0?'M':'L'}${p[0]},${p[1]}`).join(' ');
  return <path d={d} fill="none"
    stroke={active?(green?'#3a9a4a':'#4e9eff'):'#2d3f5a'}
    strokeWidth={active?3:2} strokeLinecap="round"/>;
};

export function SolutionComposition({ playing, onEnd }) {
  const [frame, setFrame] = useState(0);
  const stateRef = useRef({ playing: false, frame: 0, startTs: null, startFrame: 0 });

  useEffect(() => {
    stateRef.current.playing = playing;
    if (!playing) return;

    stateRef.current.startTs    = null;
    stateRef.current.startFrame = stateRef.current.frame;

    let raf;
    const tick = (ts) => {
      if (!stateRef.current.playing) return;
      if (stateRef.current.startTs === null) stateRef.current.startTs = ts;
      const elapsed = ts - stateRef.current.startTs;
      const f = Math.min(TOTAL, stateRef.current.startFrame + Math.floor(elapsed/1000*FPS));
      stateRef.current.frame = f;
      setFrame(f);
      if (f >= TOTAL) {
        stateRef.current.playing = false;
        onEnd && onEnd();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); };
  }, [playing]);  // eslint-disable-line

  useEffect(() => {
    if (playing) {
      stateRef.current.frame = 0;
      stateRef.current.startTs = null;
      stateRef.current.startFrame = 0;
      setFrame(0);
    }
  }, [playing]);

  const vb = camVB(frame, [
    { f:0,   vb:[0,0,900,520] },
    { f:35,  vb:[0,145,460,310] },
    { f:150, vb:[0,145,460,310] },
    { f:185, vb:[120,10,600,420] },
    { f:360, vb:[120,10,600,420] },
    { f:390, vb:[455,110,445,330] },
    { f:520, vb:[455,110,445,330] },
    { f:555, vb:[0,0,900,520] },
    { f:600, vb:[0,0,900,520] },
  ]);

  const phase = frame<165?1:frame<380?2:frame<540?3:4;
  const activeShaders = phase<2?0:Math.min(8,Math.floor((frame-200)/20)+1);

  const pkts = Array.from({length:8},(_,i)=>({
    sf:185+i*22, dur:50,
    pts:[[188,281],[345,281],[545,281],[672,281]],
    label:'64K', color:'#1e5a3a',
  }));
  const descs = [0,2,4,6].map(i=>({
    sf:195+i*22, dur:24,
    pts:[[345,215],[345,130]], label:'64B', color:'#1e3a5a',
  }));

  const callouts=[
    '',
    'NVMe SSD splits asset into independent 64 KB GDeflate blocks — no dependency between chunks.',
    'Direct DMA (QD 128) streams 64 KB blocks over PCIe 4.0 to GPU — only 64-byte descriptors touch RAM.',
    'GPU SM cores unpack all 64 KB chunks in parallel at 10 GB/s — CPU stays at ~5% load.',
    'Result: 77.4 ms · CPU ≈5% · Host-RAM traffic 0.1% · 17× faster than 1-core CPU.',
  ];
  const callout = callouts[Math.min(phase,4)];

  return (
    <div style={{ width:'100%', height:'100%', background:'#0d1520' }}>
      <svg width="100%" height="100%"
        viewBox={vb.map(n=>n.toFixed(1)).join(' ')}
        preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="sgrid" width={28} height={28} patternUnits="userSpaceOnUse">
            <path d="M28 0L0 0 0 28" fill="none" stroke="#141f30" strokeWidth={1}/>
          </pattern>
        </defs>
        <rect x={-200} y={-100} width={1500} height={800} fill="#0d1520"/>
        <rect x={-200} y={-100} width={1500} height={800} fill="url(#sgrid)"/>

        <Trace pts={[[205,281],[265,281]]} active={phase>=2}/>
        <Trace pts={[[425,281],[485,281]]} active={phase>=2}/>
        <Trace pts={[[605,281],[658,281]]} active={phase>=2} green/>
        <text x={235} y={270} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="middle">PCIe x4</text>
        <text x={455} y={270} fill="#3a5a7a" fontSize={9} fontFamily="monospace" textAnchor="middle">P2P DMA</text>
        <text x={631} y={270} fill="#3a7a4a" fontSize={9} fontFamily="monospace" textAnchor="middle">x16</text>
        <path d="M345,218 L345,135" fill="none" stroke="#2d4a6a" strokeWidth={1.5} strokeDasharray="5,4"/>
        <text x={350} y={176} fill="#2d4a6a" fontSize={9} fontFamily="monospace">64B desc</text>

        <Block x={25} y={22} w={215} h={110} title="CPU Cores" accent="#1a3a2a">
          <text x={203} y={18} fill="#3a9a4a" fontSize={10} fontWeight={700}
            fontFamily="monospace" textAnchor="end">LOAD: ~5%</text>
          <SubText x={12} y={42} text="Issues QD-128 descriptors" dim/>
          {[0,1,2,3].map(i=>(
            <g key={i} transform={`translate(${12+i*48},50)`}>
              <rect width={42} height={28} rx={3} fill="#0f1a14" stroke="#1a3a2a" strokeWidth={1}/>
              <text x={21} y={18} fill="#2a5a3a" fontSize={9} fontFamily="monospace" textAnchor="middle">
                {i===0?'QD128':'IDLE'}
              </text>
            </g>
          ))}
          <rect x={12} y={88} width={191} height={10} rx={3} fill="#0d1520"/>
          <rect x={12} y={88} width={12} height={10} rx={3} fill="#2a7a3a"/>
        </Block>

        <Block x={265} y={22} w={235} h={110} title="System RAM (DDR5)" accent="#2d3a5a">
          <text x={223} y={18} fill="#3a7aaa" fontSize={10} fontWeight={700}
            fontFamily="monospace" textAnchor="end">0.1% traffic</text>
          <SubText x={12} y={42} text="Payload staging bypassed!" green/>
          <rect x={12} y={52} width={211} height={36} rx={3} fill="#0d1520" stroke="#2d3f5a"/>
          <HexLine x={16} y={67} text="64 B desc / 64 KB block"/>
          <HexLine x={16} y={81} text="{ptr:0x8F00, len:65536}"/>
        </Block>

        <Block x={25} y={195} w={180} h={175} title="NVMe SSD" badge="7 GB/s" accent="#2d6a9a">
          <SubText x={12} y={42} text="GDeflate 64 KB blocks"/>
          {Array.from({length:8},(_,i)=>(
            <g key={i} transform={`translate(${12+(i%4)*40},${52+Math.floor(i/4)*34})`}>
              <rect width={36} height={28} rx={3} fill="#142030" stroke="#2d5a8a" strokeWidth={1}/>
              <text x={18} y={18} fill="#4e9eff" fontSize={9} fontWeight={700}
                fontFamily="monospace" textAnchor="middle">64K</text>
            </g>
          ))}
          <HexLine x={12} y={136} text="78 9C ED… (M.2)"/>
          <SubText x={12} y={152} text="128 indep. chunks" dim/>
        </Block>

        <Block x={265} y={215} w={160} h={132} title="Direct DMA" accent="#2d5a8a">
          <text x={148} y={18} fill="#4e9eff" fontSize={10} fontWeight={700}
            fontFamily="monospace" textAnchor="end">QD 128</text>
          <HexLine x={12} y={48} text="P2P: NVMe→BAR0"/>
          <SubText x={12} y={64} text="Zero host-RAM copy" green/>
          <SubText x={12} y={80} text="128 in-flight blocks" dim/>
          <SubText x={12} y={110} text="Skips CPU entirely" dim/>
        </Block>

        <Block x={485} y={215} w={120} h={132} title="PCIe 4.0" badge="32 GB/s" accent="#2d5a3a">
          <rect x={12} y={52} width={96} height={18} rx={2} fill="#141e2e" stroke="#3a7a4a" strokeWidth={1}/>
          <rect x={18} y={58} width={84} height={6} rx={1} fill="#0d1520"/>
          <SubText x={12} y={92} text="x16 direct stream" dim/>
          <SubText x={12} y={110} text="Full bandwidth" dim/>
        </Block>

        <Block x={658} y={150} w={222} h={240} title="GPU VRAM + Shaders" badge="10 GB/s" accent="#2d5a3a">
          <SubText x={12} y={44} text="SM cores (SM0–SM7)" green/>
          <SubText x={12} y={58} text="Parallel 64 KB decomp." dim/>
          {Array.from({length:8},(_,i)=>{
            const active=i<activeShaders;
            return (
              <g key={i} transform={`translate(${12+(i%4)*50},${66+Math.floor(i/4)*54})`}>
                <rect width={46} height={48} rx={3}
                  fill={active?'#0f2a1a':'#0d1520'}
                  stroke={active?'#2a7a4a':'#2d3f5a'} strokeWidth={1}/>
                <text x={23} y={20} fill="#4a7a5a" fontSize={9} fontWeight={700}
                  fontFamily="monospace" textAnchor="middle">SM{i}</text>
                <text x={23} y={35} fill={active?'#3a9a5a':'#2d3f5a'} fontSize={8}
                  fontFamily="monospace" textAnchor="middle">
                  {active?'64K ✓':'IDLE'}
                </text>
              </g>
            );
          })}
          <text x={111} y={214} fill="#3a6a4a" fontSize={10} fontFamily="monospace" textAnchor="middle">
            {activeShaders>=8?'All 64K blocks unpacked':'Ready…'}
          </text>
        </Block>

        {pkts.map((p,i)=><Packet key={`k${i}`} frame={frame} {...p}/>)}
        {descs.map((p,i)=><Packet key={`d${i}`} frame={frame} {...p} w={28} h={16}/>)}

        {callout && (
          <g transform="translate(450,455)">
            <rect x={-310} y={-18} width={620} height={36} rx={4} fill="#111c2d"/>
            <text x={0} y={5} textAnchor="middle" fill="#8fa8cc" fontSize={12}>{callout}</text>
          </g>
        )}
      </svg>
    </div>
  );
}
