import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const README_PATH = path.join(ROOT_DIR, "README.md");
const OUT_DIR = path.join(ROOT_DIR, "assets", "generated");

const USERNAME = process.env.GITHUB_USERNAME || "Ghala0-0";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";

// Exact botanical palette from the reference design
const THEME = {
  canvas: "#113224",
  card: "#1B4332",
  cardBorder: "#265943",
  divider: "#285541",
  pink: "#F4A7B9",
  pinkLight: "#FBD0DB",
  pinkDeep: "#E689A2",
  cream: "#F5EFE6",
  sage: "#8CB89F",
  vine: "#7EC892",
  vineDark: "#4B9466",
  gridEmpty: "#183C2D",
  gridVine: "#295C46",
  gridSage: "#4C8C68",
};

function escXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

async function ghFetch(endpoint) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ghala-profile-sync",
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  const res = await fetch(`https://api.github.com${endpoint}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${endpoint} failed with HTTP ${res.status}`);
  }
  return res.json();
}

async function fetchContributionDays() {
  try {
    const res = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
      headers: { "User-Agent": "ghala-profile-sync" },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g)];
    return matches
      .map((m) => ({ date: m[1], level: Number(m[2]) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

/**
 * Render the top seamless forest-green botanical hero + "A little about me" + "My garden of projects" heading.
 */
function buildHeaderSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 520" width="840" height="520" role="img" aria-label="Ghala — Computer Science, AI, Creative Development">
  <defs>
    <!-- Cute Layered Blush Rose (matching reference style) -->
    <g id="ref-rose">
      <path d="M-26,-4 C-28,-22 -8,-30 6,-24 C22,-28 32,-10 26,6 C30,22 10,30 -6,24 C-22,26 -32,12 -26,-4 Z" fill="#F8B6C8"/>
      <path d="M-19,-3 C-20,-15 -5,-21 5,-17 C16,-19 23,-7 18,4 C20,15 6,21 -5,17 C-16,18 -22,8 -19,-3 Z" fill="#F39BB3" stroke="#FCE0E8" stroke-width="1.6"/>
      <path d="M-11,-2 C-11,-10 2,-13 8,-7 C14,-1 8,10 -2,9 C-10,8 -11,-1 -4,-4 C2,-7 7,-1 4,4 C1,7 -4,5 -4,1" fill="none" stroke="#FFF1F5" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g id="ref-leaf">
      <path d="M0,0 C10,-12 26,-10 38,0 C26,10 10,12 0,0 Z" fill="${THEME.vine}"/>
      <path d="M3,0 L31,0" stroke="#5AA974" stroke-width="1.2" opacity="0.6"/>
    </g>
  </defs>

  <style>
    .font-main { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
    .sway { transform-origin: 420px 100px; animation: gentleSway 7s ease-in-out infinite; }
    @keyframes gentleSway {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-2.5px); }
    }
    @media (prefers-reduced-motion: reduce) { .sway { animation: none; } }
  </style>

  <!-- Seamless Forest Green Canvas (rounded top corners) -->
  <path d="M24,0 H816 A24,24 0 0 1 840,24 V520 H0 V24 A24,24 0 0 1 24,0 Z" fill="${THEME.canvas}"/>

  <!-- Vine & Rose Garland Weaving Behind/Around "Ghala" -->
  <g class="sway">
    <!-- Flowing Sage Vines -->
    <path d="M72,188 C132,162 178,104 236,78 C294,158 378,202 474,178 C544,160 582,86 646,66 C704,92 742,74 786,52" fill="none" stroke="${THEME.vine}" stroke-width="4" stroke-linecap="round"/>
    <path d="M124,196 C158,154 176,120 198,94" fill="none" stroke="${THEME.vine}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M674,186 C672,148 682,116 704,88" fill="none" stroke="${THEME.vine}" stroke-width="3.4" stroke-linecap="round"/>

    <!-- Leaves -->
    <use href="#ref-leaf" transform="translate(116, 178) rotate(-140) scale(0.95)"/>
    <use href="#ref-leaf" transform="translate(132, 168) rotate(-32) scale(0.9)"/>
    <use href="#ref-leaf" transform="translate(210, 74) rotate(-25) scale(1.05)"/>
    <use href="#ref-leaf" transform="translate(342, 66) rotate(-135) scale(0.85)"/>
    <use href="#ref-leaf" transform="translate(498, 62) rotate(-78) scale(1.05)"/>
    <use href="#ref-leaf" transform="translate(550, 96) rotate(-18) scale(0.95)"/>
    <use href="#ref-leaf" transform="translate(684, 152) rotate(-132) scale(1.0)"/>
    <use href="#ref-leaf" transform="translate(692, 146) rotate(-36) scale(0.95)"/>
    <use href="#ref-leaf" transform="translate(744, 72) rotate(-142) scale(0.85)"/>
    <use href="#ref-leaf" transform="translate(758, 66) rotate(-42) scale(0.85)"/>

    <!-- Back Roses -->
    <use href="#ref-rose" transform="translate(148, 92) scale(1.45)"/>
    <use href="#ref-rose" transform="translate(680, 84) scale(1.32)"/>
    <use href="#ref-rose" transform="translate(242, 168) scale(0.82)"/>
    <use href="#ref-rose" transform="translate(772, 172) scale(0.76)"/>
  </g>

  <!-- Large Warm Cream "Ghala" Title -->
  <text x="420" y="152" text-anchor="middle" class="font-main" font-size="108" font-weight="500" letter-spacing="2" fill="${THEME.cream}">Ghala</text>

  <!-- Foreground Overlapping Roses (exactly like reference) -->
  <g class="sway">
    <use href="#ref-rose" transform="translate(384, 72) scale(0.88)"/>
    <use href="#ref-rose" transform="translate(528, 162) scale(0.94)"/>
  </g>

  <!-- Subtitle -->
  <text x="420" y="236" text-anchor="middle" class="font-main" font-size="25" font-weight="500" fill="${THEME.cream}">
    Computer Science · AI · Creative Development
  </text>

  <!-- Divider 1 -->
  <line x1="48" y1="278" x2="792" y2="278" stroke="${THEME.divider}" stroke-width="1.5"/>

  <!-- Section: A little about me -->
  <text x="420" y="324" text-anchor="middle" class="font-main" font-size="34" font-weight="700" fill="${THEME.pink}">
    A little about me
  </text>
  <text x="420" y="362" text-anchor="middle" class="font-main" font-size="20" font-weight="400" fill="${THEME.cream}">
    Growing ideas into something beautiful through code.
  </text>

  <!-- Portfolio Pill Button -->
  <g transform="translate(420, 398)">
    <rect x="-132" y="-18" width="264" height="36" rx="18" fill="${THEME.card}" stroke="${THEME.pink}" stroke-width="1.2"/>
    <text x="0" y="5" text-anchor="middle" class="font-main" font-size="14.5" font-weight="600" fill="${THEME.pinkLight}">
      ✿ Visit RoseForge Portfolio ↗
    </text>
  </g>

  <!-- Divider 2 -->
  <line x1="48" y1="442" x2="792" y2="442" stroke="${THEME.divider}" stroke-width="1.5"/>

  <!-- Section Heading: My garden of projects -->
  <text x="420" y="494" text-anchor="middle" class="font-main" font-size="34" font-weight="700" fill="${THEME.pink}">
    My garden of projects
  </text>
</svg>`;
}

/**
 * Render one clickable project tile matching the exact rounded pine-green card + pink rosebud icon.
 */
function buildProjectCardSvg({ title, subtitle, meta, side }) {
  const padLeft = side === "left" ? 36 : 12;
  const padRight = side === "left" ? 12 : 36;
  const cardW = 420 - padLeft - padRight;

  // Split long titles cleanly across 2 lines if needed
  const words = title.split(" ");
  let line1 = title;
  let line2 = "";
  if (title.length > 16 && words.length > 1) {
    const mid = Math.ceil(words.length / 2);
    line1 = words.slice(0, mid).join(" ");
    line2 = words.slice(mid).join(" ");
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 236" width="420" height="236" role="img" aria-label="${escXml(title)} — ${escXml(subtitle)}">
  <style>
    .font-main { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  </style>

  <!-- Seamless Outer Canvas -->
  <rect x="0" y="0" width="420" height="236" fill="${THEME.canvas}"/>

  <!-- Lifted Forest Green Card -->
  <rect x="${padLeft}" y="12" width="${cardW}" height="212" rx="18" fill="${THEME.card}" stroke="${THEME.cardBorder}" stroke-width="1.2"/>

  <!-- Cute Pink Line-Art Rosebud Icon (top-left) -->
  <g transform="translate(${padLeft + 34}, 48)" fill="none" stroke="${THEME.pink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="0" cy="-6" r="5"/>
    <circle cx="-6" cy="-1" r="4.5"/>
    <circle cx="6" cy="-1" r="4.5"/>
    <circle cx="-4" cy="5" r="4.2"/>
    <circle cx="4" cy="5" r="4.2"/>
    <circle cx="0" cy="0" r="3" fill="${THEME.card}"/>
    <line x1="0" y1="9" x2="0" y2="22"/>
    <path d="M0,18 C-7,18 -10,13 -8,11 C-5,11 -2,14 0,18 Z"/>
    <path d="M0,18 C7,18 10,13 8,11 C5,11 2,14 0,18 Z"/>
  </g>

  <!-- Clickable Arrow Pill (top-right) -->
  <g transform="translate(${padLeft + cardW - 34}, 44)">
    <circle cx="0" cy="0" r="14" fill="${THEME.canvas}" stroke="${THEME.cardBorder}" stroke-width="1"/>
    <path d="M-4,4 L4,-4 M-2,-4 H4 V2" fill="none" stroke="${THEME.pink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>

  <!-- Card Title -->
  <text x="${padLeft + 24}" y="112" class="font-main" font-size="24" font-weight="600" fill="${THEME.cream}">${escXml(line1)}</text>
  ${line2 ? `<text x="${padLeft + 24}" y="140" class="font-main" font-size="24" font-weight="600" fill="${THEME.cream}">${escXml(line2)}</text>` : ""}

  <!-- Subtitle -->
  <text x="${padLeft + 24}" y="${line2 ? 170 : 148}" class="font-main" font-size="15.5" font-weight="400" fill="${THEME.sage}">${escXml(subtitle)}</text>

  <!-- Live Auto-Synced Metadata (language + stars) -->
  <text x="${padLeft + 24}" y="202" class="font-main" font-size="13.5" font-weight="500" fill="${THEME.pink}">${escXml(meta)}</text>
</svg>`;
}

/**
 * Render the "Growing every day" honest Botanical Toolkit & Live Garden Summary panel.
 */
function buildGrowingGardenSvg({ totalRepos, totalStars, activeDays }) {
  const row1 = ["TypeScript", "Python", "C++20", "PHP 8.2", "HTML5 / CSS3", "SQL"];
  const row2 = ["Next.js", "Three.js", "WebGL", "Flask", "MySQL", "Jupyter"];

  const renderPillRow = (items, y) => {
    const gap = 12;
    const widths = items.map((t) => Math.max(82, t.length * 9 + 34));
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    let x = Math.round((840 - totalW) / 2);

    return items
      .map((label, i) => {
        const w = widths[i];
        const cx = x + w / 2;
        const pill = [
          `<g>`,
          `  <rect x="${x}" y="${y}" width="${w}" height="34" rx="17" fill="${THEME.card}" stroke="${THEME.cardBorder}" stroke-width="1.2"/>`,
          `  <circle cx="${x + 15}" cy="${y + 17}" r="3.2" fill="${i % 2 === 0 ? THEME.pink : THEME.vine}"/>`,
          `  <text x="${cx + 5}" y="${y + 22}" text-anchor="middle" class="font-main" font-size="14" font-weight="500" fill="${THEME.cream}">${escXml(label)}</text>`,
          `</g>`,
        ].join("\n    ");
        x += w + gap;
        return pill;
      })
      .join("\n    ");
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 310" width="840" height="310" role="img" aria-label="Growing every day — Skills, credentials, and live GitHub garden">
  <style>
    .font-main { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  </style>

  <!-- Seamless Forest Green Canvas (rounded bottom corners) -->
  <path d="M0,0 H840 V286 A24,24 0 0 1 816,310 H24 A24,24 0 0 1 0,286 Z" fill="${THEME.canvas}"/>

  <!-- Subtle Divider -->
  <line x1="48" y1="16" x2="792" y2="16" stroke="${THEME.divider}" stroke-width="1.5"/>

  <!-- Heading -->
  <text x="420" y="68" text-anchor="middle" class="font-main" font-size="34" font-weight="700" fill="${THEME.pink}">
    Growing every day
  </text>

  <!-- Honest Botanical Toolkit Pills -->
  <g>
    ${renderPillRow(row1, 96)}
    ${renderPillRow(row2, 144)}
  </g>

  <!-- Delicate Botanical Rose & Vine Flourish -->
  <g transform="translate(420, 212)">
    <line x1="-220" y1="0" x2="-28" y2="0" stroke="${THEME.divider}" stroke-width="1.5"/>
    <line x1="28" y1="0" x2="220" y2="0" stroke="${THEME.divider}" stroke-width="1.5"/>
    <path d="M-24,0 C-18,-8 -10,-7 -6,0 C-10,7 -18,8 -24,0 Z" fill="${THEME.vine}"/>
    <path d="M24,0 C18,-8 10,-7 6,0 C10,7 18,8 24,0 Z" fill="${THEME.vine}"/>
    <circle cx="0" cy="0" r="8" fill="${THEME.pink}"/>
    <path d="M-3,-1 C-3,-4 3,-4 3,-1 C4,2 0,4 -2,2" fill="none" stroke="#FFF1F5" stroke-width="1.3" stroke-linecap="round"/>
  </g>

  <!-- Honest Caption & Live Auto-Synced Stats -->
  <text x="420" y="252" text-anchor="middle" class="font-main" font-size="18" font-weight="400" fill="${THEME.cream}">
    Every project is a little more growth.
  </text>
  <text x="420" y="282" text-anchor="middle" class="font-main" font-size="14" font-weight="500" fill="${THEME.sage}">
    ✿ ${totalRepos} public repos · ★ ${totalStars} stars · 15 Coursera credentials · ${activeDays} active days ✿
  </text>
</svg>`;
}

function replaceSection(content, marker, replacement) {
  const startTag = `<!-- ${marker}:START -->`;
  const endTag = `<!-- ${marker}:END -->`;
  const startIdx = content.indexOf(startTag);
  const endIdx = content.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Markers ${startTag} / ${endTag} not found in README.md`);
  }
  return `${content.slice(0, startIdx + startTag.length)}\n${replacement}\n${content.slice(endIdx)}`;
}

function formatEvent(ev) {
  const repoName = ev.repo?.name || "";
  const repoUrl = `https://github.com/${repoName}`;
  const shortRepo = repoName.replace(`${USERNAME}/`, "");
  const date = formatDate(ev.created_at);

  switch (ev.type) {
    case "PushEvent": {
      const count = ev.payload?.commits?.length || ev.payload?.size || 1;
      return `| ✿ Pushed **${count}** ${count === 1 ? "commit" : "commits"} to [**${shortRepo}**](${repoUrl}) | ${date} |`;
    }
    case "CreateEvent":
      return `| ✿ Created ${ev.payload?.ref_type || "repository"} in [**${shortRepo}**](${repoUrl}) | ${date} |`;
    case "WatchEvent":
      return `| ★ Starred [**${repoName}**](${repoUrl}) | ${date} |`;
    case "PullRequestEvent":
      return `| ✿ ${ev.payload?.action || "Updated"} PR in [**${shortRepo}**](${repoUrl}) | ${date} |`;
    default:
      return null;
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const [user, repos, events, contribDays] = await Promise.all([
    ghFetch(`/users/${USERNAME}`),
    ghFetch(`/users/${USERNAME}/repos?sort=pushed&direction=desc&per_page=100&type=owner`),
    ghFetch(`/users/${USERNAME}/events/public?per_page=30`).catch(() => []),
    fetchContributionDays(),
  ]);

  const publicRepos = repos.filter(
    (repo) => !repo.private && !repo.archived && repo.name.toLowerCase() !== USERNAME.toLowerCase()
  );

  const totalStars = publicRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const activeDays = contribDays.filter((d) => d.level > 0).length;

  const PORTFOLIO_URL = "https://roseforge-51wl3oe6s-ghala13.vercel.app/";

  const findRepo = (pattern) => publicRepos.find((r) => pattern.test(r.name));
  const zoneSenseRepo = findRepo(/zonesense/i);
  const habitFlowRepo = findRepo(/habitflow/i);
  const seaLanternRepo = findRepo(/sea[-_ ]?lantern/i);
  const cs3081Repo = findRepo(/^cs3081$/i) || findRepo(/cs3081/i);

  const cards = [
    {
      file: "card-1.svg",
      side: "left",
      title: "RoseForge",
      subtitle: "3D Studio & Portfolio",
      meta: `Three.js · Next.js · Live ↗`,
      href: PORTFOLIO_URL,
    },
    {
      file: "card-2.svg",
      side: "right",
      title: "ZoneSense Lab",
      subtitle: "Digital Twin & HVAC",
      meta: `${zoneSenseRepo?.language || "Python"} · ★ ${zoneSenseRepo?.stargazers_count ?? 0}`,
      href: zoneSenseRepo?.html_url || `https://github.com/${USERNAME}/ZoneSense-Labs-ghala-`,
    },
    {
      file: "card-3.svg",
      side: "left",
      title: "HabitFlow",
      subtitle: "Habit & Streak Tracker",
      meta: `${habitFlowRepo?.language || "PHP"} · ★ ${habitFlowRepo?.stargazers_count ?? 0}`,
      href: habitFlowRepo?.html_url || `https://github.com/${USERNAME}/HabitFlow`,
    },
    seaLanternRepo
      ? {
          file: "card-4.svg",
          side: "right",
          title: "Sea Lantern",
          subtitle: "Underwater 3D WebGL",
          meta: `${seaLanternRepo.language || "TypeScript"} · ★ ${seaLanternRepo.stargazers_count ?? 0}`,
          href: seaLanternRepo.html_url,
        }
      : {
          file: "card-4.svg",
          side: "right",
          title: cs3081Repo?.name || "CS3081",
          subtitle: "AI Coursework & Labs",
          meta: `${cs3081Repo?.language || "Jupyter Notebook"} · ★ ${cs3081Repo?.stargazers_count ?? 0}`,
          href: cs3081Repo?.html_url || `https://github.com/${USERNAME}/CS3081`,
        },
  ];

  // Write generated seamless forest-green graphics
  fs.writeFileSync(path.join(OUT_DIR, "header-about.svg"), buildHeaderSvg(), "utf8");
  for (const card of cards) {
    fs.writeFileSync(path.join(OUT_DIR, card.file), buildProjectCardSvg(card), "utf8");
  }
  fs.writeFileSync(
    path.join(OUT_DIR, "growing-garden.svg"),
    buildGrowingGardenSvg({
      totalRepos: user.public_repos ?? publicRepos.length,
      totalStars,
      activeDays,
    }),
    "utf8"
  );

  // Build seamless visual garden HTML block (header links to hosted RoseForge portfolio; each card links to its exact GitHub repo)
  const cardRowsHtml = [];
  for (let i = 0; i < cards.length; i += 2) {
    const left = cards[i];
    const right = cards[i + 1];
    if (left && right) {
      cardRowsHtml.push(
        `  <a href="${left.href}" title="Open ${left.title} on GitHub"><img src="./assets/generated/${left.file}" alt="${left.title}" width="50%" /></a><a href="${right.href}" title="Open ${right.title} on GitHub"><img src="./assets/generated/${right.file}" alt="${right.title}" width="50%" /></a><br />`
      );
    } else if (left) {
      cardRowsHtml.push(
        `  <a href="${left.href}" title="Open ${left.title} on GitHub"><img src="./assets/generated/${left.file}" alt="${left.title}" width="50%" /></a><br />`
      );
    }
  }

  const gardenBlock = [
    `<div align="center">`,
    `  <a href="${PORTFOLIO_URL}" title="Visit Ghala's RoseForge Portfolio"><img src="./assets/generated/header-about.svg" alt="Ghala — Visit RoseForge Portfolio" width="100%" /></a><br />`,
    ...cardRowsHtml,
    `  <a href="https://github.com/${USERNAME}?tab=repositories" title="Browse all repositories"><img src="./assets/generated/growing-garden.svg" alt="Growing every day — Botanical toolkit and live stats" width="100%" /></a>`,
    `</div>`,
  ].join("\n");

  // Build interactive all-repos directory + recent activity feed
  const allRepoRows = publicRepos.map((repo) => {
    const lang = repo.language || "—";
    const stars = repo.stargazers_count || 0;
    const updated = formatDate(repo.pushed_at || repo.updated_at);
    const live =
      repo.homepage && repo.homepage.trim().startsWith("http")
        ? ` · [Live ↗](${repo.homepage.trim()})`
        : "";
    return `| [**${repo.name}**](${repo.html_url})${live} | \`${lang}\` | ★ ${stars} | ${updated} |`;
  });

  const activityLines = [];
  const seen = new Set();
  for (const ev of Array.isArray(events) ? events : []) {
    const line = formatEvent(ev);
    if (line && !seen.has(line)) {
      seen.add(line);
      activityLines.push(line);
    }
    if (activityLines.length >= 6) break;
  }

  const directoryBlock = [
    `<details>`,
    `  <summary><b>✿ Explore All Live Repositories (${publicRepos.length})</b></summary>`,
    `  <br />`,
    ``,
    `| Repository | Language | Stars | Last Push |`,
    `| :--- | :---: | :---: | :---: |`,
    ...allRepoRows,
    ``,
    `</details>`,
    ``,
    `<details>`,
    `  <summary><b>✿ Recent Garden Activity (Auto-Synced)</b></summary>`,
    `  <br />`,
    ``,
    activityLines.length > 0
      ? `| Event | Date |\n| :--- | :---: |\n${activityLines.join("\n")}`
      : `_Recent pushes, stars, and new repositories appear here automatically._`,
    ``,
    `</details>`,
  ].join("\n");

  const original = fs.readFileSync(README_PATH, "utf8");
  let updated = replaceSection(original, "AUTO-GARDEN", gardenBlock);
  updated = replaceSection(updated, "AUTO-DIRECTORY", directoryBlock);

  if (updated !== original) {
    fs.writeFileSync(README_PATH, updated, "utf8");
  }

  console.log(
    `Generated seamless floral garden for ${USERNAME}: ${publicRepos.length} live repos, ${totalStars} stars, ${activeDays} active contribution days.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
