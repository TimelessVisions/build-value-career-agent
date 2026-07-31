import {
  buildPacket,
  canonicalizeUrl,
  createInitialState,
  dedupeJobs,
  initialProfile,
  normalizeJob,
  packetFingerprint,
  rankJob,
  scoreJob,
  seedJobs,
  signalsFromDescription,
  transitionApplication,
  validatePacket
} from "./job-core.js?v=20260730-2";
import { discoverJobs } from "./worker.js?v=20260730-2";

const STORAGE_KEY = "build-value-state-v1";
const seedOrder = new Map(seedJobs.map((job, index) => [job.id, index]));
const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const formatDate = value => value ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value)) : "Date not listed";
const localIsoDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function readState() {
  const fallback = createInitialState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved) return fallback;
    const applications = { ...fallback.applications, ...saved.applications };
    for (const [jobId, application] of Object.entries(applications)) {
      if (application.packet && (!application.packet.resume || !Array.isArray(application.packet.evidenceNotes))) {
        applications[jobId] = { status: "shortlisted", approvedFingerprint: null };
      }
    }
    return {
      ...fallback,
      ...saved,
      profile: {
        ...fallback.profile,
        ...saved.profile,
        skills: Array.isArray(saved.profile?.skills) ? saved.profile.skills : fallback.profile.skills,
        experience: Array.isArray(saved.profile?.experience) ? saved.profile.experience : fallback.profile.experience,
        education: Array.isArray(saved.profile?.education) ? saved.profile.education : fallback.profile.education,
        facts: saved.profile?.facts?.length ? saved.profile.facts : fallback.profile.facts
      },
      applications,
      customJobs: Array.isArray(saved.customJobs) ? saved.customJobs : [],
      feedJobs: Array.isArray(saved.feedJobs) ? saved.feedJobs : []
    };
  } catch {
    return fallback;
  }
}

let state = readState();
let jobs = dedupeJobs([...seedJobs, ...state.feedJobs, ...state.customJobs]);

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applicationFor(jobId) {
  return state.applications[jobId] ?? { status: "discovered", approvedFingerprint: null };
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { element.hidden = true; }, 2800);
}

function setSelected(jobId, moveFocus = false) {
  state.selectedId = jobId;
  saveState();
  render();
  const job = jobs.find(item => item.id === jobId);
  if (job) history.replaceState(null, "", `#${slug(job.company)}`);
  if (moveFocus) {
    if (innerWidth < 900) {
      $("#jobDetail").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      $("#jobDetail").focus({ preventScroll: true });
    } else {
      [...document.querySelectorAll("[data-job-id]")].find(card => card.dataset.jobId === jobId)?.focus({ preventScroll: true });
    }
  }
}

function visibleJobs() {
  const query = $("#jobSearch").value.trim().toLowerCase();
  const arrangement = $("#arrangementFilter").value;
  const stage = $("#stageFilter").value;
  return jobs.filter(job => {
    const haystack = `${job.company} ${job.title} ${job.location} ${job.arrangement}`.toLowerCase();
    const app = applicationFor(job.id);
    return (!query || haystack.includes(query))
      && (arrangement === "all" || job.arrangement.toLowerCase().includes(arrangement))
      && (stage === "all" || app.status === stage);
  }).sort((a, b) => {
    const left = rankJob(a, state.profile);
    const right = rankJob(b, state.profile);
    for (let index = 0; index < left.length; index++) if (left[index] !== right[index]) return right[index] - left[index];
    return (seedOrder.get(a.id) ?? 99) - (seedOrder.get(b.id) ?? 99);
  });
}

function stageName(value) {
  return ({ discovered: "Discovered", shortlisted: "Shortlisted", drafted: "Drafted", approved: "Approved", submitted: "Submitted" })[value] ?? value;
}

function renderStats() {
  const applications = Object.values(state.applications);
  $("#liveCount").textContent = jobs.filter(job => !job.custom && job.listed === true).length;
  $("#shortlistCount").textContent = applications.filter(app => ["shortlisted", "drafted", "approved"].includes(app.status)).length;
  $("#packetCount").textContent = applications.filter(app => app.packet).length;
  $("#submittedCount").textContent = applications.filter(app => app.status === "submitted").length;
}

function renderList() {
  const filtered = visibleJobs();
  $("#resultCount").textContent = `${filtered.length} role${filtered.length === 1 ? "" : "s"}`;
  $("#emptyState").hidden = filtered.length > 0;
  $("#jobList").innerHTML = filtered.map(job => {
    const fit = scoreJob(job, state.profile);
    const app = applicationFor(job.id);
    const liveLabel = job.custom ? "Imported · unverified" : job.listed === false ? "Closed" : job.listed === null ? "Check unavailable" : job.verifiedAt ? `Checked ${formatDate(job.verifiedAt)}` : "Official snapshot";
    return `<button class="jobCard${job.id === state.selectedId ? " selected" : ""}" type="button" data-job-id="${escapeHtml(job.id)}" aria-pressed="${job.id === state.selectedId}">
      <span class="jobCardTop"><span class="stageTag stage-${escapeHtml(app.status)}">${escapeHtml(stageName(app.status))}</span><span class="sourceState">${escapeHtml(liveLabel)}</span></span>
      <strong>${escapeHtml(job.title)}</strong>
      <span class="jobCompany">${escapeHtml(job.company)}</span>
      <span class="jobLocation">${escapeHtml(job.location)}</span>
      <span class="jobCardBottom"><span>${escapeHtml(fit.classification === "bridgeable" ? "Bridge" : fit.classification[0].toUpperCase() + fit.classification.slice(1))}</span><span>${fit.matchedCount}/${fit.totalCount} proof · ${fit.hardGateMatched}/${fit.hardGateCount} core</span></span>
    </button>`;
  }).join("");
}

function packetMarkup(packet) {
  const resume = packet.resume;
  const hasContact = Boolean(resume.email || resume.phone);
  const contact = [resume.email, resume.phone, resume.location].filter(Boolean).map(escapeHtml).join(" · ");
  return `<div class="packet" data-packet>
    <div class="packetHeader"><div><p>Application packet</p><h3>${escapeHtml(packet.title)} / ${escapeHtml(packet.company)}</h3></div><span>Fingerprint ${escapeHtml(packetFingerprint(packet))}</span></div>
    <section><h4>Positioning summary</h4><p>${escapeHtml(packet.summary)}</p></section>
    <section class="resumePreview"><h4>ATS resume</h4><h3>${escapeHtml(resume.name)}</h3>${contact ? `<p>${contact}</p>` : ""}${hasContact ? "" : `<p class="packetWarning">Add an email or phone number before approval.</p>`}<strong>${escapeHtml(resume.headline)}</strong><p>${escapeHtml(resume.summary)}</p>
      ${resume.skills.length ? `<h5>Skills</h5><p>${resume.skills.map(escapeHtml).join(" · ")}</p>` : ""}
      <h5>Experience</h5>${resume.experience.length ? `<ul>${resume.experience.map(item => `<li><strong>${escapeHtml(item.role)} / ${escapeHtml(item.company)}</strong><span>${escapeHtml(item.dates)}</span><p>${escapeHtml(item.achievement)}</p></li>`).join("")}</ul>` : `<p class="packetWarning">Add at least one real work-history achievement in Profile facts before approval.</p>`}
      ${resume.education.length ? `<h5>Education</h5><ul>${resume.education.map(item => `<li><strong>${escapeHtml(item.credential)} / ${escapeHtml(item.school)}</strong><span>${escapeHtml(item.year)}</span></li>`).join("")}</ul>` : ""}
    </section>
    <section><h4>Source evidence notes</h4>${packet.evidenceNotes.length ? `<ul class="sourceBullets">${packet.evidenceNotes.map(item => `<li>${escapeHtml(item.text)}<small>Source: ${escapeHtml(item.sourceId)}</small></li>`).join("")}</ul>` : `<p class="packetWarning">Add verified facts before approval.</p>`}</section>
    <section><h4>Cover note</h4><p>${escapeHtml(packet.coverNote)}</p></section>
    <section class="sprintBlock"><p>Planned portfolio sprint</p><h4>${escapeHtml(packet.portfolioSprint.title)}</h4><p>${escapeHtml(packet.portfolioSprint.brief)}</p><ul>${packet.portfolioSprint.deliverables.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul><strong>Planned work. Do not claim until completed.</strong></section>
    <p class="truthNotice">${escapeHtml(packet.truthNotice)}</p>
    <div class="packetUtilities"><button type="button" class="quietButton" data-action="copy-packet">Copy ATS resume</button><button type="button" class="quietButton" data-action="copy-cover">Copy cover note</button><button type="button" class="quietButton" data-action="download-packet">Download ATS text</button>${packet.custom ? "" : `<a class="quietButton buttonLink" href="portfolio.html?job=${encodeURIComponent(packet.jobId)}">Open animated proof page</a>`}<button type="button" class="quietButton" data-action="print-packet">Print packet</button></div>
  </div>`;
}

function packetText(packet) {
  const resume = packet.resume;
  return [
    resume.name,
    [resume.email, resume.phone, resume.location].filter(Boolean).join(" | "),
    resume.headline,
    "",
    `TARGET ROLE: ${packet.title} / ${packet.company}`,
    "",
    "SUMMARY",
    resume.summary,
    "",
    ...(resume.skills.length ? ["SKILLS", resume.skills.join(" | "), ""] : []),
    "EXPERIENCE",
    ...resume.experience.flatMap(item => [`${item.role} | ${item.company} | ${item.dates}`, `- ${item.achievement}`, ""]),
    ...(resume.education.length ? ["EDUCATION", ...resume.education.map(item => `${item.credential} | ${item.school}${item.year ? ` | ${item.year}` : ""}`)] : [])
  ].filter((line, index, lines) => line || lines[index - 1]).join("\n");
}

function actionMarkup(job, app) {
  if (job.listed === false && app.status !== "submitted") return `<span class="submittedReceipt">Official listing closed</span><a class="quietButton buttonLink" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">View source</a>`;
  if (app.status === "discovered") return `<button type="button" class="primaryCompact" data-action="shortlist">Shortlist role</button>`;
  if (app.status === "shortlisted") return `<button type="button" class="quietButton" data-action="unshortlist">Remove</button><button type="button" class="primaryCompact" data-action="draft">Build application packet</button>`;
  if (app.status === "drafted") {
    const ready = app.packet?.evidenceNotes?.length && app.packet?.resume?.experience?.length && app.packet.resume.name && (app.packet.resume.email || app.packet.resume.phone);
    return `<button type="button" class="quietButton" data-action="back-shortlist">Back to shortlist</button><button type="button" class="primaryCompact" data-action="approve"${ready ? "" : " disabled title=\"Add contact details, verified facts, and work history first\""}>Approve exact packet</button>`;
  }
  if (app.status === "approved") return `<button type="button" class="quietButton" data-action="redraft">Reopen packet</button>${job.custom ? "" : `<a class="quietButton buttonLink" href="portfolio.html?job=${encodeURIComponent(job.id)}">Animated proof page</a>`}<button type="button" class="primaryCompact" data-action="open-application">Open official application</button><button type="button" class="quietButton" data-action="record-receipt">Record submitted</button>`;
  return `<span class="submittedReceipt">Submitted ${escapeHtml(app.receipt?.date ?? "")}${app.receipt?.reference ? ` / ${escapeHtml(app.receipt.reference)}` : ""}</span><a class="quietButton buttonLink" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">View official listing</a>`;
}

function renderDetail() {
  const job = jobs.find(item => item.id === state.selectedId) ?? visibleJobs()[0] ?? jobs[0];
  if (!job) return;
  if (job.id !== state.selectedId) state.selectedId = job.id;
  const fit = scoreJob(job, state.profile);
  const app = applicationFor(job.id);
  const publication = job.publishedAt ? `Published ${formatDate(job.publishedAt)}` : "Publish date not listed";
  const checked = job.verifiedAt ? `Checked ${formatDate(job.verifiedAt)}` : "Imported by you";
  $("#jobDetail").innerHTML = `<button type="button" class="mobileBack" data-action="back-results">Back to opportunities</button><header class="detailHeader">
      <div class="detailSource"><span>${escapeHtml(job.custom ? "Imported role" : !job.board ? "Official source snapshot" : job.listed === false ? "No longer listed" : job.listed === null ? "Source check unavailable" : "Official source")}</span><a href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">Open source</a></div>
      <h2 id="detailTitle">${escapeHtml(job.title)}</h2>
      <p class="detailCompany">${escapeHtml(job.company)}</p>
      <p class="detailSummary">${escapeHtml(job.summary)}</p>
      <dl class="jobFacts"><div><dt>Location</dt><dd>${escapeHtml(job.location)}</dd></div><div><dt>Arrangement</dt><dd>${escapeHtml(job.arrangement)}</dd></div><div><dt>Compensation</dt><dd>${escapeHtml(job.salary)}</dd></div><div><dt>Freshness</dt><dd>${escapeHtml(publication)}<br>${escapeHtml(checked)}</dd></div></dl>
    </header>
    <section class="fitReadout">
      <div><p>Evidence coverage</p><strong>${fit.matchedCount}/${fit.totalCount}</strong><span>${escapeHtml(fit.classification === "bridgeable" ? "Bridgeable" : fit.classification[0].toUpperCase() + fit.classification.slice(1))}${fit.hardGateMissing.length ? ` · ${fit.hardGateMissing.length} core gate${fit.hardGateMissing.length === 1 ? "" : "s"} missing` : " · core gates covered"}</span></div>
      <div><p>Growth read</p><strong>${escapeHtml(job.growth)}</strong><span>Judgment based on title, scope, and path</span></div>
    </section>
    <section class="alignmentBlock"><h3>Why it aligns</h3><div>${job.alignment.map(item => `<span>${escapeHtml(item)}</span>`).join("") || "<span>Imported role. Review alignment manually.</span>"}</div></section>
    <div class="proofGrid">
      <section><h3>Evidence found</h3>${fit.matched.length ? `<ul>${fit.matched.map(signal => `<li><strong>${escapeHtml(signal.label)}</strong><span>${signal.evidence.map(fact => escapeHtml(fact.id)).join(", ")}</span></li>`).join("")}</ul>` : "<p>No matching source facts yet.</p>"}</section>
      <section><h3>Proof to build</h3>${fit.missing.length ? `<ul>${fit.missing.map(signal => `<li>${escapeHtml(signal.label)}</li>`).join("")}</ul>` : "<p>No core gaps detected. Review the official description before applying.</p>"}</section>
    </div>
    ${app.packet ? packetMarkup(app.packet) : `<section class="sprintPreview"><p>Suggested proof sprint</p><h3>${escapeHtml(job.sprint.title)}</h3><p>${escapeHtml(job.sprint.brief)}</p><ul>${job.sprint.deliverables.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`}
    <footer class="detailActions" data-selected-job="${escapeHtml(job.id)}">${actionMarkup(job, app)}</footer>`;
}

function paint() {
  renderStats();
  renderList();
  renderDetail();
}

function render() {
  if (document.startViewTransition && document.body.dataset.rendered) document.startViewTransition(paint);
  else { paint(); document.body.dataset.rendered = ""; }
}

function updateApplication(jobId, updater) {
  state.applications[jobId] = updater(applicationFor(jobId));
  saveState();
  render();
  $("#jobDetail").focus({ preventScroll: true });
}

async function refreshOfficialFeeds({ silent = false } = {}) {
  const button = $("#refreshJobs");
  button.disabled = true;
  $("#syncStatus").textContent = "Checking official employer feeds";
  try {
    const response = await fetch("api/discover", { headers: { accept: "application/json" } });
    const data = response.ok ? await response.json() : await discoverJobs();
    const updates = new Map((data.roles ?? []).map(role => [role.id, role]));
    const priorJobs = new Map(jobs.map(job => [job.id, job]));
    const fixedJobs = dedupeJobs([...seedJobs, ...state.customJobs]).map(job => {
      const update = updates.get(job.id);
      if (!update) return job;
      const currentSignals = signalsFromDescription(update.descriptionPlain);
      const next = normalizeJob({
        ...job,
        ...update,
        salary: update.salary || job.salary,
        arrangement: update.arrangement || job.arrangement,
        signals: currentSignals.length ? currentSignals : job.signals,
        verifiedAt: update.checkedAt
      });
      const application = applicationFor(job.id);
      if (["drafted", "approved"].includes(application.status) && (job.sourceFingerprint !== next.sourceFingerprint || (next.listed === false && job.listed !== false))) {
        state.applications[job.id] = { status: "shortlisted", approvedFingerprint: null, updatedAt: new Date().toISOString() };
      }
      return next;
    });
    state.feedJobs = (data.discoveries ?? []).map(role => {
      const signals = signalsFromDescription(role.descriptionPlain);
      const next = normalizeJob({
        ...role,
        verifiedAt: role.checkedAt,
        signals,
        growth: "Live growth opportunity",
        summary: "Discovered from the company's official job feed. Review the source, proof gaps, and growth path before shortlisting.",
        alignment: ["Official employer feed", role.arrangement || "Arrangement not stated", "Creative or AI-adjacent scope"],
        sprint: {
          title: `${role.company} proof sprint`,
          brief: `Build one focused, role-specific creative concept for ${role.title} without claiming it as client work.`,
          deliverables: ["Creative rationale", "Animated case-study page", "Production and measurement plan"]
        }
      });
      const prior = priorJobs.get(next.id);
      const application = applicationFor(next.id);
      if (prior && ["drafted", "approved"].includes(application.status) && prior.sourceFingerprint !== next.sourceFingerprint) {
        state.applications[next.id] = { status: "shortlisted", approvedFingerprint: null, updatedAt: new Date().toISOString() };
      }
      state.applications[next.id] ??= { status: "discovered", approvedFingerprint: null };
      return next;
    });
    jobs = dedupeJobs([...fixedJobs, ...state.feedJobs]);
    state.lastSync = data.checkedAt;
    saveState();
    $("#syncStatus").textContent = `Official feeds checked ${formatDate(data.checkedAt)}${data.providers?.failed ? `; ${data.providers.failed} unavailable` : ""}`;
    render();
    if (!silent) toast(`Official feeds refreshed. ${state.feedJobs.length} additional matches found.`);
  } catch {
    $("#syncStatus").textContent = "Verified snapshot shown. Live refresh unavailable.";
    if (!silent) toast("Live refresh is unavailable. The verified snapshot remains visible.");
  } finally {
    button.disabled = false;
  }
}

$("#jobList").addEventListener("click", event => {
  const card = event.target.closest("[data-job-id]");
  if (card) setSelected(card.dataset.jobId, true);
});

$("#jobDetail").addEventListener("click", async event => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  const jobId = $(".detailActions")?.dataset.selectedJob;
  if (!action || !jobId) return;
  const job = jobs.find(item => item.id === jobId);
  const app = applicationFor(jobId);
  const fingerprint = app.packet ? packetFingerprint(app.packet) : null;
  try {
    if (action === "back-results") {
      $(".opportunityPanel").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      $(".opportunityPanel").focus({ preventScroll: true });
    }
    if (action === "shortlist") updateApplication(jobId, current => transitionApplication(current, "shortlisted"));
    if (action === "unshortlist") updateApplication(jobId, current => transitionApplication(current, "discovered"));
    if (action === "back-shortlist") updateApplication(jobId, current => ({ ...transitionApplication(current, "shortlisted"), packet: null }));
    if (action === "draft") updateApplication(jobId, current => ({ ...transitionApplication(current, "drafted"), packet: buildPacket(job, state.profile) }));
    if (action === "approve") {
      updateApplication(jobId, current => transitionApplication(current, "approved", fingerprint, state.profile, job.sourceFingerprint));
      toast("Exact packet approved. External submission still requires you.");
    }
    if (action === "redraft") updateApplication(jobId, current => transitionApplication(current, "drafted", fingerprint));
    if (action === "open-application") {
      validatePacket(app.packet, state.profile);
      if (app.approvedFingerprint !== fingerprint || app.packet.sourceFingerprint !== job.sourceFingerprint) throw new Error("Review and approve the current packet before opening the application.");
      window.open(job.url, "_blank", "noopener,noreferrer");
      toast("Official application opened. Nothing was submitted automatically.");
    }
    if (action === "record-receipt") {
      $("#receiptJobId").value = jobId;
      $("#receiptDate").value = localIsoDate();
      $("#receiptDialog").showModal();
    }
    if (action === "copy-packet") {
      const text = packetText(app.packet);
      await navigator.clipboard.writeText(text);
      toast("ATS resume copied.");
    }
    if (action === "copy-cover") {
      await navigator.clipboard.writeText(app.packet.coverNote);
      toast("Cover note copied.");
    }
    if (action === "download-packet") {
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(new Blob([packetText(app.packet)], { type: "text/plain" }));
      anchor.download = `${slug(app.packet.company)}-${slug(app.packet.title)}-packet.txt`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href));
    }
    if (action === "print-packet") window.print();
  } catch (problem) {
    toast(problem.message);
  }
});

for (const id of ["jobSearch", "arrangementFilter", "stageFilter"]) {
  $("#" + id).addEventListener(id === "jobSearch" ? "input" : "change", render);
}

document.addEventListener("click", event => {
  const opener = event.target.closest("[data-open]");
  if (opener) document.getElementById(opener.dataset.open).showModal();
  const closer = event.target.closest("[data-close]");
  if (closer) closer.closest("dialog").close();
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
}

$("#profileForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const lines = String(form.get("facts")).split("\n").map(line => line.trim()).filter(Boolean);
  if (!lines.length) return $("#profileMessage").textContent = "Add at least one verified fact.";
  const experienceRows = String(form.get("experience")).split("\n").map(line => line.trim()).filter(Boolean).map(line => line.split("|").map(value => value.trim()));
  const educationRows = String(form.get("education")).split("\n").map(line => line.trim()).filter(Boolean).map(line => line.split("|").map(value => value.trim()));
  if (experienceRows.some(row => row.length !== 4 || row.some(value => !value))) return $("#profileMessage").textContent = "Each work-history line needs Role | Company | Dates | Achievement.";
  if (educationRows.some(row => row.length < 2 || row.length > 3 || !row[0] || !row[1])) return $("#profileMessage").textContent = "Each education line needs Credential | School | Year.";
  const existing = new Map(state.profile.facts.map(fact => [fact.text, fact]));
  const savedExperience = new Map(state.profile.experience.map(item => [[item.role, item.company, item.dates, item.achievement].join("|"), item]));
  const savedEducation = new Map(state.profile.education.map(item => [[item.credential, item.school, item.year].join("|"), item]));
  state.profile = {
    name: String(form.get("name")).trim(),
    email: String(form.get("email")).trim(),
    phone: String(form.get("phone")).trim(),
    location: String(form.get("location")).trim(),
    headline: String(form.get("headline")).trim(),
    mission: String(form.get("mission")).trim(),
    skills: [...new Set(String(form.get("skills")).split(/,|\n/).map(value => value.trim()).filter(Boolean))],
    experience: experienceRows.map(([role, company, dates, achievement], index) => savedExperience.get([role, company, dates, achievement].join("|")) ?? { id: `experience-${Date.now()}-${index}`, role, company, dates, achievement }),
    education: educationRows.map(([credential, school, year = ""], index) => savedEducation.get([credential, school, year].join("|")) ?? { id: `education-${Date.now()}-${index}`, credential, school, year }),
    facts: lines.map((text, index) => existing.get(text) ?? { id: `fact-custom-${Date.now()}-${index}`, text, keywords: [] })
  };
  for (const [jobId, app] of Object.entries(state.applications)) {
    if (["drafted", "approved"].includes(app.status)) state.applications[jobId] = { status: "shortlisted", approvedFingerprint: null };
  }
  saveState();
  event.currentTarget.closest("dialog").close();
  render();
  toast("Profile saved. Prior approvals were cleared.");
});

$("#importForm").addEventListener("submit", event => {
  event.preventDefault();
  try {
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const job = normalizeJob({
      ...form,
      custom: true,
      arrangement: /remote/i.test(form.location) ? "Remote" : /hybrid/i.test(form.location) ? "Hybrid" : "Not stated",
      signals: signalsFromDescription(form.requirements).length ? signalsFromDescription(form.requirements) : String(form.requirements).split("\n").filter(Boolean),
      alignment: ["Imported from an official listing by you"]
    });
    if (jobs.some(item => canonicalizeUrl(item.url) === canonicalizeUrl(job.url))) throw new Error("That official job URL is already in the workspace.");
    state.customJobs.push(job);
    state.applications[job.id] = { status: "discovered", approvedFingerprint: null };
    jobs = dedupeJobs([...jobs, job]);
    state.selectedId = job.id;
    saveState();
    event.currentTarget.reset();
    event.currentTarget.closest("dialog").close();
    render();
    toast("Role imported. Review the source before shortlisting.");
  } catch (problem) {
    $("#importMessage").textContent = problem.message;
  }
});

$("#receiptForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.currentTarget));
  try {
    updateApplication(form.jobId, current => ({
      ...transitionApplication(current, "submitted", packetFingerprint(current.packet), state.profile, jobs.find(job => job.id === form.jobId)?.sourceFingerprint),
      receipt: { date: form.date, reference: String(form.reference).trim() }
    }));
    event.currentTarget.reset();
    event.currentTarget.closest("dialog").close();
    toast("Submission receipt recorded.");
  } catch (problem) {
    $("#receiptMessage").textContent = problem.message;
  }
});

$("#refreshJobs").addEventListener("click", () => refreshOfficialFeeds());

function fillProfileForm() {
  $("#profileName").value = state.profile.name || initialProfile.name;
  $("#profileEmail").value = state.profile.email || initialProfile.email;
  $("#profilePhone").value = state.profile.phone || initialProfile.phone;
  $("#profileLocation").value = state.profile.location || initialProfile.location;
  $("#profileHeadline").value = state.profile.headline || initialProfile.headline;
  $("#profileMission").value = state.profile.mission || initialProfile.mission;
  $("#profileSkills").value = state.profile.skills.join("\n");
  $("#profileExperience").value = state.profile.experience.map(item => [item.role, item.company, item.dates, item.achievement].join(" | ")).join("\n");
  $("#profileEducation").value = state.profile.education.map(item => [item.credential, item.school, item.year].filter(Boolean).join(" | ")).join("\n");
  $("#profileFacts").value = state.profile.facts.map(fact => fact.text).join("\n");
}

const requestedCompany = location.hash.slice(1);
const requestedJob = jobs.find(job => slug(job.company) === requestedCompany);
if (requestedJob) state.selectedId = requestedJob.id;
fillProfileForm();
render();
refreshOfficialFeeds({ silent: true });
