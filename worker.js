const ROLE_FEEDS = [
  ["runlayer", "Runlayer", "59f9c869-8a37-476c-8811-a62e470c3cd5"],
  ["suno", "Suno", "3da14a90-a4fb-47b9-a17e-7412a63882d4"],
  ["nen-creative", "Nen Creative", "7c76f220-ba14-47bf-ae3c-ea397729a416"],
  ["merciv", "Merciv", "4ddb3bd4-d75e-4eca-9971-a07b21ecb4b2"],
  ["elevenlabs", "ElevenLabs", "5da4bb46-0bac-4e35-8731-9e182ad02bee"],
  ["perplexity", "Perplexity", "678d1162-e650-4d6d-9532-b287255c00fb"],
  ["runway-ml", "Runway", "0ea253c8-590b-4d5b-b72d-2ca08b2ee0e2"]
];

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": status === 200 ? "public, max-age=300" : "no-store"
  }
});

const salaryOf = job => job.compensation?.compensationTierSummary
  || job.compensation?.scrapeableCompensationSalarySummary
  || null;

async function fingerprint(job) {
  const source = JSON.stringify([
    job.title ?? null,
    job.location ?? null,
    job.workplaceType ?? null,
    salaryOf(job),
    job.publishedAt ?? null,
    job.jobUrl ?? null,
    job.descriptionPlain ?? null
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function serializeJob(job, board, company, checkedAt) {
  return {
    id: job.id,
    board,
    company,
    listed: job.isListed === true ? true : job.isListed === false ? false : null,
    title: job.title,
    location: job.location,
    arrangement: job.workplaceType,
    salary: salaryOf(job),
    publishedAt: job.publishedAt,
    url: job.jobUrl,
    descriptionPlain: job.descriptionPlain || "",
    sourceFingerprint: await fingerprint(job),
    checkedAt
  };
}

// ponytail: title/location heuristics cap a small feed; use semantic ranking if the provider set grows.
const isRelevant = job => /\b(creative|designer|design director|art director|motion|producer|creative technologist|video|content creator|brand design)\b/i.test(job.title || "")
  && !/\b(recruiter|support specialist|fluent in)\b/i.test(job.title || "");
const isLocalOrRemote = job => {
  const place = `${job.title || ""} ${job.location || ""} ${job.workplaceType || ""}`.trim();
  if (/\b(united kingdom|london|europe|emea|japanese|japan)\b/i.test(place)) return false;
  return !place || /\b(remote|new york|nyc|new jersey|jersey city|manhattan|brooklyn|queens)\b/i.test(place);
};

export async function discoverJobs() {
  const checkedAt = new Date().toISOString();
  const feeds = await Promise.allSettled(ROLE_FEEDS.map(async ([board, company, watchedId]) => {
    const response = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${board}?includeCompensation=true`, {
      headers: { accept: "application/json" }
    });
    if (!response.ok) throw new Error(`${board} returned ${response.status}`);
    const data = await response.json();
    return { board, company, watchedId, jobs: Array.isArray(data.jobs) ? data.jobs : [] };
  }));
  const available = feeds.filter(result => result.status === "fulfilled");
  if (!available.length) throw new Error("All official feeds failed");

  const roles = await Promise.all(feeds.map(async (result, index) => {
    const [board, company, id] = ROLE_FEEDS[index];
    if (result.status === "rejected") return { id, board, company, listed: null, checkedAt, error: "Feed unavailable" };
    const role = result.value.jobs.find(job => job.id === id);
    return role
      ? serializeJob(role, board, company, checkedAt)
      : { id, board, company, listed: false, checkedAt };
  }));

  const watched = new Set(ROLE_FEEDS.map(([, , id]) => id));
  const candidates = available.flatMap(({ value }) => value.jobs
    .filter(job => job.isListed === true && !watched.has(job.id) && isRelevant(job) && isLocalOrRemote(job))
    .map(job => [job, value.board, value.company]));
  const discoveries = await Promise.all(candidates.map(([job, board, company]) => serializeJob(job, board, company, checkedAt)));
  discoveries.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

  return {
    status: available.length === ROLE_FEEDS.length ? "ok" : "partial",
    checkedAt,
    providers: { succeeded: available.length, failed: ROLE_FEEDS.length - available.length },
    roles,
    discoveries
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/discover") {
      if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
      try {
        return json(await discoverJobs());
      } catch {
        return json({ error: "Official job feeds are temporarily unavailable." }, 502);
      }
    }
    if (url.pathname === "/api/health") return json({ ok: true });
    return env.ASSETS.fetch(request);
  }
};
