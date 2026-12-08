import type { Exhibit } from "../data/portfolio";
import { ExhibitDiagram, diagramTitle } from "./diagrams";
import { Drawer } from "./Drawer";
import { ArrowUpRight } from "./icons";

export function CaseStudy({ exhibit, onClose }: { exhibit: Exhibit; onClose: () => void }) {
  return (
    <Drawer labelledBy="case-title" widthClass="sm:w-[min(36rem,94vw)]" onClose={onClose}>
      <ul className="flex flex-wrap gap-1.5" aria-label="Category and year">
        <li className="hud-chip">{exhibit.kicker}</li>
        <li className="hud-chip">{exhibit.year}</li>
      </ul>
      <h2
        id="case-title"
        className="font-display mt-4 text-[clamp(2.6rem,5vw,3.75rem)] font-light uppercase leading-[0.92] tracking-[0.01em] text-[var(--ink-bright)]"
      >
        {exhibit.title}
      </h2>
      <p className="mt-6 max-w-[34rem] text-[17px] leading-[1.6] text-[var(--ink)]">{exhibit.summary}</p>

      <dl className="mt-9 grid grid-cols-2 border-t border-[var(--rule)] sm:grid-cols-3">
        {exhibit.metrics.map((metric) => (
          <div key={metric.label} className="flex flex-col-reverse justify-end border-b border-[var(--rule)] py-4 pr-4">
            <dt className="mt-1.5 text-[12.5px] leading-snug text-[var(--ink-dim)]">{metric.label}</dt>
            <dd className="telemetry text-[15px] normal-case tracking-[0.02em] text-[var(--ink-bright)]">{metric.value}</dd>
          </div>
        ))}
      </dl>

      <Section title="Problem" body={exhibit.problem} />
      <Section title="Architecture" body={exhibit.architecture} />
      <Section title="Security and reliability" body={exhibit.security} />

      <section className="mt-12" aria-labelledby="diagram-title">
        <h3 id="diagram-title" className="hud-label text-[var(--accent)]">
          {diagramTitle(exhibit.diagram.kind)}
        </h3>
        <div className="mt-4 border border-[var(--rule)] bg-[rgba(255,255,255,0.015)] p-4 sm:p-5">
          <ExhibitDiagram key={exhibit.slug} diagram={exhibit.diagram} />
        </div>
      </section>

      <ul className="mt-10 flex flex-wrap gap-2.5">
        {exhibit.links.map((link) => (
          <li key={link.href}>
            <a
              className="hud-label group inline-flex items-center gap-2.5 border border-[var(--rule-strong)] px-4 py-3 text-[var(--ink-bright)] no-underline transition-colors duration-300 hover:border-[var(--accent)] hover:text-[var(--accent)]"
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              {link.label}
              <ArrowUpRight className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </li>
        ))}
      </ul>
    </Drawer>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <section className="mt-10">
      <h3 className="hud-label text-[var(--accent)]">{title}</h3>
      <p className="mt-3 max-w-[64ch] text-[15px] leading-[1.7] text-[var(--ink)]">{body}</p>
    </section>
  );
}
