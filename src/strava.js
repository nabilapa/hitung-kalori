// Strava connection for Hitung kalori.
//
// There is no server database: the visitor's Strava tokens live in an encrypted,
// HttpOnly cookie that only this Worker can read (AES-GCM, key derived from
// STRAVA_CLIENT_SECRET). Activities pass through to the browser and are not stored here.
//
// Routes (all under /api/strava/):
//   GET  status      -> { enabled, connected, athlete }
//   GET  start       -> redirect to Strava's consent page
//   GET  callback    -> Strava redirects here; sets the cookie, back to the app
//   GET  activities  -> ?after=<unix>&before=<unix>; activities in that window
//   POST disconnect  -> revoke access at Strava and clear the cookie

const COOKIE = "hk_strava";
const STATE = "hk_strava_state";
const SCOPE = "activity:read_all";
const MAX_DETAIL = 10; // detail calls per sync (calories come only from the detail endpoint)

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

const cookieOpts = (maxAge) => `Path=/api/strava; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
const readCookie = (req, name) => {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
};

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function key(env) {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("hitung-kalori strava cookie v1:" + env.STRAVA_CLIENT_SECRET));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function seal(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(env), new TextEncoder().encode(JSON.stringify(obj)));
  return b64u(iv) + "." + b64u(ct);
}
async function open(env, token) {
  try {
    const [iv, ct] = token.split(".");
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(iv) }, await key(env), unb64u(ct));
    return JSON.parse(new TextDecoder().decode(pt));
  } catch {
    return null;
  }
}

async function tokenRequest(env, params) {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, ...params }),
  });
  if (!res.ok) throw Object.assign(new Error("strava_token_" + res.status), { status: res.status });
  return res.json();
}

// Session from the cookie, refreshed when the access token is about to expire.
// Returns { sess, setCookie } or null when there is no usable connection.
async function session(env, req) {
  const raw = readCookie(req, COOKIE);
  const sess = raw && (await open(env, raw));
  if (!sess || !sess.r) return null;
  if (sess.e && sess.e - 120 > Date.now() / 1000) return { sess };
  try {
    const t = await tokenRequest(env, { grant_type: "refresh_token", refresh_token: sess.r });
    const next = { ...sess, a: t.access_token, r: t.refresh_token, e: t.expires_at };
    return { sess: next, setCookie: `${COOKIE}=${await seal(env, next)}; ${cookieOpts(15552000)}` };
  } catch (e) {
    if (e.status >= 400 && e.status < 500) return null; // revoked or invalid
    throw e;
  }
}

const strava = (sess, path) =>
  fetch("https://www.strava.com/api/v3" + path, { headers: { authorization: "Bearer " + sess.a } });

export async function handleStrava(request, env, url) {
  const route = url.pathname.slice("/api/strava/".length);
  const enabled = !!(env.STRAVA_CLIENT_ID && env.STRAVA_CLIENT_SECRET);
  const home = url.origin + "/";

  if (route === "status") {
    if (!enabled) return json({ enabled: false, connected: false });
    const s = await session(env, request).catch(() => null);
    return json({ enabled: true, connected: !!s, athlete: s ? s.sess.n || "" : "" }, 200, s && s.setCookie ? { "set-cookie": s.setCookie } : {});
  }
  if (!enabled) return json({ error: "not_configured" }, 404);

  if (route === "start" && request.method === "GET") {
    const state = b64u(crypto.getRandomValues(new Uint8Array(16)));
    const auth = new URL("https://www.strava.com/oauth/authorize");
    auth.search = new URLSearchParams({
      client_id: env.STRAVA_CLIENT_ID,
      redirect_uri: url.origin + "/api/strava/callback",
      response_type: "code",
      approval_prompt: "auto",
      scope: SCOPE,
      state,
    });
    return new Response(null, { status: 302, headers: { location: auth.toString(), "set-cookie": `${STATE}=${state}; ${cookieOpts(600)}` } });
  }

  if (route === "callback" && request.method === "GET") {
    const back = (ok, cookie) => {
      const h = new Headers({ location: home + "?strava=" + (ok ? "ok" : "gagal") + "#catat" });
      h.append("set-cookie", `${STATE}=; ${cookieOpts(0)}`);
      if (cookie) h.append("set-cookie", cookie);
      return new Response(null, { status: 302, headers: h });
    };
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const scope = url.searchParams.get("scope") || "";
    if (!code || !state || state !== readCookie(request, STATE) || !/activity:read/.test(scope)) return back(false);
    try {
      const t = await tokenRequest(env, { code, grant_type: "authorization_code" });
      const sess = { a: t.access_token, r: t.refresh_token, e: t.expires_at, n: (t.athlete && t.athlete.firstname) || "" };
      return back(true, `${COOKIE}=${await seal(env, sess)}; ${cookieOpts(15552000)}`);
    } catch (e) {
      console.error("Strava token exchange failed", e.message);
      return back(false);
    }
  }

  if (route === "activities" && request.method === "GET") {
    const after = Number(url.searchParams.get("after"));
    const before = Number(url.searchParams.get("before"));
    if (!Number.isInteger(after) || !Number.isInteger(before) || before <= after || before - after > 3 * 86400) return json({ error: "bad_request" }, 400);
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    if (!(await env.LIMITER.limit({ key: "strava:" + ip })).success) return json({ error: "rate_limited" }, 429);

    let s;
    try {
      s = await session(env, request);
    } catch {
      return json({ error: "failed" }, 502);
    }
    if (!s) return json({ error: "not_connected" }, 401, { "set-cookie": `${COOKIE}=; ${cookieOpts(0)}` });
    const headers = s.setCookie ? { "set-cookie": s.setCookie } : {};

    const list = await strava(s.sess, `/athlete/activities?after=${after}&before=${before}&per_page=30`);
    if (list.status === 401) return json({ error: "not_connected" }, 401, { "set-cookie": `${COOKIE}=; ${cookieOpts(0)}` });
    if (list.status === 429) return json({ error: "rate_limited" }, 429, headers);
    if (!list.ok) return json({ error: "failed" }, 502, headers);
    const acts = await list.json();

    const out = await Promise.all(
      (Array.isArray(acts) ? acts : []).map(async (a, i) => {
        let calories = 0;
        if (i < MAX_DETAIL) {
          const d = await strava(s.sess, `/activities/${a.id}`).catch(() => null);
          if (d && d.ok) calories = Number((await d.json()).calories) || 0;
        }
        return {
          id: String(a.id),
          name: String(a.name || "").slice(0, 80),
          type: a.sport_type || a.type || "",
          moving_time: Number(a.moving_time) || 0,
          kilojoules: Number(a.kilojoules) || 0,
          calories,
        };
      }),
    );
    return json({ activities: out }, 200, headers);
  }

  if (route === "disconnect" && request.method === "POST") {
    const s = await session(env, request).catch(() => null);
    if (s) {
      await fetch("https://www.strava.com/oauth/deauthorize", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ access_token: s.sess.a }),
      }).catch(() => {});
    }
    return json({ ok: true }, 200, { "set-cookie": `${COOKIE}=; ${cookieOpts(0)}` });
  }

  return json({ error: "not_found" }, 404);
}
