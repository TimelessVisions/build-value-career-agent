import assert from "node:assert/strict";
import test from "node:test";
import {
  approvalPayloadHash,
  applicationAttention,
  applicationMomentum,
  buildExecutionRun,
  buildFollowUpCalendar,
  buildPacket,
  canonicalizeUrl,
  createInitialState,
  decodePortfolioBrief,
  deriveSystemBrief,
  deriveWorkflowStage,
  encodePortfolioBrief,
  extractResumeCandidates,
  hydrateProfile,
  initialProfile,
  listingFreshness,
  nextProofDeliverable,
  normalizeJob,
  packetFingerprint,
  outcomeMetrics,
  PROFILE_VERSION,
  profileReadiness,
  proofTheme,
  quarantineUnsafePackets,
  rankJob,
  resolveCommand,
  scoreJob,
  seedJobs,
  reviewResumeCandidate,
  topActionableRoles,
  transitionApplication
} from "../src/job-core.js";

const confirmedSeedProfile = () => {
  const profile = structuredClone(initialProfile);
  profile.skillsVerified = true;
  profile.skillConfirmations = profile.skills.map(value => ({ value, verified: true, provenance: { type: "manual-confirmation" } }));
  profile.facts = profile.facts.map(fact => ({ ...fact, verified: true, provenance: { type: "manual-confirmation" } }));
  return profile;
};

const readyProfile = () => {
  const profile = confirmedSeedProfile();
  profile.email = "test@example.com";
  profile.experience = [{
    id: "experience-1",
    role: "Creative Producer",
    company: "Independent",
    dates: "2025-Present",
    achievement: "Built creative AI workflows using Higgsfield and FL Studio.",
    verified: true,
    provenance: { type: "manual-confirmation" }
  }];
  return profile;
};

test("scores from source facts, fingerprints the packet, and guards submission", () => {
  const suno = seedJobs.find(job => job.company === "Suno");
  const profile = readyProfile();
  const fit = scoreJob(suno, confirmedSeedProfile());
  assert.equal(fit.matchedCount, 3);
  assert.equal(fit.totalCount, 6);
  assert.equal(fit.classification, "stretch");
  assert.equal(fit.hardGateMatched, 0);
  assert.equal(fit.hardGateMissing.length, 3);
  assert.equal(rankJob(suno, initialProfile).length, 7);

  const packet = buildPacket(suno, profile);
  assert.ok(packet.evidenceNotes.length >= 2);
  assert.ok(packet.evidenceNotes.every(note => /^(fact-|skill-|experience-)/.test(note.sourceId)));
  assert.equal(packet.resume.experience[0].sourceId, "experience-1");
  assert.match(packet.summary, /Built creative AI workflows/);
  assert.match(packet.truthNotice, /confirmed profile sources/i);
  assert.equal(packet.projectBrief.target, "Motion Designer, Paid Social (Contract) / Suno");
  assert.equal(packet.projectBrief.storyboard.length, 4);
  assert.match(packet.projectBrief.valueHypothesis, /first two seconds/i);
  assert.match(packet.projectBrief.disclaimer, /not client work/i);
  assert.match(packet.outreach.recruiter, /planned, self-initiated concept/i);
  assert.match(packet.outreach.hiringManager, /Suno/);
  const runlayerPacket = buildPacket(seedJobs.find(job => job.company === "Runlayer"), profile);
  assert.notEqual(packet.projectBrief.id, runlayerPacket.projectBrief.id);
  assert.notEqual(packet.projectBrief.title, runlayerPacket.projectBrief.title);
  const runwayPacket = buildPacket(seedJobs.find(job => job.company === "Runway"), profile);
  assert.ok(runwayPacket.projectBrief.proofTargets.every(target => !/years/i.test(target)));
  assert.ok(runwayPacket.projectBrief.nonBuildableGates.some(target => /years/i.test(target)));
  const portable = decodePortfolioBrief(encodePortfolioBrief(packet, { status: "completed", artifactUrl: "https://example.com/suno-case" }));
  assert.equal(portable.brief.status, "completed");
  assert.equal(portable.brief.artifactUrl, "https://example.com/suno-case");

  const completedPacket = buildPacket(suno, profile, {
    status: "completed",
    artifactUrl: "https://example.com/suno-case",
    completedDeliverables: packet.projectBrief.deliverables,
    sourceFingerprint: packet.sourceFingerprint
  });
  assert.notEqual(packetFingerprint(packet), packetFingerprint(completedPacket));
  assert.match(completedPacket.outreach.hiringManager, /I completed a self-initiated concept/i);
  assert.match(completedPacket.outreach.hiringManager, /https:\/\/example.com\/suno-case/);
  assert.equal(transitionApplication({ status: "drafted", packet: completedPacket }, "approved", packetFingerprint(completedPacket), profile, completedPacket.sourceFingerprint).status, "approved");

  assert.equal(applicationMomentum(suno, { status: "drafted", packet, project: { status: "planned" } }, profile).next.code, "start-project");
  const activeProject = { status: "in-progress", completedDeliverables: [packet.projectBrief.deliverables[0]] };
  const nextDeliverable = nextProofDeliverable({ packet, project: activeProject });
  assert.deepEqual(nextDeliverable, { title: packet.projectBrief.deliverables[1], index: 1, position: 2, total: packet.projectBrief.deliverables.length, remaining: packet.projectBrief.deliverables.length - 1 });
  assert.match(applicationMomentum(suno, { status: "drafted", packet, project: activeProject }, profile).next.title, new RegExp(packet.projectBrief.deliverables[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(nextProofDeliverable({ packet, project: { status: "in-progress", completedDeliverables: packet.projectBrief.deliverables } }), null);
  assert.equal(applicationMomentum(suno, { status: "drafted", packet: completedPacket, project: { status: "completed", artifactUrl: "https://example.com/suno-case", completedDeliverables: packet.projectBrief.deliverables } }, profile).next.code, "record-outreach");
  const calendar = buildFollowUpCalendar(suno, { followUpAt: "2026-08-04" }, new Date("2026-07-31T12:00:00Z"));
  assert.match(calendar, /DTSTART:20260804T090000/);
  assert.match(calendar, /BEGIN:VALARM/);

  const fingerprint = packetFingerprint(packet);
  let application = transitionApplication({ status: "discovered" }, "shortlisted");
  application = { ...transitionApplication(application, "drafted"), packet };
  application = transitionApplication(application, "approved", fingerprint, profile, packet.sourceFingerprint);
  assert.throws(() => transitionApplication(application, "submitted", "changed", profile, packet.sourceFingerprint), /changed/i);
  assert.equal(transitionApplication(application, "submitted", fingerprint, profile, packet.sourceFingerprint).status, "submitted");

  const fabricated = { ...packet, evidenceNotes: [{ sourceId: "fact-made-up", text: "Directed a global campaign." }] };
  assert.throws(
    () => transitionApplication({ status: "drafted", packet: fabricated }, "approved", packetFingerprint(fabricated), profile, packet.sourceFingerprint),
    /source fact/i
  );
  const rewritten = { ...packet, summary: "Directed a global campaign.", resume: { ...packet.resume, summary: "Directed a global campaign." } };
  assert.throws(() => transitionApplication({ status: "drafted", packet: rewritten }, "approved", packetFingerprint(rewritten), profile, packet.sourceFingerprint), /narrative/i);
  const rewrittenOutreach = { ...packet, outreach: { ...packet.outreach, recruiter: "I directed a global campaign." } };
  assert.throws(() => transitionApplication({ status: "drafted", packet: rewrittenOutreach }, "approved", packetFingerprint(rewrittenOutreach), profile, packet.sourceFingerprint), /outreach narrative/i);
  const noContactProfile = confirmedSeedProfile();
  const noContact = buildPacket(suno, noContactProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: noContact }, "approved", packetFingerprint(noContact), noContactProfile, noContact.sourceFingerprint), /contact method/i);
  const incompleteProfile = { ...confirmedSeedProfile(), email: "test@example.com" };
  const incomplete = buildPacket(suno, incompleteProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: incomplete }, "approved", packetFingerprint(incomplete), incompleteProfile, incomplete.sourceFingerprint), /work-history/i);
  assert.ok(applicationAttention(suno, { status: "drafted", packet: incomplete }, incompleteProfile).reasons.some(reason => reason.code === "packet-blocked"));
  assert.ok(applicationAttention(suno, { status: "submitted", outreach: { sentAt: "2026-01-01", manualReceipt: "sent-thread-note", followUpAt: "2026-01-02" } }, profile, new Date("2026-01-03T12:00:00Z")).reasons.some(reason => reason.code === "follow-up"));
  assert.ok(!applicationAttention(suno, { status: "submitted", outreach: { followUpAt: "2026-01-02" } }, profile, new Date("2026-01-03T12:00:00Z")).reasons.some(reason => reason.code === "follow-up"));
  assert.ok(applicationAttention(suno, { status: "submitted", outreach: { replyReceivedAt: "2026-01-02" } }, profile).reasons.some(reason => reason.code === "reply"));
});

test("normalizes tracking URLs and seeds a reload-safe pipeline", () => {
  assert.equal(
    canonicalizeUrl("https://example.com/job/?utm_source=test#apply"),
    "https://example.com/job"
  );
  assert.throws(() => canonicalizeUrl("javascript:alert(1)"), /HTTPS/i);
  assert.equal(decodePortfolioBrief("not-a-brief"), null);
  assert.equal(normalizeJob({ company: "Example", title: "Designer", url: "https://example.com/job", listed: null }).listed, null);
  const imported = normalizeJob({ company: "Example", title: "Designer", url: "https://example.com/job", listed: null, custom: true });
  assert.equal(applicationMomentum(imported, { status: "shortlisted" }, initialProfile).next.code, "verify-source");
  assert.equal(applicationMomentum({ ...imported, listed: true }, { status: "shortlisted" }, initialProfile).next.code, "draft");
  assert.equal(proofTheme("Motion Designer, Paid Social"), "motion");
  assert.equal(proofTheme("Creative Director, Brand Campaigns"), "brand");
  assert.equal(proofTheme("Creative Producer, Mobile"), "production");
  const state = createInitialState();
  assert.equal(state.profile.name, "George Garkavyi");
  assert.deepEqual(state.sourceChecks, {});
  assert.equal(Object.keys(state.applications).length, seedJobs.length);
});

test("derives one global priority and resolves deterministic commands", () => {
  const job = seedJobs.find(item => item.company === "Suno");
  const profile = readyProfile();
  const packet = buildPacket(job, profile);
  const completedProject = {
    status: "completed",
    artifactUrl: "https://example.com/proof",
    completedDeliverables: packet.projectBrief.deliverables,
    sourceFingerprint: packet.sourceFingerprint
  };
  const completedPacket = buildPacket(job, profile, completedProject);
  const brief = application => deriveSystemBrief({ profile, applications: { [job.id]: application } }, [job], profile, new Date("2026-07-31T12:00:00Z"));

  assert.equal(brief({ status: "submitted", outreach: { replyReceivedAt: "2026-07-31" } }).priority.id, "reply");
  assert.equal(brief({ status: "submitted", outreach: { sentAt: "2026-07-29", manualReceipt: "sent-thread-note", followUpAt: "2026-07-30" } }).priority.id, "follow-up");
  assert.equal(brief({ status: "submitted", receipt: { date: "2026-07-31", reference: "APP-1" }, outreach: { followUpAt: "2026-08-05" } }).priority.id, "monitor");
  assert.equal(brief({ status: "drafted", packet: {} }).priority.id, "profile");
  assert.equal(deriveSystemBrief({ profile, applications: { [job.id]: { status: "shortlisted" } } }, [{ ...job, listed: false }], profile).priority.id, "verify-source");
  assert.equal(brief({ status: "drafted", packet, project: { status: "in-progress", completedDeliverables: [] } }).priority.id, "build-project");
  assert.equal(brief({ status: "drafted", packet: completedPacket, project: completedProject }).priority.id, "record-outreach");
  const unrelatedStale = { ...seedJobs[0], id: "unrelated-stale", verifiedAt: "2026-01-01T00:00:00Z", listed: true };
  const continuous = deriveSystemBrief({ profile, applications: { [job.id]: { status: "drafted", packet: completedPacket, project: completedProject } } }, [unrelatedStale, job], profile, new Date("2026-07-31T12:00:00Z"));
  assert.equal(continuous.priority.jobId, job.id);
  assert.equal(continuous.priority.id, "record-outreach");
  assert.equal(brief({ status: "drafted", packet: completedPacket, project: completedProject, outreach: { sentAt: "2026-07-31", packetFingerprint: packetFingerprint(completedPacket) } }).priority.id, "approve");
  assert.equal(brief({ status: "approved", packet: completedPacket, project: completedProject, outreach: { sentAt: "2026-07-31", packetFingerprint: packetFingerprint(completedPacket) } }).priority.id, "open-application");
  assert.equal(brief({ status: "approved", packet: completedPacket, project: completedProject, outreach: { draftedAt: "2026-07-31", packetFingerprint: packetFingerprint(completedPacket) }, applicationOpenedAt: "2026-07-31T12:00:00Z" }).priority.id, "record-receipt");
  assert.equal(brief({ status: "shortlisted" }).priority.id, "draft");
  assert.equal(brief({ status: "discovered" }).priority.id, "shortlist");
  assert.equal(deriveSystemBrief({ profile }, [], profile).priority.id, "refresh-feeds");
  assert.equal(deriveSystemBrief({ profile, events: [{ id: "reply-1", type: "gmail.reply", severity: "urgent", status: "open", jobId: job.id, createdAt: "2026-07-31T12:00:00Z" }] }, [job], profile).priority.id, "reply");

  const replyBrief = brief({ status: "submitted", outreach: { replyReceivedAt: "2026-07-31" } });
  assert.deepEqual(Object.keys(replyBrief.vitals), ["qualifiedTargets", "activeProofCampaigns", "replies", "actionsDue"]);
  assert.equal(replyBrief.mode, "interview");
  assert.equal(replyBrief.priority.requiresApproval, false);

  assert.equal(resolveCommand("show replies").command.id, "show-interview");
  assert.equal(resolveCommand("continue Suno proof", [job]).command.jobId, job.id);
  assert.equal(resolveCommand("do something surprising").status, "unknown");
  assert.equal(resolveCommand("continue Runway proof", [
    seedJobs.find(item => item.company === "Runway"),
    { ...job, id: "runway-second", company: "Runway Labs" }
  ]).status, "ambiguous");

  assert.equal(approvalPayloadHash({ body: "Hello", recipient: "a@example.com" }), approvalPayloadHash({ recipient: "a@example.com", body: "Hello" }));
  assert.notEqual(approvalPayloadHash({ body: "Hello", recipient: "a@example.com" }), approvalPayloadHash({ body: "Changed", recipient: "a@example.com" }));
  assert.throws(() => approvalPayloadHash({ body: new Date() }), /JSON values/);
});

test("onboards a truthful profile through conservative résumé review and migration", () => {
  assert.equal(profileReadiness(initialProfile).ready, false);
  assert.equal(scoreJob(seedJobs[1], initialProfile).matchedCount, 0);

  const resume = [
    "George Garkavyi",
    "george@example.com",
    "Skills: Higgsfield, FL Studio",
    "Creative Producer | Independent | 2025-Present | Built a role-specific AI visual workflow.",
    "- Produced a self-initiated sound study in FL Studio."
  ].join("\n");
  const candidates = extractResumeCandidates(resume, "2026-08-09T00:00:00.000Z");
  assert.ok(candidates.length >= 5);
  assert.ok(candidates.every(candidate => candidate.status === "review"));
  assert.ok(candidates.every(candidate => candidate.provenance.type === "resume-text"));
  assert.ok(!candidates.some(candidate => /employer|client|degree/i.test(candidate.value) && !resume.includes(candidate.value)));

  let profile = hydrateProfile({ ...structuredClone(initialProfile), reviewQueue: candidates });
  assert.equal(profile.email, "");
  assert.equal(profile.experience.length, 0);
  const email = candidates.find(candidate => candidate.kind === "contact.email");
  profile = reviewResumeCandidate(profile, email.id, "confirm", "george+jobs@example.com");
  assert.equal(profile.email, "george+jobs@example.com");
  const experience = candidates.find(candidate => candidate.kind === "experience");
  profile = reviewResumeCandidate(profile, experience.id, "confirm", experience.value.replace("AI visual workflow", "AI visual and sound workflow"));
  assert.equal(profile.experience.length, 1);
  assert.equal(profile.experience[0].verified, true);
  assert.equal(profile.experience[0].provenance.type, "resume-text");
  assert.equal(profileReadiness(profile).ready, true);
  const fact = candidates.find(candidate => candidate.kind === "fact");
  profile = reviewResumeCandidate(profile, fact.id, "reject");
  assert.equal(profile.reviewQueue.find(candidate => candidate.id === fact.id).status, "rejected");
  assert.ok(!profile.facts.some(item => item.text === fact.value && item.verified));
  const experienceBackedPacket = buildPacket({ ...seedJobs[1], signals: [{ label: "AI visual workflow", keywords: ["ai visual"] }] }, profile);
  assert.ok(experienceBackedPacket.evidenceNotes.some(note => note.sourceId === profile.experience[0].id));

  const rejectedAgain = hydrateProfile(profile);
  assert.equal(rejectedAgain.reviewQueue.find(candidate => candidate.id === fact.id).status, "rejected");
  assert.equal(rejectedAgain.experience[0].verified, true);
  assert.equal(rejectedAgain.experience[0].provenance.type, "resume-text");
  assert.ok(rejectedAgain.experience[0].provenance.confirmedAt);
});

test("migrates the exact previous starter profile to version 3 without trusting seeded claims", () => {
  const oldStarter = {
    name: initialProfile.name,
    email: "",
    phone: "",
    location: initialProfile.location,
    headline: initialProfile.headline,
    mission: initialProfile.mission,
    skills: [...initialProfile.skills],
    experience: [],
    education: [],
    facts: initialProfile.facts.map(({ verified, provenance, ...fact }) => structuredClone(fact))
  };
  const migrated = hydrateProfile(oldStarter);
  assert.equal(PROFILE_VERSION, 3);
  assert.equal(migrated.profileVersion, 3);
  assert.deepEqual(migrated.facts.map(fact => fact.id), oldStarter.facts.map(fact => fact.id));
  assert.ok(migrated.facts.every(fact => fact.verified === false && fact.provenance.type === "legacy-profile-review"));
  assert.deepEqual(migrated.skills, oldStarter.skills);
  assert.equal(migrated.skillsVerified, false);
  assert.equal(migrated.reviewQueue.filter(candidate => candidate.kind === "fact" && candidate.status === "review").length, 4);
  assert.equal(migrated.reviewQueue.filter(candidate => candidate.kind === "skill" && candidate.status === "review").length, 3);
});

test("keeps arbitrary legacy claims and history visible but unusable until explicit review", () => {
  const oldProfile = {
    email: "george@example.com",
    skills: ["Legacy Skill"],
    facts: [{ id: "old-claim", text: "I led an unreviewed legacy launch.", keywords: ["legacy launch"] }],
    experience: [{ id: "old-role", role: "Producer", company: "Independent", dates: "2024", achievement: "Built an AI visual production workflow." }],
    education: [{ id: "old-school", credential: "Certificate", school: "Example School", year: "2023" }]
  };
  let migrated = hydrateProfile(oldProfile);
  assert.equal(migrated.facts[0].text, oldProfile.facts[0].text);
  assert.equal(migrated.facts[0].verified, false);
  assert.equal(migrated.experience[0].verified, false);
  assert.equal(migrated.education[0].verified, false);
  assert.equal(profileReadiness(migrated).ready, false);

  const job = { ...seedJobs[1], signals: [{ label: "AI visual production workflow", keywords: ["ai visual production workflow"] }] };
  assert.equal(scoreJob(job, migrated).matchedCount, 0);
  let packet = buildPacket(job, migrated);
  assert.equal(packet.evidenceNotes.length, 0);
  assert.equal(packet.resume.experience.length, 0);
  assert.equal(packet.resume.skills.length, 0);
  assert.equal(packet.resume.education.length, 0);
  assert.throws(() => transitionApplication({ status: "drafted", packet }, "approved", packetFingerprint(packet), migrated, packet.sourceFingerprint), /verified profile evidence|work-history/i);
  assert.ok(applicationAttention(job, { status: "approved", packet }, migrated).reasons.some(reason => reason.code === "packet-blocked"));
  assert.equal(applicationMomentum(job, { status: "approved", packet }, migrated).next.code, "profile");

  const historyCandidate = migrated.reviewQueue.find(candidate => candidate.kind === "experience" && candidate.provenance.sourceItemId === "old-role");
  migrated = reviewResumeCandidate(migrated, historyCandidate.id, "confirm", historyCandidate.value);
  assert.equal(migrated.experience.length, 1);
  assert.equal(migrated.experience[0].verified, true);
  assert.equal(migrated.experience[0].provenance.type, "manual-confirmation");
  assert.ok(migrated.experience[0].provenance.confirmedAt);
  assert.equal(profileReadiness(migrated).ready, true);
  packet = buildPacket(job, migrated);
  assert.equal(packet.resume.experience[0].sourceId, "old-role");
  assert.equal(packet.resume.education.length, 0);
  assert.ok(packet.evidenceNotes.some(note => note.sourceId === "old-role"));
});

test("preserves valid current confirmations and explicit rejections", () => {
  const current = hydrateProfile({
    profileVersion: 3,
    skills: ["Higgsfield"],
    skillConfirmations: [{ value: "Higgsfield", verified: true, provenance: { type: "manual-confirmation", confirmedAt: "2026-08-09T12:00:00Z" } }],
    facts: [
      { id: "manual", text: "Explicit manual confirmation.", keywords: [], verified: true, provenance: { type: "manual-confirmation" } },
      { id: "resume", text: "Confirmed résumé evidence.", keywords: [], verified: true, provenance: { type: "resume-text", confirmedAt: "2026-08-09T12:00:00Z" } },
      { id: "explicit-false", text: "Explicitly unverified.", keywords: [], verified: false, provenance: { type: "manual-confirmation" } }
    ],
    experience: [{ id: "current-role", role: "Producer", company: "Independent", dates: "2025", achievement: "Confirmed work.", verified: true, provenance: { type: "manual-confirmation", confirmedAt: "2026-08-09T12:00:00Z" } }],
    education: [{ id: "current-school", credential: "Certificate", school: "Example", year: "2024", verified: true, provenance: { type: "resume-text", confirmedAt: "2026-08-09T12:00:00Z" } }]
  });
  assert.deepEqual(current.facts.map(fact => fact.verified), [true, true, false]);
  assert.equal(current.experience[0].verified, true);
  assert.equal(current.education[0].verified, true);
  assert.equal(current.skillsVerified, true);
  assert.equal(buildPacket(seedJobs[1], current).resume.education[0].sourceId, "current-school");

  let rejected = hydrateProfile({ facts: [{ id: "reject-me", text: "Reject this legacy claim.", keywords: [] }], skills: [], experience: [], education: [] });
  const candidate = rejected.reviewQueue.find(item => item.provenance.sourceItemId === "reject-me");
  rejected = reviewResumeCandidate(rejected, candidate.id, "reject");
  const migratedAgain = hydrateProfile(rejected);
  assert.equal(migratedAgain.facts[0].verified, false);
  assert.equal(migratedAgain.reviewQueue.find(item => item.id === candidate.id).status, "rejected");
  assert.equal(migratedAgain.reviewQueue.filter(item => item.provenance.sourceItemId === "reject-me").length, 1);
});

test("repairs defective version-2 verification and is idempotent", () => {
  const defectiveV2 = {
    profileVersion: 2,
    email: "legacy@example.com",
    skills: ["Higgsfield", "FL Studio"],
    skillsVerified: true,
    facts: [{ id: "v2-fact", text: "Defectively trusted fact.", keywords: ["trusted"], verified: true, provenance: { type: "legacy-profile" } }],
    experience: [{ id: "v2-role", role: "Producer", company: "Legacy", dates: "2024", achievement: "Defectively trusted achievement.", verified: true, provenance: { type: "legacy-profile" } }],
    education: [{ id: "v2-school", credential: "Degree", school: "Legacy", year: "2020", verified: true, provenance: { type: "legacy-profile" } }],
    reviewQueue: []
  };
  const once = hydrateProfile(defectiveV2);
  assert.equal(once.profileVersion, 3);
  assert.equal(once.facts[0].verified, false);
  assert.equal(once.experience[0].verified, false);
  assert.equal(once.education[0].verified, false);
  assert.equal(once.skillsVerified, false);
  assert.ok(once.reviewQueue.some(candidate => candidate.provenance.sourceItemId === "v2-fact"));
  assert.ok(once.reviewQueue.some(candidate => candidate.provenance.sourceItemId === "v2-role"));
  assert.equal(once.reviewQueue.filter(candidate => candidate.kind === "skill").length, 2);
  assert.deepEqual(hydrateProfile(once), once);
});

test("quarantines old packet evidence while preserving workflow progress and history", () => {
  const trustedProfile = readyProfile();
  trustedProfile.education = [{ id: "legacy-school", credential: "Certificate", school: "Example", year: "2025", verified: true, provenance: { type: "manual-confirmation" } }];
  const packet = buildPacket(seedJobs[1], trustedProfile);
  const defectiveProfile = {
    ...trustedProfile,
    profileVersion: 2,
    skillsVerified: true,
    skillConfirmations: [],
    facts: trustedProfile.facts.map(item => ({ ...item, verified: true, provenance: { type: "legacy-profile" } })),
    experience: trustedProfile.experience.map(item => ({ ...item, verified: true, provenance: { type: "legacy-profile" } })),
    education: trustedProfile.education.map(item => ({ ...item, verified: true, provenance: { type: "legacy-profile" } }))
  };
  const application = {
    status: "submitted",
    approvedFingerprint: "approval-v1-example",
    packet,
    project: { status: "completed", artifactUrl: "https://example.com/proof", completedDeliverables: ["Brief"] },
    outreach: { draftedAt: "2026-08-01", sentAt: "2026-08-02", manualReceipt: "sent-thread", followUpAt: "2026-08-12", replyReceivedAt: "2026-08-09", replyHandledAt: "2026-08-09" },
    receipt: { date: "2026-08-03", reference: "APP-123" },
    interview: { scheduledAt: "2026-08-14T10:00", preparedAt: "2026-08-10", answers: ["1", "2", "3", "4", "5"] },
    outcome: { status: "offer", note: "Recorded outcome" }
  };
  const migratedProfile = hydrateProfile(defectiveProfile);
  const quarantined = quarantineUnsafePackets({ role: application }, migratedProfile).role;
  assert.equal(quarantined.packet, null);
  assert.deepEqual(quarantined.quarantinedPackets[0].packet, packet);
  assert.match(quarantined.packetQuarantine.reason, /explicit confirmation/i);
  assert.equal(quarantined.status, application.status);
  assert.equal(quarantined.approvedFingerprint, application.approvedFingerprint);
  for (const key of ["project", "outreach", "receipt", "interview", "outcome"]) assert.deepEqual(quarantined[key], application[key]);
  assert.deepEqual(quarantineUnsafePackets({ role: quarantined }, migratedProfile).role, quarantined);
});

test("penalizes stale and hard-gated roles and returns only actionable top roles", () => {
  const now = new Date("2026-08-09T12:00:00Z");
  const profile = readyProfile();
  const stale = { ...seedJobs[1], verifiedAt: "2026-07-01T00:00:00Z", listed: true };
  assert.equal(listingFreshness(stale, now), "stale");
  assert.ok(applicationAttention(stale, { status: "shortlisted" }, profile, now).reasons.some(reason => reason.code === "source-stale"));

  const actionable = {
    ...seedJobs[1],
    id: "actionable-role",
    title: "Creative AI Producer",
    verifiedAt: now.toISOString(),
    listed: true,
    northStar: false,
    signals: [{ label: "AI-native creative workflows", keywords: ["ai workflows"] }]
  };
  const gated = { ...seedJobs[1], id: "gated-role", verifiedAt: now.toISOString(), listed: true };
  const closed = { ...actionable, id: "closed-role", listed: false };
  assert.deepEqual(topActionableRoles([gated, closed, actionable], profile, now).map(job => job.id), ["actionable-role"]);
  assert.equal(scoreJob(gated, profile).classification, "stretch");
});

test("generates an executable global work order and recomputes after evidence", () => {
  const job = { ...seedJobs[1], verifiedAt: "2026-08-09T00:00:00Z", listed: true };
  const fresh = createInitialState();
  let run = buildExecutionRun(fresh, [job], fresh.profile, new Date("2026-08-09T12:00:00Z"));
  assert.equal(run.code, "profile");
  assert.match(run.firstStep, /résumé|work-history/i);
  assert.equal(run.receipt.type, "confirmed-profile-evidence");
  assert.match(run.definitionOfDone, /provenance/i);

  const profile = readyProfile();
  const state = { ...createInitialState(profile), profile, applications: { [job.id]: { status: "discovered" } } };
  run = buildExecutionRun(state, [job], profile, new Date("2026-08-09T12:00:00Z"));
  assert.equal(run.code, "shortlist");
  assert.equal(run.company, "Suno");
  assert.match(run.why, /next verified blocker/i);
  assert.equal(run.receipt.required, true);

  const packet = buildPacket(job, profile);
  const proofState = {
    ...state,
    applications: { [job.id]: { status: "drafted", packet, project: { status: "in-progress", completedDeliverables: [], sourceFingerprint: job.sourceFingerprint } } }
  };
  run = buildExecutionRun(proofState, [job], profile, new Date("2026-08-09T12:00:00Z"));
  assert.equal(run.code, "build-project");
  assert.ok(run.tool.name);
  assert.match(run.workingPrompt, /Self-initiated/i);
  assert.equal(applicationMomentum(job, proofState.applications[job.id], profile).next.code, "build-project");
});

test("derives continuous application stages and honest small-sample outcomes", () => {
  assert.equal(deriveWorkflowStage({ status: "discovered" }), "discovered");
  assert.equal(deriveWorkflowStage({ status: "approved", applicationOpenedAt: "2026-08-09T12:00:00Z" }), "official-application-opened");
  assert.equal(deriveWorkflowStage({ status: "submitted", receipt: { reference: "confirmation-1" }, outreach: { followUpAt: "2026-08-12" } }), "follow-up-monitored");
  assert.equal(deriveWorkflowStage({ status: "submitted", outreach: { replyReceivedAt: "2026-08-09", replyHandledAt: "2026-08-09" }, interview: { scheduledAt: "2026-08-12T10:00" } }), "interview-tracked");
  assert.equal(deriveWorkflowStage({ outcome: { status: "offer" } }), "outcome-recorded");

  const sparse = outcomeMetrics({ applications: { one: { status: "submitted", receipt: { date: "2026-08-09", reference: "r1" } } } }, [], new Date("2026-08-09T12:00:00Z"));
  assert.equal(sparse.applicationsThisWeek, 1);
  assert.equal(sparse.responseRate, "Not enough data");
  assert.equal(sparse.strongestCategory, "Not enough data");

  const applications = Object.fromEntries(Array.from({ length: 5 }, (_, index) => [`job-${index}`, {
    status: "submitted",
    receipt: { date: "2026-08-09", reference: `receipt-${index}` },
    outreach: index < 2 ? { replyReceivedAt: "2026-08-09" } : {}
  }]));
  applications["job-0"].interview = { scheduledAt: "2026-08-12T10:00" };
  applications["job-0"].outcome = { status: "offer" };
  const metrics = outcomeMetrics({ applications }, Array.from({ length: 5 }, (_, index) => ({ id: `job-${index}`, company: "Example", board: "source-a" })), new Date("2026-08-09T12:00:00Z"));
  assert.equal(metrics.responseRate, 40);
  assert.equal(metrics.interviews, 1);
  assert.equal(metrics.offers, 1);
});
