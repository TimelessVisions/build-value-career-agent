import { normalizeJob, seedJobs } from "./job-core.js?v=20260730-2";
import { discoverJobs } from "./worker.js?v=20260730-2";

const requestedId = new URLSearchParams(location.search).get("job");
const fallbackDeliverables = ["Creative rationale", "Animated concept", "Production system", "Measurement plan"];

async function findJob() {
  if (!requestedId) return null;
  const seeded = seedJobs.map(normalizeJob).find(job => job.id === requestedId);
  if (seeded) return seeded;
  try {
    const response = await fetch("api/discover", { headers: { accept: "application/json" } });
    const data = response.ok ? await response.json() : await discoverJobs();
    const live = [...(data.roles ?? []), ...(data.discoveries ?? [])].find(job => job.id === requestedId);
    return live ? normalizeJob({ ...live, verifiedAt: live.checkedAt }) : null;
  } catch { return null; }
}

function renderUnavailable() {
  document.title = "Proof Page Unavailable - Build Value";
  document.querySelector("#proofTitle").textContent = "Proof page unavailable";
  document.querySelector("#proofCompany").textContent = "No matching official role";
  document.querySelector("#proofBrief").textContent = "This link is missing its role ID, or that role is no longer present in the current official feed.";
  document.querySelector(".conceptBadge").textContent = "Unavailable / no company substituted";
  document.querySelector(".proofIndex strong").textContent = "EMPTY";
  document.querySelectorAll(".proofBrief, .storyboard, .proofSystem").forEach(section => { section.hidden = true; });
}

function render(job) {
  document.title = `${job.company} Proof Sprint - Build Value`;
  document.querySelector("#proofTitle").textContent = job.sprint?.title || `${job.title} proof sprint`;
  document.querySelector("#proofCompany").textContent = `${job.company} / ${job.title}`;
  document.querySelector("#proofBrief").textContent = job.sprint?.brief || `A focused role-specific concept for ${job.title}.`;
  document.querySelector("#proofFacts").innerHTML = job.signals.slice(0, 4).map((signal, index) => `<article><span>0${index + 1}</span><p>${escapeHtml(signal.label)}</p></article>`).join("");
  const deliverables = job.sprint?.deliverables?.length ? job.sprint.deliverables : fallbackDeliverables;
  document.querySelector("#deliverables").innerHTML = deliverables.slice(0, 4).map((item, index) => `<article class="storyFrame frame${index + 1}" data-depth="${index % 2 ? "-.07" : ".06"}"><div class="frameVisual" aria-hidden="true"><i></i><i></i><i></i></div><span>0${index + 1}</span><h3>${escapeHtml(item)}</h3><p>Planned artifact. Replace this scaffold with completed work before sharing as evidence.</p></article>`).join("");
}

const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const job = await findJob();
job ? render(job) : renderUnavailable();
