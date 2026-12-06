import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const README_PATH = path.resolve(__dirname, "..", "README.md");

const USERNAME = process.env.GITHUB_USERNAME || "Ghala0-0";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";

/**
 * Fetch JSON from GitHub REST API with optional bearer token.
 * @param {string} endpoint
 */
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

/**
 * Escape HTML special characters for safe Markdown/HTML rendering.
 * @param {string} value
 */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Format an ISO timestamp into a clean short date (e.g. "Dec 6, 2026").
 * @param {string} iso
 */
function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Build a forest-green / blush-rose themed Shields.io badge URL.
 * @param {string} label
 * @param {string} message
 * @param {string} color
 */
function badge(label, message, color = "163226") {
  const safeLabel = encodeURIComponent(label).replace(/-/g, "--");
  const safeMsg = encodeURIComponent(message).replace(/-/g, "--");
  return `https://img.shields.io/badge/${safeLabel}-${safeMsg}-${color}?style=for-the-badge&labelColor=0E1F18`;
}

/**
 * Replace content between HTML comment markers in README.md.
 * @param {string} content
 * @param {string} marker
 * @param {string} replacement
 */
function replaceSection(content, marker, replacement) {
  const startTag = `<!-- ${marker}:START -->`;
  const endTag = `<!-- ${marker}:END -->`;
  const startIdx = content.indexOf(startTag);
  const endIdx = content.indexOf(endTag);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    throw new Error(`Markers ${startTag} / ${endTag} not found in README.md`);
  }
  const before = content.slice(0, startIdx + startTag.length);
  const after = content.slice(endIdx);
  return `${before}\n${replacement}\n${after}`;
}

/**
 * Friendly fallback descriptions for known coursework repos that lack a GitHub bio.
 */
const FALLBACK_DESCRIPTIONS = {
  "ZoneSense-Labs-ghala-":
    "Human-supervised building environmental monitoring & HVAC control platform with a 3-floor digital twin.",
  "Ghala0-0.github.io":
    "Personal GitHub Pages web space.",
  CS3081:
    "Artificial Intelligence coursework and Jupyter Notebook experiments.",
  CS3081Assignment3:
    "Artificial Intelligence (CS3081) Assignment 3 notebooks and analysis.",
  CS3081_AI:
    "Artificial Intelligence (CS3081) project repository.",
};

/**
 * Summarize a GitHub public event into a clean one-line Markdown bullet.
 * @param {any} ev
 */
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
    case "CreateEvent": {
      const refType = ev.payload?.ref_type || "repository";
      return `| ✿ Created ${refType} in [**${shortRepo}**](${repoUrl}) | ${date} |`;
    }
    case "WatchEvent":
      return `| ★ Starred [**${repoName}**](${repoUrl}) | ${date} |`;
    case "PullRequestEvent":
      return `| ✿ ${ev.payload?.action || "Updated"} pull request in [**${shortRepo}**](${repoUrl}) | ${date} |`;
    case "IssuesEvent":
      return `| ✿ ${ev.payload?.action || "Updated"} issue in [**${shortRepo}**](${repoUrl}) | ${date} |`;
    case "ForkEvent":
      return `| ✿ Forked [**${repoName}**](${repoUrl}) | ${date} |`;
    default:
      return null;
  }
}

async function main() {
  const [user, repos, events] = await Promise.all([
    ghFetch(`/users/${USERNAME}`),
    ghFetch(`/users/${USERNAME}/repos?sort=pushed&direction=desc&per_page=100&type=owner`),
    ghFetch(`/users/${USERNAME}/events/public?per_page=30`).catch(() => []),
  ]);

  const publicRepos = repos.filter(
    (repo) => !repo.private && !repo.archived && repo.name.toLowerCase() !== USERNAME.toLowerCase()
  );

  const totalStars = publicRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const followers = user.followers ?? 0;

  // Compute primary language tally across live repos
  const langCounts = new Map();
  for (const r of publicRepos) {
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
  }
  const topLanguage =
    [...langCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "Python";

  // 1. Live Metrics Strip (auto-updates stars, repos, followers, top language)
  const metricsBlock = [
    `<div align="center">`,
    `  <a href="https://github.com/${USERNAME}?tab=repositories">`,
    `    <img src="${badge("Public Repos", String(user.public_repos ?? publicRepos.length), "1A3A2D")}" alt="Public Repositories" />`,
    `  </a>`,
    `  &nbsp;`,
    `  <a href="https://github.com/${USERNAME}?tab=repositories">`,
    `    <img src="${badge("Stars Earned", String(totalStars), "C8637D")}" alt="Total Stars Earned" />`,
    `  </a>`,
    `  &nbsp;`,
    `  <a href="https://github.com/${USERNAME}?tab=followers">`,
    `    <img src="${badge("Followers", String(followers), "1A3A2D")}" alt="Followers" />`,
    `  </a>`,
    `  &nbsp;`,
    `  <a href="https://github.com/${USERNAME}?tab=repositories">`,
    `    <img src="${badge("Top Language", topLanguage, "1A3A2D")}" alt="Top Language" />`,
    `  </a>`,
    `  &nbsp;`,
    `  <a href="https://zone-sense-labs-ghala.vercel.app">`,
    `    <img src="${badge("ZoneSense Lab", "Live Demo ↗", "B8925A")}" alt="ZoneSense Lab Live Demo" />`,
    `  </a>`,
    `</div>`,
  ].join("\n");

  // 2. Live 2-Column Repositories Grid (top 6 most recently pushed) + expandable full directory
  const featuredRepos = publicRepos.slice(0, 6);
  const rows = [];
  for (let i = 0; i < featuredRepos.length; i += 2) {
    const pair = featuredRepos.slice(i, i + 2);
    const cells = pair.map((repo) => {
      const name = escapeHtml(repo.name);
      const url = escapeHtml(repo.html_url);
      const rawDesc =
        (repo.description && repo.description.trim()) ||
        FALLBACK_DESCRIPTIONS[repo.name] ||
        "Repository on GitHub — explore source code and commits.";
      const desc = escapeHtml(rawDesc);
      const lang = repo.language ? `<code>${escapeHtml(repo.language)}</code>` : `<code>Repository</code>`;
      const updated = formatDate(repo.pushed_at || repo.updated_at);
      const liveLink =
        repo.homepage && repo.homepage.trim().startsWith("http")
          ? ` &nbsp;·&nbsp; <a href="${escapeHtml(repo.homepage.trim())}"><b>Live Demo ↗</b></a>`
          : "";
      const starsBadge = `★ ${repo.stargazers_count || 0}`;

      return [
        `    <td width="50%" valign="top">`,
        `      <br />`,
        `      &nbsp; ✿ &nbsp; <a href="${url}"><b>${name}</b></a>${liveLink}`,
        `      <br /><br />`,
        `      <sub>${desc}</sub>`,
        `      <br /><br />`,
        `      ${lang} &nbsp;·&nbsp; <sub>${starsBadge}</sub> &nbsp;·&nbsp; <sub>Updated ${updated}</sub>`,
        `      <br /><br />`,
        `    </td>`,
      ].join("\n");
    });

    if (cells.length === 1) {
      cells.push(`    <td width="50%" valign="top"></td>`);
    }

    rows.push(`  <tr>\n${cells.join("\n")}\n  </tr>`);
  }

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

  const extraDirectory =
    publicRepos.length > 0
      ? [
          ``,
          `<details>`,
          `  <summary><b>Browse Complete Repository Index (${publicRepos.length} live repos)</b></summary>`,
          `  <br />`,
          ``,
          `| Repository | Language | Stars | Last Push |`,
          `| :--- | :---: | :---: | :---: |`,
          ...allRepoRows,
          ``,
          `</details>`,
        ].join("\n")
      : "";

  const reposBlock =
    rows.length > 0
      ? [
          `<table>`,
          ...rows,
          `</table>`,
          extraDirectory,
          ``,
          `<div align="right"><sub>Auto-synced from GitHub API every 4 hours · New repos, pushes, and stars appear automatically.</sub></div>`,
        ].join("\n")
      : `_No public repositories yet — new pushes will appear here automatically._`;

  // 3. Live Language Breakdown Table
  const totalTaggedRepos = [...langCounts.values()].reduce((a, b) => a + b, 0);
  const langRows = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([lang, count]) => {
      const pct = totalTaggedRepos > 0 ? Math.round((count / totalTaggedRepos) * 100) : 0;
      const filled = Math.max(1, Math.round(pct / 5));
      const bar = "█".repeat(filled) + "░".repeat(Math.max(0, 20 - filled));
      return `| **${lang}** | \`${bar}\` | ${pct}% (${count} ${count === 1 ? "repo" : "repos"}) |`;
    });

  const langsBlock =
    langRows.length > 0
      ? [
          `| Language | Distribution | Share |`,
          `| :--- | :--- | :---: |`,
          ...langRows,
        ].join("\n")
      : `_Languages will appear automatically as repositories are pushed._`;

  // 4. Interactive Live Recent Activity Feed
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

  const activityBlock =
    activityLines.length > 0
      ? [
          `<details open>`,
          `  <summary><b>Recent Garden Activity (Live GitHub Feed)</b></summary>`,
          `  <br />`,
          ``,
          `| Event | Date |`,
          `| :--- | :---: |`,
          ...activityLines,
          ``,
          `</details>`,
        ].join("\n")
      : `_Recent pushes, stars, and new repositories will appear here automatically._`;

  const original = fs.readFileSync(README_PATH, "utf8");
  let updated = replaceSection(original, "AUTO-METRICS", metricsBlock);
  updated = replaceSection(updated, "AUTO-REPOS", reposBlock);
  updated = replaceSection(updated, "AUTO-LANGS", langsBlock);
  updated = replaceSection(updated, "AUTO-ACTIVITY", activityBlock);

  if (updated !== original) {
    fs.writeFileSync(README_PATH, updated, "utf8");
    console.log(`Updated README.md with ${publicRepos.length} live repos and ${activityLines.length} recent events for ${USERNAME}.`);
  } else {
    console.log("README.md is already up to date.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
