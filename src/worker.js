const ROLE_FEEDS = [
  ["runlayer", "Runlayer", "59f9c869-8a37-476c-8811-a62e470c3cd5"],
  ["suno", "Suno", "3da14a90-a4fb-47b9-a17e-7412a63882d4"],
  ["nen-creative", "Nen Creative", "7c76f220-ba14-47bf-ae3c-ea397729a416"],
  ["merciv", "Merciv", "4ddb3bd4-d75e-4eca-9971-a07b21ecb4b2"],
  ["elevenlabs", "ElevenLabs", "5da4bb46-0bac-4e35-8731-9e182ad02bee"],
  ["perplexity", "Perplexity", "678d1162-e650-4d6d-9532-b287255c00fb"],
  ["runway-ml", "Runway", "0ea253c8-590b-4d5b-b72d-2ca08b2ee0e2"]
];

const json = (body, status = 200, cache = "no-store") => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": cache,
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "permissions-policy": "camera=(), geolocation=(), microphone=(self)"
  }
});

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const b64 = bytes => btoa(String.fromCharCode(...bytes));
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const fromB64url = value => Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((value.length + 3) % 4)), char => char.charCodeAt(0));
const hex = bytes => [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
const sha256 = async value => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
const stable = value => value && typeof value === "object"
  ? Array.isArray(value) ? `[${value.map(stable).join(",")}]` : `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(",")}}`
  : JSON.stringify(value);
const cookieValue = (request, name) => request.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith(`${name}=`))?.slice(name.length + 1) || "";
const cookie = (name, value, maxAge = 3600) => `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const randomToken = () => b64url(crypto.getRandomValues(new Uint8Array(24)));
const configuredAuth = env => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REDIRECT_URI && env.ALLOWED_EMAIL && env.SESSION_SECRET);
const configuredPush = env => Boolean(env.STATE_DB && env.VAPID_PUBLIC_KEY && env.PUSH_DELIVERY_HOOK && env.INTERNAL_HOOK_SECRET);
const capabilities = env => ({
  storage: Boolean(env.STATE_DB),
  authentication: configuredAuth(env),
  gmail: Boolean(env.STATE_DB && configuredAuth(env) && env.TOKEN_ENCRYPTION_KEY),
  gmailPolling: Boolean(env.STATE_DB && configuredAuth(env) && env.TOKEN_ENCRYPTION_KEY),
  pushSubscriptions: Boolean(configuredAuth(env) && configuredPush(env)),
  pushDelivery: configuredPush(env),
  publicPortfolios: Boolean(env.STATE_DB)
});

const hmacKey = secret => crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const hmac = async (secret, value) => b64url(new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(value))));

async function signedValue(secret, payload) {
  const value = b64url(encoder.encode(JSON.stringify(payload)));
  return `${value}.${await hmac(secret, value)}`;
}

async function readSigned(secret, value) {
  if (!secret || !value.includes(".")) return null;
  const [payload, signature] = value.split(".");
  try {
    if (!await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(signature), encoder.encode(payload))) return null;
    const parsed = JSON.parse(decoder.decode(fromB64url(payload)));
    return !parsed.exp || parsed.exp > Date.now() ? parsed : null;
  } catch { return null; }
}

async function session(request, env) {
  return readSigned(env.SESSION_SECRET, cookieValue(request, "bv_session"));
}

function validOrigin(request, env) {
  const origin = request.headers.get("origin");
  let allowed;
  try { allowed = env.APP_ORIGIN ? new URL(env.APP_ORIGIN).origin : new URL(request.url).origin; } catch { return false; }
  return Boolean(origin && origin === allowed);
}

async function requireUser(request, env) {
  if (!configuredAuth(env)) return json({ error: "Authentication is not configured.", capabilities: capabilities(env) }, 503);
  const user = await session(request, env);
  return user?.email?.toLowerCase() === env.ALLOWED_EMAIL.toLowerCase() ? user : json({ error: "Authentication required." }, 401);
}

async function encrypt(env, value) {
  if (!env.TOKEN_ENCRYPTION_KEY) throw new Error("TOKEN_ENCRYPTION_KEY is not configured");
  const keyBytes = await crypto.subtle.digest("SHA-256", encoder.encode(env.TOKEN_ENCRYPTION_KEY));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(value)));
  return `${b64url(iv)}.${b64url(encrypted)}`;
}

async function decrypt(env, value) {
  if (!env.TOKEN_ENCRYPTION_KEY || typeof value !== "string" || !value.includes(".")) throw new Error("Encrypted token is unavailable");
  const [iv, encrypted] = value.split(".");
  const keyBytes = await crypto.subtle.digest("SHA-256", encoder.encode(env.TOKEN_ENCRYPTION_KEY));
  const key = await crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["decrypt"]);
  return decoder.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64url(iv) }, key, fromB64url(encrypted)));
}

async function gmailAccessToken(env) {
  const integration = await env.STATE_DB.prepare("SELECT encrypted_refresh_token FROM integrations WHERE provider = 'gmail'").first();
  if (!integration) throw new Error("Gmail is not connected");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, refresh_token: await decrypt(env, integration.encrypted_refresh_token), grant_type: "refresh_token" })
  });
  if (!response.ok) throw new Error("Gmail authorization expired");
  return (await response.json()).access_token;
}

const gmailFetch = async (env, token, path, options = {}) => {
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, { ...options, headers: { accept: "application/json", authorization: `Bearer ${token}`, ...options.headers } });
  if (!response.ok) {
    const error = new Error(`Gmail returned ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
};

function normalizeOutreach(input) {
  const to = String(input.to || "").trim();
  const subject = String(input.subject || "").trim();
  const body = String(input.body || "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to) || /[\r\n]/.test(to)) throw new Error("A valid recipient is required");
  if (!subject || subject.length > 180 || /[\r\n]/.test(subject)) throw new Error("A one-line subject under 180 characters is required");
  if (!body || body.length > 20_000) throw new Error("A message under 20,000 characters is required");
  return { to, subject, body };
}

async function sendGmail(env, input, token) {
  const { to, subject, body } = normalizeOutreach(input);
  const subjectHeader = `=?UTF-8?B?${b64(encoder.encode(subject))}?=`;
  const raw = encoder.encode([`To: ${to}`, `Subject: ${subjectHeader}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: 8bit", "", body].join("\r\n"));
  return gmailFetch(env, token, "messages/send", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ raw: b64url(raw) }) });
}

const stateRow = async env => env.STATE_DB.prepare("SELECT revision, document, updated_at FROM app_state WHERE id = 1").first();
const receipt = () => crypto.randomUUID();
const validSlug = value => typeof value === "string" && /^[A-Za-z0-9_-]{20,128}$/.test(value);

const publicText = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

function normalizeSnapshot(value) {
  if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(value.projects) || !value.projects.length || value.projects.length > 20) return null;
  const snapshot = {
    title: publicText(value.title, 120),
    intro: publicText(value.intro, 1_000),
    projects: value.projects.map(project => ({
      company: publicText(project?.company, 160),
      role: publicText(project?.role, 160),
      title: publicText(project?.title, 160),
      summary: publicText(project?.summary, 2_000),
      artifactUrl: safeArtifact(project?.artifactUrl)
    }))
  };
  if (!snapshot.title || snapshot.projects.some(project => !project.title)) return null;
  return encoder.encode(JSON.stringify(snapshot)).byteLength <= 250_000 ? snapshot : null;
}

async function bootstrap(request, env) {
  if (!env.STATE_DB) return json({ state: null, revision: 0, jobs: [], events: [], capabilities: capabilities(env), vapidPublicKey: env.VAPID_PUBLIC_KEY || null, unavailable: "STATE_DB is not bound." });
  const user = await requireUser(request, env);
  if (user instanceof Response) return user;
  const [row, events] = await Promise.all([
    stateRow(env),
    env.STATE_DB.prepare("SELECT id, type, severity, status, job_id AS jobId, created_at AS createdAt, resolved_at AS resolvedAt FROM events ORDER BY created_at DESC LIMIT 100").all()
  ]);
  return json({
    state: row ? JSON.parse(row.document) : {},
    revision: row?.revision || 0,
    jobs: [],
    events: events.results || [],
    capabilities: capabilities(env),
    vapidPublicKey: env.VAPID_PUBLIC_KEY || null
  });
}

async function reconcileGmailSend(env, jobId, input, gmail) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const current = await stateRow(env);
    if (!current) return null;
    const document = JSON.parse(current.document);
    const application = document.applications?.[jobId];
    if (!application?.packet) return null;
    if (application.outreach?.gmailMessageId === gmail.id) return current.revision;
    document.applications = { ...document.applications, [jobId]: {
      ...application,
      outreach: {
        ...application.outreach,
        contactEmail: normalizeOutreach(input).to,
        draftedAt: application.outreach?.draftedAt || new Date().toISOString(),
        sentAt: new Date().toISOString().slice(0, 10),
        followUpAt: input.followUpAt,
        gmailMessageId: gmail.id,
        gmailThreadId: gmail.threadId,
        packetFingerprint: input.packetFingerprint || application.outreach?.packetFingerprint || null
      }
    } };
    const nextRevision = current.revision + 1;
    const write = await env.STATE_DB.prepare("UPDATE app_state SET revision = ?, document = ?, updated_at = ? WHERE id = 1 AND revision = ?")
      .bind(nextRevision, JSON.stringify(document), new Date().toISOString(), current.revision).run();
    if (write.meta?.changes) return nextRevision;
  }
  return null;
}

export const sendExecutionDecision = execution => ({ completed: "replay", sent: "reconcile", pending: "block" })[execution?.status] || "reserve";

async function approvedOutreach(env, { approvalHash, jobId, input, current }) {
  const application = current && JSON.parse(current.document).applications?.[jobId];
  if (!application?.packet) return json({ error: "A current application packet is required before outreach." }, 409);
  if (!input.followUpAt || !/^\d{4}-\d{2}-\d{2}$/.test(input.followUpAt)) return json({ error: "A follow-up date is required." }, 400);
  try { normalizeOutreach(input); }
  catch (problem) { return json({ status: "failed", message: problem.message, nothingSent: true }, 400); }

  let execution = await env.STATE_DB.prepare("SELECT status, result FROM action_executions WHERE approval_hash = ?").bind(approvalHash).first();
  let decision = sendExecutionDecision(execution);
  if (decision === "replay") {
    const result = JSON.parse(execution.result);
    return json({ ...result, revision: (await stateRow(env))?.revision || result.revision, replayed: true });
  }
  if (decision === "block") return json({ status: "running", message: "This exact send is already running or needs Gmail verification. It will not be sent again automatically." }, 409);

  let gmail = decision === "reconcile" ? JSON.parse(execution.result).gmail : null;
  if (!gmail) {
    let token;
    try { token = await gmailAccessToken(env); }
    catch (problem) { return json({ status: "failed", message: problem.message, nothingSent: true }, 502); }
    const now = new Date().toISOString();
    const reserved = await env.STATE_DB.prepare("INSERT INTO action_executions (approval_hash, action_id, job_id, payload, status, created_at, updated_at) VALUES (?, 'send-outreach', ?, ?, 'pending', ?, ?) ON CONFLICT(approval_hash) DO NOTHING")
      .bind(approvalHash, jobId, stable({ actionId: "send-outreach", jobId, input }), now, now).run();
    if (!reserved.meta?.changes) {
      execution = await env.STATE_DB.prepare("SELECT status, result FROM action_executions WHERE approval_hash = ?").bind(approvalHash).first();
      decision = sendExecutionDecision(execution);
      if (decision === "replay") {
        const result = JSON.parse(execution.result);
        return json({ ...result, revision: (await stateRow(env))?.revision || result.revision, replayed: true });
      }
      if (decision === "reconcile") gmail = JSON.parse(execution.result).gmail;
      else return json({ status: "running", message: "This exact send is already running or needs Gmail verification. It will not be sent again automatically." }, 409);
    }
    if (!gmail) {
      try { gmail = await sendGmail(env, input, token); }
      catch (problem) {
        return json({ status: "failed", message: `${problem.message}. The result is intentionally locked against automatic retry; verify Gmail before trying a changed payload.`, outcomeUnknown: true }, 502);
      }
      const marked = await env.STATE_DB.prepare("UPDATE action_executions SET status = 'sent', result = ?, updated_at = ? WHERE approval_hash = ? AND status = 'pending'")
        .bind(JSON.stringify({ gmail: { id: gmail.id, threadId: gmail.threadId } }), new Date().toISOString(), approvalHash).run();
      if (!marked.meta?.changes) return json({ status: "blocked", message: "Gmail accepted the message, but its receipt could not be secured. Do not resend; inspect Gmail first.", gmail: { id: gmail.id, threadId: gmail.threadId } }, 409);
    }
  }

  const revision = await reconcileGmailSend(env, jobId, input, gmail);
  if (revision === null) return json({ status: "blocked", message: "Gmail accepted the message, but connected state could not be reconciled. Do not resend.", gmail: { id: gmail.id, threadId: gmail.threadId } }, 409);
  const receiptId = `action-${approvalHash.slice(0, 24)}`;
  const result = { status: "completed", revision, message: "Approved outreach sent through Gmail.", receiptId, nextAction: null, gmail: { id: gmail.id, threadId: gmail.threadId } };
  const finishedAt = new Date().toISOString();
  await env.STATE_DB.batch([
    env.STATE_DB.prepare("UPDATE action_executions SET status = 'completed', result = ?, updated_at = ? WHERE approval_hash = ? AND status = 'sent'").bind(JSON.stringify(result), finishedAt, approvalHash),
    env.STATE_DB.prepare("INSERT INTO events (id, type, severity, status, job_id, dedupe_key, created_at) VALUES (?, 'action.send-outreach', 'info', 'resolved', ?, ?, ?) ON CONFLICT(dedupe_key) DO NOTHING").bind(receiptId, jobId, receiptId, finishedAt)
  ]);
  return json(result);
}

async function action(request, env) {
  if (!validOrigin(request, env)) return json({ error: "Invalid origin." }, 403);
  if (Number(request.headers.get("content-length")) > 1_100_000) return json({ error: "Request is too large." }, 413);
  if (!env.STATE_DB) return json({ error: "Connected state is unavailable; STATE_DB is not bound.", capabilities: capabilities(env) }, 503);
  const user = await requireUser(request, env);
  if (user instanceof Response) return user;
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
  const { actionId, jobId = null, input = {}, expectedRevision, approvalHash } = body || {};
  if (typeof actionId !== "string" || !Number.isInteger(expectedRevision) || !input || typeof input !== "object" || Array.isArray(input)) {
    return json({ error: "actionId, input, and integer expectedRevision are required." }, 400);
  }
  const external = /^(send-|apply-)/.test(actionId) || ["publish-portfolio", "revoke-portfolio"].includes(actionId);
  if (external) {
    const expectedHash = await sha256(stable({ actionId, jobId, input }));
    if (!approvalHash || approvalHash !== expectedHash) return json({ status: "needs-approval", approvalHash: expectedHash, message: "Approve this exact payload before execution." }, 409);
    if (!["publish-portfolio", "revoke-portfolio", "send-outreach"].includes(actionId)) return json({ status: "blocked", message: "This external executor is not configured; nothing was sent." }, 501);
  }
  if (!["sync-state", "import-state", "acknowledge-event", "refresh-feeds", "publish-portfolio", "revoke-portfolio", "send-outreach"].includes(actionId)) return json({ status: "blocked", message: "Unknown action; nothing was changed." }, 422);
  const current = await stateRow(env);
  const revision = current?.revision || 0;
  if (revision !== expectedRevision) return json({ error: "State changed on another device.", revision }, 409);
  if (actionId === "send-outreach") return approvedOutreach(env, { approvalHash, jobId, input, current });
  if (actionId === "acknowledge-event") {
    if (typeof input.eventId !== "string") return json({ error: "eventId is required." }, 400);
    const resolvedAt = new Date().toISOString();
    const acknowledged = await env.STATE_DB.prepare("UPDATE events SET status = 'resolved', resolved_at = ? WHERE id = ? AND status = 'open'").bind(resolvedAt, input.eventId).run();
    if (!acknowledged.meta?.changes) return json({ error: "Open event not found." }, 404);
    return json({ status: "completed", revision, message: "Event acknowledged.", receiptId: input.eventId, nextAction: null });
  }
  let document = current ? JSON.parse(current.document) : {};
  let message = "Action completed.";
  let portfolio = null;
  if (actionId === "sync-state" || actionId === "import-state") {
    if (!input.state || typeof input.state !== "object" || Array.isArray(input.state) || encoder.encode(JSON.stringify(input.state)).byteLength > 1_000_000) return json({ error: "A state object under 1 MB is required." }, 400);
    document = input.state;
    message = actionId === "import-state" ? "State imported." : "State synchronized.";
  } else if (actionId === "publish-portfolio") {
    const snapshot = normalizeSnapshot(input.snapshot);
    if (!snapshot) return json({ error: "Portfolio requires a title and 1–20 valid projects under 250 KB." }, 400);
    portfolio = { slug: randomToken(), snapshot };
    message = "Approved portfolio published.";
  } else if (actionId === "revoke-portfolio") {
    if (!validSlug(input.slug)) return json({ error: "A valid portfolio slug is required." }, 400);
    if (!await env.STATE_DB.prepare("SELECT slug FROM portfolio_snapshots WHERE slug = ? AND revoked_at IS NULL").bind(input.slug).first()) return json({ error: "Active portfolio not found." }, 404);
    portfolio = { slug: input.slug, revoke: true };
    message = "Portfolio revoked.";
  } else {
    const discovery = await discoverJobs();
    document = { ...document, connectedDiscovery: discovery };
    message = "Official feeds refreshed.";
  }
  const nextRevision = revision + 1;
  const now = new Date().toISOString();
  const receiptId = receipt();
  const statements = [env.STATE_DB.prepare("INSERT INTO app_state (id, revision, document, updated_at) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET revision = excluded.revision, document = excluded.document, updated_at = excluded.updated_at WHERE app_state.revision = ?")
    .bind(nextRevision, JSON.stringify(document), now, revision)];
  if (portfolio?.revoke) {
    statements.push(env.STATE_DB.prepare("UPDATE portfolio_snapshots SET revoked_at = ? WHERE slug = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND revision = ? AND updated_at = ?)").bind(now, portfolio.slug, nextRevision, now));
  } else if (portfolio) {
    statements.push(env.STATE_DB.prepare("INSERT INTO portfolio_snapshots (slug, snapshot, approved, published_at) SELECT ?, ?, 1, ? WHERE EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND revision = ? AND updated_at = ?)").bind(portfolio.slug, JSON.stringify(portfolio.snapshot), now, nextRevision, now));
  }
  statements.push(env.STATE_DB.prepare("INSERT INTO events (id, type, severity, status, job_id, dedupe_key, created_at) SELECT ?, ?, 'info', 'resolved', ?, ?, ? WHERE EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND revision = ? AND updated_at = ?)")
    .bind(receiptId, `action.${actionId}`, jobId, receiptId, now, nextRevision, now));
  const [write] = await env.STATE_DB.batch(statements);
  if (!write.meta?.changes) return json({ error: "State changed on another device.", revision: (await stateRow(env))?.revision || revision }, 409);
  return json({ status: "completed", revision: nextRevision, message, receiptId, nextAction: null, ...(portfolio && !portfolio.revoke ? { slug: portfolio.slug, url: `/p/${portfolio.slug}` } : {}) });
}

async function pushSubscription(request, env) {
  if (!validOrigin(request, env)) return json({ error: "Invalid origin." }, 403);
  if (!configuredPush(env)) return json({ error: "Push delivery is not configured.", capabilities: capabilities(env) }, 503);
  const user = await requireUser(request, env);
  if (user instanceof Response) return user;
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
  const endpoint = body?.endpoint;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 2048) return json({ error: "A valid HTTPS push endpoint is required." }, 400);
  if (request.method === "DELETE") {
    await env.STATE_DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(endpoint).run();
    return json({ ok: true });
  }
  const p256dh = body.keys?.p256dh;
  const auth = body.keys?.auth;
  if (typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 256 || auth.length > 256) return json({ error: "Push subscription keys are required." }, 400);
  await env.STATE_DB.prepare("INSERT INTO push_subscriptions (endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth")
    .bind(endpoint, p256dh, auth, new Date().toISOString()).run();
  return json({ ok: true, deliveryAvailable: true });
}

async function googleStart(request, env) {
  if (!configuredAuth(env) || !env.TOKEN_ENCRYPTION_KEY || !env.STATE_DB) return json({ error: "Google connection is not configured.", capabilities: capabilities(env) }, 503);
  const state = randomToken();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: env.GOOGLE_REDIRECT_URI, response_type: "code", scope: "openid email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send", access_type: "offline", prompt: "consent", state });
  return new Response(null, { status: 302, headers: { location: url.toString(), "set-cookie": cookie("bv_oauth_state", await signedValue(env.SESSION_SECRET, { state, exp: Date.now() + 600_000 }), 600) } });
}

async function googleCallback(request, env) {
  if (!configuredAuth(env) || !env.TOKEN_ENCRYPTION_KEY || !env.STATE_DB) return json({ error: "Google connection is not configured." }, 503);
  const url = new URL(request.url);
  const savedState = await readSigned(env.SESSION_SECRET, cookieValue(request, "bv_oauth_state"));
  if (!savedState || savedState.state !== url.searchParams.get("state") || !url.searchParams.get("code")) return json({ error: "Invalid OAuth state." }, 400);
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code: url.searchParams.get("code"), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: env.GOOGLE_REDIRECT_URI, grant_type: "authorization_code" }) });
  if (!tokenResponse.ok) return json({ error: "Google token exchange failed." }, 502);
  const tokens = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${tokens.access_token}` } });
  if (!profileResponse.ok) return json({ error: "Google profile lookup failed." }, 502);
  const profile = await profileResponse.json();
  if (!profile.email_verified || profile.email?.toLowerCase() !== env.ALLOWED_EMAIL.toLowerCase()) return json({ error: "This Google account is not allowed." }, 403);
  if (!tokens.refresh_token) return json({ error: "Google did not return a refresh token; reconnect and grant access." }, 409);
  await env.STATE_DB.prepare("INSERT INTO integrations (provider, account, encrypted_refresh_token, cursor, updated_at) VALUES ('gmail', ?, ?, NULL, ?) ON CONFLICT(provider) DO UPDATE SET account = excluded.account, encrypted_refresh_token = excluded.encrypted_refresh_token, updated_at = excluded.updated_at")
    .bind(profile.email, await encrypt(env, tokens.refresh_token), new Date().toISOString()).run();
  const headers = new Headers({ location: new URL("/agent.html", env.APP_ORIGIN || url.origin).toString() });
  headers.append("set-cookie", cookie("bv_session", await signedValue(env.SESSION_SECRET, { email: profile.email, exp: Date.now() + 30 * 86400_000 }), 30 * 86400));
  headers.append("set-cookie", cookie("bv_oauth_state", "", 0));
  return new Response(null, { status: 302, headers });
}

const htmlEscape = value => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const safeArtifact = value => {
  try { const url = new URL(value); return url.protocol === "https:" ? url.toString() : ""; }
  catch { return ""; }
};

async function publicPortfolio(slug, env, request) {
  if (!env.STATE_DB || !validSlug(slug)) return json({ error: "Portfolio not found." }, 404);
  const row = await env.STATE_DB.prepare("SELECT snapshot, published_at AS publishedAt FROM portfolio_snapshots WHERE slug = ? AND approved = 1 AND revoked_at IS NULL").bind(slug).first();
  if (!row) return json({ error: "Portfolio not found." }, 404);
  const snapshot = { ...JSON.parse(row.snapshot), publishedAt: row.publishedAt };
  if (request.headers.get("accept")?.includes("application/json")) return json(snapshot);
  const projects = snapshot.projects.map(project => {
    const artifact = safeArtifact(project.artifactUrl);
    return `<article><p>${htmlEscape(project.company || "Self-initiated proof")}</p><h2>${htmlEscape(project.title || project.role || "Creative proof")}</h2><span>${htmlEscape(project.summary || project.description || "Role-specific creative work built to demonstrate value.")}</span>${artifact ? `<a href="${htmlEscape(artifact)}" target="_blank" rel="noopener noreferrer">Open verified artifact <b aria-hidden="true">↗</b></a>` : ""}<small>Self-initiated work · not client work</small></article>`;
  }).join("");
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#11100f"><title>${htmlEscape(snapshot.title)} · Build Value</title><style>
  :root{color-scheme:dark;font-family:"Segoe UI Variable","Helvetica Neue",Arial,sans-serif;background:#0b0a0a;color:#f7f4ee}*{box-sizing:border-box}body{margin:0;min-width:320px;background:radial-gradient(circle at 85% 5%,#562030 0,transparent 25%),linear-gradient(130deg,#171310,#080809 70%);min-height:100vh}main{width:min(1180px,100%);margin:auto;padding:clamp(32px,7vw,90px) clamp(18px,5vw,64px)}header{min-height:52vh;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid #ffffff24}header p,article>p,small{font:700 10px/1.4 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.08em;color:#ff7457}h1{max-width:920px;margin:18px 0 0;font-size:clamp(54px,10vw,138px);line-height:.8;letter-spacing:-.075em}header span{max-width:620px;margin-top:30px;color:#b4ada5;font-size:clamp(15px,2vw,21px);line-height:1.5}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-top:12px}article{min-height:420px;padding:clamp(24px,4vw,48px);border:1px solid #ffffff20;border-radius:28px;display:flex;flex-direction:column;background:linear-gradient(145deg,#1c1816dd,#0d0c0ddd);box-shadow:inset 0 1px #ffffff14}article h2{max-width:580px;margin:70px 0 0;font-size:clamp(38px,5vw,70px);line-height:.88;letter-spacing:-.06em}article>span{max-width:560px;margin-top:22px;color:#aaa39b;line-height:1.55}article a{width:fit-content;min-height:48px;margin-top:auto;padding:14px 18px;border-radius:14px;color:#171310;background:linear-gradient(110deg,#f7f2eb,#ff8269);font-weight:750;text-decoration:none}article small{margin-top:18px;color:#7f7871}footer{padding:50px 0 10px;color:#77716a;font:700 9px/1.4 ui-monospace,monospace;text-transform:uppercase}@media(max-width:700px){main{padding-top:28px}header{min-height:66vh}.grid{grid-template-columns:1fr}article{min-height:380px;border-radius:20px}}@media(prefers-reduced-motion:no-preference){article{transition:transform 180ms cubic-bezier(.23,1,.32,1),border-color 180ms}article:hover{transform:translateY(-2px);border-color:#ff745766}article a:active{transform:scale(.97)}}
  </style></head><body><main><header><p>Build Value / approved proof</p><h1>${htmlEscape(snapshot.title)}</h1><span>${htmlEscape(snapshot.intro || "Selected role-specific creative work, published with an exact human approval.")}</span></header><section class="grid" aria-label="Approved projects">${projects}</section><footer>Published ${htmlEscape(row.publishedAt.slice(0,10))} · This link can be revoked by its owner.</footer></main></body></html>`;
  return new Response(body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "permissions-policy": "camera=(), geolocation=(), microphone=()" } });
}

async function logout(request, env) {
  if (!validOrigin(request, env)) return json({ error: "Invalid origin." }, 403);
  return new Response(null, { status: 204, headers: { "set-cookie": cookie("bv_session", "", 0) } });
}

const gmailHeader = (message, name) => message.payload?.headers?.find(header => header.name?.toLowerCase() === name.toLowerCase())?.value || "";
const emailAddress = value => (String(value).match(/<([^>]+)>/)?.[1] || String(value)).trim().toLowerCase();

async function pollGmail(env) {
  if (!capabilities(env).gmailPolling) return { checked: false, reason: "Gmail polling is not configured." };
  const integration = await env.STATE_DB.prepare("SELECT cursor FROM integrations WHERE provider = 'gmail'").first();
  if (!integration) return { checked: false, reason: "Gmail is not connected." };
  const token = await gmailAccessToken(env);
  const profile = await gmailFetch(env, token, "profile");
  if (!integration.cursor) {
    await env.STATE_DB.prepare("UPDATE integrations SET cursor = ?, updated_at = ? WHERE provider = 'gmail'").bind(profile.historyId, new Date().toISOString()).run();
    return { checked: true, initialized: true, replies: 0 };
  }
  let messageIds = [];
  let nextCursor = profile.historyId;
  try {
    const query = new URLSearchParams({ startHistoryId: integration.cursor, historyTypes: "messageAdded", maxResults: "100" });
    const history = await gmailFetch(env, token, `history?${query}`);
    messageIds = [...new Set((history.history || []).flatMap(item => item.messagesAdded || []).map(item => item.message?.id).filter(Boolean))];
    nextCursor = history.historyId || nextCursor;
  } catch (problem) {
    if (problem.status !== 404) throw problem;
    const recent = await gmailFetch(env, token, `messages?${new URLSearchParams({ q: "newer_than:7d -from:me", maxResults: "50" })}`);
    messageIds = (recent.messages || []).map(message => message.id);
  }
  if (!messageIds.length) {
    await env.STATE_DB.prepare("UPDATE integrations SET cursor = ?, updated_at = ? WHERE provider = 'gmail'").bind(nextCursor, new Date().toISOString()).run();
    return { checked: true, replies: 0 };
  }
  const current = await stateRow(env);
  if (!current) return { checked: true, replies: 0 };
  const document = JSON.parse(current.document);
  const applications = document.applications || {};
  const messages = await Promise.all(messageIds.slice(0, 50).map(id => gmailFetch(env, token, `messages/${encodeURIComponent(id)}?${new URLSearchParams({ format: "metadata", metadataHeaders: "From" })}`).catch(() => null)));
  const detected = [];
  for (const message of messages.filter(Boolean)) {
    if (message.labelIds?.includes("SENT") || emailAddress(gmailHeader(message, "From")) === env.ALLOWED_EMAIL.toLowerCase()) continue;
    const match = Object.entries(applications).find(([, application]) => application.outreach?.gmailThreadId && application.outreach.gmailThreadId === message.threadId);
    if (!match) continue;
    const [jobId, application] = match;
    if (application.outreach.gmailReplyMessageId === message.id) continue;
    const receivedAt = new Date(Number(message.internalDate || Date.now())).toISOString();
    applications[jobId] = {
      ...application,
      outreach: {
        ...application.outreach,
        replyReceivedAt: receivedAt.slice(0, 10),
        replyHandledAt: null,
        replyNote: `Reply detected from ${gmailHeader(message, "From") || "the saved contact"}.`,
        gmailReplyMessageId: message.id
      }
    };
    detected.push({ id: crypto.randomUUID(), jobId, dedupeKey: `gmail:${message.id}`, receivedAt });
  }
  if (detected.length) {
    const nextRevision = current.revision + 1;
    const now = new Date().toISOString();
    const statements = [env.STATE_DB.prepare("UPDATE app_state SET revision = ?, document = ?, updated_at = ? WHERE id = 1 AND revision = ?").bind(nextRevision, JSON.stringify({ ...document, applications }), now, current.revision)];
    for (const event of detected) {
      statements.push(env.STATE_DB.prepare("INSERT INTO events (id, type, severity, status, job_id, dedupe_key, created_at) SELECT ?, 'gmail.reply', 'urgent', 'open', ?, ?, ? WHERE EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND revision = ? AND updated_at = ?) ON CONFLICT(dedupe_key) DO NOTHING")
        .bind(event.id, event.jobId, event.dedupeKey, event.receivedAt, nextRevision, now));
    }
    statements.push(env.STATE_DB.prepare("UPDATE integrations SET cursor = ?, updated_at = ? WHERE provider = 'gmail' AND EXISTS (SELECT 1 FROM app_state WHERE id = 1 AND revision = ? AND updated_at = ?)").bind(nextCursor, now, nextRevision, now));
    const [write] = await env.STATE_DB.batch(statements);
    if (!write.meta?.changes) return { checked: false, reason: "State changed during Gmail reconciliation; the cursor was not advanced." };
    if (configuredPush(env)) {
      const subscriptions = (await env.STATE_DB.prepare("SELECT endpoint, p256dh, auth FROM push_subscriptions").all()).results || [];
      if (subscriptions.length) await env.PUSH_DELIVERY_HOOK.fetch("https://push-delivery.internal/send", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.INTERNAL_HOOK_SECRET}` },
        body: JSON.stringify({ subscriptions, notification: { title: "A recruiter replied", body: "Open Build Value to review the response and next action.", url: "agent.html", tag: detected[0].dedupeKey } })
      });
    }
    return { checked: true, replies: detected.length };
  }
  await env.STATE_DB.prepare("UPDATE integrations SET cursor = ?, updated_at = ? WHERE provider = 'gmail'").bind(nextCursor, new Date().toISOString()).run();
  return { checked: true, replies: 0 };
}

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
        return json(await discoverJobs(), 200, "public, max-age=300");
      } catch {
        return json({ error: "Official job feeds are temporarily unavailable." }, 502);
      }
    }
    if (url.pathname === "/api/health") return json({ ok: true, capabilities: capabilities(env) });
    if (url.pathname === "/api/bootstrap") return request.method === "GET" ? bootstrap(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname === "/api/actions") return request.method === "POST" ? action(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname === "/api/push-subscriptions") return ["POST", "DELETE"].includes(request.method) ? pushSubscription(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname === "/auth/google/start") return request.method === "GET" ? googleStart(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname === "/auth/google/callback") return request.method === "GET" ? googleCallback(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname === "/auth/logout") return request.method === "POST" ? logout(request, env) : json({ error: "Method not allowed" }, 405);
    if (url.pathname.startsWith("/p/")) return request.method === "GET" ? publicPortfolio(url.pathname.slice(3), env, request) : json({ error: "Method not allowed" }, 405);
    const asset = await env.ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    response.headers.set("x-content-type-options", "nosniff");
    response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
    response.headers.set("permissions-policy", "camera=(), geolocation=(), microphone=(self)");
    if (response.headers.get("content-type")?.includes("text/html")) response.headers.set("content-security-policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    return response;
  },
  async scheduled(controller, env, ctx) {
    if (!capabilities(env).gmailPolling) return;
    ctx.waitUntil(pollGmail(env));
  }
};
