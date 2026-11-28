import { BLACK_FRIDAY, useBlackFridayPoster } from "../utils/blackFridaySite.js";

const css = `
.bfp{position:relative;width:100%;aspect-ratio:860/897;isolation:isolate}
.bfp-glow{position:absolute;inset:-16px;z-index:-1;border-radius:34px;background:radial-gradient(closest-side,rgba(250,204,21,.55),rgba(139,92,246,.4) 60%,transparent);filter:blur(22px);animation:bfp-glow 2.6s ease-in-out infinite}
.bfp-ring{position:relative;height:100%;overflow:hidden;border-radius:28px;padding:3px;animation:bfp-float 5s ease-in-out infinite}
.bfp-ring::before{content:"";position:absolute;inset:-60%;background:conic-gradient(#FACC15,#8B5CF6,#3B82F6,#EF4444,#FACC15);animation:bfp-spin 5s linear infinite}
.bfp-frame{position:relative;height:100%;overflow:hidden;border-radius:25px;background:#0B0B26}
.bfp-img{display:block;width:100%;height:100%;object-fit:cover;animation:bfp-zoom 9s ease-in-out infinite;transform-origin:50% 60%}
.bfp-ph{width:100%;height:100%;background:linear-gradient(120deg,#0B0B26,#1B1038,#0B0B26);background-size:200% 100%;animation:bfp-load 1.4s linear infinite}
.bfp-shine{position:absolute;top:0;left:0;width:30%;height:100%;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);animation:bfp-shine 3.8s ease-in-out infinite}
.bfp-spark{position:absolute;width:7px;height:7px;border-radius:50%;background:#FDE68A;box-shadow:0 0 12px #FACC15;pointer-events:none;animation:bfp-twinkle 2.2s ease-in-out infinite}
@keyframes bfp-glow{0%,100%{opacity:.55;transform:scale(.97)}50%{opacity:1;transform:scale(1.03)}}
@keyframes bfp-float{0%,100%{transform:translateY(0) rotate(-.4deg)}50%{transform:translateY(-8px) rotate(.4deg)}}
@keyframes bfp-spin{to{transform:rotate(360deg)}}
@keyframes bfp-zoom{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
@keyframes bfp-load{to{background-position:-200% 0}}
@keyframes bfp-shine{0%{transform:translateX(-180%) skewX(-20deg)}55%,100%{transform:translateX(420%) skewX(-20deg)}}
@keyframes bfp-twinkle{0%,100%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.5)}}
@media (prefers-reduced-motion:reduce){.bfp-glow,.bfp-ring,.bfp-ring::before,.bfp-img,.bfp-ph,.bfp-shine,.bfp-spark{animation:none!important}}
`;

const SPARKS = [
  { top: "10%", left: "8%", d: "0s" }, { top: "16%", left: "90%", d: ".5s" },
  { top: "46%", left: "4%", d: "1.1s" }, { top: "60%", left: "94%", d: "1.6s" },
  { top: "34%", left: "52%", d: ".3s" }, { top: "82%", left: "20%", d: "1.9s" },
];

/* Affiche Black Friday animée : flottement, halo doré qui pulse, bordure lumineuse tournante, reflet, étincelles */
export default function BlackFridayPoster() {
  const src = useBlackFridayPoster();
  return (
    <div className="bfp">
      <style>{css}</style>
      <div className="bfp-glow" aria-hidden="true" />
      <div className="bfp-ring">
        <div className="bfp-frame">
          {src ? (
            <img
              className="bfp-img"
              src={src}
              alt={`Black Friday : -${BLACK_FRIDAY.percent}% sur les abonnements Digitelio AI`}
            />
          ) : (
            <div className="bfp-ph" />
          )}
          <span className="bfp-shine" aria-hidden="true" />
          {SPARKS.map((s, i) => (
            <span key={i} className="bfp-spark" style={{ top: s.top, left: s.left, animationDelay: s.d }} aria-hidden="true" />
          ))}
        </div>
      </div>
    </div>
  );
    }
      
