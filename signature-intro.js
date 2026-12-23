const intro = document.querySelector('#signature-intro');
const root = document.documentElement;
const skipButton = intro?.querySelector('.signature-skip');

if (intro && root.classList.contains('signature-intro-pending')) {
  const pen = intro.querySelector('.signature-pen');
  const strokes = [...intro.querySelectorAll('.write-stroke')];
  let closing = false;
  let finishTimer;

  function finishIntro() {
    if (closing) return;
    closing = true;
    window.clearTimeout(finishTimer);
    intro.classList.add('is-exiting');
    root.classList.remove('signature-intro-pending');

    window.setTimeout(() => {
      if (typeof intro.close === 'function') intro.close();
      else intro.removeAttribute('open');
    }, 740);
  }

  function positionPen(path, distance, pathLength) {
    const point = path.getPointAtLength(distance);
    const before = path.getPointAtLength(Math.max(0, distance - 1));
    const after = path.getPointAtLength(Math.min(pathLength, distance + 1));
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    pen.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
  }

  function drawStroke(path, pathLength, totalLength, completedLength) {
    return new Promise(resolve => {
      const duration = Math.max(130, pathLength / 680 * 1000);
      const startedAt = performance.now();

      function drawFrame(now) {
        if (closing) {
          resolve();
          return;
        }

        const progress = Math.min(1, (now - startedAt) / duration);
        const distance = pathLength * progress;
        positionPen(path, distance, pathLength);
        path.style.strokeDashoffset = String(pathLength - distance);
        intro.style.setProperty('--signature-progress', String((completedLength + distance) / totalLength));

        if (progress < 1) requestAnimationFrame(drawFrame);
        else {
          path.style.strokeDashoffset = '0';
          resolve();
        }
      }

      requestAnimationFrame(drawFrame);
    });
  }

  async function writeSignature() {
    if (!pen || strokes.length === 0) {
      finishIntro();
      return;
    }

    const lengths = strokes.map(path => path.getTotalLength());
    const totalLength = lengths.reduce((sum, length) => sum + length, 0);
    let completedLength = 0;
    pen.classList.add('is-visible');

    for (let index = 0; index < strokes.length; index += 1) {
      if (closing) return;
      const path = strokes[index];
      const pathLength = lengths[index];
      path.style.strokeDasharray = String(pathLength);
      path.style.strokeDashoffset = String(pathLength);

      if (index > 0) {
        pen.classList.add('is-lifted');
        positionPen(path, 0, pathLength);
        await new Promise(resolve => window.setTimeout(resolve, 120));
        if (closing) return;
        pen.classList.remove('is-lifted');
        await new Promise(resolve => window.setTimeout(resolve, 80));
      } else {
        positionPen(path, 0, pathLength);
      }

      await drawStroke(path, pathLength, totalLength, completedLength);
      completedLength += pathLength;
    }

    await new Promise(resolve => window.setTimeout(resolve, 420));
    finishIntro();
  }

  intro.addEventListener('cancel', event => {
    event.preventDefault();
    finishIntro();
  });
  skipButton?.addEventListener('click', finishIntro);

  if (typeof intro.showModal === 'function') intro.showModal();
  else intro.setAttribute('open', '');

  intro.classList.add('is-writing');
  skipButton?.focus({ preventScroll:true });
  finishTimer = window.setTimeout(finishIntro, 9000);
  writeSignature();
}
