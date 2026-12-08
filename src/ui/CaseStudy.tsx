import { motion } from "framer-motion";
import type { Exhibit } from "../data/portfolio";
import { ExhibitDiagram } from "./diagrams";

export function CaseStudy({ exhibit, onClose }: { exhibit: Exhibit; onClose: () => void }) {
  return (
    <motion.aside
      data-scroll-lock
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-title"
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 28, opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-auto absolute inset-y-0 right-0 z-20 w-full overflow-y-auto border-l border-[#2a2d33] bg-[#0b0d11]/95 px-6 py-8 sm:w-[min(460px,92vw)] sm:px-8"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">
          {exhibit.kicker} · {exhibit.year}
        </p>
        <button type="button" className="text-[11px] uppercase tracking-[0.16em]" onClick={onClose}>
          Close
        </button>
      </div>
      <h2 id="case-title" className="mt-6 text-4xl font-medium tracking-[-0.03em]">
        {exhibit.title}
      </h2>
      <p className="mt-4 text-sm leading-6 text-[#d9d3c7]">{exhibit.summary}</p>
      <dl className="mt-6 grid grid-cols-1 gap-3 border-y border-[#2a2d33] py-4">
        {exhibit.metrics.map((metric) => (
          <div key={metric.label} className="flex items-baseline justify-between gap-4">
            <dt className="text-[11px] uppercase tracking-[0.14em] text-[#b7b1a6]">{metric.label}</dt>
            <dd className="font-mono text-sm text-[#e7e1d6]">{metric.value}</dd>
          </div>
        ))}
      </dl>
      <Section title="Problem" body={exhibit.problem} />
      <Section title="Architecture" body={exhibit.architecture} />
      <Section title="Security and reliability" body={exhibit.security} />
      <div className="mt-8">
        <ExhibitDiagram key={exhibit.slug} diagram={exhibit.diagram} />
      </div>
      <ul className="mt-8 flex flex-wrap gap-3">
        {exhibit.links.map((link) => (
          <li key={link.href}>
            <a
              className="inline-block border border-[#c4a574] px-3 py-2 text-[11px] uppercase tracking-[0.16em]"
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </motion.aside>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <section className="mt-6">
      <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">{title}</h3>
      <p className="mt-2 max-w-[62ch] text-sm leading-6 text-[#d9d3c7]">{body}</p>
    </section>
  );
}
