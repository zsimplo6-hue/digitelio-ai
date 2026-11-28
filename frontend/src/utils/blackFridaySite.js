import { useEffect, useState } from "react";

/* ===== Black Friday : seul endroit à modifier pour changer les dates ou le pourcentage =====
   Début : 28 novembre 2026, 00h00. Fin : 1er janvier 2027, 00h00 (heure d'Abidjan/Ouagadougou = UTC).
   Le prix réellement facturé est calculé côté serveur (worker/src/utils/blackFridayServeur.js) avec les mêmes dates. */
export const BLACK_FRIDAY = {
  start: Date.UTC(2026, 10, 28, 0, 0, 0),
  end: Date.UTC(2027, 0, 1, 0, 0, 0),
  percent: 40,
};

export const BASE_PRICES = { pro: 5000, business: 13000 };

export function isBlackFriday(now = Date.now()) {
  return now >= BLACK_FRIDAY.start && now < BLACK_FRIDAY.end;
}

export function priceFor(plan, now = Date.now()) {
  const base = BASE_PRICES[plan];
  if (base == null) return null;
  const promo = isBlackFriday(now);
  const amount = promo ? Math.round((base * (100 - BLACK_FRIDAY.percent)) / 100) : base;
  return { base, amount, promo, percent: promo ? BLACK_FRIDAY.percent : 0 };
}

/* 5000 -> "5 000" */
export function fmtFcfa(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/* Se met à jour tout seul : à minuit le 1er janvier, les prix normaux reviennent sans recharger la page.
   live = true : met aussi à jour le compte à rebours (sinon la page ne se redessine que si la promo démarre ou s'arrête). */
export function useBlackFriday(tickMs = 15000, live = false) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      const n = Date.now();
      setNow((prev) => (live || isBlackFriday(n) !== isBlackFriday(prev) ? n : prev));
    }, tickMs);
    return () => clearInterval(id);
  }, [tickMs, live]);
  return { active: isBlackFriday(now), now, msLeft: Math.max(0, BLACK_FRIDAY.end - now) };
}

/* Charge l'affiche (fichier lourd) à la demande, une seule fois : le reste du site n'est pas alourdi */
export function useBlackFridayPoster() {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let alive = true;
    import("./blackFridayPoster.js")
      .then((m) => alive && setSrc(m.default))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return src;
}
