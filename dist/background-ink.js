// Flowing ink lines sit behind each section's content.
(() => {
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces = [...document.querySelectorAll('.landscape-shell, .corridor-section, .arcade-section, .nexus-section, .contact-section')];
  const layers = surfaces.map(section => {
    const layer = document.createElement('div');
    layer.className = 'flow-background';
    layer.setAttribute('aria-hidden','true');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    layer.append(canvas);
    section.prepend(layer);
    section.classList.add('flow-surface');
    return {section,layer,canvas,ctx,width:0,height:0};
  }).filter(item => item.ctx);
  let frame = 0, last = 0, strength = 0, wanted = 0;
  let x = innerWidth / 2, y = innerHeight / 2, targetX = x, targetY = y;
  function requestDraw() {
    if (!frame && !reduced.matches) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const dt = Math.min(40, last ? now - last : 16);
    last = now;
    const ease = 1 - Math.exp(-dt / 115);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    strength += (wanted - strength) * (1 - Math.exp(-dt / 210));
    for (const item of layers) {
      const rect = item.canvas.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight || !rect.width || !rect.height) continue;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      if (item.width !== rect.width || item.height !== rect.height || item.ratio !== ratio) {
        item.width = rect.width; item.height = rect.height; item.ratio = ratio;
        item.canvas.width = Math.round(rect.width * ratio);
        item.canvas.height = Math.round(rect.height * ratio);
        item.ctx.setTransform(ratio,0,0,ratio,0,0);
      }
      const ctx = item.ctx;
      const w = rect.width, h = rect.height;
      const px = x - rect.left, py = y - rect.top;
      const scroll = scrollY * .002;
      ctx.clearRect(0,0,w,h);
      for (let row = -3; row < h / 17 + 3; row++) {
        const base = row * 17;
        ctx.beginPath();
        for (let xx = -20; xx <= w + 20; xx += 16) {
          const flow = Math.sin(xx * .008 + row * .13 + scroll) * 9
            + Math.sin(xx * .004 - row * .08 - scroll * .5) * 7;
          const dx = xx - px, dy = base - py;
          const influence = Math.exp(-(dx*dx + dy*dy) / 38000);
          const bend = strength * 68 * influence * dy / (Math.abs(dy) + 48);
          const yy = base + flow + bend;
          if (xx === -20) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
        }
        ctx.strokeStyle = row % 4 === 0 ? 'rgba(148,86,45,.19)' : 'rgba(148,86,45,.105)';
        ctx.lineWidth = row % 4 === 0 ? 1 : .75;
        ctx.stroke();
      }
      for (let column = -3; column < w / 17 + 3; column++) {
        const base = column * 17;
        ctx.beginPath();
        for (let yy = -20; yy <= h + 20; yy += 16) {
          const flow = Math.sin(yy * .008 + column * .13 + scroll) * 9
            + Math.sin(yy * .004 - column * .08 - scroll * .5) * 7;
          const dx = base - px, dy = yy - py;
          const influence = Math.exp(-(dx*dx + dy*dy) / 38000);
          const bend = strength * 68 * influence * dx / (Math.abs(dx) + 48);
          const xx = base + flow + bend;
          if (yy === -20) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
        }
        ctx.strokeStyle = column % 4 === 0 ? 'rgba(148,86,45,.19)' : 'rgba(148,86,45,.105)';
        ctx.lineWidth = column % 4 === 0 ? 1 : .75;
        ctx.stroke();
      }
    }
    if (Math.abs(x-targetX) + Math.abs(y-targetY) > .4 || Math.abs(strength-wanted) > .005) requestDraw();
    else last = 0;
  }
  function reset() { wanted = 0; requestDraw(); }
  addEventListener('pointermove',event => {
    if (!finePointer.matches || reduced.matches || event.pointerType !== 'mouse') return;
    if (!wanted && strength < .01) { x = event.clientX; y = event.clientY; }
    targetX = event.clientX; targetY = event.clientY; wanted = 1;
    requestDraw();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',reset);
  addEventListener('blur',reset);
  addEventListener('scroll',requestDraw,{passive:true});
  addEventListener('resize',requestDraw,{passive:true});
  function preferenceChanged() {
    wanted = strength = 0;
    if (reduced.matches) {
      cancelAnimationFrame(frame); frame = 0; last = 0;
    } else requestDraw();
  }
  reduced.addEventListener('change',preferenceChanged);
  finePointer.addEventListener('change',preferenceChanged);
  requestDraw();
})();
