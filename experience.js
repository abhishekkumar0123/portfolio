import { projects } from './nexus-data.js';

function initExperience() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.append(progress);
  let scrollFrame = 0;
  function updateJourney() {
    scrollFrame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const ratio = max > 0 ? Math.max(0,Math.min(1,scrollY / max)) : 0;
    progress.style.setProperty('--reading-progress',ratio);
  }
  function queueJourney() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateJourney);
  }
  addEventListener('scroll',queueJourney,{passive:true});
  addEventListener('resize',()=>{
    queueJourney();
  },{passive:true});
  addEventListener('hashchange',queueJourney);
  queueJourney();

  // Filter the existing project archive using its actual project categories.
  const archive = document.querySelector('#project-archive');
  const grid = document.querySelector('#nexus-projects');
  if (archive && grid) {
    const cards = [...grid.querySelectorAll('.nexus-card')];
    const categories = [...new Set(projects.map(project => project.kind))];
    const toolbar = document.createElement('div');
    toolbar.className = 'archive-toolbar';
    const filters = document.createElement('div');
    filters.className = 'archive-filters';
    filters.setAttribute('role','group');
    filters.setAttribute('aria-label','Filter projects');
    const count = document.createElement('span');
    count.className = 'archive-count';
    count.setAttribute('aria-live','polite');
    const options = ['All projects',...categories];
    const buttons = options.map((label,index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label;
      button.setAttribute('aria-pressed',String(index === 0));
      button.addEventListener('click',() => {
        let shown = 0;
        cards.forEach((card,i) => {
          const matches = index === 0 || projects[i]?.kind === label;
          card.hidden = !matches;
          if (matches) {
            shown++;
            if (!motion.matches && card.animate) {
              card.animate(
                [{opacity:.45,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],
                {duration:300,delay:(shown-1)*45,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'}
              );
            }
          }
        });
        buttons.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
        count.textContent = shown + ' / ' + cards.length + ' projects';
        queueJourney();
      });
      filters.append(button); return button;
    });
    count.textContent = cards.length + ' / ' + cards.length + ' projects';
    toolbar.append(filters,count);
    grid.before(toolbar);
  }

  // Let the artwork itself open the same overview or reference as its action.
  document.querySelectorAll('.nexus-card').forEach(card => {
    const image = card.querySelector('.card-preview');
    if (!image) return;
    const overview = card.querySelector('button.nexus-action');
    const reference = card.querySelector('a.nexus-action');
    const visual = document.createElement(overview ? 'button' : 'a');
    visual.className = 'card-visual';
    if (overview) {
      visual.type = 'button';
      visual.setAttribute('aria-label',overview.getAttribute('aria-label') || 'Open ' + image.alt.replace(' concept artwork','') + ' overview');
      visual.addEventListener('click',() => overview.click());
    } else if (reference) {
      visual.href = reference.href; visual.target = '_blank'; visual.rel = 'noopener noreferrer';
      visual.setAttribute('aria-label',reference.getAttribute('aria-label') || reference.textContent);
    } else return;
    const cue = document.createElement('span');
    cue.className = 'visual-cue';
    cue.setAttribute('aria-hidden','true');
    cue.textContent = overview ? 'Open overview ↗' : 'Visit website ↗';
    image.before(visual); visual.append(image,cue);
    visual.addEventListener('pointermove',event => {
      if (motion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      const rect = visual.getBoundingClientRect();
      const x = Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
      const y = Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
      visual.style.setProperty('--spot-x',(x*100)+'%');
      visual.style.setProperty('--spot-y',(y*100)+'%');
      visual.style.setProperty('--tilt-x',((x-.5)*3)+'deg');
      visual.style.setProperty('--tilt-y',((.5-y)*3)+'deg');
    },{passive:true});
    visual.addEventListener('pointerleave',() => {
      ['--spot-x','--spot-y','--tilt-x','--tilt-y'].forEach(p => visual.style.removeProperty(p));
    });
  });


}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',initExperience,{once:true});
else initExperience();
