import { BASE_PRICES, BLACK_FRIDAY, fmtFcfa, priceFor, useBlackFriday } from "../utils/blackFridaySite.js";

const css = `
.bfc{max-width:520px;margin:28px auto 0;padding:24px 22px;border-radius:26px;text-align:left;color:#fff;
  background:radial-gradient(120% 90% at 0% 0%,#1B1038 0%,#0A0A14 60%);border:1px solid rgba(250,204,21,.35);
  box-shadow:0 24px 60px -24px rgba(139,92,246,.6),0 0 0 1px rgba(255,255,255,.04) inset;animation:bfc-in .7s cubic-bezier(.2,.8,.2,1) both}
.bfc-pill{display:inline-block;padding:5px 12px;border-radius:999px;font-size:.72rem;font-weight:800;letter-spacing:.08em;color:#FB923C;background:rgba(251,146,60,.14);border:1px solid rgba(251,146,60,.35)}
.bfc h3{margin:14px 0 8px;font-size:1.5rem;font-weight:800;line-height:1.2}
.bfc p.bfc-sub{margin:0 0 6px;font-size:.95rem;line-height:1.5;color:rgba(255,255,255,.65)}
.bfc-row{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:18px 0;border-top:1px solid rgba(255,255,255,.1)}
.bfc-name{font-weight:800;font-size:1.05rem;margin-bottom:6px}
.bfc-old{font-size:.9rem;color:rgba(255,255,255,.55);text-decoration:line-through}
.bfc-new{margin-top:4px;font-size:1.9rem;font-weight:900;color:#FACC15;line-height:1.1}
.bfc-off{padding:5px 12px;border-radius:999px;font-size:.8rem;font-weight:800;color:#4ADE80;background:rgba(74,222,128,.12);border:1px solid rgba(74,222,128,.3);animation:bfc-pulse 1.8s ease-in-out infinite}
.bfc-foot{margin:4px 0 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.1);font-size:.8rem;line-height:1.5;color:rgba(255,255,255,.6)}
@keyframes bfc-in{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
@keyframes bfc-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@media (prefers-reduced-motion:reduce){.bfc,.bfc-off{animation:none}}
`;

/* Fiche Black Friday : disparaît toute seule le 1er janvier 2027 à 00h00 */
export default function BlackFridayCard() {
  const { active } = useBlackFriday();
  if (!active) return null;

  const rows = [
    { key: "pro", label: "Pro" },
    { key: "business", label: "Business" },
  ];

  return (
    <section className="bfc" aria-label="Offre Black Friday">
      <style>{css}</style>
      <span className="bfc-pill">BLACK FRIDAY 2026</span>
      <h3>-{BLACK_FRIDAY.percent} % sur les abonnements</h3>
      <p className="bfc-sub">Une offre exceptionnelle pour découvrir Digitelio AI à prix réduit.</p>

      {rows.map((r) => {
        const pr = priceFor(r.key);
        return (
          <div className="bfc-row" key={r.key}>
            <div>
              <div className="bfc-name">{r.label}</div>
              <div className="bfc-old">{fmtFcfa(BASE_PRICES[r.key])} FCFA / mois</div>
              <div className="bfc-new">{fmtFcfa(pr.amount)} FCFA</div>
            </div>
            <span className="bfc-off">-{BLACK_FRIDAY.percent} %</span>
          </div>
        );
      })}

      <p className="bfc-foot">
        Offre valable jusqu'au 31 décembre 2026 à minuit. Le tarif normal reprend ensuite.
      </p>
    </section>
  );
          }
