"use client";
// Local-only design drawer (dev server or NEXT_PUBLIC_TWEAKS=1). Never renders on Vercel.
// Every control writes one <style> tag of overrides; "Copy CSS" hands that CSS back to Claude.
import { useEffect, useMemo, useState } from "react";

const FONTS = ["Geist Sans", "Inter", "Hanken Grotesk", "Manrope", "DM Sans", "Space Grotesk", "IBM Plex Sans", "Sora", "Instrument Serif", "Fraunces"];
const GOOGLE = FONTS.filter((f) => f !== "Geist Sans");
const EASE = {
  smooth: "cubic-bezier(0.2, 0.7, 0.2, 1)",
  snappy: "cubic-bezier(0.16, 1, 0.3, 1)",
  bounce: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  linear: "linear",
};

const DEFAULTS = {
  headFont: "Geist Sans", bodyFont: "Geist Sans",
  h1Size: 84, h1Weight: 600, h1Track: -0.045, h1Lead: 1.04,
  h2Size: 38, h2Weight: 500, bodySize: 17, bodyLead: 1.6,
  width: 1360, heroPad: 104, split: 56, gap: 72,
  accent: "#8b9cff", canvas: "#07080b", ink: "#f3f5f8", muted: "#8b93a0", hair: "#1d2129",
  glow: "#6c7cff", glow2: "#38bdd0", glowAmt: 1, pattern: "none",
  btnStyle: "white", btnRadius: 999, btnHeight: 46,
  dur: 600, dist: 18, ease: "smooth",
};

const PRESETS = {
  "Current": {},
  "Old (1120)": { width: 1120, h1Size: 68, h1Weight: 500, h1Track: -0.038, split: 51, gap: 56 },
  "Linear": { headFont: "Inter", bodyFont: "Inter", h1Size: 64, h1Track: -0.032, accent: "#5e6ad2", canvas: "#08090a", glow: "#5e6ad2", glow2: "#3b4bd8", glowAmt: 0.45, pattern: "grid", btnRadius: 8, btnHeight: 42, width: 1240 },
  "Stripe glow": { accent: "#a78bfa", glow: "#7c5cff", glow2: "#22d3ee", glowAmt: 1.9, btnStyle: "accent", h1Weight: 600, width: 1280 },
  "Editorial": { headFont: "Instrument Serif", h1Size: 92, h1Weight: 400, h1Track: -0.02, h1Lead: 1.0, h2Weight: 400, accent: "#e6e8ee", glow: "#ffffff", glow2: "#9aa3b5", glowAmt: 0.35, btnStyle: "outline", btnRadius: 4, width: 1280 },
  "Warm": { accent: "#ffb86b", glow: "#ff9a4d", glow2: "#ff5e6c", glowAmt: 1.1, canvas: "#0b0908", hair: "#26201c", headFont: "Manrope", h1Weight: 600 },
  "Terminal": { headFont: "Space Grotesk", bodyFont: "IBM Plex Sans", accent: "#5eead4", glow: "#14b8a6", glow2: "#3b82f6", glowAmt: 0.8, pattern: "dots", btnRadius: 6, ease: "snappy" },
};

const SWATCH = {
  accent: ["#8b9cff", "#5e6ad2", "#a78bfa", "#5eead4", "#ffb86b", "#f472b6", "#e6e8ee"],
  canvas: ["#07080b", "#000000", "#08090a", "#0b1020", "#0b0908", "#111214"],
  ink: ["#f3f5f8", "#ffffff", "#e6e1d8", "#d7dde8"],
  muted: ["#8b93a0", "#6b7280", "#a1a1aa", "#9ca3af"],
  hair: ["#1d2129", "#15171c", "#2a2f39", "#26201c"],
  glow: ["#6c7cff", "#7c5cff", "#14b8a6", "#ff9a4d", "#ffffff", "#5e6ad2"],
  glow2: ["#38bdd0", "#22d3ee", "#3b82f6", "#ff5e6c", "#9aa3b5"],
};

function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}
const ff = (f) => `"${f}", "Geist Sans", system-ui, sans-serif`;

function buildCss(s) {
  const g = s.glowAmt;
  const pattern = s.pattern === "dots"
    ? `background-image: radial-gradient(${rgba(s.ink, 0.07)} 1px, transparent 1px); background-size: 22px 22px;`
    : s.pattern === "grid"
    ? `background-image: linear-gradient(${rgba(s.ink, 0.045)} 1px, transparent 1px), linear-gradient(90deg, ${rgba(s.ink, 0.045)} 1px, transparent 1px); background-size: 56px 56px;`
    : "background-image: none;";
  const btn = s.btnStyle === "accent"
    ? `.pbtn-primary { background: ${s.accent}; color: #0a0b0e; }`
    : s.btnStyle === "outline"
    ? `.pbtn-primary { background: transparent; color: ${s.ink}; box-shadow: inset 0 0 0 1.5px ${s.ink}; }`
    : `.pbtn-primary { background: ${s.ink}; color: #0a0b0e; }`;
  return `:root {
  --p-accent: ${s.accent};
  --p-canvas: ${s.canvas};
  --p-ink: ${s.ink};
  --p-ink-3: ${s.muted};
  --p-hair: ${s.hair};
}
.container { width: min(${s.width}px, 100% - 40px); }
.ph h1, .ph h2, .ph h3 { font-family: ${ff(s.headFont)}; }
.ph { font-family: ${ff(s.bodyFont)}; }
.ph-hero h1 { font-size: clamp(2.4rem, 6.4vw, ${s.h1Size}px); font-weight: ${s.h1Weight}; letter-spacing: ${s.h1Track}em; line-height: ${s.h1Lead}; }
.pp-head h1 { font-weight: ${s.h1Weight}; letter-spacing: ${s.h1Track}em; }
.ph-h2 { font-size: clamp(1.6rem, 3vw, ${s.h2Size}px); font-weight: ${s.h2Weight}; }
.ph-sub, .pp-lead, .pp-list li, .pp-result p { font-size: ${s.bodySize}px; line-height: ${s.bodyLead}; }
.ph-hero-grid { grid-template-columns: ${s.split}fr ${100 - s.split}fr; gap: ${s.gap}px; padding: ${s.heroPad}px 0 ${s.heroPad + 8}px; }
.ph-hero { ${pattern} }
.ph-glow {
  background:
    radial-gradient(42% 46% at 72% 30%, ${rgba(s.glow, 0.22 * g)}, transparent 70%),
    radial-gradient(30% 34% at 88% 62%, ${rgba(s.glow2, 0.10 * g)}, transparent 70%),
    radial-gradient(36% 40% at 18% 8%, ${rgba(s.glow, 0.08 * g)}, transparent 70%);
}
.pbtn { height: ${s.btnHeight}px; border-radius: ${s.btnRadius}px; }
${btn}
.reveal { transition: opacity ${s.dur}ms ease, transform ${s.dur}ms ${EASE[s.ease]}; }
.reveal-hidden { transform: translateY(${s.dist}px); }
`;
}

function Slider({ label, k, s, set, min, max, step = 1, unit = "" }) {
  return (
    <label className="tw-row">
      <span className="tw-lab">{label}<b>{s[k]}{unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={s[k]} onChange={(e) => set(k, Number(e.target.value))} />
    </label>
  );
}
function Select({ label, k, s, set, opts }) {
  return (
    <label className="tw-row">
      <span className="tw-lab">{label}<b>{s[k]}</b></span>
      <select value={s[k]} onChange={(e) => set(k, e.target.value)}>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}
function Seg({ label, k, s, set, opts }) {
  return (
    <div className="tw-row">
      <span className="tw-lab">{label}<b>{s[k]}</b></span>
      <div className="tw-seg">{opts.map((o) => <button key={o} className={s[k] === o ? "on" : ""} onClick={() => set(k, o)}>{o}</button>)}</div>
    </div>
  );
}
function Swatches({ label, k, s, set }) {
  return (
    <div className="tw-row">
      <span className="tw-lab">{label}<b>{s[k]}</b></span>
      <div className="tw-sw">
        {SWATCH[k].map((c) => <button key={c} title={c} style={{ background: c }} className={s[k] === c ? "on" : ""} onClick={() => set(k, c)} />)}
        <input type="color" value={s[k]} onChange={(e) => set(k, e.target.value)} title="Custom" />
      </div>
    </div>
  );
}
function Section({ title, open, toggle, children }) {
  return (
    <section className="tw-sec">
      <button className="tw-sec-h" onClick={toggle}>{open ? "▾" : "▸"} {title}</button>
      {open && <div className="tw-sec-b">{children}</div>}
    </section>
  );
}

const STORE = "jl-tweaks-v2";

export default function TweakPanel() {
  const [open, setOpen] = useState(true);
  const [s, setS] = useState(DEFAULTS);
  const [preset, setPreset] = useState("Current");
  const [secs, setSecs] = useState({ presets: true, type: true, layout: false, color: false, buttons: false, motion: false });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (new URLSearchParams(location.search).has("clean")) setOpen(false);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || "null");
      if (saved) { setS({ ...DEFAULTS, ...saved.s }); setPreset(saved.preset || "Custom"); }
    } catch {}
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?" + GOOGLE.map((f) => "family=" + f.replace(/ /g, "+") + (f === "Instrument Serif" ? "" : ":wght@300;400;500;600;700")).join("&") + "&display=swap";
    document.head.appendChild(link);
  }, []);

  const css = useMemo(() => buildCss(s), [s]);
  useEffect(() => {
    let tag = document.getElementById("tw-style");
    if (!tag) { tag = document.createElement("style"); tag.id = "tw-style"; document.head.appendChild(tag); }
    tag.textContent = css;
    try { localStorage.setItem(STORE, JSON.stringify({ s, preset })); } catch {}
  }, [css, s, preset]);

  const set = (k, v) => { setS((p) => ({ ...p, [k]: v })); setPreset("Custom"); setMsg(""); };
  const applyPreset = (name) => { setS({ ...DEFAULTS, ...PRESETS[name] }); setPreset(name); setMsg(""); };
  const tog = (k) => setSecs((p) => ({ ...p, [k]: !p[k] }));
  const replay = () => {
    const els = document.querySelectorAll(".reveal");
    els.forEach((el) => { el.classList.remove("reveal-shown", "reveal-static"); el.classList.add("reveal-hidden"); });
    requestAnimationFrame(() => requestAnimationFrame(() => els.forEach((el) => { el.classList.remove("reveal-hidden"); el.classList.add("reveal-shown"); })));
  };
  const copy = () => {
    const text = `/* Jeremy picks — preset: ${preset} */\n${css}`;
    navigator.clipboard?.writeText(text).then(() => setMsg("CSS copied — paste it to Claude"), () => setMsg("Copy failed"));
  };

  if (!open) return <button className="tw-fab" onClick={() => setOpen(true)}>Tweaks</button>;

  return (
    <aside className="tw" aria-label="Design tweaks">
      <header className="tw-head"><span>Jeremy Liao · Tweaks</span><button onClick={() => setOpen(false)} aria-label="Close">✕</button></header>
      <div className="tw-body">
        <Section title="Presets" open={secs.presets} toggle={() => tog("presets")}>
          <div className="tw-presets">
            {Object.keys(PRESETS).map((n) => <button key={n} className={preset === n ? "on" : ""} onClick={() => applyPreset(n)}>{n}</button>)}
          </div>
          <p className="tw-note">Now: <b>{preset}</b></p>
        </Section>
        <Section title="Type" open={secs.type} toggle={() => tog("type")}>
          <Select label="Heading font" k="headFont" s={s} set={set} opts={FONTS} />
          <Slider label="H1 size" k="h1Size" s={s} set={set} min={40} max={120} unit="px" />
          <Slider label="H1 weight" k="h1Weight" s={s} set={set} min={300} max={800} step={100} />
          <Slider label="H1 tracking" k="h1Track" s={s} set={set} min={-0.08} max={0.02} step={0.002} unit="em" />
          <Slider label="H1 line height" k="h1Lead" s={s} set={set} min={0.9} max={1.3} step={0.01} />
          <Slider label="H2 size" k="h2Size" s={s} set={set} min={24} max={64} unit="px" />
          <Slider label="H2 weight" k="h2Weight" s={s} set={set} min={300} max={800} step={100} />
          <Select label="Body font" k="bodyFont" s={s} set={set} opts={FONTS} />
          <Slider label="Body size" k="bodySize" s={s} set={set} min={14} max={22} unit="px" />
          <Slider label="Body leading" k="bodyLead" s={s} set={set} min={1.3} max={2} step={0.05} />
        </Section>
        <Section title="Layout" open={secs.layout} toggle={() => tog("layout")}>
          <Slider label="Page width" k="width" s={s} set={set} min={960} max={1680} step={20} unit="px" />
          <Slider label="Hero text column" k="split" s={s} set={set} min={38} max={68} unit="%" />
          <Slider label="Hero column gap" k="gap" s={s} set={set} min={16} max={140} step={4} unit="px" />
          <Slider label="Hero top / bottom space" k="heroPad" s={s} set={set} min={32} max={200} step={4} unit="px" />
        </Section>
        <Section title="Color & light" open={secs.color} toggle={() => tog("color")}>
          <Swatches label="Accent" k="accent" s={s} set={set} />
          <Swatches label="Page ground" k="canvas" s={s} set={set} />
          <Swatches label="Ink" k="ink" s={s} set={set} />
          <Swatches label="Quiet gray" k="muted" s={s} set={set} />
          <Swatches label="Hairline" k="hair" s={s} set={set} />
          <Swatches label="Glow main" k="glow" s={s} set={set} />
          <Swatches label="Glow second" k="glow2" s={s} set={set} />
          <Slider label="Glow strength" k="glowAmt" s={s} set={set} min={0} max={2.5} step={0.05} unit="×" />
          <Seg label="Background texture" k="pattern" s={s} set={set} opts={["none", "dots", "grid"]} />
        </Section>
        <Section title="Buttons" open={secs.buttons} toggle={() => tog("buttons")}>
          <Seg label="Main button" k="btnStyle" s={s} set={set} opts={["white", "accent", "outline"]} />
          <Slider label="Corner radius" k="btnRadius" s={s} set={set} min={0} max={999} step={1} unit="px" />
          <Slider label="Height" k="btnHeight" s={s} set={set} min={36} max={60} unit="px" />
        </Section>
        <Section title="Motion" open={secs.motion} toggle={() => tog("motion")}>
          <Slider label="Reveal speed" k="dur" s={s} set={set} min={0} max={1600} step={50} unit="ms" />
          <Slider label="Reveal distance" k="dist" s={s} set={set} min={0} max={60} unit="px" />
          <Seg label="Easing" k="ease" s={s} set={set} opts={Object.keys(EASE)} />
          <button className="tw-wide" onClick={replay}>▶ Replay reveal</button>
        </Section>
      </div>
      <footer className="tw-foot">
        {msg && <p>{msg}</p>}
        <div><button onClick={copy}>Copy CSS</button><button onClick={() => applyPreset("Current")}>Reset</button></div>
      </footer>
    </aside>
  );
}
