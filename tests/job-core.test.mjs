import assert from "node:assert/strict";
import test from "node:test";
import {
  applicationAttention,
  buildPacket,
  canonicalizeUrl,
  createInitialState,
  decodePortfolioBrief,
  encodePortfolioBrief,
  initialProfile,
  normalizeJob,
  packetFingerprint,
  proofTheme,
  rankJob,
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
  assert.match(packet.projectBrief.disclaimer, /not client work/i);
  assert.match(packet.outreach.recruiter, /planned, self-initiated concept/i);
  assert.match(packet.outreach.hiringManager, /Suno/);
  const runlayerPacket = buildPacket(seedJobs.find(job => job.company === "Runlayer"), profile);
  assert.notEqual(packet.projectBrief.id, runlayerPacket.projectBrief.id);
  assert.notEqual(packet.projectBrief.title, runlayerPacket.projectBrief.title);
  const portable = decodePortfolioBrief(encodePortfolioBrief(packet, { status: "completed", artifactUrl: "https://example.com/suno-case" }));
  assert.equal(portable.brief.status, "completed");
  assert.equal(portable.brief.artifactUrl, "https://example.com/suno-case");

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
  assert.equal(proofTheme("Motion Designer, Paid Social"), "motion");
  assert.equal(proofTheme("Creative Director, Brand Campaigns"), "brand");
  assert.equal(proofTheme("Creative Producer, Mobile"), "production");
  const state = createInitialState();
  assert.equal(state.profile.name, "George Garkavyi");
  assert.equal(Object.keys(state.applications).length, seedJobs.length);
});
