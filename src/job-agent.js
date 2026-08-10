import {
  approvalPayloadHash,
  applicationAttention,
  applicationMomentum,
  buildExecutionRun,
  buildFollowUpCalendar,
  buildPacket,
  canonicalizeUrl,
  commandRegistry,
  createInitialState,
  dedupeJobs,
  deriveSystemBrief,
  deriveWorkflowStage,
  encodePortfolioBrief,
  extractResumeCandidates,
  hydrateProfile,
  initialProfile,
  nextProofDeliverable,
  normalizeJob,
  outcomeMetrics,
  packetFingerprint,
  parseCommand,
  quarantineUnsafePackets,
  rankJob,
  reviewResumeCandidate,
  resolveCommand,
  scoreJob,
  seedJobs,
  signalsFromDescription,
  transitionApplication,
  validateArtifactUrl,
  validatePacket
} from "./job-core.js?v=20260810-18";

const STORAGE_KEY = "build-value-state-v1";
const BACKUP_KEY = "build-value-connected-backup-v1";
const STATIC_MODE = location.hostname.endsWith(".github.io") || location.protocol === "file:" || new URLSearchParams(location.search).has("static");
const seedOrder = new Map(seedJobs.map((job, index) => [job.id, index]));
const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? "").replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const formatDate = value => value ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value)) : "Date not listed";
const localIsoDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const addDays = (value, days) => {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const clearPacket = application => ({ ...application, status: "shortlisted", packet: null, approvedFingerprint: null, updatedAt: new Date().toISOString() });

function hydrateState(saved) {
  const fallback = createInitialState();
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return fallback;
  try {
    const applications = { ...fallback.applications, ...saved.applications };
    for (const [jobId, application] of Object.entries(applications)) {
      if (application.packet && (!application.packet.resume || !Array.isArray(application.packet.evidenceNotes) || !application.packet.projectBrief || !application.packet.projectProof || !application.packet.outreach)) {
        applications[jobId] = clearPacket(application);
      }
    }
    const profile = hydrateProfile(saved.profile, fallback.profile);
    return {
      ...fallback,
      ...saved,
      stateVersion: 2,
      profile,
      applications: quarantineUnsafePackets(applications, profile),
      customJobs: Array.isArray(saved.customJobs) ? saved.customJobs : [],
      feedJobs: Array.isArray(saved.feedJobs) ? saved.feedJobs : [],
      sourceChecks: saved.sourceChecks && typeof saved.sourceChecks === "object" && !Array.isArray(saved.sourceChecks) ? saved.sourceChecks : {}
    };
  } catch {
    return fallback;
  }
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const migrated = hydrateState(saved);
    if (JSON.stringify(saved) !== JSON.stringify(migrated)) localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  }
  catch { return createInitialState(); }
}

let state = readState();
let jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
let activeMode = deriveSystemBrief(state, jobs, state.profile).mode;
let currentBrief = null;
let currentExecutionRun = null;
let pendingApproval = null;
let syncTimer = 0;
const connection = { authenticated: false, revision: 0, capabilities: {}, vapidPublicKey: "", pendingServerState: null, events: [] };

function saveState() {
  state.applications = quarantineUnsafePackets(state.applications, state.profile);
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (connection.authenticated && connection.capabilities.storage) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncConnectedState, 350);
  }
}

function applicationFor(jobId) {
  return state.applications[jobId] ?? { status: "discovered", approvedFingerprint: null };
}

function portfolioHref(packet, project) {
  return `portfolio.html?brief=${encodeURIComponent(encodePortfolioBrief(packet, project))}`;
}

function attentionFor(job) {
  return applicationAttention(job, applicationFor(job.id), state.profile);
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("isVisible");
  element.setAttribute("aria-hidden", "false");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    element.classList.remove("isVisible");
    element.setAttribute("aria-hidden", "true");
  }, 2800);
}

function openDialog(id) {
  const dialog = document.getElementById(id);
  if (id === "profileDialog") fillProfileForm();
  dialog.querySelectorAll(".formMessage").forEach(message => { message.textContent = ""; });
  dialog.showModal();
  dialog.querySelector("input:not([type='hidden']):not(:disabled), textarea:not(:disabled), select:not(:disabled)")?.focus();
}

function setSelected(jobId, moveFocus = false, animate = false) {
  state.selectedId = jobId;
  saveState();
  render();
  const job = jobs.find(item => item.id === jobId);
  if (job) history.replaceState(null, "", `#${slug(job.company)}`);
  if (moveFocus) {
    if (innerWidth < 900) {
      $("#jobDetail").scrollIntoView({ behavior: animate && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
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
    const modeMatches = activeMode === "search"
      || (activeMode === "proof" && Boolean(app.packet) && app.status !== "submitted")
      || (activeMode === "outreach" && Boolean(app.packet) && (app.project?.status === "completed" || app.outreach?.sentAt))
      || (activeMode === "interview" && (app.status === "submitted" || app.outreach?.replyReceivedAt));
    const stageMatches = stage === "all" || (stage === "attention" ? attentionFor(job).needed : app.status === stage);
    return (!query || haystack.includes(query))
      && (arrangement === "all" || job.arrangement.toLowerCase().includes(arrangement))
      && modeMatches
      && stageMatches;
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

function renderSystemBrief() {
  currentBrief = deriveSystemBrief({ ...state, events: connection.events }, jobs, state.profile);
  currentExecutionRun = buildExecutionRun({ ...state, events: connection.events }, jobs, state.profile);
  const attention = jobs.filter(job => attentionFor(job).needed);
  const priorityJob = jobs.find(job => job.id === currentBrief.priority.jobId);
  $("#systemModeLabel").textContent = `${activeMode} mode`;
  document.body.dataset.commandMode = activeMode;
  for (const tab of document.querySelectorAll("[data-mode]")) {
    const selected = tab.dataset.mode === activeMode;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  const metrics = outcomeMetrics(state, jobs);
  $("#qualifiedCount").textContent = metrics.applicationsThisWeek;
  $("#proofCount").textContent = metrics.overdueActions;
  $("#replyCount").textContent = metrics.interviews;
  $("#dueCount").textContent = metrics.offers;
  $("#responseInsight").textContent = metrics.responseRate === "Not enough data"
    ? "Response rate: Not enough data"
    : `Response rate: ${metrics.responseRate}% · strongest source: ${metrics.strongestCategory}`;
  $("#prioritySignal").textContent = `${currentBrief.mode} priority`;
  $("#priorityCompany").textContent = currentBrief.priority.id === "profile" ? "Truth source / incomplete" : priorityJob ? `${priorityJob.company} / ${stageName(applicationFor(priorityJob.id).status)}` : "Opportunity network";
  $("#priorityTitle").textContent = currentBrief.priority.title;
  $("#priorityReason").textContent = currentExecutionRun.outcome;
  $("#runFirstStep").textContent = currentExecutionRun.firstStep;
  $("#runTool").textContent = currentExecutionRun.tool.name;
  $("#runTimebox").textContent = `${currentExecutionRun.timeboxMinutes} minutes`;
  $("#runSources").innerHTML = currentExecutionRun.sourceMaterial.map(item => `<li>${escapeHtml(item)}</li>`).join("");
  $("#runDone").textContent = currentExecutionRun.definitionOfDone;
  $("#runReceipt").textContent = currentExecutionRun.receipt.label;
  $("#runPrompt").textContent = currentExecutionRun.workingPrompt;
  const toolLink = $("#runToolLink");
  toolLink.hidden = !currentExecutionRun.tool.url;
  if (currentExecutionRun.tool.url) toolLink.href = currentExecutionRun.tool.url;
  else toolLink.removeAttribute("href");
  $("#actNow span:first-child").textContent = commandCopy[currentBrief.priority.id]?.[0] ?? "Act now";
  $("#priorityWhy").textContent = currentExecutionRun.why;
  $("#actNow").disabled = false;
  $("#commandDeck").dataset.systemState = ["reply", "follow-up"].includes(currentBrief.priority.id) ? "urgent" : currentBrief.priority.id === "profile" ? "blocked" : "ready";
  $("#attentionCount").textContent = `${attention.length} role${attention.length === 1 ? "" : "s"}`;
  $("#attentionSummary").textContent = attention.length
    ? attention.slice(0, 2).map(job => `${job.company}: ${attentionFor(job).reasons[0].message}`).join(" · ")
    : "No immediate follow-ups";
  $("#attentionStrip").disabled = attention.length === 0;
}

function renderList() {
  const filtered = visibleJobs();
  $("#resultCount").textContent = `${filtered.length} role${filtered.length === 1 ? "" : "s"}`;
  $("#emptyState").hidden = filtered.length > 0;
  $("#jobList").innerHTML = filtered.map(job => {
    const fit = scoreJob(job, state.profile);
    const app = applicationFor(job.id);
    const attention = attentionFor(job);
    const liveLabel = job.custom ? "Imported · unverified" : job.listed === false ? "Closed" : job.listed === null ? "Check unavailable" : job.verifiedAt ? `Checked ${formatDate(job.verifiedAt)}` : "Official snapshot";
    return `<button class="jobCard${job.id === state.selectedId ? " selected" : ""}" type="button" data-job-id="${escapeHtml(job.id)}" aria-label="${escapeHtml(`${job.title} at ${job.company}, ${stageName(app.status)}`)}" aria-pressed="${job.id === state.selectedId}">
      <span class="jobCardTop"><span class="stageTag stage-${escapeHtml(app.status)}${attention.needed ? " needsAttention" : ""}">${attention.needed ? "Attention · " : ""}${escapeHtml(stageName(app.status))}</span><span class="sourceState">${escapeHtml(liveLabel)}</span></span>
      <strong>${escapeHtml(job.title)}</strong>
      <span class="jobCompany">${escapeHtml(job.company)}</span>
      <span class="jobLocation">${escapeHtml(job.location)}</span>
      <span class="jobCardBottom"><span>${escapeHtml(fit.classification === "bridgeable" ? "Bridge" : fit.classification[0].toUpperCase() + fit.classification.slice(1))}</span><span>${fit.matchedCount}/${fit.totalCount} proof · ${fit.hardGateMatched}/${fit.hardGateCount} core</span></span>
    </button>`;
  }).join("");
}

function momentumMarkup(job, app) {
  const momentum = applicationMomentum(job, app, state.profile);
  const controls = {
    shortlist: `<button type="button" class="primaryCompact" data-action="shortlist" data-next-control>Shortlist role</button>`,
    draft: `<button type="button" class="primaryCompact" data-action="draft" data-next-control>Build packet</button>`,
    profile: `<button type="button" class="primaryCompact" data-open="profileDialog" data-next-control>Complete profile</button>`,
    "start-project": `<button type="button" class="primaryCompact" data-action="start-project" data-next-control>Start proof sprint</button>`,
    "build-project": `<button type="button" class="primaryCompact" data-action="jump-project" data-next-control>Open build room</button>`,
    "finish-project": `<button type="button" class="primaryCompact" data-action="finish-project" data-next-control>Publish artifact</button>`,
    "record-outreach": `<button type="button" class="primaryCompact" data-action="record-outreach" data-next-control>Prepare outreach</button>`,
    approve: `<button type="button" class="primaryCompact" data-action="approve" data-next-control>Approve packet</button>`,
    "open-application": `<button type="button" class="primaryCompact" data-action="open-application" data-next-control>Open application</button>`,
    "record-receipt": `<button type="button" class="primaryCompact" data-action="record-receipt" data-next-control>Record submission receipt</button>`,
    "follow-up": `<button type="button" class="primaryCompact" data-action="record-outreach" data-next-control>Open follow-up</button>`,
    reply: `<button type="button" class="primaryCompact" data-action="record-outreach" data-next-control>Handle reply</button>`,
    interview: `<button type="button" class="primaryCompact" data-action="record-outreach" data-next-control>Prepare interview</button>`,
    monitor: `<button type="button" class="quietButton" data-action="record-outreach" data-next-control>Update conversation</button>`,
    "verify-source": `<div class="sourceControls"><a class="quietButton buttonLink" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">Open source</a><button type="button" class="primaryCompact" data-action="confirm-source" data-next-control>Confirm live</button></div>`
  };
  return `<section class="momentumPanel" aria-labelledby="momentumTitle">
    <div class="momentumLead"><p>Next best move</p><h3 id="momentumTitle">${escapeHtml(momentum.next.title)}</h3><span>${escapeHtml(momentum.next.detail)}</span></div>
    <ol class="momentumSteps">${momentum.steps.map(step => `<li class="is-${step.state}"><span aria-hidden="true"></span>${escapeHtml(step.label)}</li>`).join("")}</ol>
    <div class="momentumControl">${controls[momentum.next.code] ?? `<a class="quietButton buttonLink" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer" data-next-control>Review source</a>`}</div>
  </section>`;
}

function packetMarkup(packet, app) {
  const resume = packet.resume;
  const hasContact = Boolean(resume.email || resume.phone);
  const project = app.project ?? { status: "planned", artifactUrl: "" };
  const completedDeliverables = new Set(project.completedDeliverables ?? []);
  const completedCount = packet.projectBrief.deliverables.filter(item => completedDeliverables.has(item)).length;
  const nextDeliverable = nextProofDeliverable(app);
  const constraintMarkup = packet.projectBrief.nonBuildableGates?.length
    ? `<p class="projectConstraint"><strong>Cannot be solved by a project</strong>${packet.projectBrief.nonBuildableGates.map(escapeHtml).join(" · ")}</p>`
    : "";
  const projectLabel = ({ planned: "Planned / not client work", "in-progress": "In progress / not client work", completed: "Completed / self-initiated" })[project.status] ?? "Planned / not client work";
  let artifactHref = "";
  try { if (project.artifactUrl) artifactHref = validateArtifactUrl(project.artifactUrl); } catch { /* Ignore corrupt local state. */ }
  const projectAction = project.status === "planned"
    ? `<button type="button" class="primaryCompact" data-action="start-project">Start project</button>`
    : project.status === "in-progress"
      ? `<button type="button" class="primaryCompact" data-action="finish-project">Attach artifact and complete</button>`
      : `${artifactHref ? `<a class="quietButton buttonLink" href="${escapeHtml(artifactHref)}" target="_blank" rel="noopener noreferrer">View artifact</a>` : ""}<button type="button" class="quietButton" data-action="reopen-project">Reopen project</button>`;
  const publicationAction = project.status !== "completed" || !connection.authenticated || !connection.capabilities.publicPortfolios ? ""
    : app.portfolioPublication?.slug
      ? `<a class="quietButton buttonLink" href="${escapeHtml(app.portfolioPublication.url)}" target="_blank" rel="noopener noreferrer">Open recruiter link</a><button type="button" class="quietButton" data-action="revoke-portfolio">Revoke recruiter link</button>`
      : `<button type="button" class="primaryCompact" data-action="publish-portfolio">Publish recruiter link</button>`;
  const outreach = app.outreach ?? {};
  const outreachStatus = outreach.replyReceivedAt
    ? `Reply ${outreach.replyHandledAt ? "handled" : "needs attention"} · ${formatDate(outreach.replyReceivedAt)}`
    : outreach.sentAt ? `Sent ${formatDate(outreach.sentAt)} · follow up ${formatDate(outreach.followUpAt)}` : "Drafted / not sent";
  const proofHref = portfolioHref(packet, project);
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
    <div class="workflowGrid">
      <section class="sprintBlock" tabindex="-1"><p>Unique project workspace</p><h4>${escapeHtml(packet.projectBrief.title)}</h4><p>${escapeHtml(packet.projectBrief.objective)}</p><p class="projectThesis">${escapeHtml(packet.projectBrief.thesis)}</p>${constraintMarkup}<div class="projectValue"><strong>Value hypothesis</strong><p>${escapeHtml(packet.projectBrief.valueHypothesis)}</p></div><div class="projectProgress"><span>${completedCount}/${packet.projectBrief.deliverables.length} deliverables</span><progress max="${packet.projectBrief.deliverables.length}" value="${completedCount}">${completedCount}</progress></div><ol class="projectChecklist">${packet.projectBrief.deliverables.map((item, index) => `<li${nextDeliverable?.index === index ? ` class="isCurrent" aria-current="step"` : ""}><label><input type="checkbox" data-project-step="${index}"${completedDeliverables.has(item) ? " checked" : ""}${project.status !== "in-progress" ? " disabled" : ""}><span>${nextDeliverable?.index === index ? `<small>Next task · Step ${index + 1} of ${packet.projectBrief.deliverables.length}</small>` : ""}${escapeHtml(item)}</span></label></li>`).join("")}</ol><strong>${escapeHtml(projectLabel)}</strong><div class="packetUtilities">${projectAction}${publicationAction}<a class="quietButton buttonLink" href="${escapeHtml(proofHref)}">Open portable portfolio</a></div></section>
      <section class="outreachBlock"><p>Outreach sequence</p><h4>Lead with a relevant idea, not a résumé dump.</h4><span class="workflowStatus">${escapeHtml(outreachStatus)}</span>
        <details><summary>Recruiter opener</summary><pre>${escapeHtml(packet.outreach.recruiter)}</pre></details>
        <details><summary>Hiring-manager note</summary><pre>${escapeHtml(packet.outreach.hiringManager)}</pre></details>
        <details><summary>Follow-up</summary><pre>${escapeHtml(packet.outreach.followUp)}</pre></details>
        <div class="packetUtilities"><button type="button" class="quietButton" data-action="research-contact">Research contact</button><button type="button" class="quietButton" data-action="copy-recruiter">Copy recruiter note</button><button type="button" class="quietButton" data-action="copy-manager">Copy manager note</button><button type="button" class="quietButton" data-action="copy-follow-up">Copy follow-up</button><button type="button" class="quietButton" data-action="copy-portfolio">Copy portfolio link</button>${outreach.sentAt ? "" : connection.authenticated && connection.capabilities.gmail && !outreach.gmailMessageId ? `<button type="button" class="primaryCompact" data-action="send-gmail">Review and send with Gmail</button>` : `<button type="button" class="primaryCompact" data-action="open-email">Open email draft</button>`}<button type="button" class="quietButton" data-action="record-outreach">${outreach.sentAt ? "Update conversation" : "Prepare / track outreach"}</button>${outreach.followUpAt ? `<button type="button" class="quietButton" data-action="download-reminder">Add calendar reminder</button>` : ""}</div>
      </section>
    </div>
    <p class="truthNotice">${escapeHtml(packet.truthNotice)}</p>
    <div class="packetUtilities"><button type="button" class="quietButton" data-action="copy-packet">Copy ATS resume</button><button type="button" class="quietButton" data-action="copy-cover">Copy cover note</button><button type="button" class="quietButton" data-action="download-packet">Download ATS text</button><button type="button" class="quietButton" data-action="print-packet">Print packet</button></div>
  </div>`;
}

function packetQuarantineMarkup(application) {
  return `<section class="sprintPreview" role="status"><p>Saved packet quarantined</p><h3>Rebuild from confirmed evidence</h3><p>${escapeHtml(application.packetQuarantine?.reason || "This saved packet no longer matches the confirmed profile.")} The original packet remains in local history, but its claims are hidden and cannot be copied, sent, approved, or reused.</p></section>`;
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
  if (!app.packet && app.packetQuarantine && app.status !== "submitted") return `<button type="button" class="primaryCompact" data-action="draft">Build replacement packet</button>`;
  if (app.status === "drafted") {
    const ready = app.packet?.evidenceNotes?.length && app.packet?.resume?.experience?.length && app.packet.resume.name && (app.packet.resume.email || app.packet.resume.phone);
    return `<button type="button" class="quietButton" data-action="back-shortlist">Back to shortlist</button><button type="button" class="primaryCompact" data-action="approve"${ready ? "" : " disabled title=\"Add contact details, verified facts, and work history first\""}>Approve exact packet</button>`;
  }
  if (app.status === "approved") return `<button type="button" class="quietButton" data-action="redraft">Reopen packet</button><a class="quietButton buttonLink" href="${escapeHtml(portfolioHref(app.packet, app.project))}">Portable portfolio</a><button type="button" class="primaryCompact" data-action="open-application">Open official application</button><button type="button" class="quietButton" data-action="record-receipt">Record submitted</button>`;
  return `<span class="submittedReceipt">Submitted ${escapeHtml(app.receipt?.date ?? "")}${app.receipt?.reference ? ` / ${escapeHtml(app.receipt.reference)}` : ""}</span><a class="quietButton buttonLink" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">View official listing</a>`;
}

function renderDetail() {
  const filtered = visibleJobs();
  if (!filtered.length && activeMode !== "search") {
    $("#jobDetail").innerHTML = `<div class="modeEmpty"><p>${escapeHtml(activeMode)} mode</p><h2>No ${escapeHtml(activeMode)} work needs attention yet.</h2><span>The command brain will move the next qualified role here automatically.</span><button type="button" class="quietButton" data-action="back-results">Return to opportunities</button></div>`;
    return;
  }
  const job = filtered.find(item => item.id === state.selectedId) ?? filtered[0] ?? jobs.find(item => item.id === state.selectedId) ?? jobs[0];
  if (!job) return;
  if (job.id !== state.selectedId) state.selectedId = job.id;
  const fit = scoreJob(job, state.profile);
  const app = applicationFor(job.id);
  const attention = attentionFor(job);
  const publication = job.publishedAt ? `Published ${formatDate(job.publishedAt)}` : "Publish date not listed";
  const checked = job.verifiedAt ? `Checked ${formatDate(job.verifiedAt)}` : "Imported by you";
  $("#jobDetail").innerHTML = `<button type="button" class="mobileBack" data-action="back-results">Back to opportunities</button><header class="detailHeader">
      <div class="detailSource"><span>${escapeHtml(job.custom ? "Imported role" : !job.board ? "Official source snapshot" : job.listed === false ? "No longer listed" : job.listed === null ? "Source check unavailable" : "Official source")}</span><a href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">Open source</a></div>
      <h2 id="detailTitle">${escapeHtml(job.title)}</h2>
      <p class="detailCompany">${escapeHtml(job.company)}</p>
      <p class="workflowStage">Current workflow · ${escapeHtml(deriveWorkflowStage(app).replaceAll("-", " "))}</p>
      <p class="detailSummary">${escapeHtml(job.summary)}</p>
      <dl class="jobFacts"><div><dt>Location</dt><dd>${escapeHtml(job.location)}</dd></div><div><dt>Arrangement</dt><dd>${escapeHtml(job.arrangement)}</dd></div><div><dt>Compensation</dt><dd>${escapeHtml(job.salary)}</dd></div><div><dt>Freshness</dt><dd>${escapeHtml(publication)}<br>${escapeHtml(checked)}</dd></div></dl>
    </header>
    ${momentumMarkup(job, app)}
    <section class="fitReadout">
      <div><p>Evidence coverage</p><strong>${fit.matchedCount}/${fit.totalCount}</strong><span>${escapeHtml(fit.classification === "bridgeable" ? "Bridgeable" : fit.classification[0].toUpperCase() + fit.classification.slice(1))}${fit.hardGateMissing.length ? ` · ${fit.hardGateMissing.length} core gate${fit.hardGateMissing.length === 1 ? "" : "s"} missing` : " · core gates covered"}</span></div>
      <div><p>Growth read</p><strong>${escapeHtml(job.growth)}</strong><span>Judgment based on title, scope, and path</span></div>
    </section>
    <section class="alignmentBlock"><h3>Why it aligns</h3><div>${job.alignment.map(item => `<span>${escapeHtml(item)}</span>`).join("") || "<span>Imported role. Review alignment manually.</span>"}</div></section>
    <div class="proofGrid">
      <section><h3>Evidence found</h3>${fit.matched.length ? `<ul>${fit.matched.map(signal => `<li><strong>${escapeHtml(signal.label)}</strong><span>${signal.evidence.map(fact => escapeHtml(fact.id)).join(", ")}</span></li>`).join("")}</ul>` : "<p>No matching source facts yet.</p>"}</section>
      <section><h3>Proof to build</h3>${fit.missing.length ? `<ul>${fit.missing.map(signal => `<li>${escapeHtml(signal.label)}</li>`).join("")}</ul>` : "<p>No core gaps detected. Review the official description before applying.</p>"}</section>
    </div>
    ${attention.needed ? `<aside class="detailAttention" role="status"><strong>Needs attention</strong><span>${attention.reasons.map(reason => escapeHtml(reason.message)).join(" · ")}</span></aside>` : ""}
    ${app.packet ? packetMarkup(app.packet, app) : app.packetQuarantine ? packetQuarantineMarkup(app) : `<section class="sprintPreview"><p>Suggested proof sprint</p><h3>${escapeHtml(job.sprint.title)}</h3><p>${escapeHtml(job.sprint.brief)}</p><ul>${job.sprint.deliverables.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>`}
    <footer class="detailActions" data-selected-job="${escapeHtml(job.id)}">${actionMarkup(job, app)}</footer>`;
}

function paint() {
  renderSystemBrief();
  renderList();
  renderDetail();
}

function render() {
  paint();
}

function withProject(current, job, project) {
  const packet = current.packet ? buildPacket(job, state.profile, project) : current.packet;
  return {
    ...current,
    status: current.status === "approved" ? "drafted" : current.status,
    approvedFingerprint: current.status === "approved" ? null : current.approvedFingerprint,
    project,
    packet,
    updatedAt: new Date().toISOString()
  };
}

function updateApplication(jobId, updater, focusSelector = "[data-next-control]") {
  state.applications[jobId] = updater(applicationFor(jobId));
  saveState();
  render();
  ($(`#jobDetail ${focusSelector}`) ?? $("#jobDetail")).focus({ preventScroll: true });
}

async function refreshOfficialFeeds({ silent = false } = {}) {
  const button = $("#refreshJobs");
  const buttonLabel = button.textContent;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.textContent = "Checking…";
  $("#syncStatus").textContent = "Checking official employer feeds";
  try {
    const discoverLocally = async () => (await import("./worker.js?v=20260731-14")).discoverJobs();
    const data = STATIC_MODE
      ? await discoverLocally()
      : await fetch("api/discover", { headers: { accept: "application/json" } }).then(response => response.ok ? response.json() : discoverLocally());
    const updates = new Map((data.roles ?? []).map(role => [role.id, role]));
    const priorJobs = new Map(jobs.map(job => [job.id, job]));
    const fixedJobs = dedupeJobs([...seedJobs, ...state.customJobs]).map(job => {
      const update = updates.get(job.id);
      const currentSignals = update ? signalsFromDescription(update.descriptionPlain) : [];
      let next = update ? normalizeJob({
        ...job,
        ...update,
        salary: update.salary || job.salary,
        arrangement: update.arrangement || job.arrangement,
        signals: currentSignals.length ? currentSignals : job.signals,
        verifiedAt: update.checkedAt
      }) : job;
      const sourceCheck = state.sourceChecks[job.id];
      if (sourceCheck && Date.parse(sourceCheck.verifiedAt) > (Date.parse(next.verifiedAt) || 0)) {
        next = normalizeJob({ ...next, listed: sourceCheck.listed, verifiedAt: sourceCheck.verifiedAt });
      }
      const prior = priorJobs.get(job.id) ?? job;
      const application = applicationFor(job.id);
      if (["drafted", "approved"].includes(application.status) && (prior.sourceFingerprint !== next.sourceFingerprint || (next.listed === false && prior.listed !== false))) {
        state.applications[job.id] = clearPacket(application);
      }
      return next;
    });
    const discoveries = (data.discoveries ?? []).map(role => {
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
        state.applications[next.id] = clearPacket(application);
      }
      state.applications[next.id] ??= { status: "discovered", approvedFingerprint: null };
      return next;
    });
    state.feedJobs = dedupeJobs([...fixedJobs.filter(job => !job.custom), ...discoveries]);
    jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
    state.lastSync = data.checkedAt;
    saveState();
    $("#syncStatus").textContent = `Official feeds checked ${formatDate(data.checkedAt)}${data.providers?.failed ? `; ${data.providers.failed} unavailable` : ""}`;
    render();
    if (!silent) toast(`Official feeds refreshed. ${discoveries.length} additional matches found.`);
  } catch {
    $("#syncStatus").textContent = "Verified snapshot shown. Live refresh unavailable.";
    if (!silent) toast("Live refresh is unavailable. The verified snapshot remains visible.");
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.textContent = buttonLabel;
  }
}

const commandCopy = {
  reply: ["Handle the reply", "Open the conversation that needs you."],
  interview: ["Prepare interview answers", "Open the scheduled interview record and complete five evidence-backed answers."],
  "follow-up": ["Review follow-up", "Review the saved note before anything leaves the system."],
  monitor: ["Update application status", "Record only a real reply, interview, outcome, or follow-up change."],
  profile: ["Complete profile", "Add the missing evidence needed for approval."],
  "verify-source": ["Check source", "Check that the opportunity is still live."],
  "start-project": ["Start the proof sprint", "Begin the highest-value role-specific build."],
  "build-project": ["Open next proof task", "Open and focus the first unfinished deliverable."],
  "finish-project": ["Publish proof", "Attach the completed HTTPS project."],
  "record-outreach": ["Prepare outreach", "Review the proof-first conversation and follow-up date."],
  approve: ["Approve the exact packet", "Freeze this source-backed version for use."],
  "open-application": ["Open application", "Use the approved packet; submission remains yours."],
  "record-receipt": ["Record submission receipt", "Save the official confirmation only after the application is accepted."],
  draft: ["Build packet", "Create the resume, proof brief, and outreach from saved facts."],
  shortlist: ["Save target", "Move the strongest current role into the active pipeline."],
  "refresh-feeds": ["Refresh official feeds", "Check employers for current creative and AI roles."],
  "show-search": ["Search mode", "Explore ranked opportunities."],
  "show-proof": ["Proof mode", "Focus the workspace on active project campaigns."],
  "show-outreach": ["Outreach mode", "Focus on completed proof and conversations."],
  "show-interview": ["Interview mode", "Focus on submitted roles and replies."],
  "import-role": ["Import a role", "Add an official job listing to the command center."],
  "edit-profile": ["Edit profile facts", "Update the evidence the agent is allowed to use."],
  "enable-alerts": ["Enable attention alerts", "Get notified when a reply or due action needs you."],
  "export-backup": ["Export a backup", "Download your current local career-agent state."]
};
const commands = commandRegistry.map(command => ({ ...command, title: commandCopy[command.id]?.[0] ?? command.id, description: commandCopy[command.id]?.[1] ?? "Run command." }));

function setReceipt(status, message) {
  const receipt = $("#commandReceipt");
  receipt.dataset.status = status;
  receipt.textContent = message;
  $("#commandDeck").dataset.systemState = status === "listening" ? "listening" : status === "running" ? "processing" : ["failed", "blocked", "needs-approval"].includes(status) ? "blocked" : status === "completed" ? "success" : "ready";
}

function setMode(mode, openWorkspace = false) {
  if (!["search", "proof", "outreach", "interview"].includes(mode)) return;
  activeMode = mode;
  $("#systemModeLabel").textContent = `${mode} mode`;
  document.body.dataset.commandMode = mode;
  for (const tab of document.querySelectorAll("[data-mode]")) {
    const selected = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  $("#stageFilter").value = "all";
  const first = visibleJobs()[0];
  if (first && !visibleJobs().some(job => job.id === state.selectedId)) state.selectedId = first.id;
  renderList();
  renderDetail();
  if (openWorkspace) {
    $("#operationsPanel").open = true;
    $("#operationsPanel").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
}

function jobForCommand(commandId, requestedJobId) {
  if (requestedJobId) return jobs.find(job => job.id === requestedJobId);
  if (currentBrief?.priority.id === commandId) return jobs.find(job => job.id === currentBrief.priority.jobId);
  return jobs.find(job => applicationMomentum(job, applicationFor(job.id), state.profile).next.code === commandId) ?? null;
}

function approvalPayload(proposal, job) {
  const app = job ? applicationFor(job.id) : {};
  return {
    actionId: proposal.id,
    jobId: job?.id ?? null,
    sourceFingerprint: job?.sourceFingerprint ?? null,
    packetFingerprint: app.packet ? packetFingerprint(app.packet) : null,
    recipient: app.outreach?.contactEmail ?? null,
    followUpAt: app.outreach?.followUpAt ?? null
  };
}

function requestCommandApproval(proposal, job, fromVoice) {
  const payload = approvalPayload(proposal, job);
  pendingApproval = { proposal, jobId: job?.id ?? null, fromVoice, payload, hash: approvalPayloadHash(payload) };
  $("#approvalTitle").textContent = proposal.title;
  $("#approvalPreview").textContent = job
    ? `${proposal.title} for ${job.title} at ${job.company}. ${proposal.reason || commandCopy[proposal.id]?.[1] || "Review the exact action before continuing."}`
    : proposal.reason || "Review the exact action before continuing.";
  $("#approvalActionId").value = proposal.id;
  $("#approvalJobId").value = job?.id ?? "";
  openDialog("commandApprovalDialog");
  setReceipt("needs-approval", "Waiting for your approval. Nothing external has happened.");
}

async function prepareConnectedAction(actionId, job, input, title, preview) {
  if (!connection.authenticated) throw new Error("Connect the secure Worker before using this action.");
  setReceipt("running", "Preparing the exact action preview…");
  const response = await fetch("/api/actions", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ actionId, jobId: job?.id ?? null, input, expectedRevision: connection.revision })
  });
  const result = await response.json();
  if (response.status !== 409 || result.status !== "needs-approval" || !result.approvalHash) throw new Error(result.error || result.message || "The connected action could not be prepared.");
  pendingApproval = {
    server: true,
    proposal: { id: actionId, title, reason: preview },
    jobId: job?.id ?? null,
    input,
    localHash: approvalPayloadHash(input),
    serverHash: result.approvalHash
  };
  $("#approvalTitle").textContent = title;
  $("#approvalPreview").textContent = preview;
  $("#approvalActionId").value = actionId;
  $("#approvalJobId").value = job?.id ?? "";
  openDialog("commandApprovalDialog");
  setReceipt("needs-approval", "Waiting for exact approval. Nothing has been published, revoked, or sent.");
}

async function executeConnectedAction(approval) {
  if (approvalPayloadHash(approval.input) !== approval.localHash) throw new Error("The approved payload changed. Review it again.");
  setReceipt("running", `${approval.proposal.title}…`);
  const response = await fetch("/api/actions", {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ actionId: approval.proposal.id, jobId: approval.jobId, input: approval.input, expectedRevision: connection.revision, approvalHash: approval.serverHash })
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || result.message || "The approved action failed. Nothing else was changed.");
  connection.revision = result.revision;
  const app = applicationFor(approval.jobId);
  if (approval.proposal.id === "publish-portfolio") {
    const url = new URL(result.url, location.origin).href;
    state.applications[approval.jobId] = { ...app, portfolioPublication: { slug: result.slug, url, publishedAt: new Date().toISOString() } };
    await navigator.clipboard?.writeText(url).catch(() => {});
    setReceipt("completed", "Recruiter portfolio published and its revocable link copied.");
  } else if (approval.proposal.id === "revoke-portfolio") {
    state.applications[approval.jobId] = { ...app, portfolioPublication: null };
    setReceipt("completed", "Recruiter portfolio revoked. Its public link no longer resolves.");
  } else if (approval.proposal.id === "send-outreach") {
    state.applications[approval.jobId] = {
      ...app,
      outreach: {
        ...app.outreach,
        contactEmail: approval.input.to,
        draftedAt: app.outreach?.draftedAt || new Date().toISOString(),
        sentAt: localIsoDate(),
        followUpAt: approval.input.followUpAt,
        gmailMessageId: result.gmail?.id,
        gmailThreadId: result.gmail?.threadId,
        packetFingerprint: approval.input.packetFingerprint
      }
    };
    setReceipt("completed", "Approved Gmail outreach sent. Reply monitoring is now bound to its thread.");
  }
  saveState();
  render();
}

function portfolioSnapshot(job, app) {
  return {
    title: `${state.profile.name || "George"} / ${job.company}`,
    intro: `A role-specific proof campaign for ${job.title}, built from the opportunity's real requirements and published with explicit approval.`,
    projects: [{
      company: job.company,
      role: job.title,
      title: app.packet.projectBrief.title,
      summary: app.packet.projectBrief.valueHypothesis,
      artifactUrl: app.project.artifactUrl
    }]
  };
}

function openNextProofDeliverable(job) {
  const next = nextProofDeliverable(applicationFor(job.id));
  if (!next) throw new Error("Every proof task is complete. Attach the finished HTTPS artifact next.");
  state.selectedId = job.id;
  saveState();
  history.replaceState(null, "", `#${slug(job.company)}`);
  $("#operationsPanel").open = true;
  setMode("proof");
  const control = $(`#jobDetail [data-project-step="${next.index}"]`);
  if (!control) throw new Error("The next proof task could not be opened. Refresh and try again.");
  control.closest("li").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  control.focus({ preventScroll: true });
  const message = `Opened step ${next.position} of ${next.total}: ${next.title}`;
  toast(message);
  return message;
}

async function triggerJobAction(commandId, job) {
  if (commandId === "profile") {
    openDialog("profileDialog");
    return "Profile facts opened.";
  }
  if (!job) throw new Error("No matching role is ready for that command.");
  if (commandId === "build-project") return openNextProofDeliverable(job);
  state.selectedId = job.id;
  saveState();
  render();
  if (commandId === "verify-source") {
    window.open(job.url, "_blank", "noopener,noreferrer");
    $("#operationsPanel").open = true;
    return "Official source opened. Confirm it in the workspace after checking.";
  }
  const mapped = ({ "follow-up": "record-outreach", monitor: "record-outreach", reply: "record-outreach", interview: "record-outreach" })[commandId] ?? commandId;
  const control = $(`#jobDetail [data-action="${mapped}"]`);
  if (!control) throw new Error("That action is not available for the role's current state.");
  control.click();
  return commandCopy[commandId]?.[1] ?? "Command completed.";
}

async function executeCommand(proposal, { fromVoice = false, approved = false } = {}) {
  const command = typeof proposal === "string" ? { id: proposal } : proposal;
  const copy = commandCopy[command.id] ?? [command.title ?? command.id, command.reason ?? "Run command."];
  const resolved = { title: command.title ?? copy[0], reason: command.reason ?? copy[1], ...command };
  const mode = resolved.id.match(/^show-(search|proof|outreach|interview)$/)?.[1];
  if (mode) {
    setMode(mode, true);
    setReceipt("completed", `${copy[0]} active.`);
    return;
  }
  if (resolved.id === "refresh-feeds") {
    setReceipt("running", "Checking official employer feeds…");
    await refreshOfficialFeeds();
    setReceipt("completed", "Official feeds checked. The priority has been recomputed.");
    return;
  }
  if (resolved.id === "import-role") return openDialog("importDialog");
  if (resolved.id === "edit-profile") return openDialog("profileDialog");
  if (resolved.id === "enable-alerts") return enableAlerts();
  if (resolved.id === "export-backup") return exportState();
  const job = jobForCommand(resolved.id, resolved.jobId);
  // Opening the follow-up workspace is reversible; sending from it is separately hash-approved.
  const requiresApproval = resolved.id === "follow-up" ? false : resolved.requiresApproval ?? ["approve", "open-application"].includes(resolved.id);
  if (requiresApproval && !approved) return requestCommandApproval(resolved, job, fromVoice);
  setReceipt("running", `${resolved.title}…`);
  try {
    const message = await triggerJobAction(resolved.id, job);
    setReceipt("completed", message);
    if (fromVoice && "speechSynthesis" in window) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(message));
    }
  } catch (problem) {
    setReceipt("failed", problem.message);
    toast(problem.message);
  }
}

let paletteItems = [];
let paletteIndex = 0;
let paletteTrigger = null;

function renderCommandResults(query = "") {
  const search = query.trim().toLowerCase();
  const dynamic = currentBrief ? [{
    id: "system-priority",
    commandId: currentBrief.priority.id,
    jobId: currentBrief.priority.jobId,
    title: `Act now: ${currentBrief.priority.title}`,
    description: currentBrief.priority.reason,
    proposal: currentBrief.priority
  }] : [];
  paletteItems = [...dynamic, ...commands].filter(item => !search || `${item.title} ${item.description} ${(item.aliases ?? []).join(" ")}`.toLowerCase().includes(search));
  paletteIndex = Math.min(paletteIndex, Math.max(0, paletteItems.length - 1));
  $("#commandResults").innerHTML = paletteItems.length ? paletteItems.map((item, index) => `<button id="command-option-${index}" type="button" class="commandOption" role="option" aria-selected="${index === paletteIndex}" data-command-index="${index}"><i aria-hidden="true">${index === 0 && item.id === "system-priority" ? "↗" : "⌁"}</i><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.description)}</small></span><em>${item.id === "system-priority" ? "priority" : "command"}</em></button>`).join("") : `<p class="emptyState">No deterministic command matches. Try “show proof” or “refresh jobs.”</p>`;
  $("#paletteInput").setAttribute("aria-activedescendant", paletteItems.length ? `command-option-${paletteIndex}` : "");
}

function openCommandPalette(trigger, keyboard = false, query = "") {
  paletteTrigger = trigger ?? document.activeElement;
  paletteIndex = 0;
  $("#paletteInput").value = query;
  renderCommandResults(query);
  $("#commandDialog").dataset.keyboardOpen = String(keyboard);
  $("#commandDialog").showModal();
  $("#paletteInput").focus({ preventScroll: true });
  $("#commandDialog").scrollTop = 0;
  $("#commandResults").scrollTop = 0;
}

function runPaletteItem(index = paletteIndex) {
  const item = paletteItems[index];
  if (!item) return;
  $("#commandDialog").close();
  executeCommand(item.proposal ?? { id: item.commandId ?? item.id, jobId: item.jobId, title: item.title, reason: item.description });
}

async function runTextCommand(value, fromVoice = false) {
  const resolved = resolveCommand(value, jobs);
  if (resolved.status === "matched") {
    $("#commandInput").value = "";
    return executeCommand(resolved.command, { fromVoice });
  }
  if (resolved.status === "ambiguous") {
    const parsed = parseCommand(value);
    paletteItems = resolved.choices.map(choice => ({ id: parsed.commandId, commandId: parsed.commandId, jobId: choice.jobId, title: choice.label, description: "Choose the intended role." }));
    paletteIndex = 0;
    $("#commandDialog").showModal();
    $("#paletteInput").value = value;
    $("#commandResults").innerHTML = paletteItems.map((item, index) => `<button id="command-option-${index}" type="button" class="commandOption" role="option" aria-selected="${index === 0}" data-command-index="${index}"><i aria-hidden="true">⌁</i><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.description)}</small></span><em>choose</em></button>`).join("");
    $("#paletteInput").setAttribute("aria-activedescendant", "command-option-0");
    $("#paletteInput").focus();
    return;
  }
  setReceipt("blocked", "Command not recognized. Choose a precise action from the command list.");
  openCommandPalette($("#commandInput"), false, value);
}

async function syncConnectedState(actionId = "sync-state") {
  if (!connection.authenticated || !connection.capabilities.storage) return false;
  try {
    const response = await fetch("/api/actions", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ actionId, input: { state }, expectedRevision: connection.revision })
    });
    const result = await response.json();
    if (response.status === 409) {
      setReceipt("blocked", "Another device changed the command center. Reload before syncing again.");
      return false;
    }
    if (!response.ok) throw new Error(result.error || "Connected sync failed.");
    connection.revision = result.revision;
    $("#connectionStatus strong").textContent = "Connected / synchronized";
    return true;
  } catch {
    $("#connectionStatus strong").textContent = "Connected / sync paused";
    return false;
  }
}

async function bootstrapConnectedAgent() {
  const status = $("#connectionStatus");
  if (STATIC_MODE) {
    status.dataset.connected = "false";
    status.querySelector("strong").textContent = "Local command mode";
    return;
  }
  try {
    const response = await fetch("/api/bootstrap", { credentials: "include", headers: { accept: "application/json" } });
    const data = await response.json();
    if (response.status === 401) {
      status.dataset.connected = "false";
      status.dataset.connectable = "true";
      status.querySelector("strong").textContent = "Connect Gmail";
      return;
    }
    if (!response.ok) throw new Error(data.error);
    connection.authenticated = Boolean(data.capabilities?.storage);
    connection.revision = data.revision ?? 0;
    connection.capabilities = data.capabilities ?? {};
    connection.vapidPublicKey = data.vapidPublicKey ?? "";
    connection.events = Array.isArray(data.events) ? data.events : [];
    if (!connection.authenticated) {
      status.dataset.connected = "false";
      status.querySelector("strong").textContent = "Live feeds / local state";
      return;
    }
    status.dataset.connected = "true";
    status.querySelector("strong").textContent = data.capabilities?.gmailPolling ? "Connected / monitoring" : "Connected / state sync";
    if (data.state && data.revision > 0 && Object.keys(data.state).length) {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state }));
      const localChanged = state.updatedAt && JSON.stringify(data.state) !== JSON.stringify(state);
      if (localChanged) {
        connection.pendingServerState = data.state;
        status.dataset.conflict = "true";
        status.querySelector("strong").textContent = "Choose sync version";
        openDialog("syncConflictDialog");
      } else {
        state = hydrateState(data.state);
        jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
        render();
      }
    } else if (data.capabilities?.storage) {
      await syncConnectedState("import-state");
    }
  } catch {
    status.dataset.connected = "false";
    status.querySelector("strong").textContent = "Local command mode";
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return null;
  try {
    await navigator.serviceWorker.register(new URL("sw.js", location.href), { scope: "./" });
    return navigator.serviceWorker.ready;
  } catch { return null; }
}

function decodePushKey(value) {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
}

async function enableAlerts() {
  if (!("Notification" in window)) return setReceipt("blocked", "This browser does not support notifications. Due actions remain visible here.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return setReceipt("blocked", "Notifications were not enabled. The command center still tracks attention here.");
  const registration = await registerServiceWorker();
  localStorage.setItem("build-value-alerts", "enabled");
  localStorage.setItem("build-value-alert-signature", `${currentBrief?.priority.id}|${currentBrief?.priority.jobId}|${currentBrief?.vitals.actionsDue}`);
  if (registration && connection.capabilities.pushSubscriptions && connection.vapidPublicKey) {
    try {
      const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodePushKey(connection.vapidPublicKey) });
      const response = await fetch("/api/push-subscriptions", { method: "POST", credentials: "include", headers: { "content-type": "application/json" }, body: JSON.stringify(subscription.toJSON()) });
      if (!response.ok) throw new Error();
      setReceipt("completed", "Phone alerts connected for replies and actions that need you.");
      return;
    } catch { /* Fall through to honest on-device mode. */ }
  }
  setReceipt("completed", "On-device alerts enabled while this site is open or backgrounded. Closed-app alerts activate with the connected agent.");
}

async function checkLocalAlerts() {
  if (!("Notification" in window) || localStorage.getItem("build-value-alerts") !== "enabled" || Notification.permission !== "granted" || !document.hidden) return;
  const brief = deriveSystemBrief({ ...state, events: connection.events }, jobs, state.profile);
  const signature = `${brief.priority.id}|${brief.priority.jobId}|${brief.vitals.actionsDue}`;
  if (!brief.vitals.actionsDue || signature === localStorage.getItem("build-value-alert-signature")) return;
  const registration = await registerServiceWorker();
  await registration?.showNotification("Build Value needs your attention", { body: brief.priority.title, tag: signature, data: { url: "agent.html" }, icon: "favicon.svg" });
  localStorage.setItem("build-value-alert-signature", signature);
}

function exportState() {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), state }, null, 2)], { type: "application/json" }));
  anchor.download = `build-value-backup-${localIsoDate()}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href));
  setReceipt("completed", "Encrypted storage is recommended for the downloaded backup; it contains your career data.");
}

function startSystemField() {
  const canvas = $("#systemField");
  const context = canvas.getContext("2d", { alpha: true });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, frame = 0, running = false;
  const nodes = Array.from({ length: 9 }, (_, index) => ({ orbit: .17 + index % 3 * .1, angle: index * 2.17, speed: .00009 + index % 4 * .000025, size: 1.2 + index % 3 }));
  const colors = { urgent: [255,91,59], blocked: [255,134,113], listening: [183,239,228], processing: [255,94,174], success: [183,239,228], ready: [255,91,59] };
  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    width = box.width; height = box.height;
    canvas.width = Math.max(1, Math.round(width * ratio)); canvas.height = Math.max(1, Math.round(height * ratio));
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(performance.now());
  }
  function draw(time) {
    context.clearRect(0, 0, width, height);
    const stateColor = colors[$("#commandDeck").dataset.systemState] ?? colors.ready;
    const cx = width * (width < 810 ? .78 : .76), cy = height * .48;
    const radius = Math.min(width, height) * .42;
    const glow = context.createRadialGradient(cx, cy, 0, cx, cy, radius);
    glow.addColorStop(0, `rgba(${stateColor.join(",")},.12)`); glow.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = glow; context.fillRect(0, 0, width, height);
    context.lineWidth = 1;
    for (let ring = 1; ring <= 4; ring += 1) {
      context.beginPath(); context.strokeStyle = `rgba(${ring === 3 ? stateColor.join(",") : "255,255,255"},${ring === 3 ? .11 : .055})`;
      context.arc(cx, cy, radius * ring / 4, 0, Math.PI * 2); context.stroke();
    }
    for (const node of nodes) {
      const angle = node.angle + (reduced.matches ? 0 : time * node.speed);
      const x = cx + Math.cos(angle) * radius * node.orbit * 2.25;
      const y = cy + Math.sin(angle) * radius * node.orbit * 1.18;
      context.beginPath(); context.moveTo(cx, cy); context.lineTo(x, y); context.strokeStyle = "rgba(255,255,255,.035)"; context.stroke();
      context.beginPath(); context.arc(x, y, node.size, 0, Math.PI * 2); context.fillStyle = `rgba(${stateColor.join(",")},.72)`; context.fill();
    }
  }
  function loop(time) { if (!running) return; draw(time); frame = requestAnimationFrame(loop); }
  function update() {
    running = !document.hidden && !reduced.matches && ["listening", "processing", "urgent", "blocked", "success"].includes($("#commandDeck").dataset.systemState);
    cancelAnimationFrame(frame);
    if (running) frame = requestAnimationFrame(loop); else draw(performance.now());
  }
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener("visibilitychange", update);
  reduced.addEventListener?.("change", update);
  new MutationObserver(update).observe($("#commandDeck"), { attributes: true, attributeFilter: ["data-system-state"] });
  resize(); update();
}

for (const tab of document.querySelectorAll("[data-mode]")) {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
  tab.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...document.querySelectorAll("[data-mode]")];
    const index = tabs.indexOf(event.currentTarget);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    setMode(tabs[next].dataset.mode);
  });
}

$("#actNow").addEventListener("click", () => executeCommand(currentBrief.priority));
$("#copyRunPrompt").addEventListener("click", async () => {
  if (!currentExecutionRun?.workingPrompt) return;
  await navigator.clipboard.writeText(currentExecutionRun.workingPrompt);
  setReceipt("completed", "Working prompt copied. Completion still requires the listed evidence receipt.");
});
$("#openCommand").addEventListener("click", event => openCommandPalette(event.currentTarget));
$("#commandForm").addEventListener("submit", event => {
  event.preventDefault();
  runTextCommand($("#commandInput").value);
});
const compactCommand = matchMedia("(max-width: 420px)");
const updateCommandPlaceholder = () => { $("#commandInput").placeholder = compactCommand.matches ? "Ask Build Value…" : "Tell the agent what to do…"; };
compactCommand.addEventListener?.("change", updateCommandPlaceholder);
updateCommandPlaceholder();
$("#paletteInput").addEventListener("input", event => { paletteIndex = 0; renderCommandResults(event.target.value); });
$("#paletteInput").addEventListener("keydown", event => {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "ArrowDown") paletteIndex = Math.min(paletteItems.length - 1, paletteIndex + 1);
  else if (event.key === "ArrowUp") paletteIndex = Math.max(0, paletteIndex - 1);
  else if (event.key === "Home") paletteIndex = 0;
  else if (event.key === "End") paletteIndex = Math.max(0, paletteItems.length - 1);
  else if (event.key === "Enter") { event.preventDefault(); return runPaletteItem(); }
  else if (event.key === "Escape") return;
  else return;
  event.preventDefault();
  for (const [index, option] of [...document.querySelectorAll(".commandOption")].entries()) option.setAttribute("aria-selected", String(index === paletteIndex));
  $("#paletteInput").setAttribute("aria-activedescendant", `command-option-${paletteIndex}`);
  document.querySelector(`.commandOption[data-command-index="${paletteIndex}"]`)?.scrollIntoView({ block: "nearest" });
  $("#commandDialog").scrollTop = 0;
});
$("#commandResults").addEventListener("click", event => {
  const option = event.target.closest("[data-command-index]");
  if (option) runPaletteItem(Number(option.dataset.commandIndex));
});
$("#commandDialog").addEventListener("close", () => paletteTrigger?.focus?.({ preventScroll: true }));

document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if ($("#commandDialog").open) $("#commandDialog").close();
    else openCommandPalette(document.activeElement, true);
  }
});

$("#commandApprovalForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!pendingApproval) return event.currentTarget.closest("dialog").close();
  if (pendingApproval.server) {
    const approved = pendingApproval;
    pendingApproval = null;
    event.currentTarget.closest("dialog").close();
    return executeConnectedAction(approved).catch(problem => setReceipt("failed", problem.message));
  }
  const job = pendingApproval.jobId ? jobs.find(item => item.id === pendingApproval.jobId) : null;
  const currentPayload = approvalPayload(pendingApproval.proposal, job);
  if (approvalPayloadHash(currentPayload) !== pendingApproval.hash) {
    pendingApproval = null;
    event.currentTarget.closest("dialog").close();
    return setReceipt("blocked", "The action changed after preview. Review the new version before approving.");
  }
  const approved = pendingApproval;
  pendingApproval = null;
  event.currentTarget.closest("dialog").close();
  executeCommand(approved.proposal, { fromVoice: approved.fromVoice, approved: true });
});

function setupVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const button = $("#voiceButton");
  if (!SpeechRecognition) {
    button.title = "Voice input is unavailable in this browser. Type a command instead.";
    button.addEventListener("click", () => { $("#commandInput").focus(); setReceipt("blocked", "Voice input is unavailable here. The text command line is ready."); });
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = "en-US";
  let listening = false;
  let lastFinal = "";
  button.addEventListener("click", () => {
    try { listening ? recognition.abort() : recognition.start(); }
    catch { setReceipt("blocked", "Voice input is already changing state. Wait a moment or type the command."); }
  });
  recognition.onstart = () => {
    listening = true;
    lastFinal = "";
    button.setAttribute("aria-pressed", "true");
    $("#commandDeck").dataset.systemState = "listening";
    setReceipt("listening", "Listening. Say one precise command.");
  };
  recognition.onresult = event => {
    let interim = "", final = "";
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const transcript = event.results[index][0].transcript.trim();
      if (event.results[index].isFinal) final += transcript; else interim += transcript;
    }
    $("#commandInput").value = final || interim;
    if (final && final !== lastFinal) {
      lastFinal = final;
      $("#commandDeck").dataset.systemState = "processing";
      runTextCommand(final, true);
    }
  };
  recognition.onerror = event => {
    const message = event.error === "not-allowed" ? "Microphone permission was denied. Type the command instead." : event.error === "no-speech" ? "No speech detected. Try again or type the command." : "Voice input stopped. The text command line is ready.";
    setReceipt("blocked", message);
  };
  recognition.onend = () => {
    listening = false;
    button.setAttribute("aria-pressed", "false");
    if ($("#commandDeck").dataset.systemState === "listening") $("#commandDeck").dataset.systemState = "ready";
  };
}

$("#connectionStatus").addEventListener("click", () => {
  if (connection.pendingServerState) openDialog("syncConflictDialog");
  else if ($("#connectionStatus").dataset.connectable === "true") location.href = "/auth/google/start";
  else setReceipt("completed", connection.authenticated ? "Connected state is synchronized across approved devices." : "Running locally. Connect through the Worker deployment to monitor Gmail and closed-app alerts.");
});
$("#syncConflictDialog").addEventListener("click", async event => {
  const choice = event.target.closest("[data-sync-choice]")?.dataset.syncChoice;
  if (!choice || !connection.pendingServerState) return;
  if (choice === "server") {
    state = hydrateState(connection.pendingServerState);
    jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    render();
  } else {
    if (!await syncConnectedState("import-state")) return;
  }
  connection.pendingServerState = null;
  $("#connectionStatus").dataset.conflict = "false";
  $("#connectionStatus strong").textContent = "Connected / synchronized";
  event.currentTarget.close();
});
$("#enableAlerts").addEventListener("click", enableAlerts);
$("#exportState").addEventListener("click", exportState);
$("#importState").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error("Backup is too large.");
    const payload = JSON.parse(await file.text());
    const imported = payload.state ?? payload;
    if (!imported?.profile || !imported?.applications || !Array.isArray(imported.customJobs) || !Array.isArray(imported.feedJobs)) throw new Error("That file is not a Build Value backup.");
    localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state }));
    state = hydrateState(imported);
    jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
    saveState();
    render();
    if (connection.authenticated) await syncConnectedState("import-state");
    setReceipt("completed", `Backup imported. ${jobs.length} roles and ${Object.keys(state.applications).length} application records verified.`);
  } catch (problem) {
    setReceipt("failed", problem.message);
  } finally {
    event.target.value = "";
  }
});

$("#jobList").addEventListener("click", event => {
  const card = event.target.closest("[data-job-id]");
  if (card) setSelected(card.dataset.jobId, true, event.detail > 0);
});

$("#attentionStrip").addEventListener("click", event => {
  activeMode = "search";
  $("#operationsPanel").open = true;
  $("#stageFilter").value = "attention";
  render();
  $(".opportunityPanel").scrollIntoView({ behavior: event.detail > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
  $(".opportunityPanel").focus({ preventScroll: true });
});

$("#jobDetail").addEventListener("click", async event => {
  const actionTarget = event.target.closest("[data-action]");
  const action = actionTarget?.dataset.action;
  const jobId = $(".detailActions")?.dataset.selectedJob;
  if (action === "back-results" && !jobId) return setMode("search", true);
  if (!action || !jobId) return;
  const job = jobs.find(item => item.id === jobId);
  const app = applicationFor(jobId);
  const fingerprint = app.packet ? packetFingerprint(app.packet) : null;
  try {
    if (action === "back-results") {
      $(".opportunityPanel").scrollIntoView({ behavior: event.detail > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
      $(".opportunityPanel").focus({ preventScroll: true });
    }
    if (action === "shortlist") updateApplication(jobId, current => transitionApplication(current, "shortlisted"));
    if (action === "confirm-source") {
      const verifiedAt = new Date().toISOString();
      const verifiedJob = { ...job, listed: true, verifiedAt };
      state.sourceChecks[jobId] = { listed: true, verifiedAt, url: job.url };
      if (job.custom) state.customJobs = state.customJobs.map(item => item.id === jobId ? verifiedJob : item);
      else state.feedJobs = dedupeJobs([verifiedJob, ...state.feedJobs.filter(item => item.id !== jobId)]);
      jobs = dedupeJobs([...state.feedJobs, ...seedJobs, ...state.customJobs]);
      saveState();
      render();
      $("#jobDetail [data-next-control]")?.focus({ preventScroll: true });
      toast("Official source confirmed live. The next action was recomputed.");
    }
    if (action === "unshortlist") updateApplication(jobId, current => transitionApplication(current, "discovered"));
    if (action === "back-shortlist") updateApplication(jobId, current => clearPacket(transitionApplication(current, "shortlisted")));
    if (action === "draft") updateApplication(jobId, current => {
      const project = current.project?.sourceFingerprint === job.sourceFingerprint
        ? current.project
        : { status: "planned", artifactUrl: "", completedDeliverables: [], sourceFingerprint: job.sourceFingerprint };
      const drafted = ["drafted", "approved"].includes(current.status)
        ? { ...current, status: "drafted", approvedFingerprint: null, updatedAt: new Date().toISOString() }
        : transitionApplication(current, "drafted");
      return { ...drafted, packet: buildPacket(job, state.profile, project), packetQuarantine: null, project, outreach: current.outreach ?? {} };
    });
    if (action === "approve") {
      updateApplication(jobId, current => transitionApplication(current, "approved", fingerprint, state.profile, job.sourceFingerprint));
      toast("Exact packet approved. External submission still requires you.");
    }
    if (action === "redraft") updateApplication(jobId, current => transitionApplication(current, "drafted", fingerprint));
    if (action === "open-application") {
      validatePacket(app.packet, state.profile);
      if (app.approvedFingerprint !== fingerprint || app.packet.sourceFingerprint !== job.sourceFingerprint) throw new Error("Review and approve the current packet before opening the application.");
      window.open(job.url, "_blank", "noopener,noreferrer");
      updateApplication(jobId, current => ({ ...current, applicationOpenedAt: new Date().toISOString(), applicationOpenedSourceFingerprint: job.sourceFingerprint }));
      toast("Official application opened. Nothing was submitted automatically.");
    }
    if (action === "record-receipt") {
      $("#receiptJobId").value = jobId;
      $("#receiptDate").value = localIsoDate();
      openDialog("receiptDialog");
    }
    if (action === "start-project") updateApplication(jobId, current => withProject(current, job, { ...current.project, status: "in-progress", artifactUrl: "", completedDeliverables: current.project?.completedDeliverables ?? [], sourceFingerprint: job.sourceFingerprint, startedAt: current.project?.startedAt ?? new Date().toISOString() }));
    if (action === "jump-project") {
      setReceipt("running", "Opening the next unfinished proof task…");
      setReceipt("completed", openNextProofDeliverable(job));
    }
    if (action === "finish-project") {
      $("#projectJobId").value = jobId;
      $("#projectArtifact").value = app.project?.artifactUrl ?? "";
      $("#projectMessage").textContent = "";
      openDialog("projectDialog");
    }
    if (action === "reopen-project") updateApplication(jobId, current => withProject(current, job, { ...current.project, status: "in-progress", artifactUrl: "", completedAt: null }));
    if (action === "record-outreach") {
      const outreach = app.outreach ?? {};
      const includedLink = outreach.includedLink || app.portfolioPublication?.url || app.project?.artifactUrl || (app.packet ? new URL(portfolioHref(app.packet, app.project), location.href).href : job.url);
      $("#outreachJobId").value = jobId;
      $("#outreachName").value = outreach.contactName ?? "";
      $("#outreachEmail").value = outreach.contactEmail ?? "";
      $("#outreachSubject").value = app.packet?.outreach?.subject ?? outreach.preparedSubject ?? "";
      $("#outreachBody").value = app.packet?.outreach?.recruiter ?? outreach.preparedBody ?? "";
      $("#outreachLink").value = includedLink;
      $("#outreachPayloadTitle").textContent = app.packet ? "Review before any send" : "Packet quarantined — tracking only";
      $("#outreachPayloadFingerprint").textContent = outreach.payloadHash ?? "Not saved";
      $("#outreachSent").value = outreach.sentAt ?? "";
      $("#outreachFollowUp").value = outreach.followUpAt ?? "";
      $("#outreachReceipt").value = outreach.gmailMessageId ?? outreach.manualReceipt ?? "";
      $("#outreachReplyDate").value = outreach.replyReceivedAt ?? "";
      $("#outreachReplyNote").value = outreach.replyNote ?? "";
      $("#outreachHandled").checked = Boolean(outreach.replyHandledAt);
      $("#interviewScheduledAt").value = app.interview?.scheduledAt ?? "";
      $("#interviewNote").value = app.interview?.note ?? "";
      $("#interviewAnswers").value = (app.interview?.answers ?? []).join("\n");
      $("#interviewPrepared").checked = Boolean(app.interview?.preparedAt);
      $("#outcomeStatus").value = app.outcome?.status ?? "";
      $("#outreachMessage").textContent = "";
      openDialog("outreachDialog");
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
    if (action === "copy-recruiter") await navigator.clipboard.writeText(app.packet.outreach.recruiter).then(() => toast("Recruiter note copied."));
    if (action === "copy-manager") await navigator.clipboard.writeText(app.packet.outreach.hiringManager).then(() => toast("Hiring-manager note copied."));
    if (action === "copy-follow-up") await navigator.clipboard.writeText(app.packet.outreach.followUp).then(() => toast("Follow-up copied."));
    if (action === "copy-portfolio") await navigator.clipboard.writeText(new URL(portfolioHref(app.packet, app.project), location.href).href).then(() => toast("Portable portfolio link copied."));
    if (action === "research-contact") window.open(`https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${job.company}" "${job.title}"`)}`, "_blank", "noopener,noreferrer");
    if (action === "publish-portfolio") {
      if (app.project?.status !== "completed" || !app.project.artifactUrl) throw new Error("Complete and attach the proof artifact before publishing.");
      const snapshot = portfolioSnapshot(job, app);
      await prepareConnectedAction("publish-portfolio", job, { snapshot }, "Publish recruiter portfolio", `PUBLIC TITLE\n${snapshot.title}\n\nINTRO\n${snapshot.intro}\n\nARTIFACT\n${snapshot.projects[0].artifactUrl}\n\nThis creates one revocable public link.`);
    }
    if (action === "revoke-portfolio") {
      if (!app.portfolioPublication?.slug) throw new Error("No active recruiter portfolio was found.");
      await prepareConnectedAction("revoke-portfolio", job, { slug: app.portfolioPublication.slug }, "Revoke recruiter portfolio", `PUBLIC LINK\n${app.portfolioPublication.url}\n\nThis immediately makes the link unavailable.`);
    }
    if (action === "send-gmail") {
      const to = app.outreach?.contactEmail?.trim();
      if (!to) throw new Error("Save the recruiter's email first, then review the exact Gmail message.");
      const subject = app.packet.outreach.subject;
      const portfolio = app.portfolioPublication?.url || app.project?.artifactUrl || new URL(portfolioHref(app.packet, app.project), location.href).href;
      const body = `${app.packet.outreach.recruiter}\n\nRole-specific portfolio: ${portfolio}`;
      const input = { to, subject, body, followUpAt: app.outreach.followUpAt || addDays(localIsoDate(), 4), packetFingerprint: packetFingerprint(app.packet) };
      await prepareConnectedAction("send-outreach", job, input, "Send Gmail outreach", `TO\n${to}\n\nSUBJECT\n${subject}\n\nBODY\n${body}\n\nFOLLOW-UP\n${input.followUpAt}`);
    }
    if (action === "open-email") {
      const proofLink = app.portfolioPublication?.url || app.project?.artifactUrl || new URL(portfolioHref(app.packet, app.project), location.href).href;
      const body = `${app.packet.outreach.recruiter}\n\nProof link: ${proofLink}`;
      location.href = `mailto:${encodeURIComponent(app.outreach?.contactEmail ?? "")}?subject=${encodeURIComponent(app.packet.outreach.subject)}&body=${encodeURIComponent(body)}`;
    }
    if (action === "download-packet") {
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(new Blob([packetText(app.packet)], { type: "text/plain" }));
      anchor.download = `${slug(app.packet.company)}-${slug(app.packet.title)}-packet.txt`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href));
    }
    if (action === "download-reminder") {
      const anchor = document.createElement("a");
      anchor.href = URL.createObjectURL(new Blob([buildFollowUpCalendar(job, app.outreach)], { type: "text/calendar;charset=utf-8" }));
      anchor.download = `${slug(job.company)}-${slug(job.title)}-follow-up.ics`;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(anchor.href));
      toast("Calendar reminder downloaded.");
    }
    if (action === "print-packet") window.print();
  } catch (problem) {
    toast(problem.message);
  }
});

$("#jobDetail").addEventListener("change", event => {
  const checkbox = event.target.closest("[data-project-step]");
  if (!checkbox) return;
  const jobId = $(".detailActions")?.dataset.selectedJob;
  const job = jobs.find(item => item.id === jobId);
  const app = applicationFor(jobId);
  const index = Number(checkbox.dataset.projectStep);
  const deliverable = app.packet?.projectBrief?.deliverables?.[index];
  if (!job || !deliverable || app.project?.status !== "in-progress") return;
  const completed = new Set(app.project.completedDeliverables ?? []);
  const checked = checkbox.checked;
  checked ? completed.add(deliverable) : completed.delete(deliverable);
  const next = nextProofDeliverable({ ...app, project: { ...app.project, completedDeliverables: [...completed] } });
  try {
    const focusSelector = checked && next ? `[data-project-step="${next.index}"]` : checked ? `[data-action="finish-project"]` : `[data-project-step="${index}"]`;
    updateApplication(jobId, current => withProject(current, job, { ...current.project, completedDeliverables: [...completed] }), focusSelector);
    if (checked) {
      const message = next
        ? `Completed: ${deliverable}. Next is step ${next.position} of ${next.total}: ${next.title}`
        : "All proof tasks are complete. Attach the finished HTTPS artifact next.";
      setReceipt("completed", message);
      toast(message);
    }
  } catch (problem) {
    toast(problem.message);
  }
});

for (const id of ["jobSearch", "arrangementFilter", "stageFilter"]) {
  $("#" + id).addEventListener(id === "jobSearch" ? "input" : "change", renderList);
}

document.addEventListener("click", event => {
  const opener = event.target.closest("[data-open]");
  if (opener) openDialog(opener.dataset.open);
  const closer = event.target.closest("[data-close]");
  if (closer) closer.closest("dialog").close();
});

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
}

function renderResumeReview() {
  const queue = state.profile.reviewQueue ?? [];
  const container = $("#resumeReview");
  if (!queue.length) {
    container.innerHTML = '<p class="fieldHelp">No résumé candidates are waiting for review.</p>';
    return;
  }
  container.innerHTML = queue.map(candidate => `<article class="resumeCandidate is-${escapeHtml(candidate.status)}" data-resume-candidate="${escapeHtml(candidate.id)}">
    <div><strong>${escapeHtml(candidate.label)}</strong><span>${escapeHtml(candidate.status === "review" ? "Needs review" : candidate.status)}</span></div>
    <label for="resume-${escapeHtml(candidate.id)}">Claim value</label>
    <textarea id="resume-${escapeHtml(candidate.id)}" rows="${candidate.kind === "fact" || candidate.kind === "experience" ? 3 : 2}" data-resume-value${candidate.status === "review" ? "" : " disabled"}>${escapeHtml(candidate.value)}</textarea>
    <small>Source: ${escapeHtml(candidate.sourceText)}</small>
    ${candidate.status === "review" ? '<div class="resumeCandidateActions"><button type="button" class="quietButton" data-resume-action="reject">Reject</button><button type="button" class="primaryCompact" data-resume-action="confirm">Confirm exact claim</button></div>' : ""}
  </article>`).join("");
}

$("#extractResume").addEventListener("click", () => {
  try {
    const candidates = extractResumeCandidates($("#resumePaste").value);
    if (!candidates.length) throw new Error("No conservative candidates found. Use manual entry or the explicit work-history format.");
    const existing = new Set((state.profile.reviewQueue ?? []).map(candidate => `${candidate.kind}|${candidate.value}|${candidate.provenance?.sourceHash}`));
    state.profile.reviewQueue = [...(state.profile.reviewQueue ?? []), ...candidates.filter(candidate => !existing.has(`${candidate.kind}|${candidate.value}|${candidate.provenance?.sourceHash}`))];
    saveState();
    renderResumeReview();
    $("#resumeMessage").textContent = `${candidates.length} candidate${candidates.length === 1 ? "" : "s"} extracted. Confirm, edit, or reject each one.`;
  } catch (problem) {
    $("#resumeMessage").textContent = problem.message;
  }
});

$("#resumeReview").addEventListener("click", event => {
  const action = event.target.closest("[data-resume-action]")?.dataset.resumeAction;
  const card = event.target.closest("[data-resume-candidate]");
  if (!action || !card) return;
  try {
    const editedValue = card.querySelector("[data-resume-value]").value;
    state.profile = reviewResumeCandidate(state.profile, card.dataset.resumeCandidate, action, editedValue);
    if (action === "confirm") {
      for (const [jobId, app] of Object.entries(state.applications)) {
        if (["drafted", "approved"].includes(app.status)) state.applications[jobId] = clearPacket(app);
      }
    }
    saveState();
    fillProfileForm();
    renderResumeReview();
    render();
    toast(action === "confirm" ? "Claim confirmed with review provenance. Prior approvals were cleared." : "Evidence claim rejected.");
  } catch (problem) {
    $("#resumeMessage").textContent = problem.message;
  }
});

$("#profileForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const lines = String(form.get("facts")).split("\n").map(line => line.trim()).filter(Boolean);
  const experienceRows = String(form.get("experience")).split("\n").map(line => line.trim()).filter(Boolean).map(line => line.split("|").map(value => value.trim()));
  const educationRows = String(form.get("education")).split("\n").map(line => line.trim()).filter(Boolean).map(line => line.split("|").map(value => value.trim()));
  if (experienceRows.some(row => row.length !== 4 || row.some(value => !value))) return $("#profileMessage").textContent = "Each work-history line needs Role | Company | Dates | Achievement.";
  if (educationRows.some(row => row.length < 2 || row.length > 3 || !row[0] || !row[1])) return $("#profileMessage").textContent = "Each education line needs Credential | School | Year.";
  const existing = new Map(state.profile.facts.map(fact => [fact.text, fact]));
  const savedExperience = new Map(state.profile.experience.map(item => [[item.role, item.company, item.dates, item.achievement].join("|"), item]));
  const savedEducation = new Map(state.profile.education.map(item => [[item.credential, item.school, item.year].join("|"), item]));
  const confirmedAt = new Date().toISOString();
  const skills = [...new Set(String(form.get("skills")).split(/,|\n/).map(value => value.trim()).filter(Boolean))];
  const pendingLegacy = item => item?.verified !== true && item?.provenance?.type === "legacy-profile-review";
  const pendingLegacySkills = new Set((state.profile.reviewQueue ?? [])
    .filter(candidate => candidate.kind === "skill" && candidate.status !== "confirmed" && candidate.provenance?.type === "legacy-profile-review")
    .map(candidate => candidate.value.toLowerCase()));
  const existingSkillConfirmations = new Map((state.profile.skillConfirmations ?? []).map(receipt => [receipt.value.toLowerCase(), receipt]));
  state.profile = hydrateProfile({
    ...state.profile,
    name: String(form.get("name")).trim(),
    email: String(form.get("email")).trim(),
    phone: String(form.get("phone")).trim(),
    location: String(form.get("location")).trim(),
    headline: String(form.get("headline")).trim(),
    mission: String(form.get("mission")).trim(),
    skills,
    skillConfirmations: skills.flatMap(skill => {
      const prior = existingSkillConfirmations.get(skill.toLowerCase());
      if (prior?.verified === true) return [prior];
      if (pendingLegacySkills.has(skill.toLowerCase())) return [];
      return [{ value: skill, verified: true, provenance: { type: "manual-confirmation", confirmedAt } }];
    }),
    experience: experienceRows.map(([role, company, dates, achievement], index) => {
      const prior = savedExperience.get([role, company, dates, achievement].join("|"));
      if (pendingLegacy(prior)) return prior;
      return prior
        ? { ...prior, verified: true, provenance: prior.verified ? prior.provenance : { type: "manual-confirmation", confirmedAt } }
        : { id: `experience-${Date.now()}-${index}`, role, company, dates, achievement, verified: true, provenance: { type: "manual-confirmation", confirmedAt } };
    }),
    education: educationRows.map(([credential, school, year = ""], index) => {
      const prior = savedEducation.get([credential, school, year].join("|"));
      return prior
        ? { ...prior, verified: true, provenance: prior.verified ? prior.provenance : { type: "manual-confirmation", confirmedAt } }
        : { id: `education-${Date.now()}-${index}`, credential, school, year, verified: true, provenance: { type: "manual-confirmation", confirmedAt } };
    }),
    facts: lines.map((text, index) => {
      const prior = existing.get(text);
      if (pendingLegacy(prior)) return prior;
      return prior
        ? { ...prior, verified: true, provenance: prior.verified ? prior.provenance : { type: "manual-confirmation", confirmedAt } }
        : { id: `fact-custom-${Date.now()}-${index}`, text, keywords: [], verified: true, provenance: { type: "manual-confirmation", confirmedAt } };
    })
  });
  for (const [jobId, app] of Object.entries(state.applications)) {
    if (["drafted", "approved"].includes(app.status)) state.applications[jobId] = clearPacket(app);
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
    if (String(form.reference).trim().length < 4) throw new Error("Add the application ID, confirmation email note, or other submission evidence.");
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

$("#projectForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.currentTarget));
  try {
    const artifactUrl = validateArtifactUrl(form.artifactUrl);
    const job = jobs.find(item => item.id === form.jobId);
    updateApplication(form.jobId, current => {
      const completed = new Set(current.project?.completedDeliverables ?? []);
      const remaining = current.packet.projectBrief.deliverables.filter(item => !completed.has(item));
      if (remaining.length) throw new Error(`Complete the ${remaining.length} remaining proof deliverable${remaining.length === 1 ? "" : "s"} first.`);
      return withProject(current, job, { ...current.project, status: "completed", artifactUrl, sourceFingerprint: current.packet.sourceFingerprint, completedAt: new Date().toISOString() });
    });
    event.currentTarget.closest("dialog").close();
    toast("Proof linked. The packet and outreach now cite it as self-initiated work.");
  } catch (problem) {
    $("#projectMessage").textContent = problem.message;
  }
});

$("#outreachForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.currentTarget));
  try {
    const contactEmail = String(form.contactEmail).trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(contactEmail) || /[\r\n]/.test(contactEmail)) throw new Error("Add a valid recipient email.");
    if (form.replyHandled && !form.replyReceivedAt) throw new Error("Add the reply date before marking it handled.");
    if (form.replyReceivedAt && !String(form.replyNote).trim()) throw new Error("Add a short reply or next-step note.");
    if (form.sentAt && !String(form.manualReceipt).trim()) throw new Error("Add a provider receipt or truthful sent-thread note before recording outreach as sent.");
    if (form.sentAt && !form.followUpAt) throw new Error("Add the follow-up date for sent outreach.");
    if (form.interviewScheduledAt && !String(form.interviewNote).trim()) throw new Error("Add the interview confirmation or preparation note.");
    if (form.interviewPrepared && !form.interviewScheduledAt) throw new Error("Add the scheduled interview before marking preparation complete.");
    const interviewAnswers = String(form.interviewAnswers).split(/\r?\n/).map(answer => answer.trim()).filter(Boolean);
    if (form.interviewPrepared && interviewAnswers.length < 5) throw new Error("Add five separate evidence-backed answers before marking interview preparation complete.");
    if (form.outcomeStatus && !String(form.interviewNote).trim()) throw new Error("Add a short evidence note for the recorded outcome.");
    const prior = applicationFor(form.jobId).outreach ?? {};
    const preparedPayload = {
      to: contactEmail,
      subject: String(form.preparedSubject),
      body: String(form.preparedBody),
      link: validateArtifactUrl(form.preparedLink),
      followUpAt: form.followUpAt || ""
    };
    const payloadHash = approvalPayloadHash(preparedPayload);
    updateApplication(form.jobId, current => ({
      ...current,
      outreach: {
        contactName: String(form.contactName).trim(),
        contactEmail,
        draftedAt: prior.draftedAt || new Date().toISOString(),
        sentAt: form.sentAt,
        followUpAt: form.followUpAt,
        manualReceipt: String(form.manualReceipt).trim(),
        replyReceivedAt: form.replyReceivedAt || "",
        replyNote: String(form.replyNote).trim(),
        replyHandledAt: form.replyHandled ? prior.replyHandledAt || new Date().toISOString() : null,
        packetFingerprint: current.packet ? packetFingerprint(current.packet) : prior.packetFingerprint ?? null,
        preparedSubject: preparedPayload.subject,
        preparedBody: preparedPayload.body,
        includedLink: preparedPayload.link,
        payloadHash
      },
      interview: form.interviewScheduledAt ? {
        ...(current.interview ?? {}),
        scheduledAt: form.interviewScheduledAt,
        note: String(form.interviewNote).trim(),
        answers: interviewAnswers,
        preparedAt: form.interviewPrepared ? current.interview?.preparedAt || new Date().toISOString() : null,
        recordedAt: current.interview?.recordedAt || new Date().toISOString()
      } : current.interview ?? null,
      outcome: form.outcomeStatus ? {
        status: form.outcomeStatus,
        note: String(form.interviewNote).trim(),
        recordedAt: current.outcome?.status === form.outcomeStatus ? current.outcome.recordedAt : new Date().toISOString()
      } : null
    }));
    event.currentTarget.closest("dialog").close();
    toast(form.replyReceivedAt ? "Reply tracked." : form.sentAt ? "Outreach receipt and follow-up tracked." : "Exact outreach payload prepared. Nothing was sent.");
  } catch (problem) {
    $("#outreachMessage").textContent = problem.message;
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
  renderResumeReview();
}

const requestedCompany = location.hash.slice(1);
const requestedJob = jobs.find(job => slug(job.company) === requestedCompany);
if (requestedJob) state.selectedId = requestedJob.id;
renderSystemBrief();
$("#operationsPanel").addEventListener("toggle", event => {
  if (!event.currentTarget.open || event.currentTarget.dataset.rendered === "true") return;
  renderList();
  renderDetail();
  event.currentTarget.dataset.rendered = "true";
});
requestAnimationFrame(() => setTimeout(() => {
  setupVoice();
  startSystemField();
  registerServiceWorker();
  bootstrapConnectedAgent();
}, 0));
setInterval(checkLocalAlerts, 60_000);
document.addEventListener("visibilitychange", checkLocalAlerts);
setTimeout(() => { if (!document.hidden) refreshOfficialFeeds({ silent: true }); }, 15_000);
