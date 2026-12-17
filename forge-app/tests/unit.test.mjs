// Tests rapides sans navigateur : découpage de « Ta journée » et titres courts du widget.
// Lancer : node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url)); // marche aussi sous Windows
function load(files, extra = "") {
  const ctx = { console, Date, Math, JSON, RegExp, String, Number, Array, Object, setTimeout: () => 0,
    pad: (n) => String(n).padStart(2, "0"), state: null, today: () => "2026-11-12", actions: {}, missionBoard: () => "", prioOf: () => [],
    document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] }, window: {}, NATIVE: false };
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(root + f, "utf8"), ctx, { filename: f });
  if (extra) vm.runInContext(extra, ctx);
  return ctx;
}
const J = load(["journee.js"], "this.planDump = planDump; this.planKind = planKind;");
// Les objets créés dans le bac à sable vm ne sont pas « égaux » aux nôtres : on les recopie.
const plain = (x) => JSON.parse(JSON.stringify(x));
const day = (t) => plain(J.planDump(t).items.map((i) => [i.time || i.when || "", i.t, J.planKind(i.t)[0]]));

test("Ta journée : une phrase dictée devient une quête par tâche", () => {
  const r = day("Jeudi , le soir jv à la salle avec mon pote et sinon la journée je vais avancer sur l’appli soul leveling , faire la prière manger tt ça , réfléchir à améliorer igor , je dois faire mon marketing d’igor journalier : post tiktok et voilà");
  assert.deepEqual(r.map((x) => x[1]), ["Aller à la salle avec mon pote", "Avancer sur l’appli soul leveling", "Faire la prière", "Manger", "Réfléchir à améliorer igor", "Faire mon marketing d’igor journalier : post tiktok"]);
  assert.equal(r[0][0], "Ce soir");
  assert.deepEqual(r.map((x) => x[2]), ["sport", "project", "faith", "meal", "project", "project"]);
});

test("Ta journée : repos, prénoms et heures avec accents", () => {
  const D = plain(J.planDump("repos aujourd'hui, je vois Léa, on mange chez elle puis on court, vers 21h hôpital pour les médicaments de ma sœur"));
  assert.equal(D.rest, true);
  assert.deepEqual(D.items.map((i) => i.t), ["Voir Léa", "Manger chez Léa", "Courir", "Hôpital pour les médicaments de ma sœur"]);
  assert.equal(D.items[3].time, "21:00");
});

test("Ta journée : une heure ou un moment seul s'accroche à la tâche suivante", () => {
  assert.deepEqual(day("À 21h, appeler maman"), [["21:00", "Appeler maman", "task"]]);
  assert.deepEqual(day("ce matin réviser les maths et cet aprem aller à la banque"), [["Ce matin", "Réviser les maths", "learn"], ["Cet après-midi", "Aller à la banque", "task"]]);
  assert.deepEqual(day("2h de révisions"), [["", "2h de révisions", "learn"]]);
});

test("Widget : titres courts pour l'écran verrouillé", () => {
  const src = fs.readFileSync(root + "extras.js", "utf8").match(/function widgetTitle[\s\S]*?\r?\n}\r?\n/)[0];
  const W = vm.runInNewContext(src + "; widgetTitle");
  assert.equal(W("Manger une portion de protéines à chaque repas"), "Manger une portion de protéines");
  assert.equal(W("Zéro boisson sucrée"), "Zéro boisson sucrée");
  assert.equal(W("Lire 10 pages avant de dormir (sans écran)"), "Lire 10 pages");
  for (const t of ["Faire mon marketing d’igor journalier : post tiktok", "Une très longue quête qui ne s'arrête jamais vraiment de parler"]) assert.ok(W(t).length <= 32, t);
});

test("Pseudos interdits : même liste dans l'appli et dans la base", () => {
  const js = fs.readFileSync(root + "conformite.js", "utf8"), sql = fs.readFileSync(root + "supabase/conformite.sql", "utf8");
  const parts = js.match(/BAD_PARTS = \/(.*)\//)[1], words = [...js.match(/BAD_WORDS = \[(.*)\]/)[1].matchAll(/"(.*?)"/g)].map((m) => m[1]);
  assert.ok(sql.includes(`'${parts}'`));
  assert.ok(sql.includes(`array[${words.map((w) => `'${w}'`).join(",")}]`));
});

test("Accents et chiffres : les deux listes de remplacement SQL ont la même longueur", () => {
  const [, a, b] = fs.readFileSync(root + "supabase/conformite.sql", "utf8").match(/translate\(lower\(coalesce\(n, ''\)\), '(.*?)', '(.*?)'\)/);
  assert.equal([...a].length, [...b].length);
});

test("Hors ligne : chaque script et style chargé par la page est gardé dans le cache", () => {
  const html = fs.readFileSync(root + "index.html", "utf8"), sw = fs.readFileSync(root + "sw.js", "utf8"), list = [...sw.match(/FILES = \[(.*)\]/)[1].matchAll(/"(.*?)"/g)].map((m) => m[1]);
  const used = [...html.matchAll(/<script[^>]*src="([^"?]+)|<link[^>]*rel="stylesheet"[^>]*href="([^"?]+)/g)].map((m) => m[1] || m[2]).filter((f) => !/^https?:/.test(f));
  assert.ok(used.length > 30);
  assert.deepEqual(used.filter((f) => !list.includes(f)), []);
  for (const f of list.filter((f) => f !== "./")) assert.ok(fs.existsSync(root + f), f);
});

test("Dates : 200 jours de suite dans chaque fuseau, même aux changements d'heure", () => {
  const src = fs.readFileSync(root + "app.js", "utf8"), cut = src.slice(src.indexOf("const ymd ="), src.indexOf("const today ="));
  const was = process.env.TZ;
  for (const tz of ["Europe/Paris", "America/Los_Angeles", "Pacific/Auckland", "Asia/Kolkata", "America/Sao_Paulo", "Africa/Casablanca", "Pacific/Kiritimati"]) {
    process.env.TZ = tz;
    const { addDays, diffDays } = new Function("pad", cut + "; return { addDays, diffDays };")((n) => String(n).padStart(2, "0"));
    for (const start of ["2026-01-15", "2026-09-20"]) { const seen = new Set(); for (let k = 0; k < 200; k++) { const d = addDays(start, k); seen.add(d); assert.equal(diffDays(start, d), k, tz + " " + d); } assert.equal(seen.size, 200, tz); }
  }
  if (was === undefined) delete process.env.TZ; else process.env.TZ = was;
});
