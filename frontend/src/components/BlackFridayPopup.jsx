import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BASE_PRICES, BLACK_FRIDAY, fmtFcfa, priceFor, useBlackFriday } from "../utils/blackFridaySite.js";

const KEY = "digitelio_bf2026_seen";

function seen(key) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}
function markSeen(key) {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    /* sans stockage : la fenêtre pourra réapparaître, sans gravité */
  }
}

const css = `
.bf-ov{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(6,6,24,.78);backdrop-filter:blur(6px);animation:bf-fade .35s ease both;overflow-y:auto}
.bf-card{position:relative;width:100%;max-width:430px;border-radius:26px;overflow:hidden;background:#0B0B26;color:#fff;
  box-shadow:0 0 0 1.5px rgba(250,204,21,.55),0 30px 80px -10px rgba(139,92,246,.7),0 0 90px rgba(250,204,21,.25);animation:bf-pop .7s cubic-bezier(.2,1.1,.3,1) both}
.bf-card::before{content:"";position:absolute;inset:-60%;z-index:0;pointer-events:none;background:conic-gradient(from 0deg,transparent,rgba(250,204,21,.28),transparent 30%,rgba(139,92,246,.3),transparent 60%);animation:bf-spin 9s linear infinite}
.bf-in{position:relative;z-index:1}
.bf-img{display:block;width:100%;height:auto;animation:bf-float 5s ease-in-out infinite}
.bf-x{position:absolute;top:10px;right:10px;z-index:3;width:36px;height:36px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:20px;line-height:1;cursor:pointer}
.bf-body{padding:16px 18px 20px;text-align:center}
.bf-msg{margin:0 0 12px;font-size:.95rem;line-height:1.4;color:rgba(255,255,255,.85)}
.bf-msg strong{color:#FACC15}
.bf-prices{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.bf-p{border-radius:14px;padding:10px 8px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}
.bf-p small{display:block;font-size:.75rem;opacity:.75}
.bf-old{display:block;font-size:.8rem;text-decoration:line-through;opacity:.6}
.bf-new{display:block;font-size:1.35rem;font-weight:800;color:#FACC15}
.bf-count{display:flex;justify-content:center;gap:8px;margin-bottom:14px}
.bf-count div{min-width:58px;padding:6px 4px;border-radius:10px;background:rgba(255,255,255,.08)}
.bf-count b{display:block;font-size:1.15rem;font-variant-numeric:tabular-nums}
.bf-count span{font-size:.62rem;text-transform:uppercase;letter-spacing:.05em;opacity:.7}
.bf-cta{position:relative;overflow:hidden;display:block;padding:14px;border-radius:16px;font-weight:800;text-decoration:none;color:#2B2308;
  background:linear-gradient(120deg,#FACC15,#FDE68A,#FACC15);background-size:220% 220%;animation:bf-grad 4s ease infinite;box-shadow:0 12px 30px -10px rgba(250,204,21,.8)}
.bf-cta::after{content:"";position:absolute;top:0;left:0;width:35%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);animation:bf-shine 3s ease-in-out infinite}
.bf-later{margin-top:10px;background:none;border:0;color:rgba(255,255,255,.6);font-size:.8rem;cursor:pointer;text-decoration:underline}
.bf-spark{position:absolute;z-index:2;width:6px;height:6px;border-radius:50%;background:#FACC15;box-shadow:0 0 10px #FACC15;animation:bf-twinkle 2.4s ease-in-out infinite;pointer-events:none}
@keyframes bf-fade{from{opacity:0}to{opacity:1}}
@keyframes bf-pop{0%{opacity:0;transform:translateY(40px) scale(.85) rotate(-1.5deg)}100%{opacity:1;transform:none}}
@keyframes bf-spin{to{transform:rotate(360deg)}}
@keyframes bf-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes bf-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
@keyframes bf-shine{0%{transform:translateX(-160%) skewX(-20deg)}55%,100%{transform:translateX(380%) skewX(-20deg)}}
@keyframes bf-twinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.4)}}
@media (prefers-reduced-motion:reduce){.bf-ov,.bf-card,.bf-card::before,.bf-img,.bf-cta,.bf-cta::after,.bf-spark{animation:none!important}}
`;

const SPARKS = [
  { top: "8%", left: "10%", d: "0s" }, { top: "18%", left: "88%", d: ".6s" },
  { top: "42%", left: "5%", d: "1.2s" }, { top: "55%", left: "93%", d: "1.8s" },
  { top: "30%", left: "50%", d: ".3s" },
];

function parts(ms) {
  const s = Math.floor(ms / 1000);
  return {
    j: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

/* `to` : page des abonnements (modifiable). `delay` : attente avant l'apparition. */
export default function BlackFridayPopup({ to = "/dashboard/abonnements", delay = 900, storageKey = KEY }) {
  const [open, setOpen] = useState(false);
  const [poster, setPoster] = useState("");
  const { active, msLeft } = useBlackFriday(open ? 1000 : 15000, open);

  // L'affiche (fichier lourd) n'est chargée qu'au moment d'ouvrir la fenêtre : le reste du site n'est pas alourdi
  useEffect(() => {
    if (!open || poster) return;
    let alive = true;
    import("../utils/blackFridayPoster.js")
      .then((m) => alive && setPoster(m.default))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open, poster]);

  useEffect(() => {
    if (!active || seen(storageKey)) return;
    const id = setTimeout(() => setOpen(true), delay);
    return () => clearTimeout(id);
  }, [active, delay, storageKey]);

  // La promo se termine pendant que la fenêtre est ouverte : elle disparaît toute seule
  if (!active || !open) return null;

  const close = () => {
    markSeen(storageKey);
    setOpen(false);
  };
  const t = parts(msLeft);
  const pro = priceFor("pro");
  const biz = priceFor("business");

  return (
    <div className="bf-ov" role="dialog" aria-modal="true" aria-label="Offre Black Friday" onClick={close}>
      <style>{css}</style>
      <div className="bf-card" onClick={(e) => e.stopPropagation()}>
        {SPARKS.map((s, i) => (
          <span key={i} className="bf-spark" style={{ top: s.top, left: s.left, animationDelay: s.d }} />
        ))}
        <button type="button" className="bf-x" onClick={close} aria-label="Fermer">×</button>
        <div className="bf-in">
          {poster && (
            <img
              className="bf-img"
              src={poster}
              alt={`Black Friday : -${BLACK_FRIDAY.percent}% sur les abonnements Digitelio AI`}
            />
          )}
          <div className="bf-body">
            <p className="bf-msg">
              C'est le <strong>Black Friday</strong> sur Digitelio AI : <strong>-{BLACK_FRIDAY.percent} %</strong> sur
              tous les abonnements jusqu'au 31 décembre.
            </p>
            <div className="bf-prices">
              <div className="bf-p">
                <small>Pro / mois</small>
                <span className="bf-old">{fmtFcfa(BASE_PRICES.pro)} FCFA</span>
                <span className="bf-new">{fmtFcfa(pro.amount)} FCFA</span>
              </div>
              <div className="bf-p">
                <small>Business / mois</small>
                <span className="bf-old">{fmtFcfa(BASE_PRICES.business)} FCFA</span>
                <span className="bf-new">{fmtFcfa(biz.amount)} FCFA</span>
              </div>
            </div>
            <div className="bf-count" aria-label="Temps restant">
              <div><b>{t.j}</b><span>jours</span></div>
              <div><b>{String(t.h).padStart(2, "0")}</b><span>heures</span></div>
              <div><b>{String(t.m).padStart(2, "0")}</b><span>min</span></div>
              <div><b>{String(t.s).padStart(2, "0")}</b><span>sec</span></div>
            </div>
            <Link to={to} onClick={close} className="bf-cta">Profiter de l'offre →</Link>
            <button type="button" className="bf-later" onClick={close}>Plus tard</button>
          </div>
        </div>
      </div>
    </div>
  );
  }
  
