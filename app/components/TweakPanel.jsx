"use client";
// Local-only design switcher (dev server or NEXT_PUBLIC_TWEAKS=1). Never renders on Vercel.
import { useEffect, useState } from "react";

const GROUPS = [
  { key: "w", label: "Page width", opts: [["1120", "1120 (now)"], ["1240", "1240"], ["1360", "1360"], ["wide", "Wide 92%"]] },
  { key: "bg", label: "Background", opts: [["glow", "Glow (now)"], ["flat", "Flat black"], ["navy", "Navy fade"], ["dots", "Dot grid"]] },
  { key: "light", label: "Light color", opts: [["peri", "Periwinkle (now)"], ["teal", "Teal"], ["amber", "Warm amber"], ["mono", "White"]] },
  { key: "btn", label: "Buttons", opts: [["pill", "White pill (now)"], ["accent", "Color fill"], ["square", "Square"], ["outline", "Outline"]] },
  { key: "h1", label: "Headline size", opts: [["now", "Now"], ["big", "Bigger"], ["small", "Smaller"]] },
];
const DEFAULTS = Object.fromEntries(GROUPS.map((g) => [g.key, g.opts[0][0]]));
const STORE = "jl-tweaks";

function apply(state) {
  const el = document.documentElement;
  for (const g of GROUPS) el.setAttribute(`data-tw-${g.key}`, state[g.key]);
}

export default function TweakPanel() {
  const [open, setOpen] = useState(true);
  const [state, setState] = useState(DEFAULTS);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch {}
    const next = { ...DEFAULTS, ...saved };
    setState(next);
    apply(next);
  }, []);

  function pick(key, val) {
    const next = { ...state, [key]: val };
    setState(next);
    apply(next);
    setCopied(false);
    try { localStorage.setItem(STORE, JSON.stringify(next)); } catch {}
  }

  const summary = GROUPS.map((g) => `${g.label}: ${g.opts.find((o) => o[0] === state[g.key])?.[1]}`).join(" · ");

  return (
    <aside className={`tw ${open ? "" : "tw-closed"}`} aria-label="Design tweaks">
      <button className="tw-toggle" onClick={() => setOpen(!open)}>{open ? "Hide" : "Tweaks"}</button>
      {open && (
        <div className="tw-body">
          {GROUPS.map((g) => (
            <div key={g.key} className="tw-group">
              <p>{g.label}</p>
              <div className="tw-opts">
                {g.opts.map(([val, name]) => (
                  <button key={val} className={state[g.key] === val ? "on" : ""} onClick={() => pick(g.key, val)}>{name}</button>
                ))}
              </div>
            </div>
          ))}
          <div className="tw-foot">
            <button onClick={() => { navigator.clipboard?.writeText(summary); setCopied(true); }}>{copied ? "Copied" : "Copy my picks"}</button>
            <button onClick={() => { setState(DEFAULTS); apply(DEFAULTS); try { localStorage.removeItem(STORE); } catch {} }}>Reset</button>
          </div>
        </div>
      )}
    </aside>
  );
}
