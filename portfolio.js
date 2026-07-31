import { decodePortfolioBrief, normalizeJob, proofTheme, seedJobs } from "./job-core.js?v=20260731-3";
import { discoverJobs } from "./worker.js?v=20260731-3";

const requestedId = new URLSearchParams(location.search).get("job");
const requestedBrief = new URLSearchParams(location.search).get("brief");
const fallbackDeliverables = ["Creative rationale", "Animated concept", "Production system", "Measurement plan"];

async function findJob() {
  const portable = decodePortfolioBrief(requestedBrief);
  if (portable) return {
    company: portable.company,
    title: portable.title,
    sprint: { title: portable.brief.title, brief: portable.brief.objective, deliverables: portable.brief.deliverables },
    signals: (portable.brief.proofTargets ?? []).map(label => ({ label })),
    portfolioStatus: portable.brief.status,
    artifactUrl: portable.brief.artifactUrl
  };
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
  const action = document.querySelector(".navAction");
  action.href = "agent.html";
  action.textContent = "Return to command center";
  document.querySelectorAll(".proofBrief, .storyboard, .proofSystem").forEach(section => { section.hidden = true; });
}

function render(job) {
  const status = job.portfolioStatus || "planned";
  document.body.dataset.proofTheme = proofTheme(`${job.title} ${job.sprint?.title ?? ""}`);
  const statusLabel = ({ planned: "Planned / not client work", "in-progress": "In progress / not client work", completed: "Completed / self-initiated" })[status];
  document.title = `${job.company} Proof Sprint - Build Value`;
  document.querySelector("#proofTitle").textContent = job.sprint?.title || `${job.title} proof sprint`;
  document.querySelector("#proofCompany").textContent = `${job.company} / ${job.title}`;
  document.querySelector("#proofBrief").textContent = job.sprint?.brief || `A focused role-specific concept for ${job.title}.`;
  document.querySelector(".conceptBadge").textContent = statusLabel;
  document.querySelector(".proofIndex strong").textContent = status === "in-progress" ? "BUILDING" : status.toUpperCase();
  document.querySelector("#proofFacts").innerHTML = job.signals.slice(0, 4).map((signal, index) => `<article><span>0${index + 1}</span><p>${escapeHtml(signal.label)}</p></article>`).join("");
  const deliverables = job.sprint?.deliverables?.length ? job.sprint.deliverables : fallbackDeliverables;
  const artifactCopy = status === "completed" ? "Completed self-initiated artifact. Use the linked source to inspect the real work." : "Planned artifact. Replace this scaffold with completed work before sharing as evidence.";
  document.querySelector("#deliverables").innerHTML = deliverables.slice(0, 4).map((item, index) => `<article class="storyFrame frame${index + 1}" data-depth="${index % 2 ? "-.07" : ".06"}"><div class="frameVisual" aria-hidden="true"><i></i><i></i><i></i></div><span>0${index + 1}</span><h3>${escapeHtml(item)}</h3><p>${escapeHtml(artifactCopy)}</p></article>`).join("");
  if (status === "completed" && job.artifactUrl) {
    const artifact = document.querySelector("#proofArtifact");
    artifact.href = job.artifactUrl;
    artifact.hidden = false;
    document.querySelector(".proofClose .truthNotice").textContent = "This is self-initiated work, not client work. The completed artifact is linked for direct inspection.";
  }
}

const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const job = await findJob();
job ? render(job) : renderUnavailable();
