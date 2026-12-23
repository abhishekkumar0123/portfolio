const scene = document.querySelector('.landscape-shell');
const hero = document.querySelector('.hero');
const nameButton = document.querySelector('.name-button');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const topbar = document.querySelector('.topbar');
if (topbar && !motionPreference.matches) {
  topbar.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const bounds = topbar.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    topbar.style.setProperty('--glass-x', x.toFixed(1) + '%');
    topbar.style.setProperty('--glass-y', y.toFixed(1) + '%');
  }, { passive:true });
  topbar.addEventListener('pointerleave', () => {
    topbar.style.setProperty('--glass-x', '50%');
    topbar.style.setProperty('--glass-y', '50%');
    topbar.style.setProperty('--glass-width', '0%');
  });
}
let baseX = 0, baseY = 0, hoverX = 0, hoverY = 0, currentX = 0, currentY = 0;
let drag = null, dragged = false, frame = 0;
const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

function animateScene() {
  const x = motionPreference.matches ? 0 : clamp(baseX + hoverX, 17);
  const y = motionPreference.matches ? 0 : clamp(baseY + hoverY, 26);
  currentX += (x - currentX) * .12;
  currentY += (y - currentY) * .12;
  scene.style.setProperty('--rotate-x', currentX.toFixed(3) + 'deg');
  scene.style.setProperty('--rotate-y', currentY.toFixed(3) + 'deg');
  scene.style.setProperty('--parallax-x', (-currentY * .65) + 'px');
  scene.style.setProperty('--parallax-y', (currentX * .8) + 'px');
  if (Math.abs(x - currentX) > .015 || Math.abs(y - currentY) > .015) {
    frame = requestAnimationFrame(animateScene);
  } else {
    frame = 0;
  }
}
function renderScene() { if (!frame) frame = requestAnimationFrame(animateScene); }
hero.addEventListener('pointermove', event => {
  if (motionPreference.matches) return;
  const rect = scene.getBoundingClientRect();
  if (drag && event.pointerId === drag.id) {
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) dragged = true;
    if (dragged) {
      baseY = clamp(drag.baseY + dx * .10, 24);
      baseX = clamp(drag.baseX - dy * .10, 15);
      hoverX = hoverY = 0;
    }
  } else if (event.pointerType === 'mouse') {
    hoverY = ((event.clientX - rect.left) / rect.width - .5) * 9;
    hoverX = -((event.clientY - rect.top) / Math.min(rect.height, window.innerHeight) - .5) * 6;
  }
  renderScene();
}, { passive:true });
hero.addEventListener('pointerdown', event => {
  if (motionPreference.matches || event.button !== 0 || event.target.closest('button:not(.name-button), a')) return;
  dragged = false;
  drag = { id:event.pointerId, x:event.clientX, y:event.clientY, baseX, baseY };
  (event.target.closest('.name-button') || hero).setPointerCapture(event.pointerId);
});
function finishDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  drag = null;
  renderScene();
}
hero.addEventListener('pointerup', finishDrag);
hero.addEventListener('pointercancel', finishDrag);
hero.addEventListener('lostpointercapture', finishDrag);
hero.addEventListener('pointerleave', () => {
  hoverX = hoverY = 0;
  renderScene();
});
nameButton.addEventListener('click', event => {
  if (dragged) { dragged = false; event.preventDefault(); return; }
  nameButton.classList.remove('highlight');
  void nameButton.offsetWidth;
  nameButton.classList.add('highlight');
});
nameButton.addEventListener('animationend', event => {
  if (event.animationName === 'name-glint') nameButton.classList.remove('highlight');
});
function resetView() {
  baseX = baseY = hoverX = hoverY = 0;
  renderScene();
}
document.querySelector('#reset-view').addEventListener('click', resetView);
nameButton.addEventListener('keydown', event => {
  const directions = { ArrowLeft:[0,-4], ArrowRight:[0,4], ArrowUp:[4,0], ArrowDown:[-4,0] };
  if (event.key === 'Escape') { resetView(); return; }
  if (motionPreference.matches || !directions[event.key]) return;
  event.preventDefault();
  const [x,y] = directions[event.key];
  baseX = clamp(baseX + x, 15);
  baseY = clamp(baseY + y, 24);
  renderScene();
});
motionPreference.addEventListener('change', resetView);

const mainNav = document.querySelector('.inline-nav');
if (mainNav && !motionPreference.matches) {
  const topbar = mainNav.closest('.topbar');
  const navItems = [...mainNav.querySelectorAll('.nav-item')];
  mainNav.addEventListener('pointermove', event => {
    if (motionPreference.matches || event.pointerType !== 'mouse') return;
    navItems.forEach(item => {
      const bounds = item.getBoundingClientRect();
      const distance = Math.hypot(
        event.clientX - (bounds.left + bounds.width / 2),
        event.clientY - (bounds.top + bounds.height / 2)
      );
      const influence = Math.max(0, 1 - distance / 170);
      item.style.setProperty('--nav-scale', (1 + influence * .22).toFixed(3));
      item.style.setProperty('--nav-lift', (-influence * 5).toFixed(1) + 'px');
    });
    const hoveredItem = event.target.closest('.nav-item');
    if (hoveredItem) {
      const row = topbar.getBoundingClientRect();
      const bounds = hoveredItem.getBoundingClientRect();
      const lensWidth = Math.min(32, Math.max(8, bounds.width / row.width * 240));
      topbar.style.setProperty('--glass-width', lensWidth.toFixed(1) + '%');
    } else {
      topbar.style.setProperty('--glass-width', '0%');
    }
  }, { passive:true });
  mainNav.addEventListener('pointerleave', () => {
    navItems.forEach(item => {
      item.style.setProperty('--nav-scale', '1');
      item.style.setProperty('--nav-lift', '0px');
    });
    topbar.style.setProperty('--glass-width', '0%');
  });
  mainNav.addEventListener('focusin', event => {
    const item = event.target.closest('.nav-item');
    if (!item) return;
    const row = topbar.getBoundingClientRect();
    const bounds = item.getBoundingClientRect();
    topbar.style.setProperty('--glass-x', (((bounds.left + bounds.width / 2 - row.left) / row.width) * 100).toFixed(1) + '%');
    topbar.style.setProperty('--glass-y', (((bounds.top + bounds.height / 2 - row.top) / row.height) * 100).toFixed(1) + '%');
    topbar.style.setProperty('--glass-width', Math.min(32, Math.max(8, bounds.width / row.width * 240)).toFixed(1) + '%');
  });
  mainNav.addEventListener('focusout', event => {
    if (!mainNav.contains(event.relatedTarget)) {
      topbar.style.setProperty('--glass-x', '50%');
      topbar.style.setProperty('--glass-y', '50%');
      topbar.style.setProperty('--glass-width', '0%');
    }
  });
}

const proximityGroups = [
  { selector:'.hero-footer', items:'.text-button', radius:125, growth:.1 },
  { selector:'.skill-nodes', items:'.skill-node', radius:130, growth:.12 },
  { selector:'.project-grid', items:'.project-card', radius:210, growth:.06 },
  { selector:'.nexus-subnav', items:'a', radius:145, growth:.12 },
  { selector:'.nexus-cards', items:'.nexus-card', radius:220, growth:.055 },
  { selector:'.archive-filters', items:'button', radius:145, growth:.12 },
  { selector:'.contact-layout', items:'.action-button', radius:170, growth:.1 },
  { selector:'.arcade-preview', items:'.play-button', radius:180, growth:.12 },
  { selector:'.arcade-controls', items:'button', radius:145, growth:.12 },
  { selector:'.detail-content', items:'#detail-next', radius:150, growth:.1 },
  { selector:'.project-inspector', items:'#inspect-open', radius:140, growth:.1 },
  { selector:'.paper-map', items:'.map-place', radius:130, growth:.1 },
  { selector:'.corridor-tools', items:'button', radius:145, growth:.1 },
  { selector:'.game-header-actions', items:'button', radius:130, growth:.1 },
  { selector:'.overlay-actions', items:'button', radius:130, growth:.1 },
  { selector:'.game-work-nav', items:'button', radius:150, growth:.1 }
];
let activeProximityGroup = null;
function resetProximityGroup() {
  if (!activeProximityGroup) return;
  activeProximityGroup.items.forEach(item => item.style.removeProperty('--proximity-scale'));
  activeProximityGroup = null;
}
if (!motionPreference.matches) {
  document.addEventListener('pointermove', event => {
    if (motionPreference.matches) {
      resetProximityGroup();
      return;
    }
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const match = proximityGroups
      .map(config => ({ config, group:event.target.closest(config.selector) }))
      .find(entry => entry.group);
    if (!match) {
      resetProximityGroup();
      return;
    }
    if (activeProximityGroup?.group !== match.group) resetProximityGroup();
    const items = [...match.group.querySelectorAll(match.config.items)];
    items.forEach(item => {
      if (!item.getClientRects().length) return;
      item.classList.add('proximity-magnify');
      const bounds = item.getBoundingClientRect();
      const distance = Math.hypot(
        event.clientX - (bounds.left + bounds.width / 2),
        event.clientY - (bounds.top + bounds.height / 2)
      );
      const influence = Math.max(0, 1 - distance / match.config.radius);
      item.style.setProperty('--proximity-scale', (1 + influence * match.config.growth).toFixed(3));
    });
    activeProximityGroup = { group:match.group, items };
  }, { passive:true });
  document.addEventListener('pointerout', event => {
    if (!activeProximityGroup?.group.contains(event.target)) return;
    if (event.relatedTarget instanceof Node && activeProximityGroup.group.contains(event.relatedTarget)) return;
    resetProximityGroup();
  });
  window.addEventListener('blur', resetProximityGroup);
}

const projects = [
  { id:'forma', title:'Forma Studio', description:'A concept for a clean, editorial studio website. The design pairs a bold visual identity with a responsive project gallery and simple navigation.', tags:['Web design','Art direction','Front-end'] },
  { id:'atlas', title:'Atlas Dashboard', description:'A concept for a data dashboard that helps teams explore key metrics through clear visual hierarchy, useful filters, and accessible charts.', tags:['Product design','Dashboard','Prototyping'] },
  { id:'orbit', title:'Orbit Mobile', description:'A mobile app concept focused on smooth onboarding and a focused daily experience. The interface uses reusable components and clear interaction states.', tags:['Mobile UX','UI design','Design systems'] }
];
const panel = document.querySelector('#detail-panel');
const next = document.querySelector('#detail-next');
let projectIndex = 0;
let lastTrigger;
function showDetail(kind, index = 0) {
  const experience = kind === 'experience';
  projectIndex = index;
  document.querySelector('#detail-kicker').textContent = experience ? 'Profile' : 'Project overview';
  document.querySelector('#detail-title').textContent = experience ? 'Experience' : projects[index].title;
  const body = document.querySelector('#detail-body');
  const description = document.createElement('p');
  description.textContent = experience
    ? 'I’m Abhishek Kumar, a UI developer and UX designer. I bring interface design and front-end development together to create clear, engaging digital products. My approach starts with the user and carries through to the smallest interaction.'
    : projects[index].description;
  const tags = document.createElement('div');
  tags.className = 'skills';
  const values = experience ? ['Interface design','UX design','Prototyping','Front-end development','Responsive design'] : projects[index].tags;
  tags.append(...values.map(value => {
    const tag = document.createElement('span');
    tag.textContent = value;
    return tag;
  }));
  if (experience) {
    body.replaceChildren(description, tags);
  } else {
    const art = document.querySelector('[data-project="' + projects[index].id + '"] .project-art').cloneNode(true);
    art.classList.add('detail-art');
    body.replaceChildren(art, description, tags);
  }
  next.hidden = experience;
  panel.scrollTop = 0;
  if (!panel.open) panel.showModal();
}
document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
  lastTrigger = button;
  showDetail('project', projects.findIndex(project => project.id === button.dataset.project));
}));
document.addEventListener('portfolio:open-project', event => {
  const index = projects.findIndex(project => project.id === event.detail.id);
  if (index < 0) return;
  lastTrigger = event.detail.trigger;
  showDetail('project', index);
});
document.querySelectorAll('[data-open="experience"], .profile-button').forEach(button => button.addEventListener('click', () => {
  lastTrigger = button;
  showDetail('experience');
}));
document.querySelector('.back-button').addEventListener('click', () => panel.close());
panel.addEventListener('close', () => { if (lastTrigger) lastTrigger.focus({preventScroll:true}); });
next.addEventListener('click', () => showDetail('project', (projectIndex + 1) % projects.length));
document.querySelectorAll('.inline-nav a').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.inline-nav a').forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current','page');
  });
});
