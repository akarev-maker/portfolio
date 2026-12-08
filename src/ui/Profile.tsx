import { useEffect, useState } from "react";
import { profile } from "../data/portfolio";
import { Drawer } from "./Drawer";
import { ArrowUpRight, Check, Copy } from "./icons";

type CopyState = "idle" | "copied" | "failed";

export function Profile({ onClose }: { onClose: () => void }) {
  const [copy, setCopy] = useState<CopyState>("idle");

  useEffect(() => {
    if (copy === "idle") return;
    const id = window.setTimeout(() => setCopy("idle"), 2200);
    return () => window.clearTimeout(id);
  }, [copy]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <Drawer labelledBy="profile-title" widthClass="md:w-[min(48rem,94vw)]" onClose={onClose}>
      <ul className="flex flex-wrap gap-1.5" aria-label="Location and focus">
        <li className="hud-chip">{profile.location}</li>
        <li className="hud-chip">{profile.headline}</li>
      </ul>
      <h2
        id="profile-title"
        className="font-display mt-4 text-[clamp(3rem,7vw,4.75rem)] font-light uppercase leading-[0.9] tracking-[0.005em] text-[var(--ink-bright)]"
      >
        {profile.name}
      </h2>
      <p className="mt-6 max-w-[40rem] text-[17px] leading-[1.6] text-[var(--ink)]">{profile.education}</p>

      <section
        aria-labelledby="contact-title"
        className="mt-10 border-y border-[var(--rule)] py-6"
      >
        <h3 id="contact-title" className="hud-label text-[var(--accent)]">
          Contact
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a
            className="font-display text-[clamp(1.35rem,2.6vw,1.75rem)] font-light tracking-[0.01em] text-[var(--ink-bright)] underline decoration-[var(--rule-strong)] hover:decoration-[var(--accent)]"
            href={`mailto:${profile.email}`}
          >
            {profile.email}
          </a>
          <button
            type="button"
            onClick={() => void copyEmail()}
            className="hud-label flex items-center gap-2 border border-[var(--rule-strong)] px-3 py-2 text-[var(--ink)] transition-colors duration-300 hover:border-[var(--ink)]"
          >
            {copy === "copied" ? <Check /> : <Copy />}
            <span aria-live="polite">
              {copy === "copied" ? "Copied" : copy === "failed" ? "Copy blocked, select the address" : "Copy"}
            </span>
          </button>
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          {profile.links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="hud-label group inline-flex items-center gap-2 py-1 text-[var(--ink)] no-underline transition-colors duration-300 hover:text-[var(--accent)]"
              >
                {link.label}
                <ArrowUpRight className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-12">
        <section aria-labelledby="skills-title">
          <h3 id="skills-title" className="hud-label text-[var(--accent)]">
            Technical skills
          </h3>
          <div className="mt-4 space-y-6">
            {profile.skills.map((group) => (
              <div key={group.domain}>
                <h4 className="text-[14px] font-medium text-[var(--ink-bright)]">{group.domain}</h4>
                <p className="mt-1.5 text-[14px] leading-[1.7] text-[var(--ink)]">{group.items.join(" · ")}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-10">
          <section aria-labelledby="recognition-title">
            <h3 id="recognition-title" className="hud-label text-[var(--accent)]">
              Recognition and training
            </h3>
            <ul className="mt-4 space-y-4">
              {profile.recognition.map((item) => (
                <li key={item} className="flex gap-3 text-[14px] leading-[1.65] text-[var(--ink)]">
                  <span aria-hidden="true" className="mt-[0.6em] block h-[5px] w-[5px] shrink-0 bg-[var(--ink-faint)]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="experience-title">
            <h3 id="experience-title" className="hud-label text-[var(--accent)]">
              Leadership and work
            </h3>
            <ul className="mt-4 space-y-5">
              {profile.experience.map((item) => (
                <li key={item.role}>
                  <p className="text-[14px] font-medium text-[var(--ink-bright)]">{item.role}</p>
                  <p className="mt-1 text-[14px] leading-[1.65] text-[var(--ink)]">{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </Drawer>
  );
}
