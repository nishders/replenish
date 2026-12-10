import type { CSSProperties } from 'react';

// First-visit intro ("loading protein" or "the shake", picked at random).
// The markup is part of every page but hidden; INTRO_SCRIPT (in <head>) shows it on the first page of a visit.
// All movement is plain CSS (motion.css), so it starts with the first paint and needs no extra JavaScript download.

export const INTRO_KEY = 'replenish-intro';

// Runs before the page is drawn. Picks an intro once per browser session (never in the admin area), and
// closes it on a click/tap, a key press or a scroll, or after 2.6s at the latest.
export const INTRO_SCRIPT = `(function(){try{
var d=document.documentElement,k='${INTRO_KEY}';
if(location.pathname.indexOf('/admin')===0||sessionStorage.getItem(k))return;
sessionStorage.setItem(k,'1');
d.setAttribute('data-intro',Math.random()<.5?'load':'shake');
var ev=['click','keydown','wheel','touchmove'],t;
function done(){d.removeAttribute('data-intro');clearTimeout(t);ev.forEach(function(e){removeEventListener(e,done,true)})}
ev.forEach(function(e){addEventListener(e,done,{capture:true,passive:true})});
t=setTimeout(done,2600);
}catch(e){}})();`;

const COUNTS = ['12g', '31g', '58g', '83g', '99g'];

// "the shake": each letter's little jitter, and (desktop) where it flies to and when it comes back.
const LETTERS = [
  { ch: 'r', jit: -3, fly: [-420, -210, -40], back: 1180 },
  { ch: 'e', jit: 4, fly: [-260, 230, 30], back: 1215 },
  { ch: 'p', jit: -2, fly: [-120, -260, -25], back: 1250 },
  { ch: 'l', jit: 3, fly: [60, 250, 50], back: 1285 },
  { ch: 'e', jit: -4, fly: [200, -230, -35], back: 1320 },
  { ch: 'n', jit: 2, fly: [360, 200, 25], back: 1520 },
  { ch: 'i', jit: -3, fly: [450, -180, 60], back: 1560 },
  { ch: 's', jit: 4, fly: [520, 140, -45], back: 1600 },
  { ch: 'h', jit: -2, fly: [300, 260, 35], back: 1640 },
];

function Letter({ ch, jit, fly, back }: (typeof LETTERS)[number]) {
  const vars = { '--dx': `${fly[0]}px`, '--dy': `${fly[1]}px`, '--r': `${fly[2]}deg`, '--back': `${back}ms` } as CSSProperties;
  return (
    <span className="mo-sh-l" style={vars}>
      <span style={{ transform: `rotate(${jit}deg)` }}>{ch}</span>
    </span>
  );
}

export function Intro() {
  return (
    <div className="mo-intro" aria-hidden="true">
      <div className="mo-ld">
        <div className="mo-ld-top">
          <span className="mo-ld-n mo-ld-n0">0g</span>
          {COUNTS.map((c, i) => (
            <span key={c} className={`mo-ld-n mo-ld-n${i + 1}`}>
              {c}
            </span>
          ))}
          <span className="mo-ld-zero">0g</span>
          <span className="mo-ld-done">done.</span>
        </div>
        <div className="mo-ld-bar">
          <div className="mo-ld-fill" />
        </div>
        <div className="mo-ld-label">loading protein...</div>
      </div>

      <div className="mo-sh">
        <div className="mo-sh-word">
          <span className="mo-sh-chunk mo-sh-a">
            {LETTERS.slice(0, 5).map((l, i) => (
              <Letter key={i} {...l} />
            ))}
          </span>
          <span className="mo-sh-chunk mo-sh-b">
            <span className="mo-sh-tilt">
              {LETTERS.slice(5).map((l, i) => (
                <Letter key={i} {...l} />
              ))}
            </span>
          </span>
        </div>
        <p className="mo-sh-sub">shake well before not drinking.</p>
      </div>

      {/* Any click on the intro closes it, so this button needs no handler of its own. Keys close it too. */}
      <button type="button" className="mo-skip" tabIndex={-1}>
        skip intro
      </button>
    </div>
  );
}
