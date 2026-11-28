import { parseCookies } from "../utils/cookies.js";
import { verifyJWT } from "../utils/jwt.js";
import { PLANS, activatePlan } from "./billing.js";
import { applyPromo, BLACK_FRIDAY } from "../utils/blackFridayServeur.js";
import { paymentMatches } from "../utils/payment_match.js";
import { reconcilePendingSales, handleSaspayProductWebhook } from "./shop_payments.js";

const SASPAY_BASE = "https://api.saspay.me/api/v1";
const DEFAULT_APP_URL = "https://app.digitelio.com";
const TOLERANCE_SECONDS = 300;
const PENDING_WINDOW_HOURS = 72;
const MAX_PENDING_CHECKS = 15;
const REUSE_MINUTES = 30;

const json = (obj, status = 200) => Response.json(obj, { status });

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

async function saspay(env, method, path, body) {
  const init = {
    method,
    headers: {
      Authorization: `Bearer ${env.SASPAY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  };
  let res;
  for (const suffix of ["/", ""]) {
    res = await fetch(`${SASPAY_BASE}${path}${suffix}`, init);
    if (![301, 302, 307, 308, 404, 405].includes(res.status)) return res;
  }
  return res;
}

async function hmacHex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* knownTxId : id de transaction fourni par le webhook (évite de dépendre de la session) */
export async function checkPayment(env, p, knownTxId = null) {
  let txId = knownTxId;

  if (!txId) {
    const sRes = await saspay(env, "GET", `/checkout-sessions/${p.session_id}`);
    const sBody = await sRes.json().catch(() => null);
    const session = sBody?.data ?? sBody;
    if (!sRes.ok || !session) {
      console.error("Session abonnement illisible", p.id, sRes.status, JSON.stringify(sBody));
      return p.status;
    }
    const tx = session.transaction ?? session.transaction_id ?? session.payment ?? session.payment_id;
    txId = typeof tx === "string" ? tx : tx?.id;
    if (!txId) {
      console.log("Session abonnement sans transaction", p.id, "clés:", Object.keys(session).join(","));
      return "PENDING";
    }
  }

  const pRes = await saspay(env, "GET", `/payments/${txId}`);
  const pBody = await pRes.json().catch(() => null);
  const pay = pBody?.data ?? pBody;
  if (!pRes.ok || !pay) {
    console.error("Paiement abonnement illisible", p.id, txId, pRes.status, JSON.stringify(pBody));
    return "PENDING";
  }
  if (pay.status !== "SUCCESS") {
    // Échec définitif côté SasPay : on le garde visible (tableau admin) au lieu de le laisser « en attente »
    if (/FAIL|CANCEL|EXPIR|REFUS|REJECT|DECLIN/i.test(String(pay.status || ""))) {
      await env.DB.prepare("UPDATE payments SET status = 'FAILED' WHERE id = ? AND status = 'PENDING'")
        .bind(p.id)
        .run();
      return "FAILED";
    }
    return "PENDING";
  }

  /* Toutes les monnaies sont acceptées. Le prix est fixé en FCFA à la création de la session ;
     SasPay convertit si le client paie dans une autre devise. */
  if (!paymentMatches(pay, Number(p.amount), p.id)) {
    console.error("Paiement SasPay incohérent", p.id, pay.currency, JSON.stringify([pay.requested_amount, pay.amount, pay.net_amount]), p.amount);
    await env.DB.prepare("UPDATE payments SET status = 'REVIEW' WHERE id = ? AND status = 'PENDING'")
      .bind(p.id)
      .run();
    return "REVIEW";
  }

  const user = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(p.user_id).first();
  if (!user) {
    await env.DB.prepare("UPDATE payments SET status = 'REVIEW' WHERE id = ? AND status = 'PENDING'")
      .bind(p.id)
      .run();
    return "REVIEW";
  }

  const claim = await env.DB.prepare(
    `UPDATE payments SET status = 'PAID', transaction_id = ?, paid_at = datetime('now')
     WHERE id = ? AND status IN ('PENDING', 'REVIEW', 'FAILED')`
  )
    .bind(txId, p.id)
    .run();

  if (!claim.meta?.changes) {
    const row = await env.DB.prepare("SELECT status FROM payments WHERE id = ?").bind(p.id).first();
    return row?.status || "PENDING";
  }

  try {
    // On enregistre le montant réellement payé (prix Black Friday inclus), pas le prix catalogue
    await activatePlan(env, user.email, p.plan, Number(p.amount));
    await env.DB.prepare("UPDATE payments SET status = 'ACTIVATED' WHERE id = ?").bind(p.id).run();
    return "ACTIVATED";
  } catch (err) {
    await env.DB.prepare("UPDATE payments SET status = 'PENDING' WHERE id = ?").bind(p.id).run();
    throw err;
  }
}

export async function reconcilePending(env) {
  const { results } = await env.DB.prepare(
    `SELECT id, user_id, plan, amount, session_id, status FROM payments
     WHERE status IN ('PENDING', 'REVIEW') AND session_id IS NOT NULL AND created_at > datetime('now', ?)
     ORDER BY created_at DESC LIMIT ?`
  )
    .bind(`-${PENDING_WINDOW_HOURS} hours`, MAX_PENDING_CHECKS)
    .all();

  const outcomes = await Promise.allSettled(results.map((p) => checkPayment(env, p)));
  outcomes.forEach((o, i) => {
    if (o.status === "rejected") {
      console.error("Réconciliation abonnement en échec", results[i].id, o.reason?.message || o.reason);
    }
  });
  if (outcomes.some((o) => o.status === "rejected")) {
    throw new Error("Vérification de paiement incomplète.");
  }
}

export async function handleCreateCheckout(request, env) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return json({ error: "Non authentifié." }, 401);
  if (!env.SASPAY_API_KEY) return json({ error: "Le paiement n'est pas encore configuré." }, 500);

  const body = await request.json().catch(() => null);
  const plan = String(body?.plan || "");
  let amount = PLANS[plan]?.price_xof;
  if (!amount || plan === "free") {
    return json({ error: "Plan invalide." }, 400);
  }

  // Black Friday : le serveur décide du prix (jamais le navigateur). Après le 1er janvier 2027 à 00h00, le prix normal revient seul.
  const promo = applyPromo(amount);
  amount = promo.amount;

  const user = await env.DB.prepare("SELECT email, full_name FROM users WHERE id = ?")
    .bind(auth.sub)
    .first();
  if (!user) return json({ error: "Compte introuvable." }, 404);

  if (
    env.TEST_EMAIL &&
    env.TEST_AMOUNT_XOF &&
    String(user.email).toLowerCase() === String(env.TEST_EMAIL).trim().toLowerCase()
  ) {
    const testAmount = Math.round(Number(env.TEST_AMOUNT_XOF));
    if (Number.isFinite(testAmount) && testAmount > 0 && testAmount < amount) amount = testAmount;
  }

  const recent = await env.DB.prepare(
    `SELECT id, checkout_url FROM payments
     WHERE user_id = ? AND plan = ? AND amount = ? AND status = 'PENDING' AND checkout_url IS NOT NULL
       AND created_at > datetime('now', ?)
     ORDER BY created_at DESC LIMIT 1`
  )
    .bind(auth.sub, plan, amount, `-${REUSE_MINUTES} minutes`)
    .first();
  if (recent) return json({ checkout_url: recent.checkout_url, payment_id: recent.id });

  const paymentId = crypto.randomUUID();
  const appUrl = String(env.APP_URL || DEFAULT_APP_URL).replace(/\/$/, "");

  let returnPath = String(body?.return_path || "");
  if (!/^\/[A-Za-z0-9_\-\/]{0,100}$/.test(returnPath) || returnPath.includes("//")) returnPath = "/";

  const res = await saspay(env, "POST", "/checkout-sessions", {
    amount: amount.toFixed(2),
    currency: "XOF",
    description: `Abonnement Digitelio AI ${PLANS[plan].name}${promo.promo ? ` (Black Friday -${BLACK_FRIDAY.percent} %)` : ""}`,
    customer_email: user.email,
    customer_name: user.full_name || user.email,
    return_url: `${appUrl}${returnPath}?paiement=${paymentId}`,
    metadata: { payment_id: paymentId },
  });
  const resBody = await res.json().catch(() => null);
  const data = resBody?.data ?? resBody;

  if (!res.ok || !data?.checkout_url || !data?.id) {
    console.error("SasPay checkout refusé", res.status, JSON.stringify(resBody));
    return json({ error: "Impossible de créer le paiement. Réessayez dans un instant." }, 502);
  }

  await env.DB.prepare(
    `INSERT INTO payments (id, user_id, plan, amount, currency, session_id, checkout_url, status)
     VALUES (?, ?, ?, ?, 'XOF', ?, ?, 'PENDING')`
  )
    .bind(paymentId, auth.sub, plan, amount, data.id, data.checkout_url)
    .run();

  return json({ checkout_url: data.checkout_url, payment_id: paymentId });
}

export async function handleVerifyPayment(request, env) {
  const auth = await getAuthenticatedUser(request, env);
  if (!auth) return json({ error: "Non authentifié." }, 401);

  const ref = new URL(request.url).searchParams.get("ref") || "";
  const p = await env.DB.prepare(
    "SELECT id, user_id, plan, amount, session_id, status FROM payments WHERE id = ? AND user_id = ?"
  )
    .bind(ref, auth.sub)
    .first();
  if (!p) return json({ error: "Paiement introuvable." }, 404);

  let status = p.status;
  if ((status === "PENDING" || status === "REVIEW") && p.session_id) {
    status = await checkPayment(env, p);
  }

  return json({ status, paid: status === "ACTIVATED", plan: p.plan });
}

export async function handleSaspayWebhook(request, env) {
  if (!env.SASPAY_WEBHOOK_SECRET || !env.SASPAY_API_KEY) {
    console.error("Webhook: secrets manquants");
    return json({ error: "Webhook non configuré." }, 500);
  }

  const rawBody = await request.text();
  const timestamp = request.headers.get("X-Webhook-Timestamp") || "";
  const signature = (request.headers.get("X-Webhook-Signature") || "").toLowerCase();

  let ts = Number(timestamp);
  if (ts > 1e12) ts = ts / 1000;
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > TOLERANCE_SECONDS) {
    console.error("Webhook: horodatage invalide", timestamp);
    return json({ error: "Horodatage invalide." }, 400);
  }

  const expected = await hmacHex(env.SASPAY_WEBHOOK_SECRET, `${timestamp}.${rawBody}`);
  if (!safeEqual(signature, expected)) {
    console.error("Webhook: signature invalide");
    return json({ error: "Signature invalide." }, 401);
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: "Corps invalide." }, 400);
  }

  const event = typeof payload?.event === "string" ? payload.event : "";
  const data = payload?.data ?? payload;
  console.log("Webhook reçu", event, "sale_id:", data?.metadata?.sale_id, "payment_id:", data?.metadata?.payment_id, "tx:", data?.id);

  if (!event.startsWith("transaction.")) return json({ received: true });

  try {
    // 1) Traitement direct via les métadonnées du webhook
    if (data?.metadata?.sale_id) {
      await handleSaspayProductWebhook(env, payload);
    } else if (data?.metadata?.payment_id) {
      const p = await env.DB.prepare(
        "SELECT id, user_id, plan, amount, session_id, status FROM payments WHERE id = ?"
      )
        .bind(data.metadata.payment_id)
        .first();
      if (p && ["PENDING", "REVIEW", "FAILED"].includes(p.status)) {
        await checkPayment(env, p, data.id || null);
      }
    }

    // 2) Filet de sécurité : réconcilie aussi les autres paiements en attente
    await Promise.allSettled([reconcilePending(env), reconcilePendingSales(env)]);
  } catch (err) {
    console.error("Webhook: échec du traitement", err?.message || err);
    // 500 : SasPay pourra retenter au lieu de croire que tout est traité
    return json({ error: "Traitement échoué." }, 500);
  }

  return json({ received: true });
}
