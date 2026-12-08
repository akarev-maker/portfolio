import { useState } from "react";
import { profile } from "../data/portfolio";

export function Profile({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    await navigator.clipboard.writeText(profile.email);
    setCopied(true);
  }

  return (
    <section
      data-scroll-lock
      className="pointer-events-auto absolute inset-y-0 right-0 z-20 w-full overflow-y-auto bg-[#0b0d11]/95 px-6 py-16 md:w-[min(680px,94vw)] md:px-10"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">{profile.location}</p>
        <button type="button" className="text-[11px] uppercase tracking-[0.16em]" onClick={onClose}>
          Close
        </button>
      </div>
      <h2 className="mt-4 text-5xl font-medium tracking-[-0.04em]">{profile.name}</h2>
      <p className="mt-3 text-sm uppercase tracking-[0.16em] text-[#d9d3c7]">{profile.headline}</p>
      <p className="mt-6 max-w-[62ch] text-sm leading-6 text-[#d9d3c7]">{profile.education}</p>
      <p className="mt-2 text-sm text-[#b7b1a6]">{profile.school}</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a className="font-mono text-sm" href={`mailto:${profile.email}`}>
          {profile.email}
        </a>
        <button type="button" className="border border-[#2a2d33] px-3 py-1.5 text-[11px] uppercase tracking-[0.16em]" onClick={() => void copyEmail()}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <ul className="mt-4 flex flex-wrap gap-4 text-[11px] uppercase tracking-[0.16em]">
        {profile.links.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noreferrer">
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-10 space-y-6">
        {profile.skills.map((group) => (
          <section key={group.domain}>
            <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">{group.domain}</h3>
            <p className="mt-2 max-w-[62ch] text-sm leading-6 text-[#d9d3c7]">{group.items.join(", ")}</p>
          </section>
        ))}
      </div>

      <section className="mt-10">
        <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">Recognition</h3>
        <ul className="mt-3 space-y-3">
          {profile.recognition.map((item) => (
            <li key={item} className="max-w-[62ch] text-sm leading-6 text-[#d9d3c7]">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#c4a574]">Experience</h3>
        <ul className="mt-3 space-y-4">
          {profile.experience.map((item) => (
            <li key={item.role}>
              <p className="text-sm text-[#e7e1d6]">{item.role}</p>
              <p className="mt-1 max-w-[62ch] text-sm leading-6 text-[#d9d3c7]">{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
