// Fictional demo account for recording the Legal Staff practice software. NOTHING here touches production:
// the app is served from this checkout with config.js blanked (no Supabase, no Google), so it runs in its built-in
// browser-only mode ("Your data is stored on this device") and the account lives only in the recording browser's localStorage.
// All names, numbers and cases are invented. Usage: import { demoContext } and call it with a Playwright browser.
import { createRequire } from 'node:module';
const KEY = 'ls.app.v2';
export const DEMO = {
  plan: process.env.DEMO_PLAN || 'Professional',
  agents: [
    { id: 'briefing', name: 'Daily briefing', what: "Compiles today's hearings, clashes and deadlines for every team member.", when: 'When you press Run now', on: true, runs: [] },
    { id: 'sentinel', name: 'Deadline sentinel', what: 'Checks limitation deadlines and overdue tasks and raises alerts.', when: 'When you press Run now', on: true, runs: [] },
    { id: 'client', name: 'Client update drafter', what: 'Drafts a plain-language update for the client after each new order.', when: 'When you press Run now', on: false, runs: [] },
    { id: 'causelist', name: 'Cause-list watcher', what: "Lists your matters for the next working day, court by court.", when: 'When you press Run now', on: true, runs: [] }
  ],
  user: { name: 'Rahul Sharma', title: 'Adv. Rahul Sharma', role: 'Advocate', email: 'rahul.sharma@demo.invalid', phone: '+91 90000 00000' },
  firm: { name: 'Sharma Law Chambers (Demo)', city: 'Ranchi', address: 'Demo address, Ranchi, Jharkhand', gstin: '', court: 'Jharkhand High Court', photo: '', groupPhoto: '', kind: 'advocate', domain: 'civil' }
};
export async function demoContext(browser, base, { plan, trialDays = 7, viewport = { width: 1920, height: 1080 }, extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport, ...extra });
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LS_CONFIG={googleClientId:"",supabaseUrl:"",supabaseKey:""};' }));
  await ctx.addInitScript(([key, demo, days]) => {
    if (localStorage.getItem(key)) return;                      // keep whatever the recording has added so far
    const d = new Date(), iso = x => x.toISOString().slice(0, 10);
    const ends = new Date(Date.now() + days * 864e5);
    const s = { v: 2, anchor: iso(d), session: { email: demo.user.email, at: Date.now() }, labels: [], cases: [], hearings: [], orders: [], tasks: [], docs: [], clients: [], team: [{ id: 'u1', name: demo.user.name, title: demo.user.title, role: demo.user.role, email: demo.user.email, status: 'Active' }], invoices: [], log: [],
      firm: demo.firm, user: demo.user, sub: { plan: demo.plan || 'Professional', cycle: 'monthly', status: 'trialing', since: iso(d), renews: '', trialEnds: ends.toISOString(), history: [] }, lim: null, lims: [], deadlines: [], chats: {}, copilot: [], drafts: {}, notes: '', photo: '', research: [], watch: [], agents: demo.agents || [], settings: { autoOrders: true, autoCheck: true, lastCheck: '', whatsapp: true, email: true, inapp: true, briefingTime: '07:30', remindDays: 2, sidebar: 'Light', backdrop: 'Wallpaper', density: 'Comfortable', collapsed: false }, adminStatus: {}, adminNotes: {} };
    localStorage.setItem(key, JSON.stringify(s));
  }, [KEY, plan ? { ...DEMO, plan } : DEMO, trialDays]);
  return ctx;
}
