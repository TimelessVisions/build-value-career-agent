import assert from "node:assert/strict";
import test from "node:test";
import {
  approvalPayloadHash,
  applicationAttention,
  applicationMomentum,
  buildFollowUpCalendar,
  buildPacket,
  canonicalizeUrl,
  createInitialState,
  decodePortfolioBrief,
  deriveSystemBrief,
  encodePortfolioBrief,
  initialProfile,
  nextProofDeliverable,
  normalizeJob,
  packetFingerprint,
  proofTheme,
  rankJob,
  resolveCommand,
  scoreJob,
  seedJobs,
  transitionApplication
} from "../src/job-core.js";

test("scores from source facts, fingerprints the packet, and guards submission", () => {
  const suno = seedJobs.find(job => job.company === "Suno");
  const profile = structuredClone(initialProfile);
  profile.email = "test@example.com";
  profile.experience = [{
    id: "experience-1",
    role: "Creative Producer",
    company: "Independent",
    dates: "2025-Present",
    achievement: "Built creative AI workflows using Higgsfield and FL Studio."
  }];
  const fit = scoreJob(suno, initialProfile);
  assert.equal(fit.matchedCount, 3);
  assert.equal(fit.totalCount, 6);
  assert.equal(fit.classification, "stretch");
  assert.equal(fit.hardGateMatched, 0);
  assert.equal(fit.hardGateMissing.length, 3);
  assert.equal(rankJob(suno, initialProfile).length, 7);

  const packet = buildPacket(suno, profile);
  assert.ok(packet.evidenceNotes.length >= 2);
  assert.ok(packet.evidenceNotes.every(note => note.sourceId.startsWith("fact-")));
  assert.equal(packet.resume.experience[0].sourceId, "experience-1");
  assert.match(packet.summary, /Built creative AI workflows/);
  assert.match(packet.truthNotice, /source fact/i);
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
  const noContact = buildPacket(suno, initialProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: noContact }, "approved", packetFingerprint(noContact), initialProfile, noContact.sourceFingerprint), /contact method/i);
  const incompleteProfile = { ...structuredClone(initialProfile), email: "test@example.com" };
  const incomplete = buildPacket(suno, incompleteProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: incomplete }, "approved", packetFingerprint(incomplete), incompleteProfile, incomplete.sourceFingerprint), /work-history/i);
  assert.ok(applicationAttention(suno, { status: "drafted", packet: incomplete }, incompleteProfile).reasons.some(reason => reason.code === "packet-blocked"));
  assert.ok(applicationAttention(suno, { status: "submitted", outreach: { followUpAt: "2026-01-02" } }, profile, new Date("2026-01-03T12:00:00Z")).reasons.some(reason => reason.code === "follow-up"));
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
  assert.equal(Object.keys(state.applications).length, seedJobs.length);
});

test("derives one global priority and resolves deterministic commands", () => {
  const job = seedJobs.find(item => item.company === "Suno");
  const profile = structuredClone(initialProfile);
  profile.email = "test@example.com";
  profile.experience = [{
    id: "experience-command",
    role: "Creative Producer",
    company: "Independent",
    dates: "2025-Present",
    achievement: "Built creative AI workflows using Higgsfield and FL Studio."
  }];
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
  assert.equal(brief({ status: "submitted", outreach: { followUpAt: "2026-07-30" } }).priority.id, "follow-up");
  assert.equal(brief({ status: "drafted", packet: {} }).priority.id, "profile");
  assert.equal(deriveSystemBrief({ profile, applications: { [job.id]: { status: "shortlisted" } } }, [{ ...job, listed: false }], profile).priority.id, "verify-source");
  assert.equal(brief({ status: "drafted", packet, project: { status: "in-progress", completedDeliverables: [] } }).priority.id, "build-project");
  assert.equal(brief({ status: "drafted", packet: completedPacket, project: completedProject }).priority.id, "record-outreach");
  assert.equal(brief({ status: "drafted", packet: completedPacket, project: completedProject, outreach: { sentAt: "2026-07-31", packetFingerprint: packetFingerprint(completedPacket) } }).priority.id, "approve");
  assert.equal(brief({ status: "approved", packet: completedPacket, project: completedProject, outreach: { sentAt: "2026-07-31", packetFingerprint: packetFingerprint(completedPacket) } }).priority.id, "open-application");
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
