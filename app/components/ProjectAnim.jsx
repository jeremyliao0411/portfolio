"use client";

import { useEffect, useRef, useState } from "react";

// Project card covers. Abstract on purpose, like the home hero: no real numbers,
// just the shape of each analysis. Plays once when scrolled into view; reduced
// motion shows the final frame.
const W = 500, H = 400;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

/* TSMC: many possible demand paths fan out; one capacity level is set; paths
   that run above it (shortage) light up warm, the rest stay cool. */
const T = (() => {
  const r = rng(20261120), steps = 22, x0 = 46, x1 = W - 40, y0 = 318;
  const paths = Array.from({ length: 34 }, () => {
    let y = y0, v = 0;
    const pts = [[x0, y0]];
    for (let k = 1; k <= steps; k++) {
      v = 0.72 * v + gauss(r) * 6.5;
      y += -7.2 + v * 0.7;
      pts.push([x0 + ((x1 - x0) * k) / steps, Math.max(70, y)]);
    }
    return { pts, peak: Math.min(...pts.map((p) => p[1])) };
  });
  // Capacity sits where about 1 in 5 paths break through it.
  const peaks = paths.map((p) => p.peak).sort((a, b) => a - b);
  const cap = peaks[Math.floor(peaks.length * 0.2)];
  return {
    cap,
    paths: paths.map(({ pts, peak }) => ({
      d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "),
      over: peak < cap,
    })),
    x0, x1, y0,
  };
})();

/* MLB: team-seasons drop in and sweep left to right, then the fitted line and
   its uncertainty band draw through the cloud. */
const M = (() => {
  const r = rng(720), n = 170;
  const fit = (x) => 250 - (x - 60) * 0.16;
  const pts = Array.from({ length: n }, () => {
    const x = Math.max(68, Math.min(W - 56, 200 + gauss(r) * 62 + (r() < 0.15 ? r() * 150 : 0)));
    return { x, y: fit(x) + gauss(r) * 38, r: 1.6 + r() * 1.6 };
  }).sort((a, b) => a.x - b.x);
  pts.forEach((p, i) => { p.delay = (i / n) * 0.75; });
  const xs = [64, W - 56];
  const band = (x) => 8 + Math.pow((x - 200) / 150, 2) * 16;
  const top = [], bot = [];
  for (let x = xs[0]; x <= xs[1]; x += 12) { top.push([x, fit(x) - band(x)]); bot.unshift([x, fit(x) + band(x)]); }
  const bandD = [...top, ...bot].map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ") + "Z";
  return { pts, line: { x1: xs[0], y1: fit(xs[0]), x2: xs[1], y2: fit(xs[1]) }, bandD };
})();

function useProgress(total) {
  const ref = useRef(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(total); return; }
    let raf = 0, start;
    const run = () => {
      const tick = (now) => {
        if (start === undefined) start = now;
        const e = now - start;
        setT(Math.min(total, e));
        if (e < total) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [total]);
  return [ref, t];
}

function Frame({ children, label, svgRef }) {
  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="panim" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="panim-dots" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.9" fill="#ffffff" fillOpacity="0.06" />
        </pattern>
        <radialGradient id="panim-vig" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <filter id="panim-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width={W} height={H} fill="url(#panim-dots)" />
      {children}
      <rect width={W} height={H} fill="url(#panim-vig)" pointerEvents="none" />
    </svg>
  );
}

export function TsmcAnim() {
  const [ref, ms] = useProgress(4200);
  const draw = ease(clamp(ms / 2000));
  const capIn = ease(clamp((ms - 1900) / 900));
  const judge = clamp((ms - 2700) / 700);
  return (
    <Frame svgRef={ref} label="Illustration: many possible demand paths fan out over time; one capacity level is set, and the paths that run above it light up as shortage">
      <text x={T.x0} y="38" className="panim-label">DEMAND SCENARIOS</text>
      <line x1={T.x0} x2={T.x0} y1="60" y2={H - 40} className="panim-axis" />
      <line x1={T.x0} x2={T.x1} y1={H - 40} y2={H - 40} className="panim-axis" />
      {T.paths.map((p, i) => (
        <path key={i} d={p.d} pathLength="1" fill="none" strokeLinecap="round"
          stroke={p.over ? "#ff8a7a" : "var(--p-accent)"}
          strokeOpacity={0.16 + judge * (p.over ? 0.5 : 0.08)}
          strokeWidth={p.over ? 1.2 + judge * 0.6 : 1.1}
          strokeDasharray="1" strokeDashoffset={1 - draw} />
      ))}
      <g style={{ opacity: capIn }}>
        <rect x={T.x0} y={T.cap - 9} width={T.x1 - T.x0} height="18" fill="var(--p-accent)" fillOpacity="0.10" />
        <line x1={T.x0} x2={T.x0 + (T.x1 - T.x0) * capIn} y1={T.cap} y2={T.cap} stroke="var(--p-accent)" strokeWidth="2.2" filter="url(#panim-glow)" />
        <text x={T.x1} y={T.cap - 16} textAnchor="end" className="panim-label panim-accent">CAPACITY</text>
      </g>
      <g style={{ opacity: judge }}>
        <circle cx={T.x0 + 8} cy="72" r="3.5" fill="#ff8a7a" />
        <text x={T.x0 + 18} y="76" className="panim-label">SHORTAGE</text>
        <circle cx={T.x0 + 104} cy="72" r="3.5" fill="var(--p-accent)" fillOpacity="0.6" />
        <text x={T.x0 + 114} y="76" className="panim-label">COVERED</text>
      </g>
    </Frame>
  );
}

export function MlbAnim() {
  const [ref, ms] = useProgress(4000);
  const drop = clamp(ms / 2200);
  const bandIn = ease(clamp((ms - 2000) / 800));
  const lineIn = ease(clamp((ms - 2300) / 1100));
  const { line } = M;
  const len = Math.hypot(line.x2 - line.x1, line.y2 - line.y1);
  return (
    <Frame svgRef={ref} label="Illustration: hundreds of team-seasons drop into a cloud of payroll against wins, then a gently rising fitted line with its uncertainty band draws through it">
      <text x="46" y="38" className="panim-label">WINS</text>
      <text x={W - 40} y={H - 18} textAnchor="end" className="panim-label">PAYROLL →</text>
      <line x1="46" x2="46" y1="60" y2={H - 40} className="panim-axis" />
      <line x1="46" x2={W - 40} y1={H - 40} y2={H - 40} className="panim-axis" />
      {M.pts.map((p, i) => {
        const k = ease(clamp((drop - p.delay) / 0.25));
        return <circle key={i} cx={p.x} cy={-20 + (p.y + 20) * k} r={p.r} fill={k > 0.98 ? "#c2c8d1" : "var(--p-accent)"} fillOpacity={k > 0 ? 0.18 + 0.3 * k : 0} />;
      })}
      <path d={M.bandD} fill="var(--p-accent)" fillOpacity={0.16 * bandIn} />
      <line {...line} stroke="var(--p-accent)" strokeWidth="2.6" strokeLinecap="round" filter="url(#panim-glow)"
        strokeDasharray={len} strokeDashoffset={len * (1 - lineIn)} />
      <circle cx={line.x2} cy={line.y2} r="5" fill="var(--p-accent)" style={{ opacity: lineIn >= 1 ? 1 : 0, transition: "opacity .4s" }} className="panim-end" />
    </Frame>
  );
}

export default function ProjectAnim({ kind }) {
  return kind === "mlb" ? <MlbAnim /> : <TsmcAnim />;
}
