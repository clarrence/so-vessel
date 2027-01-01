/* pot.js: "darkling" is a film of its own, live, full screen: the night, a pot of dust, the bench's ironwork (pot/splat-stage.js).
   Until darkling we have been looking into the kaleidoscope. As it begins, an arm lowers the kaleidoscope from the eye:
   the film draws the tube itself, with this page's own picture seen through its eyepiece, and when it has gone we are in the night.
   At the song's end it is raised to the eye again.
   The lowering begins in the last seconds of the song before, so it is that song's picture in the eyepiece, and darkling starts as the tube leaves.
   so.js calls Pot.step(on, songSeconds, dt, soon, lead) every frame (soon: the song before is playing; lead: its seconds left), Pot.saw(canvas) after each picture it draws, and asks Pot.covers() whether to draw at all. */
window.Pot = (() => {
  'use strict';
  const glass = document.getElementById('glass'), LOWER = 3.6, RAISE = 2.8, KEEP = 40;
  let cv = null, stage = null, opening = false, ready = false, want = false, state = 'up', u = 0, idle = 0, scripts = null, n = 0, at = 0;
  // the film's code is only fetched when darkling is near
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const code = () => scripts || (scripts = (window.SplatStage ? Promise.resolve() : script('pot/eye.js?v=20270101-fresh2').then(() => script('pot/splat-stage.js?v=20270101-fresh2'))).catch(e => { scripts = null; throw e; }));
  function open() {
    if (cv || opening) return; opening = true;
    code().then(() => {
      const c = document.createElement('canvas'); c.id = 'pot'; c.setAttribute('aria-hidden', 'true');
      c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;opacity:0;background:#04050C';
      document.body.insertBefore(c, glass);                                   // under the glass, which stays on top (unseen) to take every touch as before
      return window.SplatStage.mount(c, { base: 'pot/', flight: 'score' }).then(s => {
        stage = s; cv = c; opening = false; s.rest(true);
        Promise.race([s.ready || Promise.resolve(), new Promise(r => setTimeout(r, 20000))]).then(() => { ready = true; });
      });
    }).catch(() => { opening = false; });
  }
  function close() { if (stage) { try { stage.destroy(); } catch (e) { } stage = null; } if (cv) cv.remove(); cv = null; ready = false; state = 'up'; u = 0; show(1); }
  // the page's own canvas: seen, or unseen but still there for touches
  function show(k) { if (k >= 1 && state === 'up') { glass.style.opacity = ''; setTimeout(() => { if (state === 'up') glass.style.transition = ''; }, 60); } else { glass.style.transition = 'none'; glass.style.opacity = String(Math.max(0, Math.min(1, k))); } }
  const veil = () => show(1 - (u - .012) / .05);      // over the first twentieth of the move the page's picture gives way to the film's drawing of the same picture
  return {
    step(on, time, dt, soon, lead) {
      dt = Math.min(.1, dt || .016); want = on; const early = !on && soon && lead <= LOWER + .15; if (early) time = 0; on = on || early;
      if (on || soon) { open(); idle = 0; } else if (stage && state === 'up' && (idle += dt) > KEEP) close();
      if (!stage) return;
      if (on && ready) stage.seek(at = time); else if (ready && state !== 'up') stage.seek(at);      // once the song has gone the film holds where it was, behind the tube coming back up
      if (state === 'up' && on && ready) { state = 'lowering'; u = 0; n = 0; cv.style.opacity = '1'; stage.rest(false); if (stage.fromNight) stage.fromNight(); stage.seek(time); }
      else if (state === 'lowering') { if (++n < 3) u = 0;      /* the film draws the same picture for two frames before the page's own begins to go */
        else if (!on) state = 'raising'; else if ((u += dt / LOWER) >= 1) { u = 1; state = 'down'; stage.tube(-1); if (stage.blink) stage.blink(1.2); } veil(); }
      else if (state === 'down') { if (!on) { state = 'raising'; u = 1; } }
      else if (state === 'raising') { if (on) state = 'lowering'; else if ((u -= dt / RAISE) <= 0) { u = 0; state = 'up'; stage.tube(-1); stage.rest(true); cv.style.opacity = '0'; show(1); } else veil(); }
    },
    // the picture the page has just drawn is what is seen through the eyepiece
    saw(canvas) { if (stage && (state === 'lowering' || state === 'raising')) stage.tube(u, canvas); },
    covers: () => state === 'down',
    state: () => ({ state, u, ready })
  };
})();
