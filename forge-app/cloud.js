// SOUL LEVELING — mode en ligne : comptes, sauvegarde, amis, classements.
// Toutes les requêtes passent par `cloud.api`, ce qui permet de tester l'interface sans serveur.
"use strict";

const cloud = {
  enabled: false,
  user: null,
  profile: null,
  client: null,
  status: "idle", // idle | loading | error
  error: "",
  data: { friends: [], incoming: [], outgoing: [], board: [] },
};

function cloudInit() {
  if (ADMIN) return; // partie d'essai : rien en ligne
  const cfg = window.SOUL_CONFIG || {};
  if (window.__SOUL_TEST_API) cloud.api = window.__SOUL_TEST_API; // faux serveur (tests)
  if (cloud.api) { cloud.enabled = true; return; }
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase) return;
  cloud.client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  cloud.api = supabaseApi(cloud.client);
  cloud.enabled = true;
}

function supabaseApi(sb) {
  const fail = (r) => { if (r.error) throw new Error(r.error.message); return r.data; };
  const COLS = "id, username, display_name, avatar, level, rank, streak, best_streak, xp, cycle, day";
  return {
    async session() {
      const { data } = await sb.auth.getSession();
      return data.session ? data.session.user : null;
    },
    onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => cb(s ? s.user : null)); },
    async signUp(email, password, username) {
      const r = await sb.auth.signUp({ email, password, options: { data: { username } } });
      fail(r);
      return { user: r.data.user, needsConfirm: !r.data.session };
    },
    async signIn(email, password) { return fail(await sb.auth.signInWithPassword({ email, password })).user; },
    async signOut() { await sb.auth.signOut(); },
    async generateHero(body) {
      const r = await sb.functions.invoke((window.SOUL_CONFIG || {}).heroFunction || "generate-hero", { body });
      if (r.error) {
        let msg = "La génération a échoué. Réessaie dans un instant.";
        try { const j = await r.error.context.json(); if (j && j.error) msg = j.error; } catch {}
        throw new Error(msg);
      }
      return r.data;
    },
    async coach(body) {
      const r = await sb.functions.invoke((window.SOUL_CONFIG || {}).coachFunction || "coach", { body });
      if (r.error) {
        let msg = "Le coach ne répond pas. Réessaie dans un instant.";
        try { const j = await r.error.context.json(); if (j && j.error) msg = j.error; } catch {}
        throw new Error(msg);
      }
      return r.data;
    },
    async rpc(fn, args) { return fail(await sb.rpc(fn, args)); }, // Cercle et Guildes (supabase/cercle.sql)
    async deleteAccount(id) {
      // Les images de chasseur sont stockées à part : on les efface avant le compte (sinon plus personne n'y a droit).
      const box = sb.storage.from("heroes"), files = fail(await box.list(id, { limit: 1000 })) || [];
      if (files.length) fail(await box.remove(files.map((f) => `${id}/${f.name}`)));
      fail(await sb.rpc("delete_my_account"));
      await sb.auth.signOut();
    },
    async blocked(id) { return fail(await sb.from("blocks").select("blocked").eq("blocker", id)).map((r) => r.blocked); },
    async block(id, other) { fail(await sb.from("blocks").upsert({ blocker: id, blocked: other }, { onConflict: "blocker,blocked", ignoreDuplicates: true })); },
    async unblock(id, other) { fail(await sb.from("blocks").delete().eq("blocker", id).eq("blocked", other)); },
    async report(r) { fail(await sb.from("reports").insert(r)); },
    async getProfile(id) { return fail(await sb.from("profiles").select(COLS).eq("id", id).maybeSingle()); },
    async createProfile(p) { return fail(await sb.from("profiles").insert(p).select(COLS).single()); },
    async updateProfile(id, p) { fail(await sb.from("profiles").update(p).eq("id", id)); },
    async findByUsername(u) { return fail(await sb.from("profiles").select(COLS).eq("username", u).maybeSingle()); },
    async usernameFree(u) { return !(await this.findByUsername(u)); },
    async loadSave(id) { const d = fail(await sb.from("saves").select("data, updated_at").eq("user_id", id).maybeSingle()); return d && d.data; },
    async pushSave(id, data) { fail(await sb.from("saves").upsert({ user_id: id, data, updated_at: new Date().toISOString() })); },
    async pushSeason(id, event_id, days, trophy) { fail(await sb.from("season_progress").upsert({ user_id: id, event_id, days, trophy, updated_at: new Date().toISOString() })); },
    async links(id) {
      return fail(await sb.from("friendships").select("id, status, requester, addressee").or(`requester.eq.${id},addressee.eq.${id}`));
    },
    async profiles(ids) { return ids.length ? fail(await sb.from("profiles").select(COLS).in("id", ids)) : []; },
    async request(from, to) { fail(await sb.from("friendships").insert({ requester: from, addressee: to })); },
    async accept(linkId) { fail(await sb.from("friendships").update({ status: "accepted" }).eq("id", linkId)); },
    async remove(linkId) { fail(await sb.from("friendships").delete().eq("id", linkId)); },
    async season(eventId) {
      return fail(await sb.from("season_board").select("*").eq("event_id", eventId).order("days", { ascending: false }).order("xp", { ascending: false }).limit(50));
    },
  };
}

// ---------- Données envoyées ----------
function myStats() {
  const L = levelInfo(totalXp());
  return {
    display_name: state.name,
    avatar: state.avatar || null,
    theme: state.theme || "forge",
    level: L.lvl,
    xp: totalXp(),
    rank: rankFor(L.lvl).letter,
    streak: globalStreak(),
    best_streak: bestStreak(),
    cycle: cycleOf(),
    day: dayNumber(),
  };
}
// Sauvegarde allégée : sans photos de preuve ni dessins (trop lourds).
function slimState() {
  const copy = JSON.parse(JSON.stringify(state));
  for (const d in copy.log || {}) for (const id in copy.log[d]) delete copy.log[d][id].photo;
  copy.ink = Object.fromEntries(Object.entries(copy.ink || {}).filter(([k]) => k === "signature"));
  delete copy.avatar;
  return copy;
}

let pushTimer = null;
function cloudQueuePush() {
  if (!cloud.enabled || !cloud.user || !cloud.profile || !state || cloud.hold) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPush, 2500);
}
async function cloudPush() {
  try {
    const id = cloud.user.id;
    await cloud.api.updateProfile(id, myStats());
    await cloud.api.pushSave(id, slimState());
    const ev = eventAt();
    if (ev.active || (state.trophies && state.trophies[ev.id])) {
      await cloud.api.pushSeason(id, ev.id, eventProgress(ev), !!(state.trophies && state.trophies[ev.id]));
    }
  } catch (e) {
    console.warn("Synchronisation impossible :", e.message);
  }
}

// ---------- Connexion ----------
async function cloudAfterLogin(user) {
  cloud.user = user;
  if (!user) { cloud.profile = null; return; }
  let p = await cloud.api.getProfile(user.id);
  if (!p) {
    const username = ((user.user_metadata && user.user_metadata.username) || ui.pendingUsername || "").toLowerCase();
    if (!username) return;
    p = await cloud.api.createProfile({ id: user.id, username, ...(state ? myStats() : { display_name: username }) });
  }
  cloud.profile = p;
  // Pas de progression sur ce téléphone : on récupère la sauvegarde en ligne.
  if (!state) {
    // Tant que la sauvegarde n'est pas lue, rien ne part : une nouvelle partie ne doit pas l'écraser.
    cloud.hold = true;
    const saved = await cloud.api.loadSave(user.id);
    cloud.hold = false;
    if (saved && saved.startDate) {
      state = saved;
      if (!state.avatar && p.avatar) state.avatar = p.avatar;
      save();
      ui.screen = "app";
      toast(`${ico("check")} Progression récupérée`);
    }
  } else {
    // Ce téléphone a déjà une partie : on ne l'envoie pas avant d'avoir vérifié
    // qu'elle n'écrase pas une progression en ligne plus avancée (autre téléphone).
    cloud.hold = true;
    const saved = await cloud.api.loadSave(user.id).catch(() => null);
    if (saved && saved.startDate && progressOf(saved) > progressOf(state)) offerRestore(saved, p);
    else { cloud.hold = false; cloudPush(); }
  }
}

// XP gagnée dans une sauvegarde (sans les bonus de journée) : sert à comparer deux parties.
function progressOf(s) {
  let xp = 0;
  for (const d in s.log || {}) for (const id in s.log[d]) xp += +s.log[d][id].xp || 0;
  for (const e of s.extra || []) xp += +e.xp || 0;
  return xp;
}

function offerRestore(saved, profile) {
  const L = levelInfo(progressOf(saved)), here = levelInfo(progressOf(state));
  const el = document.createElement("div");
  el.className = "modal";
  el.innerHTML = `<div class="sheet"><div class="sys-tag">[SYSTÈME] DEUX PROGRESSIONS DÉTECTÉES</div>
    <h2>Une partie plus avancée t'attend en ligne.</h2>
    <p class="sub">En ligne : niveau ${L.lvl}, commencée le ${parseYmd(saved.startDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}.<br>Sur ce téléphone : niveau ${here.lvl}.</p>
    <div class="ask-row"><button class="btn ghost" data-keep>Garder ce téléphone</button><button class="btn primary" data-load>Récupérer en ligne</button></div></div>`;
  el.addEventListener("click", (e) => {
    if (e.target.closest("[data-load]")) {
      const avatar = state.avatar;
      state = saved;
      if (!state.avatar) state.avatar = (profile && profile.avatar) || avatar || undefined;
      cloud.hold = false;
      save(); render();
      toast(`${ico("check")} Progression récupérée`);
      el.remove();
    } else if (e.target.closest("[data-keep]")) {
      cloud.hold = false;
      cloudPush();
      el.remove();
    }
  });
  document.body.appendChild(el);
}

async function cloudBoot() {
  cloudInit();
  if (!cloud.enabled) return;
  try {
    const u = await cloud.api.session();
    if (u) await cloudAfterLogin(u);
    render();
  } catch (e) {
    console.warn(e);
  }
}

// ---------- Chasseurs du Système (classements Monde et Saison) ----------
// Les mêmes chaque jour, avec une XP calée sur le rythme du joueur pour que le classement reste vivant.
const BOT_HUNTERS = [["kaito_r", "Kaito"], ["yuna_s", "Yuna"], ["ilyes_93", "Ilyes"], ["sora_k", "Sora"], ["ines_lvl", "Inès"], ["ryu_dsc", "Ryu"],
  ["lena_m", "Léna"], ["adam_rangs", "Adam"], ["mira_9", "Mira"], ["noah_shd", "Noah"], ["aya_rise", "Aya"], ["sami_z", "Sami"],
  ["kenji_04", "Kenji"], ["lina_qst", "Lina"], ["yanis_s", "Yanis"], ["hana_x", "Hana"], ["rayan_b", "Rayan"], ["emi_lune", "Emi"],
  ["theo_grd", "Théo"], ["nora_k", "Nora"], ["akira_77", "Akira"], ["sarah_dj", "Sarah"], ["malik_e", "Malik"], ["rin_s", "Rin"],
  ["lucas_vx", "Lucas"], ["jade_nt", "Jade"], ["haru_m", "Haru"], ["selma_r", "Selma"], ["ren_kz", "Ren"], ["maya_up", "Maya"],
  ["zak_92", "Zak"], ["koa_lvl", "Koa"], ["amel_s", "Amel"], ["tao_rk", "Tao"], ["nael_j", "Naël"], ["sakura_v", "Sakura"],
  ["enzo_fz", "Enzo"], ["leila_q", "Leïla"], ["jin_hx", "Jin"], ["chloe_rn", "Chloé"]];
function botSeed(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}
function botHunters() {
  const day = Math.max(1, dayNumber()), ev = eventAt();
  const rate = Math.max(120, totalXp() / day);
  const end = ev.end < today() ? ev.end : today();
  const evDays = diffDays(ev.start, end) + 1;
  return BOT_HUNTERS.map(([username, display_name]) => {
    const a = botSeed(username), b = botSeed(username + today());
    const xp = Math.round(rate * (0.35 + a * 1.4) * (day + Math.floor(a * 20)) * (0.97 + b * 0.06));
    return { id: "bot-" + username, username, display_name, xp, rank: rankFor(levelInfo(xp).lvl).letter, bot: true,
      streak: Math.floor(botSeed(username + "s") * Math.min(day + 10, 45)), days: Math.min(evDays, Math.round(evDays * (0.3 + a * 0.75))) };
  });
}

// ---------- Amis & classements ----------
async function cloudRefresh(board) {
  if (!cloud.user) return;
  cloud.status = "loading";
  try {
    const id = cloud.user.id;
    const gone = cloud.api.blocked ? await cloud.api.blocked(id).catch(() => []) : [];
    const links = (await cloud.api.links(id)).filter((l) => !gone.includes(l.requester) && !gone.includes(l.addressee));
    const others = links.map((l) => (l.requester === id ? l.addressee : l.requester));
    const people = Object.fromEntries((await cloud.api.profiles([...new Set([...others, id])])).map((p) => [p.id, p]));
    cloud.data.friends = links.filter((l) => l.status === "accepted").map((l) => ({ link: l.id, ...people[l.requester === id ? l.addressee : l.requester] })).filter((p) => p.id);
    cloud.data.incoming = links.filter((l) => l.status === "pending" && l.addressee === id).map((l) => ({ link: l.id, ...people[l.requester] })).filter((p) => p.id);
    cloud.data.outgoing = links.filter((l) => l.status === "pending" && l.requester === id).map((l) => ({ link: l.id, ...people[l.addressee] })).filter((p) => p.id);
    // Monde et Saison : le joueur et ses amis face aux chasseurs du Système, jamais d'autres joueurs inconnus.
    const mine = [people[id] || cloud.profile, ...cloud.data.friends].filter(Boolean);
    if (board === "season") {
      const ids = new Set(mine.map((p) => p.id));
      const real = (await cloud.api.season(eventAt().id)).filter((p) => ids.has(p.id));
      cloud.data.board = [...real, ...botHunters()].sort((x, y) => y.days - x.days || y.xp - x.xp);
    } else if (board === "world") cloud.data.board = [...mine, ...botHunters()].sort((x, y) => y.xp - x.xp);
    else cloud.data.board = mine.sort((x, y) => y.xp - x.xp);
    cloud.status = "idle";
  } catch (e) {
    cloud.status = "error";
    cloud.error = e.message;
  }
}
