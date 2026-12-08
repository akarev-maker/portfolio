import { describe, expect, it } from "vitest";
import { exhibitBySlug, exhibits, profile } from "./portfolio";

function metricBlob(slug: (typeof exhibits)[number]["slug"]) {
  return exhibitBySlug(slug).metrics.map((metric) => `${metric.label} ${metric.value}`).join(" ");
}

describe("portfolio content", () => {
  it("lists the four exhibits in order", () => {
    expect(exhibits.map((exhibit) => exhibit.slug)).toEqual([
      "morning-briefing",
      "speakwell",
      "repcounter",
      "trust-boundary",
    ]);
  });

  it("keeps Morning Briefing facts and the five pipeline stages", () => {
    const exhibit = exhibitBySlug("morning-briefing");
    const metrics = metricBlob("morning-briefing");
    expect(metrics).toContain("128/133");
    expect(metrics).toContain("0.25");
    expect(metrics).toContain("92");
    expect(exhibit.links.map((link) => link.href)).toContain(
      "https://github.com/akarev-maker/Morning-Briefing",
    );
    expect(exhibit.diagram.steps.map((step) => step.title)).toEqual([
      "Fetch",
      "Deduplicate",
      "Tag CVEs",
      "Edit",
      "Render and send",
    ]);
  });

  it("keeps SpeakWell cost figures and model routing", () => {
    const exhibit = exhibitBySlug("speakwell");
    const metrics = metricBlob("speakwell");
    expect(metrics).toContain("$1.60");
    expect(metrics).toContain("$0.40–$0.70");
    expect(metrics).toContain("4,000-token");
    expect(metrics).toContain("$10");
    expect(exhibit.links.map((link) => link.href)).toContain(
      "https://github.com/akarev-maker/SpeakWell",
    );
    expect(exhibit.diagram.steps.map((step) => step.title)).toEqual([
      "Plan",
      "Interview turn",
      "Grade",
    ]);
    const bodies = exhibit.diagram.steps.map((step) => step.body).join(" ");
    expect(bodies).toContain("Argon");
    expect(bodies).toContain("Flash");
    expect(bodies).toContain("Flash-Lite");
  });

  it("keeps RepCounter accuracy, links, and exercise thresholds", () => {
    const exhibit = exhibitBySlug("repcounter");
    const metrics = metricBlob("repcounter");
    expect(metrics).toContain("50/60");
    expect(metrics).toContain("43/56");
    expect(metrics).toContain("107");
    expect(exhibit.links.map((link) => link.href)).toEqual(
      expect.arrayContaining([
        "https://repcounterai.com/",
        "https://github.com/akarev-maker/RepCounter",
      ]),
    );
    const lines = exhibit.diagram.steps.map((step) => `${step.title} ${step.body}`).join("\n");
    expect(lines).toContain("Curl");
    expect(lines).toContain("70°");
    expect(lines).toContain("150°");
    expect(lines).toContain("Squat");
    expect(lines).toContain("15%");
    expect(lines).toContain("35%");
    expect(lines).toContain("Lateral raise");
    expect(lines).toContain("35°");
    expect(lines).toContain("60°");
    expect(lines).toContain("Shoulder press");
    expect(lines).toContain("100°");
    expect(lines).toContain("145°");
    expect(lines).toContain("Pull-up");
    expect(lines).toContain("90°");
    expect(lines).toContain("140°");
    expect(exhibit.title).toBe("RepCounter AI");
  });

  it("keeps the trust-boundary research and five takeaways", () => {
    const exhibit = exhibitBySlug("trust-boundary");
    const metrics = metricBlob("trust-boundary");
    expect(metrics).toContain("CVSS 8.2");
    expect(metrics).toContain("18");
    expect(metrics).toContain("$25 million");
    expect(exhibit.links.map((link) => link.href)).toEqual(
      expect.arrayContaining([
        "https://medium.com/@akarev7/the-25-million-trust-boundary-a-technical-post-mortem-of-the-peraire-bueno-mev-boost-exploit-e3ee3e41fe95",
        "https://hackerone.com/akarevsec",
      ]),
    );
    expect(exhibit.diagram.steps.map((step) => step.title)).toEqual([
      "Commit-reveal promise",
      "Sybil positioning",
      "Malformed header fail-open",
      "$25M reorder",
    ]);
    for (const title of [
      "Test trust assumptions",
      "Fail-open is a disclosure risk",
      "Positioning attacks",
      "On-chain visibility is not identification",
      "Exploitation and legal liability are separate",
    ]) {
      expect(exhibit.security).toContain(title);
    }
  });

  it("keeps the profile factual and free of a public resume download", () => {
    expect(profile.email).toBe("andrewkarev7@gmail.com");
    expect(profile.education).toContain("3.88");
    expect(profile.education).toContain("May 2029");
    expect(profile.location).toBe("Bedford, MA");
    expect(profile.skills.map((group) => group.domain)).toEqual([
      "Applied AI / LLM",
      "Offensive & Defensive Security",
      "Languages & Delivery",
    ]);
    const recognition = profile.recognition.join(" ");
    expect(recognition).toContain("Department of Defense");
    expect(recognition).toContain("20 modules");
    expect(recognition).toContain("12 members");
    const experience = profile.experience.map((item) => `${item.role} ${item.detail}`).join(" ");
    expect(experience).toContain("Cybersecurity Club");
    expect(experience).toMatch(/eight servers|8 servers/);
    expect(profile.links.map((link) => link.href)).toEqual(
      expect.arrayContaining([
        "https://github.com/akarev-maker",
        "https://linkedin.com/in/andrew-karev1",
        "https://hackerone.com/akarevsec",
        "https://medium.com/@akarev7",
      ]),
    );

    const serialized = JSON.stringify({ exhibits, profile });
    expect(serialized).not.toMatch(/\d{3}[-. ]\d{3}[-. ]\d{4}/);
    const labels = [
      ...exhibits.flatMap((exhibit) => exhibit.links.map((link) => link.label)),
      ...profile.links.map((link) => link.label),
    ];
    expect(labels.some((label) => /resume/i.test(label))).toBe(false);
  });
});
