import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPacket,
  canonicalizeUrl,
  createInitialState,
  initialProfile,
  normalizeJob,
  packetFingerprint,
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
  const noContact = buildPacket(suno, initialProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: noContact }, "approved", packetFingerprint(noContact), initialProfile, noContact.sourceFingerprint), /contact method/i);
  const incompleteProfile = { ...structuredClone(initialProfile), email: "test@example.com" };
  const incomplete = buildPacket(suno, incompleteProfile);
  assert.throws(() => transitionApplication({ status: "drafted", packet: incomplete }, "approved", packetFingerprint(incomplete), incompleteProfile, incomplete.sourceFingerprint), /work-history/i);
});

test("normalizes tracking URLs and seeds a reload-safe pipeline", () => {
  assert.equal(
    canonicalizeUrl("https://example.com/job/?utm_source=test#apply"),
    "https://example.com/job"
  );
  assert.throws(() => canonicalizeUrl("javascript:alert(1)"), /HTTPS/i);
  assert.equal(normalizeJob({ company: "Example", title: "Designer", url: "https://example.com/job", listed: null }).listed, null);
  const state = createInitialState();
  assert.equal(state.profile.name, "George Garkavyi");
  assert.equal(Object.keys(state.applications).length, seedJobs.length);
});
