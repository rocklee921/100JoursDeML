// SOUL LEVELING — illustrations de l'appli, générées une seule fois chacune avec l'API d'OpenAI.
// Seules les illustrations de la liste ci-dessous peuvent être créées. Si l'image existe déjà,
// la fonction la renvoie sans rien regénérer : le coût total est donc plafonné.
// Créer une illustration manquante, forcer une nouvelle version ou fabriquer une voix demande
// l'en-tête x-admin-token = secret ART_ADMIN_TOKEN (16 caractères minimum). Sans lui, seules les images déjà faites sont renvoyées.

import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const MODEL = Deno.env.get("OPENAI_IMAGE_MODEL") || "gpt-image-2";
const STYLE = "Original black-and-white manga illustration, black ink on cream paper, halftone screentone shading, dramatic shonen style, clean bold line art, strong contrast, speed lines. The hero is an original young man with spiky white hair, determined eyes, a long dark high-collar coat with a leather strap across the chest. No text, no letters, no logo, no frame. Not resembling any existing anime or manga character.";
const FOOD = "Premium editorial food photography, three-quarter overhead angle, served on a dark matte ceramic plate on a dark slate table, moody soft side light, shallow depth of field, appetizing, realistic portion for one person. No text, no hands, no logo.";
const EXERCISE = "Original black-and-white manga illustration, black ink on cream paper, halftone screentone shading, dramatic shonen style, clean bold line art, strong contrast. The hero is an original young man with spiky white hair and determined eyes, in plain dark training clothes. No text, no letters, no logo, no frame. Not resembling any existing anime or manga character. Instructional panel: the hero performs the exercise with perfect form, clear side view so the body position is easy to read, the equipment fully visible, plain background.";
const SPORT = "Original black-and-white manga illustration, black ink on cream paper, halftone screentone shading, dramatic shonen style, clean bold line art, strong contrast. The hero is an original young man with spiky white hair and determined eyes, in plain dark training clothes. No text, no letters, no logo, no frame. Not resembling any existing anime or manga character. Wide dynamic panel with speed lines: the hero practices the sport.";

type Entry = [string, string, string, string]; // [taille, style, scène, qualité]
const ART: Record<string, Entry> = {};
const add = (style: string, size: string, quality: string, list: Record<string, string>, prefix = "") =>
  Object.entries(list).forEach(([k, scene]) => (ART[prefix + k] = [size, style, scene, quality]));

add(STYLE, "1024x1024", "high", { pact: "Close-up of the hero's hand, a single drop of blood on the index fingertip, about to press it on an old parchment contract that already shows a blood fingerprint seal, dramatic light." });
add(STYLE, "1536x1024", "high", {
  system: "The hero seen from behind, facing a giant glowing holographic system window floating in the night sky above ancient ruins, awe and resolve.",
  training: "The hero training alone at dawn on a rooftop, doing push-ups, sweat drops, intense determination, city skyline behind.",
  study: "The hero studying at a desk at night, piles of books, a desk lamp, focused eyes, notes everywhere, quiet intensity.",
  summit: "The hero standing on a mountain summit at sunrise, coat flowing in the wind, arms relaxed, powerful aura radiating, victory.",
  rest: "The hero sitting peacefully under a cherry tree at night, eyes closed, meditating, calm breathing, petals falling.",
  friends: "The hero and three original companions standing side by side, back view, facing a distant glowing tower, team spirit.",
});
add(STYLE, "1024x1536", "high", { awakening: "The hero kneeling then rising, a burst of energy around him, cracks in the ground, eyes glowing, the moment of awakening." });

add(FOOD, "1024x1024", "high", {
  omelette: "A folded protein omelette with wilted spinach and crumbled feta, creamy center.",
  bowl: "A bowl of white rice, golden seared chicken cubes, sautéed zucchini half-moons, a lemon wedge, a drizzle of soy sauce.",
  oats: "Overnight oats in a glass jar with skyr, topped with fresh red berries, a spoon beside it.",
  dahl: "A bowl of creamy red lentil dahl with coconut milk, a swirl of cream and fresh coriander.",
  thon: "A complete tuna salad with mixed greens, cherry tomatoes, boiled egg halves, chickpeas and corn.",
  saumon: "An oven-baked salmon fillet with roasted sweet potato wedges and green beans.",
  wrap: "A turkey and avocado wrap cut in half showing the layers, crisp lettuce, tomato.",
  shakshuka: "Shakshuka in a black cast-iron pan, eggs poached in spiced tomato and pepper sauce, parsley.",
  smoothie: "A recovery smoothie in a tall glass, banana and red berries, oat flakes on top, fruit beside it.",
  poelee: "A pan of colorful sautéed vegetables with two fried eggs on top.",
}, "recipe-");

add(EXERCISE, "1024x1024", "medium", {
  "echauffement": "Dynamic warm-up: arm circles and hip openings, light and mobile.",
  "developpe-couche": "Barbell bench press on a flat bench, bar lowering to mid-chest, feet flat on the floor.",
  "rowing-haltere": "One-arm dumbbell row, one knee and one hand on a flat bench, back flat, elbow pulled to the hip.",
  "rowing": "Bent-over barbell row, torso hinged forward, back flat, bar pulled to the navel.",
  "developpe-militaire": "Standing barbell overhead press, bar pushed straight above the head, core tight.",
  "tractions-assistees": "Assisted pull-up machine, knees on the padded platform, chin rising above the bar.",
  "tractions": "Strict pull-up on a bar, chin above the bar, body straight, no swing.",
  "gainage": "Forearm plank on a mat, elbows under the shoulders, body in a straight line.",
  "gainage-lateral": "Side plank on one forearm on a mat, hips high, body aligned.",
  "squat": "Barbell back squat in a squat rack, hips below the knees, back straight, safety bars set.",
  "squats": "Bodyweight squat, thighs parallel to the floor, arms forward, chest up.",
  "goblet-squat": "Goblet squat holding one dumbbell against the chest, elbows inside the knees at the bottom.",
  "souleve-de-terre-roumain": "Romanian deadlift with a barbell, legs almost straight, hips pushed back, bar close to the thighs, flat back.",
  "fentes": "Forward lunge, back knee close to the floor, front knee above the ankle.",
  "fentes-sautees": "Jumping lunge in mid-air, switching legs.",
  "fentes-laterales": "Lateral lunge, big step to the side, hips back, other leg straight.",
  "mollets": "Standing calf raise on the edge of a step, heels lifted high.",
  "pompes": "Push-up, hands under the shoulders, chest close to the floor, elbows at 45 degrees, body straight.",
  "pompes-diamant": "Diamond push-up, hands together forming a diamond under the chest, elbows along the body.",
  "pike-push-ups": "Pike push-up, hips high in an inverted V, head lowering between the hands.",
  "hip-thrust": "Barbell hip thrust, upper back on a bench, padded bar on the hips, hips fully extended.",
  "farmer-walk": "Farmer's walk, a heavy dumbbell in each hand, walking upright, shoulders down.",
  "suspension": "Dead hang from a pull-up bar, shoulders active, body relaxed and straight.",
  "australian-rows": "Australian row under a low bar at waist height, body straight, chest pulled to the bar.",
  "chin-ups-negatives": "Negative chin-up, palms facing the body, slowly lowering from the top of the bar, a box below.",
  "dips": "Dips on parallel bars, torso slightly forward, elbows bent at 90 degrees.",
  "hollow-hold": "Hollow body hold on a mat, lower back pressed down, legs and shoulders lifted, arms extended.",
  "l-sit": "L-sit on parallettes, arms locked, legs straight and horizontal.",
  "burpees": "Burpee sequence shown as one athlete in the jump phase, arms overhead.",
  "jumping-jacks": "Jumping jack, legs apart and arms raised overhead in mid-jump.",
  "montees-de-genoux": "High knees running in place, knee at hip height, active arms.",
  "corde-a-sauter": "Jumping rope, small jumps, elbows close to the body, rope in motion.",
  "shadow": "Shadow boxing, guard high, throwing a straight punch in the air.",
  "squats-sautes": "Jump squat in mid-air after a deep squat.",
  "sauts": "Vertical jump, knees bent on landing, arms swinging.",
  "sprints": "Sprint start on a running track, powerful forward lean.",
  "salutation-au-soleil": "Yoga sun salutation, arms raised overhead in the first posture, on a yoga mat.",
  "chien-tete-en-bas": "Yoga downward dog on a mat, hips toward the sky, long back.",
  "posture-de-l-enfant": "Yoga child's pose on a mat, hips on the heels, forehead on the floor, arms forward.",
  "pince-assise": "Yoga seated forward fold on a mat, legs straight, long back.",
  "pigeon": "Yoga pigeon pose on a mat, front shin on the floor, back leg extended.",
  "torsions": "Yoga seated spinal twist on a mat, shoulders relaxed.",
  "planche": "High plank on straight arms, body straight, gaze to the floor.",
  "guerrier-ii": "Yoga warrior II, front knee at 90 degrees, arms horizontal.",
  "chaise": "Yoga chair pose, arms raised, thighs almost parallel to the floor.",
}, "ex-");

add(SPORT, "1536x1024", "medium", {
  muscu: "A gym at night, an athlete racking a heavy barbell, chalk dust.",
  calisth: "Street workout park at dusk, an athlete holding a muscle-up on a bar.",
  run: "A runner on an empty city road at dawn.",
  walk: "A person walking on a forest trail in the early morning mist.",
  foot: "A football (soccer) player dribbling on an evening pitch under floodlights.",
  basket: "A basketball player rising for a layup in an empty indoor court.",
  combat: "A fighter hitting a heavy bag in a dim boxing gym.",
  swim: "A swimmer doing front crawl in a pool lane, water splashes.",
  bike: "A road cyclist climbing a mountain road at sunrise.",
  racket: "A tennis player serving on a hard court at dusk.",
  climb: "A climber on an indoor bouldering wall, reaching for a hold.",
  yoga: "A person in a calm yoga pose on a mat in a minimalist room at sunrise.",
  dance: "A dancer mid-movement in a dark studio with a single spotlight.",
  home: "A person training at home on a mat next to a window, morning light.",
  other: "A silhouette stretching on a stadium track at dusk.",
  rugby: "A rugby player charging forward with the ball on a muddy pitch.",
  hand: "A handball player jumping to shoot in an indoor arena.",
  volley: "A volleyball player spiking the ball above the net.",
  hockey: "An ice hockey player skating with the puck, ice spray.",
  baseball: "A baseball batter mid-swing under stadium lights.",
  americain: "An American football player sprinting with the ball, helmet on.",
  boxe: "A boxer with wraps and gloves in a ring, guard up.",
  thai: "A Muay Thai fighter throwing a roundhouse kick at a pad.",
  mma: "An MMA fighter training in an octagon cage, gloves on.",
  judo: "Two judokas in white gis gripping each other on a tatami.",
  jjb: "Two Brazilian jiu-jitsu athletes grappling on a mat.",
  karate: "A karateka in a white gi performing a kata in a dojo.",
  taekwondo: "A taekwondo athlete performing a high kick in a dobok.",
  lutte: "Two wrestlers in a stance on a wrestling mat.",
  escrime: "Two fencers in white with masks, one lunging.",
  triathlon: "A triathlete running out of the water toward a transition area.",
  athle: "A track athlete clearing a hurdle on a stadium track.",
  trail: "A trail runner on a rocky mountain ridge.",
  aviron: "A rower in a single scull on a misty lake at dawn.",
  canoe: "A kayaker paddling through river rapids.",
  rameur: "An athlete on an indoor rowing machine in a dark gym.",
  ski: "A skier carving down a groomed slope, snow spray.",
  snow: "A snowboarder in a backside turn on fresh powder.",
  surf: "A surfer riding a wave at sunset.",
  skate: "A skateboarder doing an ollie in an empty concrete skatepark.",
  roller: "An inline skater gliding along a seaside promenade at dusk.",
  patin: "A figure skater gliding on an ice rink under spotlights.",
  voile: "A small sailboat heeling in the wind on a dark blue sea.",
  equit: "A rider on a horse cantering in an arena.",
  golf: "A golfer finishing a swing on a fairway at sunrise.",
  tir: "An archer drawing a bow, aiming at a distant target.",
  petanque: "A hand throwing a steel petanque ball on a gravel ground under trees.",
  billard: "A billiards player lining up a shot on a green table under a lamp.",
  flechettes: "A dart flying toward a dartboard in a dim bar.",
  ping: "A table tennis player hitting a topspin over the table.",
  crossfit: "An athlete doing kettlebell swings in a CrossFit box.",
  halte: "A weightlifter holding a barbell overhead in a snatch.",
  power: "A powerlifter at the bottom of a heavy squat with a monolift.",
  gym: "A gymnast holding a position on still rings.",
  hyrox: "An athlete pushing a heavy sled on turf in an indoor arena.",
}, "sport-");

const LOOK = "Original black-and-white manga illustration, black ink on cream paper, halftone screentone shading, dramatic shonen style, clean bold line art, strong contrast. The hero is an original young man with spiky white hair and determined eyes, in plain dark training clothes. No text, no letters, no logo, no frame. Not resembling any existing anime or manga character. Calm slice-of-life panel: the hero takes care of his appearance.";
add(LOOK, "1024x1024", "medium", {
  "day-0": "Washing the face with lukewarm water and a gentle cleanser at a modern bathroom sink, then applying moisturizer.",
  "day-1": "Applying sunscreen on the face and neck in front of a mirror, a sunscreen tube on the shelf.",
  "day-2": "Wall angels posture exercise: back, head and arms pressed against a wall, arms sliding up.",
  "day-3": "Brushing teeth in front of a mirror, dental floss on the shelf.",
  "day-4": "A neatly ironed outfit laid out on a bed the night before, clean sneakers on the floor.",
  "area-0": "Close-up of clear healthy skin, simple skincare bottles on a dark shelf.",
  "area-1": "A fresh clean haircut and a sharp trimmed beard, seen in a barber mirror.",
  "area-2": "Side view of a person standing with perfect posture, ears above the shoulders, chest open.",
  "area-3": "A minimal well-fitted outfit in neutral colors on a person, clean shoes.",
  "area-4": "A confident bright smile, clean nails, a glass of water.",
  "area-5": "An athletic upper back and shoulders silhouette after training.",
}, "look-");

// Voix de l'hypnose et du jeu du sommeil : une phrase par fichier, générée une seule fois.
const TTS_MODEL = "gpt-4o-mini-tts";
const TTS_STYLE = "Voix d'hypnothérapeute française, grave, chaude et posée, presque chuchotée. Parle très lentement, détache chaque groupe de mots, marque de longues pauses aux points et aux virgules. Ton apaisant, jamais théâtral. Accent de France.";
const VOICE: Record<string, string> = {};
["Installe-toi confortablement. Tu n'as plus rien à faire pour aujourd'hui.","Ferme les yeux, et laisse ta respiration ralentir d'elle-même.","À chaque expiration, ton corps devient un peu plus lourd.","Relâche ton front. Tes sourcils. L'espace entre tes yeux.","Laisse ta mâchoire se desserrer, ta langue se détendre.","Tes épaules descendent doucement. Elles n'ont plus rien à porter.","Une sensation de chaleur coule dans tes bras, jusqu'au bout des doigts.","Ta poitrine s'ouvre et se referme, lentement, comme une vague.","Ton ventre se relâche. Ton dos s'enfonce dans le matelas.","Tes jambes deviennent lourdes, très lourdes, de plus en plus lourdes.","Imagine un escalier de dix marches, faiblement éclairé.","À chaque marche descendue, tu t'enfonces un peu plus dans le calme.","Dix. Neuf. Huit. Chaque marche t'éloigne de la journée.","Sept. Six. Cinq. Les pensées passent, comme des nuages. Tu les laisses partir.","Quatre. Trois. Ton corps dort déjà un peu.","Deux. Un. Tu arrives dans un endroit calme, où rien ne te demande rien.","Tu es en sécurité. Il fait doux. Tu peux tout lâcher.","Laisse le sommeil venir. Il sait comment faire."].forEach((t: string, i: number) => (VOICE["sleep-" + i] = t));
["une plage","une bougie","un chat","une montagne","un violon","un arbre","une tasse","un nuage","une lanterne","un bateau","une fleur","un livre","un renard","une fontaine","un pont","un jardin","une plume","un tapis","une pomme","un moulin","une étoile","une forêt","un coquillage","un phare","une couverture","un lac","une cabane","un papillon","une horloge","un panier","une rivière","un hibou","une clé","un champ","une colline","une barque","une luciole","un oreiller","un flocon","un sentier"].forEach((t: string, i: number) => (VOICE["word-" + i] = t + "…"));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });

async function speak(name: string, key: string) {
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: TTS_MODEL, voice: "onyx", input: VOICE[name], instructions: TTS_STYLE, response_format: "mp3", speed: 0.85 }),
  });
  if (!res.ok) return json({ error: "OpenAI : " + ((await res.json().catch(() => ({})))?.error?.message || res.status) }, 502);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let k = 0; k < bytes.length; k += 8192) bin += String.fromCharCode(...bytes.subarray(k, k + 8192));
  return json({ audio: btoa(bin) });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) return json({ error: "OPENAI_API_KEY manquant." }, 503);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Requête invalide" }, 400); }
  const name = String(body.name || "");
  // Outil réservé au créateur de l'appli : les voix sont déjà incluses dans l'appli (assets/voice),
  // et une illustration manquante ne se crée qu'avec le jeton x-admin-token = secret ART_ADMIN_TOKEN.
  const admin = Deno.env.get("ART_ADMIN_TOKEN");
  const isAdmin = !!admin && admin.length >= 16 && req.headers.get("x-admin-token") === admin;
  if (VOICE[name]) return isAdmin ? speak(name, key) : json({ error: "Réservé au créateur de l'appli." }, 403);
  if (!ART[name]) return json({ error: "Illustration inconnue." }, 400);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // Les images refaites en style manga ont leur propre dossier, pour ne pas renvoyer les anciennes.
  const dir = /^(ex|sport|look)-/.test(name) ? "art/manga" : "art";
  const path = `${dir}/${name}.png`;
  const url = sb.storage.from("heroes").getPublicUrl(path).data.publicUrl;
  const force = isAdmin && body.force === true;
  const { data: existing } = await sb.storage.from("heroes").list(dir, { search: `${name}.png` });
  if (existing?.some((f) => f.name === `${name}.png`) && !force) return json({ url, cached: true });
  if (!isAdmin) return json({ error: "Réservé au créateur de l'appli." }, 403);

  const [size, style, scene, quality] = ART[name];
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, prompt: `${style} ${scene}`, size, quality, n: 1 }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok || !out?.data?.[0]?.b64_json) return json({ error: "OpenAI : " + (out?.error?.message || res.status) }, 502);
  const png = Uint8Array.from(atob(out.data[0].b64_json), (c) => c.charCodeAt(0));
  const up = await sb.storage.from("heroes").upload(path, png, { contentType: "image/png", upsert: true });
  if (up.error) return json({ error: "Stockage : " + up.error.message }, 500);
  return json({ url, cached: false });
});
