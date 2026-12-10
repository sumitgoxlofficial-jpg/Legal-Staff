// Identity check for directory applications through DigiLocker / MeriPehchaan (API Setu "Add Authpartner").
// Flow (OAuth 2.0 authorization code with PKCE):
//   1. The signed-in owner of an application POSTs { action: "start", application_id }. We store a one-use state and PKCE
//      verifier and return the DigiLocker sign-in URL; the browser goes there.
//   2. DigiLocker sends the advocate back to GET /callback?code&state (https://legalstaff.in/api/digilocker/callback through the
//      vercel.json rewrite). We swap the code for a token server-to-server, read the name DigiLocker returns (Aadhaar-backed),
//      compare it with the name on the application, and store only: the time, that name and a salted hash of the DigiLocker id.
//   3. The browser is sent back to /directory#status with ?dl=ok | mismatch | used | error.
// Deploy with JWT verification OFF (DigiLocker's redirect carries no Supabase token; "start" checks the caller itself).
// Secrets: DIGILOCKER_CLIENT_ID, DIGILOCKER_CLIENT_SECRET (from API Setu after "Add Authpartner"), DIGILOCKER_SALT (any long
// random string). Optional overrides: DIGILOCKER_AUTHORIZE_URL, DIGILOCKER_TOKEN_URL, DIGILOCKER_SCOPE, DIGILOCKER_REDIRECT_URI.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const env = (k: string, d = "") => Deno.env.get(k) ?? d;
const SITE = env("APP_URL", "https://legalstaff.in").replace(/\/$/, "");
const AUTHORIZE = env("DIGILOCKER_AUTHORIZE_URL", "https://digilocker.meripehchaan.gov.in/public/oauth2/1/authorize");
const TOKEN = env("DIGILOCKER_TOKEN_URL", "https://digilocker.meripehchaan.gov.in/public/oauth2/1/token");
const REDIRECT = env("DIGILOCKER_REDIRECT_URI", SITE + "/api/digilocker/callback");
const back = (r: string) => Response.redirect(`${SITE}/directory?dl=${r}#status`, 302);

// logic:start — same name rule as directory-verify: every word of the shorter name is in the longer one (initials allowed).
const TITLES = new Set(["adv", "advocate", "mr", "mrs", "ms", "miss", "dr", "shri", "sri", "smt", "kumari", "sh", "shree", "prof"]);
const nameTokens = (s: unknown) => String(s ?? "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((t) => t && !TITLES.has(t));
export function nameMatch(a: unknown, b: unknown) {
  const x = nameTokens(a), y = nameTokens(b);
  if (!x.length || !y.length) return false;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  const used = new Set<number>();
  return s.every((t) => { const i = l.findIndex((u, k) => !used.has(k) && (u === t || (t.length === 1 && u[0] === t) || (u.length === 1 && t[0] === u))); if (i < 0) return false; used.add(i); return true; });
}
/** Name and DigiLocker id from the token response: plain fields first, then the id_token claims. */
export function identityFrom(tok: any) {
  let claims: any = {};
  if (typeof tok?.id_token === "string") { try { const p = tok.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); claims = JSON.parse(atob(p + "=".repeat((4 - p.length % 4) % 4))); } catch { claims = {}; } }
  const name = String(tok?.name ?? claims.name ?? claims.given_name ?? "").trim();
  const sub = String(tok?.digilockerid ?? claims.digilockerid ?? claims.sub ?? "").trim();
  return { name, sub };
}
// logic:end

const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s: string) => b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = env("SUPABASE_URL"), admin = createClient(url, env("SUPABASE_SERVICE_ROLE_KEY"));
  const clientId = env("DIGILOCKER_CLIENT_ID"), secret = env("DIGILOCKER_CLIENT_SECRET");
  const u = new URL(req.url);

  if (req.method === "GET" && u.pathname.endsWith("/callback")) {
    const state = u.searchParams.get("state") ?? "", code = u.searchParams.get("code") ?? "";
    if (!state) return back("error");
    const { data: s } = await admin.from("digilocker_sessions").delete().eq("state", state).select().maybeSingle();   // one use
    if (!s || Date.parse(s.created_at) < Date.now() - 15 * 60e3) return back("expired");
    if (!code) return back("cancelled");
    try {
      const r = await fetch(TOKEN, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: clientId, client_secret: secret, redirect_uri: REDIRECT, code_verifier: s.verifier }) });
      const tok = await r.json().catch(() => ({}));
      if (!r.ok) { console.error("token", r.status, tok?.error, tok?.error_description); return back("error"); }
      const { name, sub } = identityFrom(tok);
      if (!name || !sub) { console.error("no identity in token response", Object.keys(tok)); return back("error"); }
      const { data: app } = await admin.from("directory_applications").select("id,user_id,name,status").eq("id", s.application_id).maybeSingle();
      if (!app || app.user_id !== s.user_id) return back("error");
      if (!nameMatch(name, app.name)) return back("mismatch");
      const hash = await sha(env("DIGILOCKER_SALT") + ":" + sub);
      const { error } = await admin.from("directory_applications").update({ dl_verified_at: new Date().toISOString(), dl_name: name.slice(0, 120), dl_sub_hash: hash }).eq("id", app.id);
      if (error) return back(error.code === "23505" ? "used" : "error");
      return back("ok");
    } catch (e) { console.error(e); return back("error"); }
  }

  if (req.method !== "POST") return json({ error: "Not found." }, 404);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action !== "start") return json({ error: "Unknown action." }, 400);
    if (!clientId || !secret) return json({ error: "DigiLocker sign-in is not set up yet." }, 503);
    const asUser = createClient(url, env("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: { user } } = await asUser.auth.getUser();
    if (!user) return json({ error: "Sign in again." }, 401);
    const { data: app } = await admin.from("directory_applications").select("id,user_id,status,dl_verified_at").eq("id", String(body.application_id ?? "")).maybeSingle();
    if (!app || app.user_id !== user.id) return json({ error: "Application not found." }, 404);
    if (app.status === "rejected") return json({ error: "This application is closed." }, 403);
    if (app.dl_verified_at) return json({ done: true });
    await admin.from("digilocker_sessions").delete().lt("created_at", new Date(Date.now() - 15 * 60e3).toISOString());
    const state = rand(24), verifier = rand(48);
    const { error } = await admin.from("digilocker_sessions").insert({ state, application_id: app.id, user_id: user.id, verifier });
    if (error) throw error;
    const q = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: REDIRECT, state, code_challenge: await sha(verifier), code_challenge_method: "S256" });
    const scope = env("DIGILOCKER_SCOPE", "openid"); if (scope) q.set("scope", scope);
    return json({ url: `${AUTHORIZE}?${q}` });
  } catch (e) { console.error(e); return json({ error: "Could not start DigiLocker sign-in." }, 500); }
});
