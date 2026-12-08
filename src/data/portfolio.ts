export type ExhibitSlug =
  | "morning-briefing"
  | "speakwell"
  | "repcounter"
  | "trust-boundary";

export type Diagram = {
  kind: "pipeline" | "cost" | "hysteresis" | "exploit";
  steps: { id: string; title: string; body: string }[];
};

export type Exhibit = {
  slug: ExhibitSlug;
  index: number;
  title: string;
  kicker: string;
  year: string;
  summary: string;
  problem: string;
  architecture: string;
  security: string;
  metrics: { label: string; value: string }[];
  links: { label: string; href: string }[];
  diagram: Diagram;
};

export const exhibits: readonly Exhibit[] = [
  {
    slug: "morning-briefing",
    index: 1,
    title: "Morning Briefing",
    kicker: "APPLIED AI · PIPELINE",
    year: "2026",
    summary:
      "A daily email built from 19 sources. Code fetches, groups duplicates, and ranks by coverage. Gemini may only pick story IDs it was given.",
    problem:
      "A manual scan of AI news, papers, security reporting, hackathons, and CTFs does not say which story actually mattered. A model that writes the whole email can invent a link or skip the send when it stalls.",
    architecture:
      "GitHub Actions fetches each source on its own. Duplicates merge with TF-IDF cosine similarity at 0.25 and union-find. Coverage, the number of outlets in a group, is the rank. Gemini returns story IDs and one sentence each. If every model fails, the coverage ranking ships instead.",
    security:
      "Gemini is restricted to validated story IDs. Untrusted HTML is stripped on the way in and escaped on the way out. URLs must be http or https, which also rejects tricks like a javascript scheme. The sent log is written only after the email goes out.",
    metrics: [
      { label: "Scheduled runs delivered", value: "128/133" },
      { label: "Duplicate threshold", value: "0.25 TF-IDF" },
      { label: "Offline tests", value: "92" },
    ],
    links: [
      { label: "GitHub", href: "https://github.com/akarev-maker/Morning-Briefing" },
    ],
    diagram: {
      kind: "pipeline",
      steps: [
        {
          id: "fetch",
          title: "Fetch",
          body: "Each of the 19 sources fails alone. A source that returns nothing is reported in the footer instead of looking like a quiet success.",
        },
        {
          id: "dedupe",
          title: "Deduplicate",
          body: "Headlines and summaries become TF-IDF vectors. Pairs at or above 0.25 merge, and union-find pulls in the rest of the chain.",
        },
        {
          id: "cve",
          title: "Tag CVEs",
          body: "CVE IDs in the story text are checked against CISA KEV and a public index of proof-of-concept exploit code.",
        },
        {
          id: "edit",
          title: "Edit",
          body: "Gemini may choose only from the candidate IDs. Models are tried in order with a 90-second timeout. Coverage ranking is the fallback.",
        },
        {
          id: "render",
          title: "Render and send",
          body: "Titles and links always come from the fetched data. HTML is escaped. The sent log is saved only after Gmail accepts the message.",
        },
      ],
    },
  },
  {
    slug: "speakwell",
    index: 2,
    title: "SpeakWell",
    kicker: "APPLIED AI · VOICE",
    year: "2025–2026",
    summary:
      "A local mock interview you do out loud. The server owns the phases and the clock. The model only writes the next thing the interviewer says.",
    problem:
      "A voice interviewer that also decides the structure will wander off topic, switch language, or end early. Sending every phase to the strongest model also makes a 45-minute session expensive.",
    architecture:
      "FastAPI and SQLite store progress. A director on the server sets the phase, the time budget, and when to move on. The interviewer model writes the reply, and the reply is checked before it is spoken. Grading keeps a quote only when that quote appears in the transcript.",
    security:
      "Audio is transcribed with store=false and is not written to disk. The API key stays in a git-ignored env file. The app listens on 127.0.0.1 and rejects cross-site requests. A monthly budget cap refuses new interviews at $10.",
    metrics: [
      { label: "Earlier 45-minute estimate", value: "$1.60" },
      { label: "Routed 45-minute estimate", value: "$0.40–$0.70" },
      { label: "Cached interviewer brief", value: "4,000-token" },
      { label: "Monthly budget cap", value: "$10" },
    ],
    links: [{ label: "GitHub", href: "https://github.com/akarev-maker/SpeakWell" }],
    diagram: {
      kind: "cost",
      steps: [
        {
          id: "plan",
          title: "Plan",
          body: "Argon writes a hidden plan once, from a curated topic. It is the expensive model, and it does not run on every turn.",
        },
        {
          id: "turn",
          title: "Interview turn",
          body: "Flash writes the reply. Intro and closing small talk use Flash-Lite. The 4,000-token interviewer brief is cached and billed at a tenth of the price on later turns.",
        },
        {
          id: "grade",
          title: "Grade",
          body: "Argon grades against the rubric. Filler counts and timestamps come from the transcript, so a quote that was never said is dropped.",
        },
      ],
    },
  },
  {
    slug: "repcounter",
    index: 3,
    title: "RepCounter AI",
    kicker: "COMPUTER VISION · WEB",
    year: "2026",
    summary:
      "Counts reps in the browser. The video stays on the device. A state machine with hysteresis ignores pose jitter that would otherwise look like extra reps.",
    problem:
      "A pose landmark that flickers at the bottom of a curl will count a rep that did not happen. Uploading the video to count it also throws away the privacy of a workout filmed at home.",
    architecture:
      "MediaPipe Pose Landmarker runs at 15 fps, WebGL with a CPU fallback. Joint angles are median-smoothed, then a three-state machine waits for a full extension, a full bend, and a return before a rep counts. Low-confidence frames pause instead of guessing.",
    security:
      "Nothing is uploaded. The camera recording has no microphone. GitHub Pages deploys are gated on lint, 107 unit tests, and a successful build, and only the deploy job can publish.",
    metrics: [
      { label: "Shoulder press, exact match", value: "50/60 sets" },
      { label: "Lateral raise, exact match", value: "43/56 sets" },
      { label: "Unit tests gating deploy", value: "107" },
    ],
    links: [
      { label: "Live demo", href: "https://repcounterai.com/" },
      { label: "GitHub", href: "https://github.com/akarev-maker/RepCounter" },
    ],
    diagram: {
      kind: "hysteresis",
      steps: [
        {
          id: "curl",
          title: "Curl",
          body: "Elbow angle. Bent at 70° or below, straight at 150° or above. Each arm is tracked, and an uneven set is flagged.",
        },
        {
          id: "squat",
          title: "Squat",
          body: "A rep counts at a 15% hip drop once you stand back up. Reps that never reach 35% still count and are marked go deeper. Standing height stays locked for the clip.",
        },
        {
          id: "lateral-raise",
          title: "Lateral raise",
          body: "Shoulder angle. Arm down at 35° or below, raised at 60° or above, then back down.",
        },
        {
          id: "shoulder-press",
          title: "Shoulder press",
          body: "Elbow angle, both arms. Dumbbells at the shoulders at 100° or below, pressed overhead at 145° or above, then back down.",
        },
        {
          id: "pull-up",
          title: "Pull-up",
          body: "Elbow angle, both arms. Straight at 140° or above, bent at 90° or below, then back to straight.",
        },
      ],
    },
  },
  {
    slug: "trust-boundary",
    index: 4,
    title: "Trust Boundary",
    kicker: "OFFENSIVE SECURITY · RESEARCH",
    year: "2026",
    summary:
      "A public Department of Defense disclosure, and a postmortem of a relay that revealed a block before the proposer was bound to it.",
    problem:
      "MEV-Boost promises a proposer will not see a block until they commit to it. That promise lived in relay software. A signed but invalid header was enough to get the payload anyway.",
    architecture:
      "The write-up reconstructs the chain from 18 primary sources: a commit-reveal promise, Sybil positioning so a slot would arrive, a malformed header that failed open, and a second valid block that reordered the revealed trades. The relay flaw scores CVSS 8.2, which still underprices a twelve-second transfer of $25 million.",
    security:
      "Test trust assumptions, not just inputs. Fail-open is a disclosure risk, not only a stability risk. Positioning attacks are a real threat model when a privileged role is assumed to be random. On-chain visibility is not identification. Exploitation and legal liability are separate: the first trial ended in a mistrial, and the write-up treats the conduct as alleged.",
    metrics: [
      { label: "Relay flaw", value: "CVSS 8.2" },
      { label: "Primary sources", value: "18" },
      { label: "Alleged transfer", value: "$25 million" },
    ],
    links: [
      {
        label: "Medium",
        href: "https://medium.com/@akarev7/the-25-million-trust-boundary-a-technical-post-mortem-of-the-peraire-bueno-mev-boost-exploit-e3ee3e41fe95",
      },
      { label: "HackerOne", href: "https://hackerone.com/akarevsec" },
    ],
    diagram: {
      kind: "exploit",
      steps: [
        {
          id: "promise",
          title: "Commit-reveal promise",
          body: "A proposer signs a blinded header. The relay is supposed to reveal the transactions only after that commitment is real.",
        },
        {
          id: "sybil",
          title: "Sybil positioning",
          body: "Enough validators turn a rare proposer slot into a likely one. The slot is known when the epoch starts, so the wait is patient rather than lucky.",
        },
        {
          id: "fail-open",
          title: "Malformed header fail-open",
          body: "A correctly signed header with a zeroed parent hash and state root was rejected by the network and still unlocked the payload.",
        },
        {
          id: "reorder",
          title: "$25M reorder",
          body: "The revealed bundles were rebuilt into a second, valid block. The decoy header never landed. The transfer took about twelve seconds.",
        },
      ],
    },
  },
];

export const profile = {
  name: "Andrew Karev",
  email: "andrewkarev7@gmail.com",
  headline: "Applied AI & Security",
  school: "University of Massachusetts Amherst",
  location: "Bedford, MA",
  education:
    "B.S. in Computer Engineering, University of Massachusetts Amherst, expected May 2029. GPA 3.88 / 4.00.",
  skills: [
    {
      domain: "Applied AI / LLM",
      items: [
        "Gemini API",
        "GitHub Models",
        "prompt design",
        "structured JSON output",
        "hybrid deterministic and LLM pipelines",
      ],
    },
    {
      domain: "Offensive & Defensive Security",
      items: [
        "web application testing",
        "Burp Suite",
        "OWASP ZAP",
        "SQL injection",
        "XSS",
        "SSRF",
        "IDOR",
        "Elastic SIEM",
        "CVSS",
        "NVD and CISA KEV",
      ],
    },
    {
      domain: "Languages & Delivery",
      items: [
        "Python",
        "TypeScript",
        "JavaScript",
        "SQL",
        "Bash",
        "FastAPI",
        "React",
        "GitHub Actions",
        "pytest",
        "Vitest",
      ],
    },
  ],
  recognition: [
    "U.S. Department of Defense Vulnerability Disclosure Program: public recognition for a responsibly reported vulnerability.",
    "Hack The Box Academy: completed the Web Penetration Tester path, 20 modules and skills assessments, and the CJCA track.",
    "UMass Cybersecurity Club: taught a SQL injection workshop for 12 members and competed in 5+ capture-the-flag events.",
  ],
  experience: [
    {
      role: "UMass Cybersecurity Club",
      detail: "Member, 2025–present. Led the SQL injection workshop and competed in capture-the-flag events.",
    },
    {
      role: "Carleton-Willard Village",
      detail: "Lead server and food runner, 2023–2026. Led eight servers through high-volume dining service.",
    },
  ],
  links: [
    { label: "GitHub", href: "https://github.com/akarev-maker" },
    { label: "LinkedIn", href: "https://linkedin.com/in/andrew-karev1" },
    { label: "HackerOne", href: "https://hackerone.com/akarevsec" },
    { label: "Medium", href: "https://medium.com/@akarev7" },
  ],
};

const bySlug = new Map(exhibits.map((exhibit) => [exhibit.slug, exhibit]));

export function exhibitBySlug(slug: ExhibitSlug): Exhibit {
  const exhibit = bySlug.get(slug);
  if (!exhibit) {
    throw new Error(`Unknown exhibit: ${slug}`);
  }
  return exhibit;
}
