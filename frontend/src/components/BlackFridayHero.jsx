import BlackFridayPoster from "./BlackFridayPoster.jsx";
import { BASE_PRICES, BLACK_FRIDAY, fmtFcfa, priceFor, useBlackFriday } from "../utils/blackFridaySite.js";

const css = `
.bfh{position:relative;overflow:hidden;color:#fff;background:radial-gradient(90% 120% at 15% 0%,#2A1068 0%,#0B0B26 55%,#070714 100%)}
.bfh::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(500px 300px at 85% 30%,rgba(250,204,21,.18),transparent 70%),radial-gradient(420px 260px at 10% 90%,rgba(139,92,246,.3),transparent 70%)}
.bfh-tick{position:relative;overflow:hidden;white-space:nowrap;background:linear-gradient(90deg,#DC2626,#F97316,#DC2626);background-size:200% 100%;animation:bfh-grad 6s linear infinite;color:#fff;font-weight:800;font-size:.82rem;letter-spacing:.04em}
.bfh-tick-track{display:inline-flex;padding:9px 0;animation:bfh-marq 22s linear infinite}
.bfh-tick-track span{padding:0 26px}
.bfh-wrap{position:relative;max-width:1180px;margin:0 auto;padding:36px 20px 44px;display:grid;gap:30px;align-items:center}
@media (min-width:860px){.bfh-wrap{grid-template-columns:1.1fr .9fr;gap:48px;padding:52px 28px 60px}}
.bfh-pill{display:inline-block;padding:6px 14px;border-radius:999px;font-size:.75rem;font-weight:800;letter-spacing:.1em;color:#FB923C;background:rgba(251,146,60,.14);border:1px solid rgba(251,146,60,.4);animation:bfh-blink 1.6s ease-in-out infinite}
.bfh h2{margin:16px 0 12px;font-size:2.1rem;line-height:1.1;font-weight:900}
@media (min-width:860px){.bfh h2{font-size:3rem}}
.bfh-gold{background:linear-gradient(90deg,#FACC15,#FDE68A,#F97316,#FACC15);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:bfh-grad 4s linear infinite}
.bfh-sub{margin:0 0 22px;max-width:34rem;font-size:1.02rem;line-height:1.6;color:rgba(255,255,255,.75)}
.bfh-prices{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px;max-width:30rem}
.bfh-p{padding:14px 12px;border-radius:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16)}
.bfh-p small{display:block;font-size:.78rem;opacity:.75;margin-bottom:4px}
.bfh-old{display:block;font-size:.85rem;text-decoration:line-through;opacity:.55}
.bfh-new{display:block;font-size:1.55rem;font-weight:900;color:#FACC15;line-height:1.15}
.bfh-count{display:flex;gap:8px;margin-bottom:22px}
.bfh-count div{min-width:62px;padding:8px 6px;border-radius:14px;text-align:center;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.45)}
.bfh-count b{display:block;font-size:1.3rem;font-variant-numeric:tabular-nums}
.bfh-count span{font-size:.62rem;text-transform:uppercase;letter-spacing:.06em;opacity:.8}
.bfh-btns{display:flex;flex-wrap:wrap;gap:12px}
.bfh-cta{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:10px;padding:17px 30px;border-radius:18px;text-decoration:none;
  font-weight:900;font-size:1.05rem;color:#2B2308;background:linear-gradient(120deg,#FACC15,#FDE68A,#FACC15);background-size:220% 220%;
  animation:bfh-grad 3.5s ease infinite,bfh-throb 1.5s ease-in-out infinite;box-shadow:0 16px 38px -10px rgba(250,204,21,.9)}
.bfh-cta::after{content:"";position:absolute;top:0;left:0;width:35%;height:100%;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent);animation:bfh-shine 2.6s ease-in-out infinite}
.bfh-arrow{display:inline-block;animation:bfh-nudge 1s ease-in-out infinite}
.bfh-ghost{display:inline-flex;align-items:center;justify-content:center;padding:17px 24px;border-radius:18px;text-decoration:none;font-weight:800;font-size:.98rem;color:#fff;border:1.5px solid rgba(255,255,255,.35);transition:background .25s,transform .25s}
.bfh-ghost:hover{background:rgba(255,255,255,.1);transform:translateY(-2px)}
.bfh-art{max-width:430px;width:100%;margin:0 auto}
.bfh-in{animation:bfh-rise .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes bfh-rise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes bfh-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes bfh-marq{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes bfh-blink{0%,100%{box-shadow:0 0 0 0 rgba(251,146,60,.5)}50%{box-shadow:0 0 0 9px rgba(251,146,60,0)}}
@keyframes bfh-throb{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes bfh-shine{0%{transform:translateX(-160%) skewX(-20deg)}55%,100%{transform:translateX(380%) skewX(-20deg)}}
@keyframes bfh-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(8px)}}
@media (prefers-reduced-motion:reduce){.bfh-tick,.bfh-tick-track,.bfh-pill,.bfh-gold,.bfh-cta,.bfh-cta::after,.bfh-arrow,.bfh-in{animation:none!important}}
`;

function parts(ms) {
  const s = Math.floor(ms / 1000);
  return { j: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/* Grand bandeau Black Friday en haut de l'accueil. Disparaît tout seul le 1er janvier 2027 à 00h00. */
export default function BlackFridayHero({ ctaHref = "/signup" }) {
  const { active, msLeft } = useBlackFriday(1000, true);
  if (!active) return null;

  const pro = priceFor("pro");
  const biz = priceFor("business");
  const t = parts(msLeft);
  const ticker = `🔥 BLACK FRIDAY -${BLACK_FRIDAY.percent} % · PRO ${fmtFcfa(pro.amount)} FCFA · BUSINESS ${fmtFcfa(biz.amount)} FCFA · JUSQU'AU 31 DÉCEMBRE`;

  return (
    <section className="bfh" aria-label="Offre Black Friday">
      <style>{css}</style>

      <div className="bfh-tick" aria-hidden="true">
        <div className="bfh-tick-track">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i}>{ticker}</span>
          ))}
        </div>
      </div>

      <div className="bfh-wrap">
        <div className="bfh-in">
          <span className="bfh-pill">🔥 BLACK FRIDAY 2026</span>
          <h2>
            <span className="bfh-gold">-{BLACK_FRIDAY.percent} %</span> sur tous les abonnements
          </h2>
          <p className="bfh-sub">
            Créez, publiez et vendez avec l'IA à prix réduit. Une offre exceptionnelle pour découvrir
            Digitelio AI, valable jusqu'au 31 décembre 2026 à minuit.
          </p>

          <div className="bfh-prices">
            <div className="bfh-p">
              <small>Plan Pro / mois</small>
              <span className="bfh-old">{fmtFcfa(BASE_PRICES.pro)} FCFA</span>
              <span className="bfh-new">{fmtFcfa(pro.amount)} FCFA</span>
            </div>
            <div className="bfh-p">
              <small>Plan Business / mois</small>
              <span className="bfh-old">{fmtFcfa(BASE_PRICES.business)} FCFA</span>
              <span className="bfh-new">{fmtFcfa(biz.amount)} FCFA</span>
            </div>
          </div>

          <div className="bfh-count" role="timer" aria-label="Temps restant">
            <div><b>{t.j}</b><span>jours</span></div>
            <div><b>{String(t.h).padStart(2, "0")}</b><span>heures</span></div>
            <div><b>{String(t.m).padStart(2, "0")}</b><span>min</span></div>
            <div><b>{String(t.s).padStart(2, "0")}</b><span>sec</span></div>
          </div>

          <div className="bfh-btns">
            <a href={ctaHref} className="bfh-cta">
              <span>Profiter de l'offre</span>
              <span className="bfh-arrow" aria-hidden="true">→</span>
            </a>
            <a href="#tarifs" className="bfh-ghost">Voir les tarifs</a>
          </div>
        </div>

        <div className="bfh-art">
          <BlackFridayPoster />
        </div>
      </div>
    </section>
  );
}
