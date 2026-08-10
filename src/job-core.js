const VERIFIED_AT = "2026-07-30T16:00:00-04:00";

export const PROFILE_VERSION = 3;

const STARTER_FACT_IDS = new Set(["fact-higgsfield", "fact-fl-studio", "fact-work-style", "fact-eligibility"]);
const confirmationProvenance = provenance => Boolean(provenance) && (
  provenance.type === "manual-confirmation"
  || (provenance.type === "resume-text" && Boolean(provenance.confirmedAt))
  || (provenance.type === "truth-workflow-confirmation" && Boolean(provenance.confirmedAt))
);
const confirmed = item => Boolean(item) && item.verified === true && item.status !== "rejected" && confirmationProvenance(item.provenance);

export const initialProfile = {
  profileVersion: PROFILE_VERSION,
  name: "George Garkavyi",
  email: "",
  phone: "",
  location: "Jersey City / New York",
  headline: "Creative AI producer building toward creative direction",
  mission: "Grow into a creative director through hands-on creative AI work.",
  skills: ["Higgsfield", "FL Studio", "Creative AI workflows"],
  skillsVerified: false,
  experience: [],
  education: [],
  facts: [
    {
      id: "fact-higgsfield",
      text: "I use Higgsfield for recent AI visual work.",
      keywords: ["higgsfield", "ai video", "ai visuals", "visual storytelling", "creative ai"],
      verified: false,
      provenance: { type: "starter-suggestion" }
    },
    {
      id: "fact-fl-studio",
      text: "I use FL Studio for recent music and sound work.",
      keywords: ["fl studio", "music production", "sound design", "audio"],
      verified: false,
      provenance: { type: "starter-suggestion" }
    },
    {
      id: "fact-work-style",
      text: "I work best behind the scenes, combining creativity with AI optimization.",
      keywords: ["creative optimization", "ai workflows", "workflow optimization", "creative production", "behind the scenes"],
      verified: false,
      provenance: { type: "starter-suggestion" }
    },
    {
      id: "fact-eligibility",
      text: "I am authorized to work in the US and target Jersey City, Manhattan, and remote-capable roles.",
      keywords: ["us work authorization", "new york", "jersey city", "remote"],
      verified: false,
      provenance: { type: "starter-suggestion" }
    }
  ],
  skillConfirmations: [],
  reviewQueue: []
};

export const seedJobs = [
  {
    id: "59f9c869-8a37-476c-8811-a62e470c3cd5",
    board: "runlayer",
    company: "Runlayer",
    title: "Creative Director",
    location: "Hybrid NYC / Remote (US timezones)",
    arrangement: "Hybrid",
    salary: "Not listed",
    publishedAt: "2026-04-11T02:22:57.413Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/runlayer/59f9c869-8a37-476c-8811-a62e470c3cd5",
    growth: "Best direct-title bet",
    summary: "Hands-on creative direction for an AI-agent company across product stories, web, motion, and launch work.",
    alignment: ["Direct path toward creative leadership", "Behind-the-scenes product storytelling", "NYC and remote flexibility"],
    signals: [
      { label: "AI-native creative workflows", keywords: ["creative ai", "ai workflows"] },
      { label: "Motion and video storytelling", keywords: ["ai video", "visual storytelling"] },
      { label: "Creative production", keywords: ["creative production"] },
      { label: "After Effects", keywords: ["after effects"] },
      { label: "Figma", keywords: ["figma"] },
      { label: "Vendor direction", keywords: ["vendor direction", "vendor management"] }
    ],
    sprint: {
      title: "Agent launch film",
      brief: "Create a 45-second launch film for a fictional AI agent with one visual system, one original score, and a shot-by-shot production rationale.",
      deliverables: ["Higgsfield shot bible", "FL Studio score", "Launch cut and six-frame storyboard", "One-page creative system"]
    }
  },
  {
    id: "3da14a90-a4fb-47b9-a17e-7412a63882d4",
    board: "suno",
    company: "Suno",
    title: "Motion Designer, Paid Social (Contract)",
    location: "Remote, United States",
    arrangement: "Remote",
    salary: "$70-$90 per hour",
    publishedAt: "2026-06-24T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/suno/3da14a90-a4fb-47b9-a17e-7412a63882d4",
    growth: "Portfolio-aligned stretch",
    summary: "Music, AI, short-form motion, and performance iteration meet in one remote contract role.",
    alignment: ["Music and AI overlap", "Remote", "Creative optimization is part of the work"],
    signals: [
      { label: "Music production", keywords: ["music production", "fl studio"] },
      { label: "AI video workflows", keywords: ["higgsfield", "ai video"] },
      { label: "Creative optimization", keywords: ["creative optimization", "workflow optimization"] },
      { label: "After Effects", keywords: ["after effects"] },
      { label: "Premiere or CapCut", keywords: ["premiere", "capcut"] },
      { label: "Paid social performance evidence", keywords: ["paid social", "performance metrics"] }
    ],
    sprint: {
      title: "Three hooks, one song",
      brief: "Build three 15-second paid-social concepts for one fictional Suno release. Keep the offer fixed and vary only the opening visual and sonic hook.",
      deliverables: ["Three Higgsfield motion cuts", "Original FL Studio sound bed", "Hook hypothesis sheet", "Measurement and iteration plan"]
    }
  },
  {
    id: "7c76f220-ba14-47bf-ae3c-ea397729a416",
    board: "nen-creative",
    company: "Nen Creative",
    title: "Motion Designer",
    location: "Remote, United States",
    arrangement: "Remote",
    salary: "Not listed",
    publishedAt: "2026-05-15T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/nen-creative/7c76f220-ba14-47bf-ae3c-ea397729a416",
    growth: "Studio growth bet",
    summary: "A remote studio role spanning 2D motion, UI, typography, and compositing with room to shape the practice.",
    alignment: ["Remote creative studio", "Hands-on motion", "Opportunity to shape a growing practice"],
    signals: [
      { label: "Visual storytelling", keywords: ["visual storytelling", "ai visuals"] },
      { label: "Creative production", keywords: ["creative production"] },
      { label: "After Effects", keywords: ["after effects"] },
      { label: "Typography and UI motion", keywords: ["typography", "ui motion"] },
      { label: "3-5 years of motion work", keywords: ["3 years motion", "motion experience"] }
    ],
    sprint: {
      title: "Motion identity system",
      brief: "Create a modular motion identity for a fictional AI music label, then show how its type, UI, and transitions behave across three formats.",
      deliverables: ["Motion principles", "Type animation study", "UI transition sequence", "30-second reel"]
    }
  },
  {
    id: "4ddb3bd4-d75e-4eca-9971-a07b21ecb4b2",
    board: "merciv",
    company: "Merciv",
    title: "Brand Designer",
    location: "SoHo, New York",
    arrangement: "On-site",
    salary: "$100,000-$110,000 plus equity",
    publishedAt: "2026-07-09T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/merciv/4ddb3bd4-d75e-4eca-9971-a07b21ecb4b2",
    growth: "NYC brand-system bet",
    summary: "An AI-native product company seeking hands-on brand, web, and motion craft with increasing systems ownership.",
    alignment: ["AI-native company", "Hands-on brand growth", "Manhattan"],
    signals: [
      { label: "AI-native workflows", keywords: ["creative ai", "ai workflows"] },
      { label: "Motion storytelling", keywords: ["ai video", "visual storytelling"] },
      { label: "Brand systems", keywords: ["brand systems", "visual identity"] },
      { label: "Typography", keywords: ["typography"] },
      { label: "Web design", keywords: ["web design", "figma"] },
      { label: "3+ years of brand work", keywords: ["3 years brand", "brand experience"] }
    ],
    sprint: {
      title: "AI product launch kit",
      brief: "Design a launch system for a fictional AI product that moves from one core brand rule into web, motion, social, and product surfaces.",
      deliverables: ["Brand rule sheet", "Landing-page art direction", "Motion launch asset", "Channel adaptation grid"]
    }
  },
  {
    id: "5da4bb46-0bac-4e35-8731-9e182ad02bee",
    board: "elevenlabs",
    company: "ElevenLabs",
    title: "Creative Producer, Mobile",
    location: "Remote, United States (East preferred)",
    arrangement: "Remote",
    salary: "Not listed",
    publishedAt: "2026-07-23T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/elevenlabs/5da4bb46-0bac-4e35-8731-9e182ad02bee",
    growth: "Best remote growth bet",
    summary: "A creative producer role combining audio, image, video, AI workflows, and performance iteration for mobile growth.",
    alignment: ["Audio and AI overlap", "Remote East Coast", "Creative systems plus optimization"],
    signals: [
      { label: "Audio production", keywords: ["audio", "sound design", "fl studio"] },
      { label: "AI visual workflows", keywords: ["higgsfield", "ai visuals"] },
      { label: "Workflow optimization", keywords: ["workflow optimization", "ai workflows"] },
      { label: "Performance analytics", keywords: ["performance metrics", "creative analytics"] },
      { label: "Figma and Adobe", keywords: ["figma", "after effects", "premiere"] },
      { label: "5+ years of production", keywords: ["5 years", "production experience"] }
    ],
    sprint: {
      title: "Voice feature growth system",
      brief: "Create a mobile-first campaign for a fictional voice feature with three creative hypotheses and a production system that can scale variants quickly.",
      deliverables: ["Three mobile cuts", "Original sound system", "Creative matrix", "Performance review template"]
    }
  },
  {
    id: "678d1162-e650-4d6d-9532-b287255c00fb",
    board: "perplexity",
    company: "Perplexity",
    title: "Member of Creative Studio, Producer",
    location: "New York / Remote US / San Francisco",
    arrangement: "Flexible",
    salary: "$180,000-$210,000 plus equity",
    publishedAt: "2026-06-03T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/perplexity/678d1162-e650-4d6d-9532-b287255c00fb",
    growth: "Operations leadership bet",
    summary: "The operational backbone for brand, motion, web, and creative production inside a frontier AI company.",
    alignment: ["Behind-the-scenes ownership", "Frontier AI", "NYC or remote"],
    signals: [
      { label: "AI workflows", keywords: ["ai workflows", "creative ai"] },
      { label: "Creative production", keywords: ["creative production", "behind the scenes"] },
      { label: "Production operations", keywords: ["production operations"] },
      { label: "Budgets and contracts", keywords: ["budgets", "contracts"] },
      { label: "Vendor management", keywords: ["vendor management"] },
      { label: "Shoot production", keywords: ["shoot production"] }
    ],
    sprint: {
      title: "Creative operations case",
      brief: "Plan a fictional two-day AI product shoot from brief to delivery. Show the budget, vendor plan, risk register, schedule, and final creative review path.",
      deliverables: ["Production brief", "Budget and vendor sheet", "Risk register", "Delivery and review map"]
    }
  },
  {
    id: "spotify-growth-creative-2026",
    company: "Spotify",
    title: "Manager, Growth Creative Strategy & Optimization",
    location: "New York",
    arrangement: "Not stated",
    salary: "$95,000-$135,000 plus equity",
    publishedAt: null,
    verifiedAt: VERIFIED_AT,
    url: "https://www.lifeatspotify.com/jobs/manager-growth-creative-strategy-optimization-markets-subscribers",
    growth: "Strategy stretch",
    summary: "A senior individual-contributor role connecting music, creative strategy, automation, and measured multi-market growth.",
    alignment: ["Music platform", "Creative optimization", "New York"],
    signals: [
      { label: "Music production context", keywords: ["music production", "fl studio"] },
      { label: "Creative optimization", keywords: ["creative optimization", "workflow optimization"] },
      { label: "Performance marketing", keywords: ["performance metrics", "paid social"] },
      { label: "Dynamic creative automation", keywords: ["creative automation"] },
      { label: "Multi-market campaigns", keywords: ["multi-market"] },
      { label: "5+ years of growth creative", keywords: ["5 years", "growth creative"] }
    ],
    sprint: {
      title: "Multi-market creative matrix",
      brief: "Design a market-adaptation system for one fictional music subscription campaign. Keep the strategy stable while changing message, visual hook, and sound by audience.",
      deliverables: ["Audience hypotheses", "Creative adaptation matrix", "Three market cuts", "Measurement plan"]
    }
  },
  {
    id: "0ea253c8-590b-4d5b-b72d-2ca08b2ee0e2",
    board: "runway-ml",
    company: "Runway",
    title: "Creative Director",
    location: "Remote, North America (NYC option)",
    arrangement: "Remote",
    salary: "$250,000-$290,000",
    publishedAt: "2026-04-10T00:00:00.000Z",
    verifiedAt: VERIFIED_AT,
    url: "https://jobs.ashbyhq.com/runway-ml/0ea253c8-590b-4d5b-b72d-2ca08b2ee0e2",
    growth: "North-star role",
    northStar: true,
    summary: "A player-coach role spanning brand, product, video, motion, copy, team leadership, and AI-native creative process.",
    alignment: ["Exact long-term mission", "AI-native creative leadership", "Remote with NYC option"],
    signals: [
      { label: "AI video workflows", keywords: ["higgsfield", "ai video", "creative ai"] },
      { label: "Creative systems", keywords: ["ai workflows", "workflow optimization"] },
      { label: "Brand leadership", keywords: ["brand leadership"] },
      { label: "Team leadership", keywords: ["team leadership"] },
      { label: "Integrated campaigns", keywords: ["integrated campaigns"] },
      { label: "8+ years of leadership", keywords: ["8 years", "creative leadership"] }
    ],
    sprint: {
      title: "Integrated creative system",
      brief: "Create one campaign idea for a fictional generative-video product, then prove how a creative director would guide brand, product, film, social, and team execution.",
      deliverables: ["Creative brief", "Campaign film", "Product-story sequence", "Team critique and iteration system"]
    }
  }
];

const clean = value => String(value ?? "").trim();
const lower = value => clean(value).toLowerCase();

export function hydrateProfile(saved, fallback = initialProfile) {
  const validSaved = saved && typeof saved === "object" && !Array.isArray(saved) && Object.keys(saved).length;
  const source = validSaved ? saved : fallback;
  const sourceVersion = Number(source.profileVersion || 0);
  const legacy = sourceVersion < PROFILE_VERSION;
  const rawQueue = (Array.isArray(source.reviewQueue) ? source.reviewQueue : []).filter(candidate =>
    candidate && typeof candidate === "object" && ["review", "confirmed", "rejected"].includes(candidate.status)
  );
  const candidateKey = candidate => {
    const sourceItemId = clean(candidate.provenance?.sourceItemId);
    if (sourceItemId) return `${candidate.kind}|source:${sourceItemId}`;
    return `${candidate.kind}|value:${lower(candidate.value)}|origin:${clean(candidate.provenance?.sourceHash || candidate.sourceText)}`;
  };
  const reviewQueueByKey = new Map();
  for (const candidate of rawQueue) {
    const key = candidateKey(candidate);
    const existing = reviewQueueByKey.get(key);
    if (!existing || (existing.status === "review" && candidate.status !== "review")) reviewQueueByKey.set(key, structuredClone(candidate));
  }
  const queueReceipt = (kind, sourceItemId, value) => [...reviewQueueByKey.values()].find(candidate =>
    candidate.kind === kind
    && candidate.status === "confirmed"
    && Boolean(candidate.reviewedAt || candidate.provenance?.confirmedAt)
    && (clean(candidate.provenance?.sourceItemId) === sourceItemId || lower(candidate.value) === lower(value))
  );
  const legacyProvenance = provenance => {
    const prior = provenance && typeof provenance === "object" ? structuredClone(provenance) : {};
    if (prior.type === "legacy-profile-review") return prior;
    return { ...prior, type: "legacy-profile-review", previousType: clean(prior.type) || "unversioned-profile" };
  };
  const confirmedProvenance = (item, kind, id, value) => {
    if (item?.verified !== true) return null;
    if (confirmationProvenance(item.provenance)) return structuredClone(item.provenance);
    const receipt = queueReceipt(kind, id, value);
    if (!receipt) return null;
    return { type: "manual-confirmation", confirmedAt: receipt.reviewedAt || receipt.provenance.confirmedAt, reviewCandidateId: receipt.id };
  };
  const addLegacyCandidate = (kind, label, id, value) => {
    const candidate = {
      id: `legacy-${kind}-${hashString(`${id}|${value}`)}`,
      kind,
      label,
      value,
      sourceText: "Saved in a previous Build Value profile.",
      status: "review",
      provenance: { type: "legacy-profile-review", sourceItemId: id }
    };
    const key = candidateKey(candidate);
    if (!reviewQueueByKey.has(key)) reviewQueueByKey.set(key, candidate);
  };
  const facts = (Array.isArray(source.facts) ? source.facts : fallback.facts).map((fact, index) => {
    const id = clean(fact?.id) || `fact-migrated-${hashString(`${clean(fact?.text)}|${index}`)}`;
    const text = clean(fact?.text);
    const receiptProvenance = confirmedProvenance(fact, "fact", id, text);
    const verified = Boolean(receiptProvenance) && fact?.verified !== false;
    const needsLegacyReview = !verified && (legacy || STARTER_FACT_IDS.has(id) || ["legacy-profile", "legacy-profile-review"].includes(fact?.provenance?.type));
    const normalized = {
      ...fact,
      id,
      text,
      keywords: Array.isArray(fact?.keywords) ? fact.keywords.map(clean).filter(Boolean) : [],
      verified,
      provenance: verified ? receiptProvenance : needsLegacyReview ? legacyProvenance(fact?.provenance) : fact?.provenance && typeof fact.provenance === "object" ? structuredClone(fact.provenance) : { type: "unreviewed-profile" }
    };
    if (text && needsLegacyReview) addLegacyCandidate("fact", "Saved profile claim", id, text);
    return normalized;
  }).filter(fact => fact.text);
  const normalizeHistory = (items, kind) => (Array.isArray(items) ? items : []).map((item, index) => {
    const id = clean(item?.id) || `${kind}-migrated-${hashString(`${JSON.stringify(item)}|${index}`)}`;
    const value = kind === "experience"
      ? [item?.role, item?.company, item?.dates, item?.achievement].map(clean).join(" | ")
      : [item?.credential, item?.school, item?.year].map(clean).filter(Boolean).join(" | ");
    const receiptProvenance = confirmedProvenance(item, kind, id, value);
    const verified = Boolean(receiptProvenance) && item?.verified !== false;
    const needsLegacyReview = !verified && (legacy || ["legacy-profile", "legacy-profile-review"].includes(item?.provenance?.type));
    const normalized = {
      ...item,
      id,
      verified,
      provenance: verified ? receiptProvenance : needsLegacyReview ? legacyProvenance(item?.provenance) : item?.provenance && typeof item.provenance === "object" ? structuredClone(item.provenance) : { type: "unreviewed-profile" }
    };
    if (kind === "experience" && value && needsLegacyReview) addLegacyCandidate("experience", "Saved work-history achievement", id, value);
    return normalized;
  });
  const skills = (Array.isArray(source.skills) ? source.skills : fallback.skills).map(clean).filter(Boolean);
  const skillConfirmations = (Array.isArray(source.skillConfirmations) ? source.skillConfirmations : [])
    .filter(receipt => receipt && clean(receipt.value))
    .map(receipt => ({ ...structuredClone(receipt), value: clean(receipt.value) }));
  for (const candidate of reviewQueueByKey.values()) {
    if (candidate.kind !== "skill" || candidate.status !== "confirmed" || !Boolean(candidate.reviewedAt || candidate.provenance?.confirmedAt)) continue;
    const value = clean(candidate.value);
    if (!skillConfirmations.some(receipt => lower(receipt.value) === lower(value) && confirmed(receipt))) {
      skillConfirmations.push({ value, verified: true, provenance: candidate.provenance?.type === "resume-text"
        ? { ...candidate.provenance, confirmedAt: candidate.provenance.confirmedAt || candidate.reviewedAt }
        : { type: "manual-confirmation", confirmedAt: candidate.reviewedAt || candidate.provenance.confirmedAt, reviewCandidateId: candidate.id } });
    }
  }
  const confirmedSkillSet = new Set(skillConfirmations.filter(confirmed).map(receipt => lower(receipt.value)));
  if (legacy) {
    for (const skill of skills) if (!confirmedSkillSet.has(lower(skill))) addLegacyCandidate("skill", "Saved skill", `skill-${hashString(lower(skill))}`, skill);
  }
  const experience = normalizeHistory(source.experience, "experience");
  const education = normalizeHistory(source.education, "education");
  const reviewQueue = [...reviewQueueByKey.values()];
  return {
    ...structuredClone(fallback),
    ...source,
    profileVersion: PROFILE_VERSION,
    skills,
    skillsVerified: Boolean(skills.length) && skills.every(skill => confirmedSkillSet.has(lower(skill))),
    skillConfirmations,
    experience,
    education,
    facts,
    reviewQueue
  };
}

function confirmedProfileSkills(profile = initialProfile) {
  const receipts = new Set((profile.skillConfirmations ?? []).filter(confirmed).map(receipt => lower(receipt.value)));
  return [...new Set((profile.skills ?? []).map(clean).filter(skill => receipts.has(lower(skill))))];
}

export function confirmedProfileFacts(profile = initialProfile) {
  return (profile.facts ?? []).filter(confirmed);
}

export function profileReadiness(profile = initialProfile) {
  const contact = Boolean(clean(profile.email) || clean(profile.phone));
  const workHistory = (profile.experience ?? []).some(item => confirmed(item)
    && [item.role, item.company, item.dates, item.achievement].every(clean));
  const evidence = workHistory || confirmedProfileFacts(profile).length > 0;
  const missing = [!contact && "contact method", !workHistory && "verified work-history achievement"].filter(Boolean);
  return { ready: missing.length === 0, contact, workHistory, evidence, missing };
}

export function extractResumeCandidates(value, importedAt = new Date().toISOString()) {
  const text = String(value ?? "").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];
  if (text.length > 100_000) throw new Error("Résumé text must be under 100,000 characters.");
  const sourceHash = hashString(text);
  const candidates = [];
  const add = (kind, label, candidateValue, sourceText) => {
    const normalized = clean(candidateValue);
    if (!normalized || candidates.some(item => item.kind === kind && item.value === normalized)) return;
    candidates.push({
      id: `resume-${sourceHash}-${candidates.length}`,
      kind,
      label,
      value: normalized,
      sourceText: clean(sourceText || normalized).slice(0, 1_000),
      status: "review",
      provenance: { type: "resume-text", importedAt, sourceHash }
    });
  };
  const email = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0];
  if (email) add("contact.email", "Email", email, email);
  const phone = text.match(/(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]\d{3}[ .-]\d{4}\b/)?.[0];
  if (phone) add("contact.phone", "Phone", phone, phone);
  for (const line of text.split("\n").map(clean).filter(Boolean)) {
    const parts = line.split("|").map(clean);
    if (parts.length === 4 && parts.every(Boolean) && /\d{4}|present|current/i.test(parts[2])) {
      add("experience", "Work-history achievement", parts.join(" | "), line);
      continue;
    }
    const skills = line.match(/^skills?\s*:\s*(.+)$/i)?.[1];
    if (skills) {
      for (const skill of skills.split(/,|•|;/).map(clean).filter(Boolean).slice(0, 20)) add("skill", "Skill", skill, line);
      continue;
    }
    const bullet = line.match(/^(?:[-*•]\s+)(.{12,500})$/)?.[1];
    if (bullet && !email?.includes(bullet) && !phone?.includes(bullet)) add("fact", "Evidence statement", bullet, line);
  }
  return candidates.slice(0, 40);
}

export function reviewResumeCandidate(profile, candidateId, action, editedValue) {
  if (!["confirm", "reject"].includes(action)) throw new Error("Choose confirm or reject.");
  const current = hydrateProfile(profile);
  const index = current.reviewQueue.findIndex(candidate => candidate.id === candidateId);
  if (index < 0) throw new Error("Review candidate not found.");
  const candidate = current.reviewQueue[index];
  if (candidate.status !== "review") throw new Error("That evidence candidate was already reviewed.");
  if (action === "reject") {
    current.reviewQueue[index] = { ...candidate, status: "rejected", reviewedAt: new Date().toISOString() };
    return hydrateProfile(current);
  }
  const value = clean(editedValue ?? candidate.value);
  if (!value) throw new Error("Confirmed evidence cannot be empty.");
  const confirmedAt = new Date().toISOString();
  const provenance = candidate.provenance?.type === "resume-text"
    ? { ...candidate.provenance, confirmedAt, sourceText: candidate.sourceText }
    : { type: "manual-confirmation", confirmedAt, reviewCandidateId: candidate.id, sourceText: candidate.sourceText };
  const sourceItemId = clean(candidate.provenance?.sourceItemId);
  if (candidate.kind === "contact.email") {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) throw new Error("Enter a valid email before confirming.");
    current.email = value;
  } else if (candidate.kind === "contact.phone") {
    if (value.replace(/\D/g, "").length < 10) throw new Error("Enter a valid phone number before confirming.");
    current.phone = value;
  } else if (candidate.kind === "experience") {
    const [role, company, dates, achievement, ...extra] = value.split("|").map(clean);
    if (extra.length || ![role, company, dates, achievement].every(Boolean)) throw new Error("Use Role | Company | Dates | Achievement.");
    const item = { id: sourceItemId || `experience-${hashString(value)}`, role, company, dates, achievement, verified: true, provenance };
    const sourceIndex = current.experience.findIndex(entry => entry.id === sourceItemId);
    if (sourceIndex >= 0) current.experience[sourceIndex] = { ...current.experience[sourceIndex], ...item };
    else current.experience.push(item);
  } else if (candidate.kind === "skill") {
    if (value.length > 120 || /[\r\n]/.test(value)) throw new Error("Keep a confirmed skill to one short line.");
    const sourceValue = clean(candidate.value);
    current.skills = [...new Set([...(current.skills ?? []).map(skill => lower(skill) === lower(sourceValue) ? value : skill), value])];
    current.skillConfirmations = [
      ...(current.skillConfirmations ?? []).filter(receipt => lower(receipt.value) !== lower(value) && lower(receipt.value) !== lower(sourceValue)),
      { value, verified: true, provenance }
    ];
  } else if (candidate.kind === "fact") {
    if (value.length > 500 || /[\r\n]/.test(value)) throw new Error("Keep a confirmed evidence statement to one line.");
    const sourceIndex = current.facts.findIndex(entry => entry.id === sourceItemId);
    if (sourceIndex >= 0) current.facts[sourceIndex] = { ...current.facts[sourceIndex], text: value, verified: true, provenance };
    else current.facts.push({ id: `fact-resume-${hashString(value)}`, text: value, keywords: [], verified: true, provenance });
  } else throw new Error("Unsupported résumé candidate.");
  current.reviewQueue[index] = { ...candidate, value, status: "confirmed", reviewedAt: confirmedAt, provenance: { ...candidate.provenance, confirmedAt } };
  return hydrateProfile(current);
}

const signalCatalog = [
  ["AI-native creative workflows", ["ai workflow", "generative ai", "ai-native", "ai native"]],
  ["AI video workflows", ["ai video", "generative video", "video generation"]],
  ["Motion and video storytelling", ["motion design", "motion graphics", "video storytelling", "visual storytelling"]],
  ["Music and audio production", ["music production", "audio production", "sound design"]],
  ["Creative optimization", ["creative optimization", "creative testing", "performance creative", "a/b testing"]],
  ["Creative production", ["creative production", "producer", "production workflow"]],
  ["After Effects", ["after effects"]],
  ["Figma", ["figma"]],
  ["Premiere or CapCut", ["premiere", "capcut"]],
  ["Brand systems", ["brand system", "visual identity", "brand identity"]],
  ["Typography", ["typography", "typographic"]],
  ["Web design", ["web design", "landing page"]],
  ["Performance analytics", ["performance metrics", "creative analytics", "conversion rate"]],
  ["Vendor management", ["vendor management", "external vendor", "external partner"]],
  ["Budgets and contracts", ["budget", "contract", "scope of work"]],
  ["Shoot production", ["shoot production", "photo shoot", "video crew"]],
  ["Team leadership", ["team leadership", "manage a team", "leading a team"]],
  ["Integrated campaigns", ["integrated campaign", "cross-channel campaign"]],
  ["Portfolio evidence", ["strong portfolio", "portfolio of", "motion reel", "design portfolio"]],
  ["Paid social performance evidence", ["paid social", "meta ads", "tiktok ads", "performance creative"]]
];

export function canonicalizeUrl(value) {
  const url = new URL(clean(value));
  if (url.protocol !== "https:") throw new Error("Use an official HTTPS job URL.");
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|ref$|source$|gh_src$)/i.test(key)) url.searchParams.delete(key);
  }
  url.pathname = url.pathname.replace(/\/$/, "");
  return url.toString();
}

export function signalsFromDescription(description) {
  const text = lower(description);
  const signals = signalCatalog
    .filter(([, keywords]) => keywords.some(keyword => text.includes(keyword)))
    .map(([label, keywords]) => ({ label, keywords }));
  const years = [...text.matchAll(/\b(\d{1,2})\+?\s+years?\b/g)].map(match => Number(match[1])).filter(year => year >= 2 && year <= 15);
  if (years.length) {
    const minimum = Math.max(...years);
    signals.push({ label: `${minimum}+ years of relevant experience`, keywords: [`${minimum} years`, `${minimum}+ years`] });
  }
  return signals.slice(0, 10);
}

export function normalizeJob(job) {
  const title = clean(job.title);
  const company = clean(job.company);
  const url = canonicalizeUrl(job.url);
  if (!title || !company) throw new Error("Job title and company are required.");
  const rawSignals = Array.isArray(job.signals) ? job.signals : clean(job.requirements).split(/\n|,/).filter(Boolean);
  const signals = rawSignals.map(signal => typeof signal === "string"
    ? { label: clean(signal), keywords: [lower(signal)] }
    : { label: clean(signal.label), keywords: (signal.keywords ?? []).map(lower) }
  ).filter(signal => signal.label);
  const normalized = {
    id: clean(job.id) || `custom-${hashString(`${company}|${title}|${url}`)}`,
    board: clean(job.board),
    company,
    title,
    url,
    location: clean(job.location) || "Not stated",
    arrangement: clean(job.arrangement) || "Not stated",
    salary: clean(job.salary) || "Not listed",
    publishedAt: job.publishedAt || null,
    verifiedAt: job.verifiedAt || new Date().toISOString(),
    growth: clean(job.growth) || "Imported role",
    summary: clean(job.summary) || "Imported from an official job listing.",
    alignment: Array.isArray(job.alignment) ? job.alignment.map(clean).filter(Boolean) : [],
    signals,
    sprint: job.sprint ?? {
      title: `${company} proof sprint`,
      brief: `Build one focused case study that demonstrates the first three missing requirements for ${title}.`,
      deliverables: signals.slice(0, 4).map(signal => signal.label)
    },
    northStar: Boolean(job.northStar),
    listed: job.listed === null ? null : typeof job.listed === "boolean" ? job.listed : (job.custom ? null : true),
    sourceFingerprint: clean(job.sourceFingerprint),
    custom: Boolean(job.custom)
  };
  normalized.sourceFingerprint ||= jobSourceFingerprint(normalized);
  return normalized;
}

export function dedupeJobs(jobs) {
  const seen = new Set();
  return jobs.map(normalizeJob).filter(job => {
    const key = canonicalizeUrl(job.url);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function signalEvidence(signal, facts) {
  return facts.filter(fact => {
    const haystack = `${lower(fact.text)} ${(fact.keywords ?? []).map(lower).join(" ")}`;
    return signal.keywords.some(keyword => keyword && haystack.includes(keyword));
  });
}

export function listingFreshness(job, now = new Date(), maxAgeDays = 7) {
  if (job.listed === false) return "closed";
  if (job.listed !== true) return "unverified";
  const checkedAt = Date.parse(job.verifiedAt || "");
  if (!Number.isFinite(checkedAt)) return "unverified";
  return now.getTime() - checkedAt > maxAgeDays * 86_400_000 ? "stale" : "live";
}

function profileEvidence(profile) {
  const facts = confirmedProfileFacts(profile);
  const skills = confirmedProfileSkills(profile).map(skill => ({
    id: `skill-${hashString(clean(skill))}`,
    text: clean(skill),
    keywords: [clean(skill)],
    provenance: { type: "profile-skill" }
  })).filter(item => item.text);
  const experience = (profile.experience ?? []).filter(confirmed).map(item => ({
    id: clean(item.id),
    text: [item.role, item.company, item.achievement].map(clean).filter(Boolean).join(" · "),
    keywords: [item.role, item.company, item.achievement].map(clean).filter(Boolean),
    provenance: item.provenance ?? { type: "work-history" }
  })).filter(item => item.id && item.text);
  return [...facts, ...skills, ...experience];
}

function isHardGate(job, signal) {
  const title = lower(job.title);
  const label = lower(signal.label);
  if (/\b\d{1,2}\+?\s*years\b|portfolio|reel/.test(label)) return true;
  if (/motion|video|paid social/.test(title) && /after effects|premiere|capcut|paid social|performance evidence|motion and video/.test(label)) return true;
  if (/brand|visual|product|web.*design|designer/.test(title) && /figma|brand system|typography|web design|portfolio/.test(label)) return true;
  if (/producer|production/.test(title) && /vendor|budget|contract|shoot production|creative production/.test(label)) return true;
  return /director|head|lead|manager/.test(title) && /team leadership|brand leadership|integrated campaign|vendor|budget|\byears\b/.test(label);
}

function projectBlueprint(job, creativeTarget) {
  const company = clean(job.company);
  const target = creativeTarget.toLowerCase();
  const theme = proofTheme(`${job.title} ${creativeTarget}`);
  const blueprints = {
    brand: {
      audience: `A ${company} hiring team evaluating whether one idea can become a coherent creative system.`,
      valueHypothesis: `If ${target} becomes one memorable rule, the concept can prove both original thinking and direction across formats.`,
      storyboard: [
        { beat: "Signal", direction: `Open with one unmistakable ${target} decision for ${company}.` },
        { beat: "System", direction: "Turn that decision into type, color, motion, and composition rules." },
        { beat: "Scale", direction: "Apply the same rule to a launch moment, product surface, and social format." },
        { beat: "Critique", direction: "Show the rejected option, the final choice, and the reason it creates more value." }
      ],
      successSignals: ["The core idea reads in ten seconds", "One rule adapts to at least three surfaces", "Every decision maps to a role requirement"]
    },
    motion: {
      audience: `A fast-moving audience encountering a hypothetical ${company} story for the first time.`,
      valueHypothesis: `If ${target} lands through one visual-and-sonic hook in the first two seconds, the work can prove craft and a repeatable optimization system.`,
      storyboard: [
        { beat: "Stop", direction: `Create one immediate visual and sonic hook for ${company}.` },
        { beat: "Build", direction: "Reveal the idea through a single repeatable motion rule, not disconnected effects." },
        { beat: "Vary", direction: "Produce three openings while holding the offer and core system constant." },
        { beat: "Learn", direction: "Name the signal each version tests and the edit you would make next." }
      ],
      successSignals: ["The hook lands before second two", "Sound and image share one motif", "The variant plan states what changes and what stays fixed"]
    },
    production: {
      audience: `A ${company} team evaluating whether a complex creative brief can move from idea to delivery without losing quality.`,
      valueHypothesis: `If ${target} is made visible as a clear operating system, the case can prove judgment, ownership, and reliable creative execution.`,
      storyboard: [
        { beat: "Brief", direction: `Translate the ${company} opportunity into one outcome, owner, and constraint set.` },
        { beat: "System", direction: "Map the people, tools, handoffs, and review moments needed to ship." },
        { beat: "Risk", direction: "Surface the two likeliest failure points and the decision rule for each." },
        { beat: "Review", direction: "Close with the delivery criteria, learning loop, and next iteration." }
      ],
      successSignals: ["Ownership and handoffs are immediately clear", "Risks have explicit decision rules", "The review loop connects craft to an outcome"]
    }
  };
  return blueprints[theme];
}

function buildProjectBrief(job, missing) {
  const proofTargets = missing.map(signal => clean(signal.label)).filter(Boolean);
  const nonBuildableGates = proofTargets.filter(label => /\byears?\b|degree|bachelor|master|tenure/i.test(label)).slice(0, 3);
  const buildableTargets = proofTargets.filter(label => !nonBuildableGates.includes(label)).slice(0, 3);
  const creativeTarget = buildableTargets.find(label => !/portfolio|reel|after effects|figma|premiere|capcut|photoshop|illustrator/i.test(label))
    || buildableTargets[0]
    || clean(job.signals.find(signal => !/\byears?\b|degree|portfolio|reel/i.test(signal.label))?.label)
    || "the role's core outcome";
  const seededTitle = clean(job.sprint?.title);
  const genericTitle = `${job.company}: ${creativeTarget} study`;
  const deliverables = [...new Set([...(job.sprint?.deliverables ?? []).map(clean), ...buildableTargets.map(label => `${label} proof`)].filter(Boolean))].slice(0, 4);
  const blueprint = projectBlueprint(job, creativeTarget);
  return {
    id: `${job.id}:${job.sourceFingerprint}`,
    status: "planned",
    target: `${job.title} / ${job.company}`,
    title: !seededTitle || seededTitle === `${job.company} proof sprint` ? genericTitle : seededTitle,
    objective: clean(job.sprint?.brief) || `Build one focused, self-initiated concept for ${job.title} at ${job.company}.`,
    thesis: `Show how a ${job.title} could make ${creativeTarget.toLowerCase()} visible inside a clear, repeatable creative system for ${job.company}.`,
    audience: blueprint.audience,
    valueHypothesis: blueprint.valueHypothesis,
    storyboard: blueprint.storyboard,
    successSignals: blueprint.successSignals,
    deliverables,
    proofTargets: buildableTargets,
    nonBuildableGates,
    disclaimer: "Planned self-initiated work. Not client work and not completed evidence."
  };
}

function packetNarrative(job, profile, evidence, experience, project, projectProof = {}) {
  const { title, company } = job;
  const headline = (clean(profile.headline) || title).replace(/[.!?]+$/, "");
  const lead = clean(experience[0]?.achievement).replace(/[.!?]+$/, "");
  const facts = evidence.map(item => clean(item.text).replace(/^I\s+/i, "").replace(/[.!?]+$/, "")).filter(Boolean);
  const proof = [...new Set([lead, ...facts])].filter(Boolean).slice(0, 3);
  const summary = `${headline}. ${lead ? `${lead}. ` : ""}${facts.length ? `Current verified practice: ${facts.slice(0, 2).join("; ")}. ` : ""}Targeting the ${title} role.`;
  const completedProject = projectProof.status === "completed" && projectProof.artifactUrl;
  const coverNote = `I'm applying for the ${title} role at ${company}. Relevant verified evidence: ${proof.length ? proof.join("; ") : "not complete yet"}. ${completedProject ? `I also completed the self-initiated ${project.title} concept; it is linked separately from work history.` : "Planned proof is clearly labeled, and I am ready to build it."}`;
  const signature = clean(profile.name) || "George";
  const proofLine = proof.length ? `Relevant verified evidence: ${proof.slice(0, 2).join("; ")}.` : "I am still completing the evidence for this direction.";
  const projectLine = completedProject
    ? `I completed a self-initiated concept called “${project.title}” to demonstrate ${project.proofTargets[0] || "the role's core outcome"}. It is not client work. Artifact: ${projectProof.artifactUrl}`
    : `I mapped a planned, self-initiated concept called “${project.title}” to show how I would approach ${project.proofTargets[0] || "the role's core outcome"}. It is not client work or a completed claim.`;
  const outreachClose = completedProject ? "The artifact link is included above for direct review." : "Would it be useful if I sent the animated project plan and tailored portfolio page?";
  const outreach = {
    subject: `${company} ${title} — role-specific idea`,
    recruiter: `Hi [Name],\n\nI'm reaching out about the ${title} role at ${company}. ${headline}. ${proofLine} ${projectLine}\n\n${outreachClose}\n\n${signature}`,
    hiringManager: `Hi [Name],\n\nI studied the ${title} brief at ${company} and turned its clearest proof gap into a focused concept: “${project.title}.” ${project.objective} ${proofLine} ${projectLine}\n\nIf the direction is relevant, I would value 15 minutes to learn which outcome matters most to your team.\n\n${signature}`,
    followUp: `Hi [Name],\n\nFollowing up on the ${title} role at ${company}. ${projectLine} No pressure if timing has changed.\n\n${signature}`
  };
  return { summary, coverNote, outreach };
}

export function scoreJob(job, profile = initialProfile) {
  const normalized = normalizeJob(job);
  const evidencePool = profileEvidence(profile);
  const matched = [];
  const missing = [];
  for (const signal of normalized.signals) {
    const evidence = signalEvidence(signal, evidencePool);
    (evidence.length ? matched : missing).push({ ...signal, evidence });
  }
  const coverage = normalized.signals.length ? matched.length / normalized.signals.length : 0;
  const hardGateMatched = matched.filter(signal => isHardGate(normalized, signal));
  const hardGateMissing = missing.filter(signal => isHardGate(normalized, signal));
  const seniorMissing = hardGateMissing.some(signal => /years|leadership/.test(lower(signal.label)));
  const classification = normalized.northStar || seniorMissing || hardGateMissing.length >= 2 || coverage < .25
    ? "stretch"
    : hardGateMissing.length === 1 || coverage < .55 || normalized.signals.length < 4 ? "bridgeable" : "ready";
  return {
    matched,
    missing,
    matchedCount: matched.length,
    totalCount: normalized.signals.length,
    coverage,
    classification,
    hardGateCount: hardGateMatched.length + hardGateMissing.length,
    hardGateMatched: hardGateMatched.length,
    hardGateMissing
  };
}

export function rankJob(job, profile = initialProfile, now = new Date()) {
  const normalized = normalizeJob(job);
  const fit = scoreJob(normalized, profile);
  const missionTokens = new Set(lower(profile.mission).split(/[^a-z0-9]+/).filter(token => token.length >= 4));
  const jobText = lower([normalized.title, normalized.growth, normalized.summary, ...normalized.alignment].join(" "));
  const missionScore = [...missionTokens].filter(token => jobText.includes(token)).length + Number(normalized.northStar);
  const place = `${normalized.arrangement} ${normalized.location}`;
  const locationScore = /remote/i.test(place) ? 2 : /new york|nyc|manhattan|jersey city|new jersey/i.test(place) ? 1 : 0;
  const freshness = ({ closed: 0, unverified: 1, stale: 1, live: 2 })[listingFreshness(normalized, now)];
  return [
    freshness,
    ({ ready: 2, bridgeable: 1, stretch: 0 })[fit.classification],
    fit.hardGateCount ? fit.hardGateMatched / fit.hardGateCount : 1,
    fit.coverage,
    missionScore,
    locationScore,
    Date.parse(normalized.publishedAt || 0) || 0
  ];
}

export function topActionableRoles(jobs = [], profile = initialProfile, now = new Date(), limit = 3) {
  return jobs.map(normalizeJob)
    .filter(job => listingFreshness(job, now) === "live" && scoreJob(job, profile).classification !== "stretch")
    .sort((left, right) => {
      const a = rankJob(left, profile, now);
      const b = rankJob(right, profile, now);
      for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return b[index] - a[index];
      return left.id.localeCompare(right.id);
    }).slice(0, limit);
}

export function buildPacket(job, profile = initialProfile, project = {}) {
  const normalized = normalizeJob(job);
  const fit = scoreJob(normalized, profile);
  const verifiedFacts = new Map(profileEvidence(profile).map(fact => [fact.id, fact]));
  const evidence = [...new Map(fit.matched.flatMap(signal => signal.evidence)
    .filter(item => verifiedFacts.has(item.id)).map(fact => [fact.id, fact])).values()];
  const roleKeywords = normalized.signals.flatMap(signal => signal.keywords);
  const relevance = value => roleKeywords.reduce((score, keyword) => score + Number(lower(value).includes(keyword)), 0);
  const experience = (profile.experience ?? []).filter(confirmed).map(item => ({
    sourceId: clean(item.id),
    role: clean(item.role),
    company: clean(item.company),
    dates: clean(item.dates),
    achievement: clean(item.achievement)
  })).filter(item => item.sourceId && item.role && item.company && item.dates && item.achievement)
    .sort((a, b) => relevance(b.achievement) - relevance(a.achievement));
  const skills = confirmedProfileSkills(profile)
    .sort((a, b) => relevance(b) - relevance(a));
  const projectBrief = buildProjectBrief(normalized, fit.missing);
  const projectStatus = ["planned", "in-progress", "completed"].includes(project.status) ? project.status : "planned";
  const projectProof = {
    status: projectStatus,
    artifactUrl: projectStatus === "completed" ? validateArtifactUrl(project.artifactUrl) : "",
    completedDeliverables: [...new Set(project.completedDeliverables ?? [])].filter(item => projectBrief.deliverables.includes(item)),
    sourceFingerprint: clean(project.sourceFingerprint) || normalized.sourceFingerprint
  };
  const { summary, coverNote, outreach } = packetNarrative(normalized, profile, evidence, experience, projectBrief, projectProof);
  return {
    jobId: normalized.id,
    custom: normalized.custom,
    sourceUrl: normalized.url,
    sourceFingerprint: normalized.sourceFingerprint,
    company: normalized.company,
    title: normalized.title,
    summary,
    resume: {
      name: clean(profile.name),
      email: clean(profile.email),
      phone: clean(profile.phone),
      location: clean(profile.location),
      headline: clean(profile.headline) || normalized.title,
      summary,
      skills,
      experience,
      education: (profile.education ?? []).filter(confirmed).map(item => ({ sourceId: clean(item.id), credential: clean(item.credential), school: clean(item.school), year: clean(item.year) }))
        .filter(item => item.sourceId && item.credential && item.school)
    },
    evidenceNotes: evidence.map(fact => ({
      text: clean(fact.text),
      sourceId: fact.id
    })),
    missingProof: fit.missing.map(signal => signal.label),
    projectBrief,
    projectProof,
    portfolioSprint: projectBrief,
    coverNote,
    outreach,
    truthNotice: "Resume achievements and evidence notes are copied from confirmed profile sources. Planned work is not experience until completed."
  };
}

export function validateArtifactUrl(value) {
  try {
    const url = new URL(clean(value));
    if (url.protocol !== "https:") throw new Error();
    return url.toString();
  } catch { throw new Error("Use an HTTPS artifact link."); }
}

export function encodePortfolioBrief(packet, project = {}) {
  const brief = {
    ...packet.projectBrief,
    status: project.status || packet.projectBrief.status,
    artifactUrl: project.artifactUrl ? validateArtifactUrl(project.artifactUrl) : ""
  };
  const payload = JSON.stringify({ version: 1, company: packet.company, title: packet.title, brief });
  const bytes = new TextEncoder().encode(payload);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodePortfolioBrief(value) {
  if (!value || value.length > 6000) return null;
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
    const bytes = Uint8Array.from(atob(padded), character => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    const brief = payload?.brief;
    if (payload?.version !== 1 || !clean(payload.company) || !clean(payload.title) || !brief || !clean(brief.title) || !clean(brief.objective)) return null;
    if (!["planned", "in-progress", "completed"].includes(brief.status) || !Array.isArray(brief.deliverables) || brief.deliverables.length > 8 || brief.deliverables.some(item => typeof item !== "string" || item.length > 240)) return null;
    if (brief.storyboard && (!Array.isArray(brief.storyboard) || brief.storyboard.length > 4 || brief.storyboard.some(item => !clean(item?.beat) || !clean(item?.direction) || clean(item.beat).length > 80 || clean(item.direction).length > 280))) return null;
    if (brief.successSignals && (!Array.isArray(brief.successSignals) || brief.successSignals.length > 4 || brief.successSignals.some(item => typeof item !== "string" || item.length > 240))) return null;
    if (brief.artifactUrl) brief.artifactUrl = validateArtifactUrl(brief.artifactUrl);
    if (brief.status === "completed" && !brief.artifactUrl) return null;
    return payload;
  } catch { return null; }
}

export function proofTheme(value) {
  const subject = String(value ?? "").toLowerCase();
  if (/creative director|art director|brand|campaign|graphic design|web design|product design/.test(subject)) return "brand";
  if (/music|audio|sound|motion|video|film|editor/.test(subject)) return "motion";
  return "production";
}

function hashString(value) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function canonicalJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `[${Array.from(value, item => item === undefined ? "null" : canonicalJson(item)).join(",")}]`;
  if (value && Object.getPrototypeOf(value) === Object.prototype) return `{${Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(",")}}`;
  throw new TypeError("Approval payload must contain only JSON values.");
}

// ponytail: this binds an approval to exact local JSON; replace with a server-signed SHA-256 digest before automated external sending.
export function approvalPayloadHash(payload) {
  return `approval-v1-${hashString(canonicalJson(payload))}`;
}

export function jobSourceFingerprint(job) {
  return hashString(JSON.stringify([
    clean(job.title),
    clean(job.company),
    clean(job.location),
    clean(job.salary),
    clean(job.url),
    job.publishedAt ?? null,
    (job.signals ?? []).map(signal => clean(signal.label))
  ]));
}

// ponytail: local fingerprint detects edits; move signing server-side when external submission is automated.
export function packetFingerprint(packet) {
  return hashString(JSON.stringify(packet));
}

const transitions = {
  discovered: ["shortlisted"],
  shortlisted: ["discovered", "drafted"],
  drafted: ["shortlisted", "approved"],
  approved: ["drafted", "submitted"],
  submitted: []
};

export function validatePacket(packet, profile) {
  if (!packet || !Array.isArray(packet.evidenceNotes) || !packet.resume) throw new Error("Generate a packet before approval.");
  canonicalizeUrl(packet.sourceUrl);
  if (!clean(packet.sourceFingerprint)) throw new Error("Refresh the listing before approval.");
  const facts = new Map(profileEvidence(profile).map(fact => [fact.id, fact]));
  for (const note of packet.evidenceNotes) {
    const fact = facts.get(note.sourceId);
    if (!fact || note.text !== clean(fact.text)) throw new Error("An evidence note is no longer supported by its source fact.");
  }
  if (!packet.evidenceNotes.length) throw new Error("Add verified profile evidence before approval.");
  if (!clean(packet.resume.name) || (!clean(packet.resume.email) && !clean(packet.resume.phone))) throw new Error("Add your name and at least one contact method before approval.");
  const experience = new Map((profile?.experience ?? []).filter(confirmed).map(item => [item.id, item]));
  if (!packet.resume.experience?.length) throw new Error("Add at least one verified work-history achievement before approval.");
  for (const item of packet.resume.experience) {
    const source = experience.get(item.sourceId);
    if (!source || ["role", "company", "dates", "achievement"].some(key => clean(source[key]) !== item[key])) throw new Error("A resume achievement no longer matches its work-history source.");
  }
  if (packet.resume.name !== clean(profile?.name) || packet.resume.email !== clean(profile?.email) || packet.resume.phone !== clean(profile?.phone) || packet.resume.location !== clean(profile?.location) || packet.resume.headline !== (clean(profile?.headline) || packet.title)) throw new Error("Resume contact details changed. Rebuild the packet.");
  const savedSkills = new Set(confirmedProfileSkills(profile));
  if (packet.resume.skills.some(skill => !savedSkills.has(skill))) throw new Error("A resume skill is not in the saved profile.");
  const education = new Map((profile?.education ?? []).filter(confirmed).map(item => [item.id, item]));
  for (const item of packet.resume.education ?? []) {
    const source = education.get(item.sourceId);
    if (!source || ["credential", "school", "year"].some(key => clean(source[key]) !== item[key])) throw new Error("A resume education item no longer matches its confirmed source.");
  }
  if (!packet.projectBrief || packet.projectBrief.status !== "planned" || packet.projectBrief.target !== `${packet.title} / ${packet.company}` || packet.projectBrief.disclaimer !== "Planned self-initiated work. Not client work and not completed evidence.") throw new Error("Project brief changed. Rebuild the packet.");
  if (!packet.projectProof || !["planned", "in-progress", "completed"].includes(packet.projectProof.status) || packet.projectProof.sourceFingerprint !== packet.sourceFingerprint) throw new Error("Project proof changed. Rebuild the packet.");
  const completedDeliverables = new Set(packet.projectProof.completedDeliverables ?? []);
  if ([...completedDeliverables].some(item => !packet.projectBrief.deliverables.includes(item))) throw new Error("Project proof contains an unknown deliverable.");
  if (packet.projectProof.status === "completed") {
    validateArtifactUrl(packet.projectProof.artifactUrl);
    if (packet.projectBrief.deliverables.some(item => !completedDeliverables.has(item))) throw new Error("Complete every proof deliverable before approval.");
  } else if (packet.projectProof.artifactUrl) throw new Error("Only completed proof can carry an artifact link.");
  const narrative = packetNarrative(packet, profile, packet.evidenceNotes, packet.resume.experience, packet.projectBrief, packet.projectProof);
  if (packet.summary !== narrative.summary || packet.resume.summary !== narrative.summary || packet.coverNote !== narrative.coverNote) throw new Error("Packet narrative changed. Rebuild it from saved evidence.");
  if (JSON.stringify(packet.outreach) !== JSON.stringify(narrative.outreach)) throw new Error("Outreach narrative changed. Rebuild it from saved evidence.");
  return true;
}

function unsupportedPacketEvidence(packet, profile) {
  if (!packet?.resume || !Array.isArray(packet.evidenceNotes)) return null;
  const evidence = new Map(profileEvidence(profile).map(item => [item.id, item]));
  for (const note of packet.evidenceNotes) {
    const source = evidence.get(note.sourceId);
    if (!source || clean(source.text) !== clean(note.text)) return "Saved evidence is no longer backed by an explicit confirmation.";
  }
  const experience = new Map((profile?.experience ?? []).filter(confirmed).map(item => [item.id, item]));
  for (const item of packet.resume.experience ?? []) {
    const source = experience.get(item.sourceId);
    if (!source || ["role", "company", "dates", "achievement"].some(key => clean(source[key]) !== clean(item[key]))) return "Saved work history is no longer backed by an explicit confirmation.";
  }
  const skills = new Set(confirmedProfileSkills(profile));
  if ((packet.resume.skills ?? []).some(skill => !skills.has(clean(skill)))) return "Saved skills are no longer backed by explicit confirmations.";
  const education = new Map((profile?.education ?? []).filter(confirmed).map(item => [item.id, item]));
  for (const item of packet.resume.education ?? []) {
    const source = education.get(item.sourceId);
    if (!source || ["credential", "school", "year"].some(key => clean(source[key]) !== clean(item[key]))) return "Saved education is no longer backed by an explicit confirmation.";
  }
  return null;
}

export function quarantineUnsafePackets(applications = {}, profile = initialProfile) {
  return Object.fromEntries(Object.entries(applications).map(([jobId, application]) => {
    const problem = unsupportedPacketEvidence(application?.packet, profile);
    if (!problem) return [jobId, application];
    const fingerprint = packetFingerprint(application.packet);
    const archives = Array.isArray(application.quarantinedPackets) ? [...application.quarantinedPackets] : [];
    if (!archives.some(entry => entry?.fingerprint === fingerprint)) archives.push({ fingerprint, reason: problem, packet: application.packet });
    return [jobId, {
      ...application,
      packet: null,
      packetQuarantine: { reason: problem, fingerprint, profileVersion: PROFILE_VERSION },
      quarantinedPackets: archives
    }];
  }));
}

export function nextProofDeliverable(application = {}) {
  const deliverables = application.packet?.projectBrief?.deliverables ?? [];
  const completed = new Set(application.project?.completedDeliverables ?? []);
  const index = deliverables.findIndex(item => !completed.has(item));
  if (index < 0) return null;
  return {
    title: deliverables[index],
    index,
    position: index + 1,
    total: deliverables.length,
    remaining: deliverables.filter(item => !completed.has(item)).length
  };
}

export function applicationMomentum(job, application = {}, profile = initialProfile, now = new Date()) {
  const status = application.status ?? "discovered";
  const project = application.project ?? {};
  const nextDeliverable = nextProofDeliverable(application);
  const attention = applicationAttention(job, application, profile, now);
  const priority = attention.reasons.find(reason => ["reply", "interview", "follow-up"].includes(reason.code));
  const sourceNeedsReview = attention.reasons.some(reason => ["source-unverified", "source-stale"].includes(reason.code));
  const outreachNeedsRefresh = attention.reasons.some(reason => reason.code === "outreach-stale");
  let next;
  if (priority?.code === "reply") next = { code: "reply", step: "outreach", title: "Handle the reply", detail: "Capture the response and decide the next human action." };
  else if (priority?.code === "interview") next = { code: "interview", step: "interview", title: "Prepare five evidence-backed answers", detail: "An interview is scheduled and the preparation receipt is still missing." };
  else if (priority?.code === "follow-up") next = { code: "follow-up", step: "outreach", title: "Send the follow-up", detail: "The planned follow-up date has arrived." };
  else if (status === "submitted") next = { code: "monitor", step: "submitted", title: "Monitor the conversation", detail: "Keep replies and next steps attached to this role." };
  else if (job.listed === false) next = { code: "verify-source", step: "role", title: "Verify the source", detail: "The official listing is closed; do not invest more work until it reopens." };
  else if (sourceNeedsReview) next = { code: "verify-source", step: "role", title: "Confirm the imported source", detail: "Open the official listing, then confirm that it is still live." };
  else if (status === "discovered") next = { code: "shortlist", step: "role", title: "Save this target", detail: "Shortlist it to unlock a source-bound packet and proof plan." };
  else if (!application.packet) next = { code: "draft", step: "packet", title: "Build the application packet", detail: "Generate the truthful resume, cover note, project brief, and outreach sequence." };
  else {
    try { validatePacket(application.packet, profile); }
    catch (problem) { next = { code: "profile", step: "packet", title: "Complete the truth source", detail: problem.message }; }
    if (!next && (!project.status || project.status === "planned")) next = { code: "start-project", step: "proof", title: "Start the proof sprint", detail: "Turn the biggest evidence gap into a role-specific artifact." };
    if (!next && project.status === "in-progress" && nextDeliverable) next = {
      code: "build-project",
      step: "proof",
      title: `Build: ${nextDeliverable.title}`,
      detail: `Next proof task · Step ${nextDeliverable.position} of ${nextDeliverable.total} · ${nextDeliverable.remaining} remaining.`
    };
    if (!next && project.status === "in-progress") next = { code: "finish-project", step: "proof", title: "Publish the artifact", detail: "The checklist is complete. Attach the real HTTPS artifact." };
    if (!next && project.status === "completed" && (!(application.outreach?.draftedAt || application.outreach?.sentAt) || outreachNeedsRefresh)) next = {
      code: "record-outreach",
      step: "outreach",
      title: outreachNeedsRefresh ? "Refresh the conversation" : "Start the conversation",
      detail: outreachNeedsRefresh ? "The proof changed after outreach was saved. Review the new proof-first message." : "Use the tailored note and portable portfolio, then record the follow-up date."
    };
    if (!next && status === "drafted") next = { code: "approve", step: "packet", title: "Approve the exact packet", detail: "Freeze the source-backed version you intend to use." };
    if (!next && status === "approved" && application.applicationOpenedAt) next = { code: "record-receipt", step: "submitted", title: "Record the submission receipt", detail: "The official form was opened, but the application is not submitted until confirmation is recorded." };
    if (!next && status === "approved") next = { code: "open-application", step: "submitted", title: "Apply on the official source", detail: "The packet is approved; external submission remains yours." };
  }
  next ??= { code: "review", step: "role", title: "Review this target", detail: "Confirm the source and choose the next move." };
  const complete = {
    role: status !== "discovered",
    packet: Boolean(application.packet),
    proof: project.status === "completed" && Boolean(project.artifactUrl),
    outreach: Boolean(application.outreach?.draftedAt || application.outreach?.sentAt),
    submitted: status === "submitted"
  };
  return {
    next,
    steps: [
      ["role", "Target saved"],
      ["packet", "Packet built"],
      ["proof", "Proof shipped"],
      ["outreach", "Outreach prepared"],
      ["submitted", "Application recorded"]
    ].map(([id, label]) => ({ id, label, state: complete[id] ? "complete" : id === next.step ? "current" : "upcoming" }))
  };
}

const escapeCalendarText = value => clean(value).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

export function buildFollowUpCalendar(job, outreach, createdAt = new Date()) {
  const date = clean(outreach?.followUpAt);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Add a valid follow-up date first.");
  const day = date.replace(/-/g, "");
  const stamp = createdAt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const title = `Follow up with ${job.company} about ${job.title}`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Build Value//Career Agent//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${escapeCalendarText(job.id || jobSourceFingerprint(job))}-${day}@build-value.local`, `DTSTAMP:${stamp}`, `DTSTART:${day}T090000`, `DTEND:${day}T093000`,
    `SUMMARY:${escapeCalendarText(title)}`, `DESCRIPTION:${escapeCalendarText(`Review the conversation and send the saved follow-up for ${job.company}.`)}`, `URL:${canonicalizeUrl(job.url)}`,
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${escapeCalendarText(title)}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""
  ].join("\r\n");
}

export function applicationAttention(job, application, profile, now = new Date()) {
  const reasons = [];
  const add = (code, message) => reasons.push({ code, message });
  if (job.listed === false && application.status !== "submitted") add("listing-closed", "Official listing closed.");
  if (job.listed === null && application.status !== "discovered" && application.status !== "submitted") add("source-unverified", "Confirm this imported listing.");
  if (listingFreshness(job, now) === "stale" && application.status !== "submitted") add("source-stale", "Official source check is more than seven days old.");
  if (application.packet && application.packet.sourceFingerprint !== job.sourceFingerprint) add("source-changed", "Official listing changed; rebuild the packet.");
  if (application.project?.sourceFingerprint && application.project.sourceFingerprint !== job.sourceFingerprint) add("project-stale", "The project plan predates a listing change.");
  if (application.packet && application.outreach?.packetFingerprint && application.outreach.packetFingerprint !== packetFingerprint(application.packet)) add("outreach-stale", "Outreach predates the current packet.");
  if (["drafted", "approved"].includes(application.status)) {
    try { validatePacket(application.packet, profile); }
    catch (problem) { add("packet-blocked", problem.message); }
  }
  if (application.project?.status === "in-progress" && !application.project.artifactUrl) {
    const deliverables = application.packet?.projectBrief?.deliverables ?? [];
    const completed = new Set(application.project.completedDeliverables ?? []);
    const remaining = deliverables.filter(item => !completed.has(item)).length;
    add("project-active", remaining ? `${remaining} proof deliverable${remaining === 1 ? "" : "s"} remain.` : "Attach the completed artifact.");
  }
  if (application.outreach?.replyReceivedAt && !application.outreach.replyHandledAt) add("reply", "A reply needs your response.");
  else if (application.interview?.scheduledAt && !application.interview?.preparedAt) add("interview", "A scheduled interview needs evidence-backed preparation.");
  else if (application.outreach?.sentAt && (application.outreach.gmailMessageId || application.outreach.manualReceipt) && application.outreach.followUpAt && !application.outreach.replyReceivedAt && new Date(`${application.outreach.followUpAt}T23:59:59`) <= now) add("follow-up", "Outreach follow-up is due.");
  return { needed: reasons.length > 0, reasons };
}

export const commandRegistry = Object.freeze([
  { id: "reply", aliases: ["handle reply", "reply to recruiter"] },
  { id: "interview", aliases: ["prepare interview", "interview prep"] },
  { id: "follow-up", aliases: ["show follow ups", "send follow up", "follow up"] },
  { id: "monitor", aliases: ["monitor application", "track application", "update conversation"] },
  { id: "profile", aliases: ["fix approval", "resolve approval", "complete truth source"] },
  { id: "verify-source", aliases: ["verify source", "check listing", "review listing"] },
  { id: "start-project", aliases: ["start proof", "start project"] },
  { id: "build-project", aliases: ["continue proof", "continue project", "build proof"] },
  { id: "finish-project", aliases: ["finish proof", "publish proof", "publish artifact"] },
  { id: "record-outreach", aliases: ["prepare outreach", "start conversation", "draft outreach"] },
  { id: "approve", aliases: ["approve packet", "review packet"] },
  { id: "open-application", aliases: ["open application", "apply now"] },
  { id: "record-receipt", aliases: ["record submission", "record receipt", "application receipt"] },
  { id: "draft", aliases: ["build packet", "create packet", "prepare application"] },
  { id: "shortlist", aliases: ["save target", "shortlist role", "prepare best role", "prepare the best remote role"] },
  { id: "refresh-feeds", aliases: ["refresh jobs", "refresh feeds", "find jobs"] },
  { id: "show-search", aliases: ["show search", "search mode", "show opportunities"] },
  { id: "show-proof", aliases: ["show proof", "proof mode", "show projects"] },
  { id: "show-outreach", aliases: ["show outreach", "outreach mode", "show conversations"] },
  { id: "show-interview", aliases: ["show interviews", "show replies", "replies", "interview mode", "show pipeline"] },
  { id: "import-role", aliases: ["import role", "add job", "add opportunity"] },
  { id: "edit-profile", aliases: ["edit profile", "profile facts", "update experience"] },
  { id: "enable-alerts", aliases: ["enable alerts", "turn on notifications", "notify me"] },
  { id: "export-backup", aliases: ["export backup", "download state", "back up my data"] }
].map(command => Object.freeze({ ...command, aliases: Object.freeze(command.aliases) })));

const normalizeCommandText = value => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function parseCommand(value) {
  const text = normalizeCommandText(value);
  if (!text) return null;
  for (const command of commandRegistry) {
    if (command.id === text || command.aliases.some(alias => normalizeCommandText(alias) === text)) return { commandId: command.id, jobQuery: "" };
  }
  const proof = text.match(/^continue (.+) proof$/);
  if (proof) return { commandId: "build-project", jobQuery: proof[1] };
  return null;
}

export function resolveCommand(value, jobs = []) {
  const parsed = parseCommand(value);
  if (!parsed) return { status: "unknown" };
  const definition = commandRegistry.find(command => command.id === parsed.commandId);
  if (!parsed.jobQuery) return { status: "matched", command: definition };
  const matches = jobs.map(normalizeJob).filter(job => normalizeCommandText(`${job.company} ${job.title}`).includes(parsed.jobQuery));
  if (matches.length === 1) return { status: "matched", command: { ...definition, jobId: matches[0].id } };
  if (matches.length > 1) return {
    status: "ambiguous",
    choices: matches.map(job => ({ jobId: job.id, label: `${job.title} at ${job.company}` }))
  };
  return { status: "unknown" };
}

export function deriveSystemBrief(state = {}, jobs = [], profile, now = new Date()) {
  const currentProfile = profile ?? state.profile ?? initialProfile;
  const current = now instanceof Date ? now : new Date(now);
  const normalizedJobs = jobs.map(normalizeJob);
  const applications = state.applications ?? {};
  const records = normalizedJobs.map(job => {
    const application = applications[job.id] ?? { status: "discovered", approvedFingerprint: null };
    return {
      job,
      application,
      attention: applicationAttention(job, application, currentProfile, current),
      momentum: applicationMomentum(job, application, currentProfile, current)
    };
  });
  const ranked = [...records].sort((left, right) => {
    const a = rankJob(left.job, currentProfile, current);
    const b = rankJob(right.job, currentProfile, current);
    for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) return b[index] - a[index];
    return left.job.id.localeCompare(right.job.id);
  });
  const openEvents = (state.events ?? []).filter(event => event?.status === "open").sort((left, right) => {
    const severity = { urgent: 3, warning: 2, info: 1 };
    return (severity[right.severity] ?? 0) - (severity[left.severity] ?? 0) || String(right.createdAt).localeCompare(String(left.createdAt));
  });
  const systemEvent = openEvents[0];
  const eventRecord = systemEvent?.jobId ? ranked.find(record => record.job.id === systemEvent.jobId) : null;
  const eventNext = systemEvent ? systemEvent.type === "gmail.reply"
    ? { code: "reply", step: "outreach", title: "Handle the recruiter reply", detail: "Gmail detected a new response on the approved outreach thread." }
    : systemEvent.type?.includes("approval")
      ? { code: "approve", step: "packet", title: "Review the blocked approval", detail: "The connected agent needs your exact approval before it can continue." }
      : systemEvent.type?.includes("source")
        ? { code: "verify-source", step: "role", title: "Review the changed source", detail: "The official role source changed and needs a human check." }
        : systemEvent.type?.includes("failed")
          ? { code: "refresh-feeds", step: "role", title: "Repair connected monitoring", detail: "A background action failed. Review the connection before relying on it." }
          : null : null;
  const hasReason = (record, ...codes) => record.attention.reasons.some(reason => codes.includes(reason.code));
  const first = predicate => ranked.find(predicate);
  const urgentRecord = first(record => hasReason(record, "reply")) ?? first(record => hasReason(record, "interview")) ?? first(record => hasReason(record, "follow-up"));
  const readiness = profileReadiness(currentProfile);
  const selected = eventRecord ??
    urgentRecord ??
    first(record => record.application.status === "drafted" && hasReason(record, "packet-blocked")) ??
    first(record => record.application.packet && ["planned", "in-progress"].includes(record.application.project?.status ?? "planned")) ??
    first(record => record.application.project?.status === "completed" && (!(record.application.outreach?.draftedAt || record.application.outreach?.sentAt) || hasReason(record, "outreach-stale"))) ??
    first(record => record.application.status === "drafted") ??
    first(record => record.application.status === "approved") ??
    first(record => record.application.status === "shortlisted" && !record.application.packet) ??
    first(record => record.application.status === "submitted") ??
    first(record => hasReason(record, "listing-closed", "source-changed", "project-stale", "source-unverified", "source-stale")) ??
    first(record => record.application.status === "discovered");
  const profileNext = !readiness.workHistory
    ? { code: "profile", step: "profile", title: "Add one real work-history achievement", detail: "A source-backed achievement is required before any packet can be approved." }
    : !readiness.contact
      ? { code: "profile", step: "profile", title: "Add a real contact method", detail: "Add an email or phone number that can appear on the first application." }
      : { code: "profile", step: "profile", title: "Confirm one evidence fact", detail: "Review a saved or résumé-extracted claim before the agent uses it." };
  const next = eventNext ?? urgentRecord?.momentum.next ?? (!readiness.ready ? profileNext : selected?.momentum.next) ?? {
    code: "refresh-feeds",
    step: "role",
    title: "Refresh opportunities",
    detail: "Check the connected feeds for a stronger current target."
  };
  const risk = next.code === "approve" ? "approval" : ["follow-up", "open-application"].includes(next.code) ? "external" : "internal";
  const mode = ["reply", "interview"].includes(next.code) ? "interview" : ["follow-up", "monitor", "record-outreach", "approve", "open-application", "record-receipt"].includes(next.code) ? "outreach" : ["start-project", "build-project", "finish-project"].includes(next.code) ? "proof" : "search";
  return {
    generatedAt: current.toISOString(),
    mode,
    vitals: {
      qualifiedTargets: records.filter(record => listingFreshness(record.job, current) === "live" && scoreJob(record.job, currentProfile).classification !== "stretch").length,
      activeProofCampaigns: records.filter(record => record.application.project?.status === "in-progress").length,
      replies: records.filter(record => hasReason(record, "reply")).length,
      actionsDue: records.filter(record => record.attention.needed).length + openEvents.filter(event => !event.jobId || !records.some(record => record.job.id === event.jobId && record.attention.needed)).length
    },
    priority: {
      id: next.code,
      jobId: next.code === "profile" ? null : selected?.job.id ?? null,
      title: next.title,
      reason: next.detail,
      risk,
      steps: selected?.momentum.steps ?? [],
      requiresApproval: risk !== "internal"
    }
  };
}

function proofTool(deliverable = "") {
  const text = lower(deliverable);
  if (/sound|audio|score|music/.test(text)) return { name: "FL Studio", url: "https://www.image-line.com/fl-studio/" };
  if (/shot|video|motion|film|cut|storyboard/.test(text)) return { name: "Higgsfield", url: "https://higgsfield.ai/" };
  if (/figma|interface|web|landing|brand|type|design/.test(text)) return { name: "Figma", url: "https://www.figma.com/" };
  return { name: "Build Value proof room", url: "" };
}

export function buildExecutionRun(state = {}, jobs = [], profile, now = new Date()) {
  const currentProfile = profile ?? state.profile ?? initialProfile;
  const brief = deriveSystemBrief(state, jobs, currentProfile, now);
  const job = jobs.map(normalizeJob).find(item => item.id === brief.priority.jobId) ?? null;
  const application = job ? state.applications?.[job.id] ?? { status: "discovered" } : {};
  const nextDeliverable = nextProofDeliverable(application)?.title || application.packet?.projectBrief?.deliverables?.[0] || "the first proof deliverable";
  const tool = proofTool(nextDeliverable);
  const role = job ? `${job.title} at ${job.company}` : "current opportunity search";
  const common = {
    id: `${brief.priority.id}:${job?.id ?? "global"}`,
    command: brief.priority,
    code: brief.priority.id,
    role: job?.title ?? "No role selected",
    company: job?.company ?? "Build Value",
    why: `${brief.priority.reason}${job ? ` This outranks lower-fit work because it is the next verified blocker for ${role}.` : ""}`,
    timeboxMinutes: 20,
    sourceMaterial: job ? ["Official job listing", "Confirmed profile evidence", "Current application record"] : ["Current profile", "Official employer feeds"],
    workspace: { kind: "internal", target: job ? `#${job.id}` : "profileDialog", url: "" }
  };
  const runs = {
    profile: {
      outcome: "Create the minimum truthful profile required to approve one application packet.",
      firstStep: "Paste résumé text for review or enter one real work-history achievement manually.",
      tool: { name: "Build Value profile", url: "" },
      timeboxMinutes: 12,
      sourceMaterial: ["Your résumé text or real work history", "A current email or phone number", "Claims you can personally defend"],
      definitionOfDone: "At least one contact method and one confirmed work-history achievement are saved with provenance.",
      workingPrompt: "Review each extracted item. Correct it to match the source exactly, confirm only what you can defend, and reject everything uncertain.",
      receipt: { type: "confirmed-profile-evidence", label: "Confirmed profile evidence", required: true },
      workspace: { kind: "dialog", target: "profileDialog", url: "" }
    },
    "verify-source": {
      outcome: `Verify that ${role} is still live and eligible before investing more work.`,
      firstStep: "Open the official listing and check title, location, work authorization, seniority, and application availability.",
      tool: { name: "Official job listing", url: job?.url ?? "" },
      timeboxMinutes: 5,
      definitionOfDone: "The official source is recorded as live or closed with a fresh timestamp; opening the page alone does not count.",
      workingPrompt: "Confirm: live/closed, location, work authorization, required years, required credentials, portfolio requirements, and any non-buildable gate.",
      receipt: { type: "source-verification", label: "Fresh official-source check", required: true },
      workspace: { kind: "external", target: "official-source", url: job?.url ?? "" }
    },
    shortlist: {
      outcome: `Move ${role} into the active pipeline with its current source attached.`,
      firstStep: "Review the hard gates and save the role only if none makes the application dishonest or ineligible.",
      tool: { name: "Build Value opportunity workspace", url: "" },
      timeboxMinutes: 5,
      definitionOfDone: "The role is shortlisted against a live source and the next action is recomputed.",
      workingPrompt: "Before shortlisting, name every missing hard gate and label it buildable or non-buildable.",
      receipt: { type: "shortlist-state", label: "Source-bound shortlist record", required: true }
    },
    draft: {
      outcome: `Build a truthful, source-backed packet for ${role}.`,
      firstStep: "Generate the packet, then compare every résumé line with its confirmed profile source.",
      tool: { name: "Build Value packet workspace", url: "" },
      timeboxMinutes: 20,
      definitionOfDone: "The packet contains contact details, confirmed work history, evidence notes, proof plan, and no unsupported narrative.",
      workingPrompt: "Remove any employer, title, date, metric, client, degree, tool, or result that is not present in confirmed profile evidence.",
      receipt: { type: "packet-fingerprint", label: "Current packet fingerprint", required: true }
    },
    "start-project": {
      outcome: `Begin the role-specific proof campaign for ${role}.`,
      firstStep: `Open ${tool.name} and create the working file for “${nextDeliverable}”.`,
      tool,
      timeboxMinutes: 25,
      definitionOfDone: "A real working file exists and the first proof deliverable is in progress; a generated prompt or elapsed timer is not completion.",
      workingPrompt: application.packet?.projectBrief?.thesis || `Create ${nextDeliverable} specifically for ${role}, clearly labeled self-initiated work.`,
      receipt: { type: "proof-progress", label: "Saved proof working file", required: true }
    },
    "build-project": {
      outcome: `Complete “${nextDeliverable}” for ${role}.`,
      firstStep: `Open ${tool.name} and make the first visible or audible 15-second section.`,
      tool,
      timeboxMinutes: 35,
      definitionOfDone: `“${nextDeliverable}” exists as a reviewable deliverable and is checked off by George.`,
      workingPrompt: `${application.packet?.projectBrief?.valueHypothesis || "Make the role requirement visible through one focused creative decision."}\n\nDeliverable: ${nextDeliverable}\nLabel: Self-initiated proof, not client work.`,
      receipt: { type: "proof-deliverable", label: "Completed proof deliverable", required: true }
    },
    "finish-project": {
      outcome: `Publish the completed self-initiated proof for ${role}.`,
      firstStep: "Publish the real artifact to an HTTPS URL and verify it in a private browser window.",
      tool: { name: "Your portfolio host", url: "" },
      timeboxMinutes: 15,
      definitionOfDone: "Every deliverable is complete and a valid, publicly reachable HTTPS artifact is recorded.",
      workingPrompt: "Verify the artifact title, role relevance, self-initiated disclaimer, mobile layout, and public HTTPS access.",
      receipt: { type: "https-artifact", label: "Verified HTTPS artifact", required: true }
    },
    "record-outreach": {
      outcome: `Prepare one exact, proof-linked outreach payload for ${role}.`,
      firstStep: "Review the exact recipient, subject, body, included link, and follow-up date.",
      tool: { name: "Build Value outreach review", url: "" },
      timeboxMinutes: 12,
      definitionOfDone: "The exact payload is saved; sending requires separate approval and a provider receipt.",
      workingPrompt: application.packet?.outreach?.recruiter || "Use only confirmed evidence and the verified proof link.",
      receipt: { type: "outreach-payload-hash", label: "Prepared outreach payload fingerprint", required: true }
    },
    approve: {
      outcome: `Approve the exact packet intended for ${role}.`,
      firstStep: "Read the résumé, cover note, proof link, and outreach copy against their sources.",
      tool: { name: "Build Value packet review", url: "" },
      timeboxMinutes: 15,
      definitionOfDone: "The unchanged packet fingerprint is explicitly approved by George.",
      workingPrompt: "Reject approval if any sentence cannot be traced to confirmed profile evidence or clearly labeled self-initiated proof.",
      receipt: { type: "packet-approval", label: "Exact packet approval fingerprint", required: true }
    },
    "open-application": {
      outcome: `Complete the official application handoff for ${role}.`,
      firstStep: "Open the official application with the approved packet and truthful field answers ready.",
      tool: { name: "Official application", url: job?.url ?? "" },
      timeboxMinutes: 30,
      definitionOfDone: "George submits manually and records an application confirmation; opening the form alone does not count.",
      workingPrompt: "Do not automate CAPTCHAs, attestations, legal declarations, signatures, or final submission. Record the confirmation only after the site accepts it.",
      receipt: { type: "application-confirmation", label: "Official submission confirmation", required: true },
      workspace: { kind: "external", target: "official-application", url: job?.url ?? "" }
    },
    "record-receipt": {
      outcome: `Attach the official submission confirmation for ${role}.`,
      firstStep: "Copy the application ID or confirmation-email detail from the completed official submission.",
      tool: { name: "Build Value receipt record", url: "" },
      timeboxMinutes: 4,
      definitionOfDone: "A submission date and specific application confirmation are saved; opening the form alone never counts.",
      workingPrompt: "Record only evidence produced after the official application was accepted: application ID, confirmation-email detail, or an exact confirmation note.",
      receipt: { type: "application-confirmation", label: "Official submission confirmation", required: true }
    },
    "follow-up": {
      outcome: `Review and send the due follow-up for ${role}.`,
      firstStep: "Re-read the exact thread and confirm that no reply has already arrived.",
      tool: { name: "Build Value conversation record", url: "" },
      timeboxMinutes: 10,
      definitionOfDone: "A provider message ID or a truthful manual sent record is attached with the next follow-up state.",
      workingPrompt: application.packet?.outreach?.followUp || "Follow up briefly using the saved proof and no new unsupported claims.",
      receipt: { type: "follow-up-receipt", label: "Follow-up sent receipt", required: true }
    },
    monitor: {
      outcome: `Keep the submitted application for ${role} attached to its next real event.`,
      firstStep: "Confirm the follow-up date, then record only a real reply, interview, rejection, offer, or listing closure.",
      tool: { name: "Build Value conversation record", url: "" },
      timeboxMinutes: 5,
      definitionOfDone: "The follow-up date is current and any new event has evidence; no reply or outcome is inferred from silence.",
      workingPrompt: "Check the saved thread and official application status. Record only what is visible, keep silence as pending, and choose one next human action.",
      receipt: { type: "monitoring-record", label: "Current follow-up or outcome record", required: true }
    },
    reply: {
      outcome: `Handle the recruiter reply for ${role}.`,
      firstStep: "Read the reply, record the requested next step, and choose the next human action.",
      tool: { name: "Build Value conversation record", url: "" },
      timeboxMinutes: 15,
      definitionOfDone: "The reply evidence, response decision, and next date are recorded; an interview is tracked only when explicitly scheduled.",
      workingPrompt: "Summarize what the recruiter asked, what evidence answers it, and the single next response George should approve.",
      receipt: { type: "handled-reply", label: "Handled reply record", required: true }
    },
    interview: {
      outcome: `Prepare for the scheduled interview for ${role}.`,
      firstStep: "Write the first of five answers using one confirmed claim and one concrete proof artifact.",
      tool: { name: "Build Value interview record", url: "" },
      timeboxMinutes: 30,
      definitionOfDone: "Five answers are traceable to confirmed evidence, the interview time is recorded, and preparation is explicitly checked complete.",
      workingPrompt: "Prepare five concise answers: why this role, strongest relevant achievement, a difficult creative decision, how you use AI truthfully, and the first outcome you would pursue. Cite only confirmed profile evidence and self-initiated proof.",
      receipt: { type: "interview-preparation", label: "Five-answer interview preparation record", required: true }
    },
    "refresh-feeds": {
      outcome: "Find a current, eligible role with a realistic evidence path.",
      firstStep: "Refresh official employer feeds and inspect only live roles with no non-buildable blocker.",
      tool: { name: "Build Value official feeds", url: "" },
      timeboxMinutes: 8,
      definitionOfDone: "At least one fresh actionable role is ranked, or the system honestly reports that none qualify.",
      workingPrompt: "Exclude closed, stale, location-ineligible, credential-gated, and materially over-senior roles before comparing creative fit.",
      receipt: { type: "feed-check", label: "Fresh provider check", required: true }
    }
  };
  return { ...common, ...(runs[brief.priority.id] ?? runs.refreshFeeds ?? runs["refresh-feeds"]) };
}

export function deriveWorkflowStage(application = {}) {
  if (application.outcome?.status) return "outcome-recorded";
  if (application.interview?.scheduledAt || application.interview?.completedAt) return "interview-tracked";
  if (application.outreach?.replyHandledAt) return "reply-handled";
  if (application.outreach?.replyReceivedAt) return "reply-received";
  if (application.status === "submitted" && application.outreach?.followUpAt) return "follow-up-monitored";
  if (application.status === "submitted" && application.receipt?.reference) return "submission-receipt-recorded";
  if (application.applicationOpenedAt) return "official-application-opened";
  if (application.status === "approved") return "packet-approved";
  if (application.outreach?.contactEmail || application.outreach?.draftedAt) return "outreach-prepared";
  if (application.project?.status === "completed" && application.project?.artifactUrl) return "proof-completed";
  if (application.project?.status === "in-progress") return "proof-in-progress";
  if (application.packet) return "packet-built";
  return application.status === "shortlisted" ? "shortlisted" : "discovered";
}

export function outcomeMetrics(state = {}, jobs = [], now = new Date()) {
  const applications = Object.values(state.applications ?? {});
  const current = now instanceof Date ? now : new Date(now);
  const weekStart = new Date(current);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const currentDayEnd = new Date(current);
  currentDayEnd.setHours(23, 59, 59, 999);
  const submitted = applications.filter(application => application.status === "submitted" && application.receipt?.reference);
  const applicationsThisWeek = submitted.filter(application => {
    const timestamp = Date.parse(`${application.receipt.date}T12:00:00`);
    return Number.isFinite(timestamp) && timestamp >= weekStart.getTime() && timestamp <= currentDayEnd.getTime();
  }).length;
  const overdueActions = applications.filter(application => application.outreach?.sentAt
    && (application.outreach?.gmailMessageId || application.outreach?.manualReceipt)
    && application.outreach?.followUpAt
    && !application.outreach?.replyReceivedAt
    && new Date(`${application.outreach.followUpAt}T23:59:59`) <= current).length;
  const replies = submitted.filter(application => application.outreach?.replyReceivedAt).length;
  const interviews = applications.filter(application => application.interview?.scheduledAt || application.interview?.completedAt).length;
  const offers = applications.filter(application => application.outcome?.status === "offer").length;
  const responseRate = submitted.length >= 5 ? Math.round(replies / submitted.length * 100) : "Not enough data";
  const resolved = applications.filter(application => application.outcome?.status);
  let strongestCategory = "Not enough data";
  if (resolved.length >= 5) {
    const jobById = new Map(jobs.map(job => [job.id, job]));
    const counts = new Map();
    for (const [jobId, application] of Object.entries(state.applications ?? {})) {
      if (!application.outreach?.replyReceivedAt && !application.interview?.scheduledAt && application.outcome?.status !== "offer") continue;
      const job = jobById.get(jobId);
      const category = clean(job?.board || job?.company || "Manual import");
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    strongestCategory = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "Not enough data";
  }
  return { applicationsThisWeek, overdueActions, responseRate, interviews, offers, strongestCategory };
}

export function transitionApplication(application, nextStatus, fingerprint, profile, sourceFingerprint) {
  const current = application?.status ?? "discovered";
  if (!transitions[current]?.includes(nextStatus)) throw new Error(`Cannot move from ${current} to ${nextStatus}.`);
  if (nextStatus === "approved") {
    if (!fingerprint || fingerprint !== packetFingerprint(application.packet)) throw new Error("Generate the current packet before approval.");
    validatePacket(application.packet, profile);
    if (!sourceFingerprint || application.packet.sourceFingerprint !== sourceFingerprint) throw new Error("The official listing changed. Rebuild the packet before approval.");
  }
  if (nextStatus === "submitted") {
    if (application.approvedFingerprint !== fingerprint || fingerprint !== packetFingerprint(application.packet)) throw new Error("The approved packet changed. Approve it again before submission.");
    validatePacket(application.packet, profile);
    if (!sourceFingerprint || application.packet.sourceFingerprint !== sourceFingerprint) throw new Error("The official listing changed. Review it before submission.");
  }
  return {
    ...application,
    status: nextStatus,
    approvedFingerprint: nextStatus === "approved" ? fingerprint : nextStatus === "drafted" ? null : application.approvedFingerprint ?? null,
    updatedAt: new Date().toISOString()
  };
}

export function createInitialState(profile = initialProfile) {
  return {
    stateVersion: 2,
    profile: hydrateProfile(profile),
    customJobs: [],
    feedJobs: [],
    sourceChecks: {},
    applications: Object.fromEntries(seedJobs.map(job => [job.id, { status: "discovered", approvedFingerprint: null }])),
    selectedId: seedJobs[0].id,
    lastSync: null
  };
}
