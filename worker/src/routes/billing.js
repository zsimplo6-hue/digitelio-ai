import { parseCookies } from "../utils/cookies.js";
import { verifyJWT } from "../utils/jwt.js";
import { applyPromo, isBlackFriday, BLACK_FRIDAY } from "../utils/blackFridayServeur.js";

/* ============================ À PERSONNALISER ============================ */

export const CONTACT = {
  whatsapp: "",
  payment_urls: {
    pro: "",
    business: "",
  },
};

/* Fonctionnalités réservées aux plans payants */
const FREE_FEATURES = {
  languages: ["fr"],
  ebook_templates: ["finance"],
  formation_templates: ["noir"],
  ideas: false,
  mockup: false,
  certificate: false,
  pdf: true,
};
const PAID_FEATURES = {
  languages: "all",
  ebook_templates: "all",
  formation_templates: "all",
  ideas: true,
  mockup: true,
  certificate: true,
  pdf: true,
};

export const PLANS = {
  free: {
    name: "Gratuit",
    price_text: "Gratuit",
    price_xof: 0,
    limits: { ebook: 1, formation: 1, lesson: 15, marketing: 10, learners: 5 },
    features: FREE_FEATURES,
  },
  pro: {
    name: "Pro",
    price_text: "5 000 FCFA / mois",
    price_xof: 5000,
    limits: { ebook: 10, formation: 10, lesson: 200, marketing: 100, learners: 100 },
    features: PAID_FEATURES,
  },
  business: {
    name: "Business",
    price_text: "13 000 FCFA / mois",
    price_xof: 13000,
    limits: { ebook: 50, formation: 30, lesson: 600, marketing: 300, learners: 300 },
    features: PAID_FEATURES,
  },
};

/* Plan interne « Illimité » : jamais proposé à la vente, attribué par adresse email.
   Les adresses viennent de la liste ci-dessous et, en option, de la variable UNLIMITED_EMAILS (séparées par des virgules). */
export const UNLIMITED_EMAILS = ["michelinwendpanga@gmail.com"];
const BIG = 1000000;
export const UNLIMITED_PLAN = {
  name: "Illimité",
  price_text: "Illimité",
  price_xof: 0,
  limits: { ebook: BIG, formation: BIG, lesson: BIG, marketing: BIG, learners: BIG },
  features: PAID_FEATURES,
};
export function isUnlimitedEmail(env, email) {
  const list = [
    ...UNLIMITED_EMAILS,
    ...String(env?.UNLIMITED_EMAILS || "").split(","),
  ]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(String(email || "").trim().toLowerCase());
}
const planDef = (key) => (key === "unlimited" ? UNLIMITED_PLAN : PLANS[key]);

export const PLAN_DAYS = 30;

/* Commission Digitelio sur chaque vente de produit, selon le plan du vendeur */
export const COMMISSION_RATES = {
  free: 0.15,
  pro: 0.05,
  business: 0.03,
  unlimited: 0.03,
};

/* ========================================================================= */

const WINDOW_MS = PLAN_DAYS * 24 * 60 * 60 * 1000;

const LABELS = {
  ebook: "eBooks par période",
  formation: "formations créées par période",
  lesson: "leçons générées par l'IA par période",
  marketing: "contenus marketing par période",
};

async function getAuthenticatedUser(request, env) {
  try {
    const cookies = parseCookies(request);
    const token = cookies["digitelio_session"];
    if (!token) return null;
    return await verifyJWT(token, env.JWT_SECRET);
  } catch {
    return null;
  }
}

function parseDb(s, endOfDay = false) {
  if (!s) return null;
  const str = String(s).trim();
  let iso;
  if (str.length <= 10) iso = `${str}T${endOfDay ? "23:59:59" : "00:00:00"}Z`;
  else iso = str.endsWith("Z") ? str.replace(" ", "T") : `${str.replace(" ", "T")}Z`;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

const toDb = (ms) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const fmtXof = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
const toIso = (ms) => (ms === null || ms === undefined ? null : new Date(ms).toISOString());

function subscriptionState(user, now = Date.now()) {
  if (user && user.unlimited) return { status: "active", planKey: "unlimited", startMs: null, untilMs: null };
  const paid = user && user.plan && user.plan !== "free" && PLANS[user.plan];
  if (!paid) return { status: "free", planKey: "free", startMs: null, untilMs: null };

  const startMs = parseDb(user.plan_started_at);
  const untilMs = parseDb(user.plan_until, true);

  if (untilMs !== null && untilMs <= now) {
    return { status: "expired", planKey: "free", expiredPlan: user.plan, startMs, untilMs };
  }
  return { status: "active", planKey: user.plan, startMs, untilMs };
}

function usagePeriod(state, now = Date.now()) {
  if (state.status === "active" && state.startMs !== null) {
    const idx = Math.max(0, Math.floor((now - state.startMs) / WINDOW_MS));
    return {
      key: `p:${toDb(state.startMs)}:${idx}`,
      resetAtMs: state.startMs + (idx + 1) * WINDOW_MS,
    };
  }
  const d = new Date(now);
  return {
    key: d.toISOString().slice(0, 7),
    resetAtMs: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1),
  };
}

async function loadUser(env, userId) {
  const u = await env.DB.prepare(
    "SELECT email, plan, plan_started_at, plan_until FROM users WHERE id = ?"
  )
    .bind(userId)
    .first();
  if (u) u.unlimited = isUnlimitedEmail(env, u.email);
  return u;
}

function expiredResponse(state) {
  return Response.json(
    {
      error:
        "Votre abonnement a expiré. Renouvelez-le dans « Abonnements » pour continuer à utiliser Digitelio AI.",
      code: "subscription_expired",
      expired_at: toIso(state.untilMs),
    },
    { status: 403 }
  );
}

function blockedResponse(planKey, what, limit, used, recurring) {
  let tail;
  if (planKey === "free") tail = "Passez au plan Pro ou Business dans « Abonnements » pour continuer.";
  else if (planKey === "pro") tail = "Passez au plan Business dans « Abonnements » pour continuer.";
  else tail = "Réessayez à la prochaine période ou contactez le support.";

  let reset = "";
  if (recurring) {
    reset =
      planKey === "free"
        ? " Le compteur repart à zéro le 1er du mois."
        : " Le compteur repart à zéro à votre prochaine période de 30 jours.";
  }

  return Response.json(
    {
      error: `Limite du plan ${planDef(planKey).name} atteinte : ${limit} ${what}.${reset} ${tail}`,
      code: "limit_reached",
      plan: planKey,
      limit,
      used,
    },
    { status: 403 }
  );
}

export async function checkAccess(request, env) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return null;
  const user = await loadUser(env, auth.sub);
  if (!user) return null;
  const state = subscriptionState(user);
  return state.status === "expired" ? expiredResponse(state) : null;
}

/* Vérifie qu'une fonctionnalité est incluse dans le plan de l'utilisateur.
   feature : "language" | "ebook_template" | "formation_template" | "ideas" | "certificate"
   Retourne une Response 403 si non incluse, sinon null. */
export async function checkFeature(request, env, feature, value) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return null;
  const user = await loadUser(env, auth.sub);
  if (!user) return null;
  const state = subscriptionState(user);
  if (state.status === "expired") return expiredResponse(state);

  const plan = planDef(state.planKey);
  const f = plan.features;
  const inList = (list, v) => list === "all" || list.includes(v);
  const upgrade = "Passez au plan Pro ou Business dans « Abonnements ».";

  let message = null;
  if (feature === "language" && !inList(f.languages, value)) {
    message = `Le plan ${plan.name} propose uniquement le français. ${upgrade} pour générer dans les 7 langues.`;
  } else if (feature === "ebook_template" && !inList(f.ebook_templates, value)) {
    message = `Ce modèle d'eBook est réservé aux plans Pro et Business. Le plan ${plan.name} inclut un seul modèle. ${upgrade}`;
  } else if (feature === "formation_template" && !inList(f.formation_templates, value)) {
    message = `Ce modèle de formation est réservé aux plans Pro et Business. Le plan ${plan.name} inclut un seul modèle. ${upgrade}`;
  } else if (feature === "ideas" && !f.ideas) {
    message = `Les idées de produits par pays sont réservées aux plans Pro et Business. ${upgrade}`;
  } else if (feature === "certificate" && !f.certificate) {
    message = `Les certificats de réussite sont réservés aux plans Pro et Business. ${upgrade}`;
  }

  if (!message) return null;
  return Response.json(
    { error: message, code: "feature_locked", feature, plan: state.planKey },
    { status: 403 }
  );
}

export async function checkQuota(request, env, kind) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return { blocked: null, userId: null, period: null };

  const user = await loadUser(env, auth.sub);
  const state = subscriptionState(user);
  if (state.status === "expired") {
    return { userId: auth.sub, period: null, blocked: expiredResponse(state) };
  }

  const period = usagePeriod(state);
  const limit = planDef(state.planKey).limits[kind];

  const row = await env.DB.prepare(
    "SELECT count FROM usage_monthly WHERE user_id = ? AND month = ? AND kind = ?"
  )
    .bind(auth.sub, period.key, kind)
    .first();
  const used = row?.count || 0;

  if (used >= limit) {
    return {
      userId: auth.sub,
      period: period.key,
      blocked: blockedResponse(state.planKey, LABELS[kind], limit, used, true),
    };
  }
  return { userId: auth.sub, period: period.key, blocked: null };
}

export async function recordUsage(env, userId, kind, periodKey) {
  if (!userId) return;
  const key = periodKey || new Date().toISOString().slice(0, 7);
  await env.DB.prepare(
    `INSERT INTO usage_monthly (user_id, month, kind, count) VALUES (?, ?, ?, 1)
     ON CONFLICT(user_id, month, kind) DO UPDATE SET count = count + 1`
  )
    .bind(userId, key, kind)
    .run();
}

export async function checkLearners(request, env, formationId) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return null;

  const user = await loadUser(env, auth.sub);
  const state = subscriptionState(user);
  if (state.status === "expired") return expiredResponse(state);

  const limit = planDef(state.planKey).limits.learners;
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM enrollments WHERE formation_id = ?")
    .bind(formationId)
    .first();
  const used = row?.n || 0;

  if (used >= limit) {
    return blockedResponse(state.planKey, "apprenants par formation", limit, used, false);
  }
  return null;
}

/* Journal des paiements d'abonnement (pour le tableau de bord admin) */
let ledgerReady = false;
async function logPayment(env, userId, email, planKey, nowMs, paidXof = null) {
  try {
    if (!ledgerReady) {
      await env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS plan_payments (
          id TEXT PRIMARY KEY, user_id TEXT, email TEXT, plan TEXT NOT NULL,
          amount_xof INTEGER NOT NULL, created_at TEXT NOT NULL)`
      ).run();
      ledgerReady = true;
    }
    await env.DB.prepare(
      "INSERT INTO plan_payments (id, user_id, email, plan, amount_xof, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(
        crypto.randomUUID(),
        userId,
        email,
        planKey,
        Number.isFinite(paidXof) && paidXof > 0 ? Math.round(paidXof) : PLANS[planKey].price_xof,
        toDb(nowMs)
      )
      .run();
  } catch (err) {
    console.error("Journal de paiement non enregistré", err.message);
  }
}

export async function activatePlan(env, email, planKey, paidXof = null) {
  if (!PLANS[planKey] || planKey === "free") throw new Error("Plan invalide.");

  const user = await env.DB.prepare(
    "SELECT id, plan, plan_started_at, plan_until FROM users WHERE email = ?"
  )
    .bind(String(email || "").toLowerCase())
    .first();
  if (!user) throw new Error("Compte introuvable.");

  const now = Date.now();
  const state = subscriptionState(user, now);

  let startMs;
  let untilMs;
  if (state.status === "active" && user.plan === planKey && state.untilMs !== null) {
    startMs = state.startMs ?? now;
    untilMs = state.untilMs + WINDOW_MS;
  } else {
    startMs = now;
    untilMs = now + WINDOW_MS;
  }

  await env.DB.prepare(
    `UPDATE users
     SET plan = ?, plan_started_at = ?, plan_until = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(planKey, toDb(startMs), toDb(untilMs), user.id)
    .run();

  await logPayment(env, user.id, String(email || "").toLowerCase(), planKey, now, paidXof);

  return { plan: planKey, started_at: toIso(startMs), until: toIso(untilMs) };
}

/* Taux de commission applicable au vendeur, selon son plan actif (expiré = traité comme "free") */
export async function getActiveCommission(env, userId) {
  const user = await loadUser(env, userId);
  if (!user) return COMMISSION_RATES.free;
  const state = subscriptionState(user);
  const planKey = state.status === "active" ? state.planKey : "free";
  return COMMISSION_RATES[planKey] ?? COMMISSION_RATES.free;
}

export async function handleBilling(request, env) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return Response.json({ error: "Non authentifié." }, { status: 401 });

  const user = await loadUser(env, auth.sub);
  if (!user) return Response.json({ error: "Compte introuvable." }, { status: 404 });

  const now = Date.now();
  const state = subscriptionState(user, now);
  const period = usagePeriod(state, now);

  const { results } = await env.DB.prepare(
    "SELECT kind, count FROM usage_monthly WHERE user_id = ? AND month = ?"
  )
    .bind(auth.sub, period.key)
    .all();

  const usage = { ebook: 0, formation: 0, lesson: 0, marketing: 0 };
  for (const r of results) if (r.kind in usage) usage[r.kind] = r.count;

  return Response.json({
    email: user.email,
    status: state.status,
    plan: state.planKey,
    plan_name: planDef(state.planKey).name,
    expired: state.status === "expired",
    expired_plan_name: state.expiredPlan ? PLANS[state.expiredPlan].name : null,
    started_at: toIso(state.startMs),
    until: toIso(state.untilMs),
    server_time: toIso(now),
    limits: planDef(state.planKey).limits,
    features: planDef(state.planKey).features,
    usage,
    reset_at: toIso(period.resetAtMs),
    plans: Object.entries(PLANS).map(([key, p]) => {
      // Black Friday : prix du moment (promo ou normal), calculé ici pour que l'écran montre exactement ce qui sera facturé
      const pr = applyPromo(p.price_xof, now);
      return {
        key,
        name: p.name,
        price_text: pr.promo ? `${fmtXof(pr.amount)} FCFA / mois` : p.price_text,
        old_price_text: pr.promo ? p.price_text : null,
        price_xof: pr.amount,
        promo: pr.promo,
        promo_percent: pr.promo ? BLACK_FRIDAY.percent : 0,
        limits: p.limits,
        features: p.features,
      };
    }),
    promo: {
      active: isBlackFriday(now),
      percent: BLACK_FRIDAY.percent,
      ends_at: toIso(BLACK_FRIDAY.end),
    },
    contact: CONTACT,
  });
    }
                                       
