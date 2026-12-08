import { useState } from "react";
import type { Diagram } from "../data/portfolio";

export function ExhibitDiagram({ diagram }: { diagram: Diagram }) {
  const [selected, setSelected] = useState(diagram.steps[0]?.id ?? "");
  const step = diagram.steps.find((item) => item.id === selected) ?? diagram.steps[0];

  if (diagram.kind === "hysteresis") {
    return (
      <div>
        <StateRow />
        <label className="mt-5 block text-[11px] uppercase tracking-[0.18em] text-[#c4a574]" htmlFor="exercise">
          Exercise
        </label>
        <select
          id="exercise"
          className="mt-2 w-full border border-[#2a2d33] bg-[#101216] px-3 py-2 text-sm text-[#e7e1d6]"
          value={step?.id}
          onChange={(event) => setSelected(event.target.value)}
        >
          {diagram.steps.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <p className="mt-4 text-sm leading-6 text-[#d9d3c7]">{step?.body}</p>
      </div>
    );
  }

  return (
    <div>
      {diagram.kind === "cost" && (
        <div className="mb-5 grid grid-cols-2 gap-4 border-y border-[#2a2d33] py-4">
          <p className="text-sm leading-6 text-[#d9d3c7]">
            Earlier 45-minute session
            <span className="mt-1 block font-mono text-[#e7e1d6]">$1.60</span>
          </p>
          <p className="text-sm leading-6 text-[#d9d3c7]">
            Routed, cached session
            <span className="mt-1 block font-mono text-[#e7e1d6]">$0.40–$0.70</span>
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {diagram.steps.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === step?.id}
            className={`border px-3 py-1.5 text-left text-[11px] uppercase tracking-[0.14em] ${
              item.id === step?.id
                ? "border-[#c4a574] text-[#e7e1d6]"
                : "border-[#2a2d33] text-[#b7b1a6]"
            }`}
            onClick={() => setSelected(item.id)}
          >
            {index + 1}. {item.title}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm leading-6 text-[#d9d3c7]">{step?.body}</p>
    </div>
  );
}

function StateRow() {
  const states = ["Extension", "Flexion", "Rep counted"];
  return (
    <ol className="flex items-center gap-3 text-[11px] uppercase tracking-[0.16em] text-[#e7e1d6]">
      {states.map((state, index) => (
        <li key={state} className="flex items-center gap-3">
          <span>{state}</span>
          {index < states.length - 1 && (
            <svg width="28" height="8" viewBox="0 0 28 8" aria-hidden="true">
              <path d="M0 4h24M20 1l4 3-4 3" fill="none" stroke="#c4a574" strokeWidth="1" />
            </svg>
          )}
        </li>
      ))}
    </ol>
  );
}
