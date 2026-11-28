import BlackFridayPoster from "./BlackFridayPoster.jsx";
import { BASE_PRICES, BLACK_FRIDAY, fmtFcfa, priceFor, useBlackFriday } from "../utils/blackFridaySite.js";

const css = `
.bfc{max-width:540px;margin:28px auto 0;border-radius:26px;text-align:left;color:#fff;
  background:radial-gradient(120% 90% at 0% 0%,#1B1038 0%,#0A0A14 60%);border:1px solid rgba(250,204,21,.35);
  box-shadow:0 24px 60px -24px rgba(139,92,246,.6),0 0 0 1px rgba(255,255,255,.04) inset;animation:bfc-in .7s cubic-bezier(.2,.8,.2,1) both}
.bfc-poster{padding:22px 22px 6px}
.bfc-body{padding:22px}
.bfc-poster + .bfc-body{padding-top:14px}
.bfc-pill{display:inline-block;padding:5px 12px;border-radius:999px;font-size:.72rem;font-weight:800;letter-spacing:.08em;color:#FB923C;background:rgba(251,146,60,.14);border:1px solid rgba(251,146,60,.35)}
.bfc h3{margin:14px 0 8px;font-size:1.5rem;font-weight:800;line-height:1.2}
.bfc p.bfc-sub{margin:0 0 6px;font-size:.95rem;line-height:1.5;color:rgba(255,255,255,.65)}
.bfc-row{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding:18px 0;border-top:1px solid rgba(255,255,255,.1)}
.bfc-name{font-weight:800;font-size:1.05rem;margin-bottom:6px}
.bfc-old{font-size:.9rem;color:rgba(255,255,255,.55);text-decoration:line-through}
.bfc-new{margin-top:4px;font-size:1.9rem;font-weight:900;color:#FACC15;line-height:1.1}
.bfc-off{padding:5px 12px;border-radius:999px;font-size:.8rem;font-weight:800;color:#4ADE80;background:rgba(74,222,128,.12);border:1px solid rgba(74,222,128,.3);animation:bfc-pulse 1.8s ease-in-out infinite}
.bfc-urgent{display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0 14px;padding:10px 12px;border-radius:14px;font-size:.9rem;font-weight:700;color:#FECACA;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.4);animation:bfc-blink 1.6s ease-in-out infinite}
.bfc-urgent b{font-variant-numeric:tabular-nums;color:#fff}
.bfc-cta{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:16px;border:0;border-radius:18px;cursor:pointer;
  font-family:inherit;font-size:1.02rem;font-weight:900;text-decoration:none;color:#2B2308;
  background:linear-gradient(120deg,#FACC15,#FDE68A,#FACC15);background-size:220% 220%;
  animation:bfc-grad 3.5s ease infinite,bfc-throb 1.6s ease-in-out infinite;box-shadow:0 14px 34px -10px rgba(250,204,21,.85)}
.bfc-cta::after{content:"";position:absolute;top:0;left:0;width:35%;height:100%;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);animation:bfc-shine 2.8s ease-in-out infinite}
.bfc-arrow{display:inline-block;animation:bfc-nudge 1s ease-in-out infinite}
.bfc-foot{margin:14px 0 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.1);font-size:.8rem;line-height:1.5;color:rgba(255,255,255,.6)}
@keyframes bfc-in{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
@keyframes bfc-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
@keyframes bfc-blink{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.45)}50%{box-shadow:0 0 0 8px rgba(239,68,68,0)}}
@keyframes bfc-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes bfc-throb{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}
@keyframes bfc-shine{0%{transform:translateX(-160%) skewX(-20deg)}55%,100%{transform:translateX(380%) skewX(-20deg)}}
@keyframes bfc-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(7px)}}
@media (prefers-reduced-motion:reduce){.bfc,.bfc-off,.bfc-urgent,.bfc-cta,.bfc-cta::after,.bfc-arrow{animation:none!important}}
`;

function left(ms) {
  const s = Math.floor(ms / 1000);
  const p = (x) => String(x).padStart(2, "0");
  return `${Math.floor(s / 86400)} j ${p(Math.floor((s % 86400) / 3600))} h ${p(Math.floor((s % 3600) / 60))} min ${p(s % 60)} s`;
}

/* Fiche Black Friday : disparaît toute seule le 1er janvier 2027 à 00h00.
   poster : affiche animée en haut (true par défaut) · onCta / ctaHref : bouton « Profiter de l'offre » (facultatif) */
export default function BlackFridayCard({ poster = true, onCta, ctaHref }) {
  const { active, msLeft } = useBlackFriday(1000, true);
  if (!active) return null;

  const rows = [
    { key: "pro", label: "Pro" },
    { key: "business", label: "Business" },
  ];
  const ctaInner = (
    <>
      <span>Profiter de l'offre</span>
      <span className="bfc-arrow" aria-hidden="true">→</span>
    </>
  );

  return (
    <section className="bfc" aria-label="Offre Black Friday">
      <style>{css}</style>

      {poster && (
        <div className="bfc-poster">
          <BlackFridayPoster />
        </div>
      )}

      <div className="bfc-body">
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

        <div className="bfc-urgent" role="timer">
          <span aria-hidden="true">⏳</span>
          <span>L'offre se termine dans <b>{left(msLeft)}</b></span>
        </div>

        {onCta ? (
          <button type="button" className="bfc-cta" onClick={onCta}>{ctaInner}</button>
        ) : ctaHref ? (
          <a className="bfc-cta" href={ctaHref}>{ctaInner}</a>
        ) : null}

        <p className="bfc-foot">
          Offre valable jusqu'au 31 décembre 2026 à minuit. Le tarif normal reprend ensuite.
        </p>
      </div>
    </section>
  );
}
