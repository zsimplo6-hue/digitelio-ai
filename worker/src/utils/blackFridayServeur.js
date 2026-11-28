/* Black Friday côté serveur : c'est CE fichier qui décide du montant facturé (le navigateur n'est jamais cru).
   Garder les dates et le pourcentage identiques à frontend/src/utils/blackFridaySite.js. */
export const BLACK_FRIDAY = {
  start: Date.UTC(2026, 10, 28, 0, 0, 0),
  end: Date.UTC(2027, 0, 1, 0, 0, 0), // 1er janvier 2027 à 00h00 : tout redevient normal
  percent: 40,
};

export function isBlackFriday(now = Date.now()) {
  return now >= BLACK_FRIDAY.start && now < BLACK_FRIDAY.end;
}

/* baseAmount = prix normal du plan en FCFA. Retourne le montant à facturer maintenant. */
export function applyPromo(baseAmount, now = Date.now()) {
  const base = Number(baseAmount);
  if (!Number.isFinite(base) || base <= 0) return { amount: base, base, promo: false };
  if (!isBlackFriday(now)) return { amount: base, base, promo: false };
  return { amount: Math.round((base * (100 - BLACK_FRIDAY.percent)) / 100), base, promo: true };
}
  
