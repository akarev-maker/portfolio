import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { profile, type Diagram } from "../data/portfolio";

type Step = Diagram["steps"][number];

export function diagramTitle(kind: Diagram["kind"]): string {
  switch (kind) {
    case "pipeline":
      return "Pipeline inspector";
    case "cost":
      return "Cost routing";
    case "hysteresis":
      return "Rep state machine";
    case "exploit":
      return "Exploit chain";
  }
}

export function ExhibitDiagram({ diagram }: { diagram: Diagram }) {
  if (diagram.kind === "hysteresis") return <Hysteresis steps={diagram.steps} />;
  if (diagram.kind === "exploit") return <ExploitChain steps={diagram.steps} />;
  if (diagram.kind === "cost") {
    return (
      <div>
        <CostBars />
        <div className="mt-6 border-t border-[var(--rule)] pt-5">
          <StageTrack steps={diagram.steps} />
        </div>
      </div>
    );
  }
  return <StageTrack steps={diagram.steps} />;
}

/** A horizontal run of stages; pick one to read what it does. */
function StageTrack({ steps }: { steps: Step[] }) {
  const [selected, setSelected] = useState(0);
  const step = steps[selected];
  const span = steps.length > 1 ? (selected / (steps.length - 1)) * 100 : 0;

  return (
    <div>
      <div className="relative">
        <div
          className="absolute top-[7px] h-px bg-[var(--rule-strong)]"
          style={{ left: `${50 / steps.length}%`, right: `${50 / steps.length}%` }}
        >
          <div
            className="h-px bg-[var(--accent)] transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ width: `${span}%` }}
          />
        </div>
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((item, index) => {
            const active = index === selected;
            const passed = index < selected;
            return (
              <li key={item.id} className="flex justify-center">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected(index)}
                  className="group flex flex-col items-center gap-3 px-1 text-center"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-[15px] w-[15px] border transition-colors duration-300 ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)]"
                        : passed
                          ? "border-[var(--accent)] bg-[var(--surface)]"
                          : "border-[var(--rule-strong)] bg-[var(--surface)] group-hover:border-[var(--ink)]"
                    }`}
                  />
                  <span
                    className={`font-display text-[9.5px] font-medium uppercase leading-tight tracking-[0.04em] [overflow-wrap:anywhere] transition-colors sm:text-[10.5px] sm:tracking-[0.1em] duration-300 ${
                      active ? "text-[var(--ink-bright)]" : "text-[var(--ink-dim)] group-hover:text-[var(--ink)]"
                    }`}
                  >
                    {item.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <StepDetail index={selected} total={steps.length} step={step} />
    </div>
  );
}

function StepDetail({ index, total, step }: { index: number; total: number; step: Step }) {
  return (
    <div className="mt-6 min-h-[7.5rem]" aria-live="polite">
      <p className="telemetry text-[var(--ink-faint)]">
        Stage {index + 1} of {total}
      </p>
      <p className="mt-2 text-[15px] font-medium text-[var(--ink-bright)]">{step.title}</p>
      <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[var(--ink)]">{step.body}</p>
    </div>
  );
}

/** Earlier single-model session against the routed, cached one. Bar length is cost. */
function CostBars() {
  const max = 1.6;
  return (
    <div className="space-y-4">
      <CostRow label="Earlier 45-minute session" value="$1.60" low={1.6} high={1.6} max={max} muted />
      <CostRow label="Routed and cached session" value="$0.40–$0.70" low={0.4} high={0.7} max={max} />
      <p className="text-[12.5px] leading-snug text-[var(--ink-dim)]">Estimated cost. A monthly cap of $10 refuses new interviews.</p>
    </div>
  );
}

function CostRow({
  label,
  value,
  low,
  high,
  max,
  muted = false,
}: {
  label: string;
  value: string;
  low: number;
  high: number;
  max: number;
  muted?: boolean;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[13.5px] text-[var(--ink)]">{label}</span>
        <span className="telemetry text-[13px] normal-case text-[var(--ink-bright)]">{value}</span>
      </div>
      <div className="relative mt-2 h-[6px] bg-[rgba(255,255,255,0.04)]" aria-hidden="true">
        <div
          className={`absolute inset-y-0 left-0 ${muted ? "bg-[var(--ink-faint)]" : "bg-[var(--accent)]"}`}
          style={{ width: `${(low / max) * 100}%` }}
        />
        {high > low && (
          <div
            className="absolute inset-y-0 bg-[repeating-linear-gradient(90deg,var(--accent)_0_2px,transparent_2px_5px)] opacity-80"
            style={{ left: `${(low / max) * 100}%`, width: `${((high - low) / max) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

const STATES = ["Extension", "Flexion", "Rep counted"] as const;

function Hysteresis({ steps }: { steps: Step[] }) {
  const [selected, setSelected] = useState(steps[0]?.id ?? "");
  const [phase, setPhase] = useState(0);
  const reduced = useReducedMotion();
  const step = steps.find((item) => item.id === selected) ?? steps[0];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => setPhase((value) => (value + 1) % STATES.length), 1100);
    return () => window.clearInterval(id);
  }, [reduced]);

  const nodes = [16, 178, 340];
  return (
    <div>
      <svg viewBox="0 0 484 118" className="block w-full" role="img" aria-label="Extension, then flexion, then rep counted, then back to extension">
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0.5 7 4 0 7.5" fill="none" stroke="var(--ink-dim)" strokeWidth="1" />
          </marker>
        </defs>
        {nodes.slice(0, -1).map((x, index) => (
          <line key={x} x1={x + 128} y1={36} x2={nodes[index + 1] - 4} y2={36} stroke="var(--ink-dim)" strokeWidth="1" markerEnd="url(#arrow)" />
        ))}
        <path d={`M${nodes[2] + 64} 56 C ${nodes[2] + 64} 104, ${nodes[0] + 64} 104, ${nodes[0] + 64} 60`} fill="none" stroke="var(--ink-dim)" strokeWidth="1" strokeDasharray="3 4" markerEnd="url(#arrow)" />
        {STATES.map((label, index) => {
          const active = reduced ? index === 2 : index === phase;
          return (
            <g key={label}>
              <rect
                x={nodes[index]}
                y={18}
                width={128}
                height={36}
                fill={active ? "rgba(214,164,108,0.14)" : "var(--surface)"}
                stroke={active ? "var(--accent)" : "var(--rule-strong)"}
                strokeWidth="1"
                style={{ transition: "fill 300ms, stroke 300ms" }}
              />
              <text
                x={nodes[index] + 64}
                y={40}
                textAnchor="middle"
                fill={active ? "var(--ink-bright)" : "var(--ink-dim)"}
                style={{ font: "500 11px var(--font-display)", letterSpacing: "0.14em", textTransform: "uppercase" }}
              >
                {label.toUpperCase()}
              </text>
            </g>
          );
        })}
        <text x={242} y={112} textAnchor="middle" fill="var(--ink-faint)" style={{ font: "10px var(--font-mono)", letterSpacing: "0.06em" }}>
          RETURN TO START BEFORE THE NEXT REP CAN COUNT
        </text>
      </svg>

      <div className="mt-5 grid gap-4 sm:grid-cols-[11rem_1fr] sm:items-start">
        <div>
          <label className="hud-label block text-[var(--ink-dim)]" htmlFor="exercise">
            Exercise
          </label>
          <div className="relative mt-2">
            <select
              id="exercise"
              className="w-full appearance-none border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-2.5 pr-8 text-[14px] text-[var(--ink-bright)] outline-none transition-colors hover:border-[var(--ink)]"
              value={step?.id}
              onChange={(event) => setSelected(event.target.value)}
            >
              {steps.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
            <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-dim)]" width="9" height="6" viewBox="0 0 9 6" aria-hidden="true">
              <path d="M0.5 0.5 4.5 5 8.5 0.5" fill="none" stroke="currentColor" />
            </svg>
          </div>
        </div>
        <p className="text-[14.5px] leading-[1.65] text-[var(--ink)]" aria-live="polite">
          {step?.body}
        </p>
      </div>
    </div>
  );
}

function ExploitChain({ steps }: { steps: Step[] }) {
  const [selected, setSelected] = useState(0);
  const dod = profile.recognition[0];
  return (
    <div>
      <ol className="relative">
        <span aria-hidden="true" className="absolute bottom-5 left-[13px] top-5 w-px bg-[var(--rule-strong)]" />
        {steps.map((item, index) => {
          const active = index === selected;
          const last = index === steps.length - 1;
          return (
            <li key={item.id} className="relative">
              <button
                type="button"
                aria-pressed={active}
                aria-expanded={active}
                onClick={() => setSelected(index)}
                className="group flex w-full items-center gap-4 py-2.5 text-left"
              >
                <span
                  aria-hidden="true"
                  className={`telemetry relative z-[1] flex h-[27px] w-[27px] shrink-0 items-center justify-center border text-[10px] transition-colors duration-300 ${
                    active
                      ? last
                        ? "border-[var(--breach)] bg-[var(--breach)] text-[#160605]"
                        : "border-[var(--accent)] bg-[var(--accent)] text-[#160f08]"
                      : "border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-dim)] group-hover:border-[var(--ink)]"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span
                  className={`text-[15px] transition-colors duration-300 ${
                    active ? "text-[var(--ink-bright)]" : "text-[var(--ink-dim)] group-hover:text-[var(--ink)]"
                  }`}
                >
                  {item.title}
                </span>
              </button>
              {active && (
                <p className="mb-2 ml-[43px] max-w-[52ch] text-[14.5px] leading-[1.65] text-[var(--ink)]">{item.body}</p>
              )}
            </li>
          );
        })}
      </ol>

      <p className="mt-6 border-t border-[var(--rule)] pt-5 text-[14px] leading-[1.6] text-[var(--ink)]">
        <span className="hud-label mr-2 text-[var(--accent)]">Also</span>
        {dod}
      </p>
    </div>
  );
}
