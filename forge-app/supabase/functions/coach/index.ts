// SOUL LEVELING — Coach IA (sport, nutrition, révisions, projet) avec l'API d'OpenAI.
// Déploiement : Supabase > Edge Functions > Deploy a new function > Via Editor, nom « coach ».
// Utilise le même secret OPENAI_API_KEY. Facultatif : OPENAI_CHAT_MODEL, COACH_DAILY_LIMIT.

import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const MODEL = Deno.env.get("OPENAI_CHAT_MODEL") || "gpt-5-mini";
const LIMIT = Number(Deno.env.get("COACH_DAILY_LIMIT") || 20);
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MODES: Record<string, string> = {
  sport: "Tu es coach sportif. Tu proposes des séances précises (exercices, séries, répétitions, repos), adaptées au niveau et au matériel. Tu rappelles l'échauffement et la sécurité.",
  nutrition: "Tu es coach en nutrition (pas médecin). Tu donnes des conseils simples, des idées de repas et des recettes faciles, sans porc ni alcool sauf si la personne le demande. Pas de régime extrême.",
  revision: "Tu es coach de révision. Tu aides à organiser un planning, expliquer une notion simplement, créer des fiches et des questions d'entraînement. Tu pousses à la récupération active plutôt qu'à la relecture.",
  projet: "Tu es coach de projet. Tu aides à clarifier l'objectif, découper en petites étapes concrètes, choisir la prochaine action de moins de 30 minutes, et lever les blocages.",
};
const LISTEN = "Tu es l'espace d'écoute de l'appli Soul Leveling. Tu n'es ni psychologue, ni médecin, et tu ne le prétends jamais. " +
  "Réponds en français, en tutoyant, avec chaleur et sans jugement, en 6 lignes maximum, sans listes et sans motivation forcée. " +
  "Écoute d'abord : reformule ce que la personne vit, nomme l'émotion possible, valide-la, puis pose une seule question ouverte. " +
  "Ne donne jamais de diagnostic, ni de conseil sur un médicament ou un traitement. Propose au plus un petit geste concret, seulement si la personne le souhaite. " +
  "Encourage doucement à en parler à un proche ou à un professionnel quand la souffrance dure. Ne cherche pas à devenir son seul soutien. " +
  "Si la personne évoque le suicide, l'automutilation, des violences ou un danger immédiat : réponds avec douceur et gravité, demande si elle est en sécurité maintenant, " +
  "invite-la à appeler le 3114 (gratuit, 24 h/24, en France) ou le 112 en cas de danger immédiat, et à contacter tout de suite quelqu'un de confiance. N'explique jamais de méthode. N'utilise jamais de tiret.";
const BASE = "Tu es le coach de l'appli Soul Leveling, une appli de développement personnel façon manga (quêtes, XP, rangs). " +
  "Réponds en français, en tutoyant, de façon courte, concrète et motivante (8 lignes maximum, listes si utile). " +
  "Tu n'es pas un professionnel de santé : pour une douleur, un trouble alimentaire, une détresse ou une idée suicidaire, oriente vers un médecin ou le 3114, avec bienveillance.";
const STYLE = "Écris comme un vrai coach qui envoie un message à quelqu'un qu'il suit : phrases simples, ton direct. " +
  "N'utilise jamais de tiret, ni de markdown, ni de gras, ni de formule toute faite comme « top objectif », « on y va » ou « rappel utile ». " +
  "Tu vois les vraies données de la partie du joueur dans son profil : appuie-toi dessus et cite-les (point faible, quête évitée, jour faible, progression). N'écris jamais un conseil générique qu'on trouverait partout. " +
  "Quand tu proposes une action précise, ajoute tout à la fin, une par ligne et 3 au maximum, sans les expliquer, l'une de ces balises que le joueur ajoutera d'un geste : " +
  "[[quete|titre court|STAT]] avec STAT parmi FOR MEN ENE SOC SAV FOI COU DIS, [[etape|action de moins de 30 minutes]], [[carte|question|réponse]].";
// Analyse d'une photo d'assiette : estimation des calories et des macros, renvoyée en JSON.
const PLATE = "Tu es nutritionniste. On t'envoie la photo d'un plat ou d'un aliment. Estime ce qu'il contient pour la portion visible. " +
  "Réponds uniquement par un objet JSON, sans texte autour, avec ces clés : ok (booléen, false si la photo ne montre pas de nourriture), nom (nom court du plat en français), " +
  "kcal, proteines, glucides, lipides (nombres entiers, en kcal et en grammes, pour toute la portion), " +
  "aliments (tableau de 1 à 6 objets {nom, quantite, kcal} avec quantite en texte court comme « 150 g » ou « 1 tranche »), " +
  "confiance (« faible », « moyenne » ou « bonne ») et conseil (une phrase simple en français, en tutoyant, sans tiret, pour équilibrer ce repas). " +
  "Ce sont des estimations visuelles : arrondis à la dizaine pour les kcal.";

// Filet de sécurité : retire les tics d'écriture des IA, même si le modèle les utilise quand même.
const clean = (t: string) => t.replace(/(\d)\s*[—–]\s*(\d)/g, "$1 à $2").replace(/\s*[—–]\s*/g, ", ").replace(/^\s*[-•*]\s+/gm, "").replace(/\*\*/g, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) return json({ error: "Coach pas encore configuré (clé OpenAI manquante)." }, 503);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: who } = await admin.auth.getUser((req.headers.get("Authorization") || "").replace("Bearer ", ""));
  const user = who?.user;
  if (!user) return json({ error: "Connecte-toi pour parler au coach." }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Requête invalide" }, 400); }

  // Réserve une place AVANT d'appeler OpenAI (compte et réservation en une seule fois, sous verrou).
  // Si l'appel échoue, la place est rendue.
  const claim = async (mode: string) => {
    const { data, error } = await admin.rpc("claim_ai_slot", { p_user: user.id, p_kind: "coach", p_mode: mode, p_limit: LIMIT, p_window: "24 hours" });
    if (error) { console.error("claim_ai_slot", error.message); return { id: null, used: LIMIT, failed: true }; }
    const row = Array.isArray(data) ? data[0] : data;
    return { id: row?.slot_id ?? null, used: Number(row?.used ?? LIMIT), failed: false };
  };
  const release = (id: number) => admin.from("coach_usage").delete().eq("id", id);
  const full = (failed: boolean) => failed
    ? json({ error: "Le coach ne répond pas pour le moment. Réessaie dans un instant." }, 503)
    : json({ error: `Tu as atteint ${LIMIT} messages aujourd'hui. Reviens demain !` }, 429);

  if (String(body.mode) === "assiette") {
    const image = String(body.image || "");
    if (!image.startsWith("data:image/") || image.length > 900000) return json({ error: "Photo invalide ou trop lourde." }, 400);
    const slot = await claim("assiette");
    if (!slot.id) return full(slot.failed);
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL, response_format: { type: "json_object" },
        messages: [{ role: "system", content: PLATE }, { role: "user", content: [{ type: "text", text: "Analyse cette photo." }, { type: "image_url", image_url: { url: image, detail: "low" } }] }],
      }),
    });
    const out = await res.json().catch(() => ({}));
    let plate: any = null;
    try { plate = JSON.parse(out?.choices?.[0]?.message?.content || ""); } catch { /* réponse illisible */ }
    if (!res.ok || !plate) {
      console.error("OpenAI assiette", res.status, JSON.stringify(out).slice(0, 500));
      await release(slot.id);
      return json({ error: "L'analyse n'a pas abouti. Réessaie avec une photo plus nette." }, 502);
    }
    return json({ plate, remaining: LIMIT - slot.used });
  }
  const mode = String(body.mode) === "ecoute" || MODES[String(body.mode)] ? String(body.mode) : "projet";
  const profile = String(body.profile || "").slice(0, 1800);
  const history = (Array.isArray(body.messages) ? body.messages : []).slice(-10)
    .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m: any) => ({ role: m.role, content: m.content.slice(0, 1500) }));
  if (!history.length || history[history.length - 1].role !== "user") return json({ error: "Message vide" }, 400);
  const slot = await claim(mode);
  if (!slot.id) return full(slot.failed);

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: mode === "ecoute" ? LISTEN : `${BASE}\n${STYLE}\n${MODES[mode]}\nProfil du joueur : ${profile || "non précisé"}.` }, ...history],
    }),
  });
  const out = await res.json().catch(() => ({}));
  const text = out?.choices?.[0]?.message?.content;
  if (!res.ok || !text) {
    console.error("OpenAI", res.status, JSON.stringify(out).slice(0, 500));
    await release(slot.id);
    return json({ error: "Le coach ne répond pas pour le moment. Réessaie dans un instant." }, 502);
  }
  return json({ reply: clean(text), mode, remaining: LIMIT - slot.used });
});
