import { artFor } from './arcade.js?v=nexus';
import { contactEmail, projects, skillTracks, skillDescriptions, inspirations } from './nexus-data.js';

const $ = selector => document.querySelector(selector);
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
const storageKey = 'nexus-visitor-milestones';
let explored = new Set();
try { explored = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch {}
const milestones = [
  ['profile','Profile visitor','View the player profile.','◈'],
  ['skill','Skill explorer','Inspect a skill in the tree.','✦'],
  ['project','Project explorer','Open a project overview.','▣'],
  ['district','District explorer','Enter the Arcade world.','⌁']
];
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify([...explored])); } catch {}
}
function mark(key) {
  if (explored.has(key)) return;
  explored.add(key); save(); updateProgress();
}
function updateProgress() {
  const count = skillTracks.flatMap(t => t.skills).filter(s => explored.has('node:' + s)).length;
  $('#skill-progress').textContent = count + ' / ' + skillTracks.flatMap(t => t.skills).length + ' explored';
  document.querySelectorAll('.skill-track').forEach((track, index) => {
    const total = skillTracks[index].skills.filter(s => explored.has('node:' + s)).length;
    track.querySelector('progress').value = total;
    track.querySelector('.track-level').textContent = 'Level ' + total + ' / 3';
    track.querySelectorAll('.skill-node').forEach(button => {
      button.classList.toggle('explored', explored.has('node:' + button.dataset.skill));
    });
  });
  let unlocked = 0;
  document.querySelectorAll('.reward-card').forEach((card, index) => {
    const earned = explored.has(milestones[index][0]);
    if (earned) unlocked++;
    card.classList.toggle('earned', earned);
    card.querySelector('.reward-state').textContent = earned ? 'Unlocked' : 'Locked';
  });
  $('#achievement-progress').textContent = unlocked + ' / ' + milestones.length + ' unlocked';
}

$('#stat-projects').textContent = projects.length;
$('#stat-skills').textContent = skillTracks.flatMap(t => t.skills).length;
skillTracks.forEach((track, index) => {
  const card = element('article', 'skill-track ' + track.color);
  const top = element('div', 'track-top');
  top.append(element('span', 'track-index', '0' + (index + 1)), element('h4', '', track.name));
  const level = element('span', 'track-level', 'Level 0 / 3');
  const progress = element('progress'); progress.max = 3; progress.value = 0;
  progress.setAttribute('aria-label', track.name + ' exploration progress');
  const nodes = element('div', 'skill-nodes');
  const detail = element('p', 'skill-detail', 'Select a skill to explore this area.');
  track.skills.forEach((skill, i) => {
    const button = element('button', 'skill-node');
    button.type = 'button'; button.dataset.skill = skill;
    button.setAttribute('aria-expanded', 'false');
    button.append(element('span', 'node-number', '0' + (i + 1)), element('span', '', skill));
    button.addEventListener('click', () => {
      const wasOpen = button.getAttribute('aria-expanded') === 'true';
      nodes.querySelectorAll('button').forEach(b => b.setAttribute('aria-expanded', 'false'));
      button.setAttribute('aria-expanded', String(!wasOpen));
      detail.textContent = wasOpen ? 'Select a skill to explore this area.' : skillDescriptions[skill];
      mark('node:' + skill); mark('skill');
    });
    nodes.append(button);
  });
  card.append(top, level, progress, nodes, detail); $('#skill-grid').append(card);
});

projects.forEach((project, index) => {
  const card = element('article', 'nexus-card');
  const image = element('img', 'card-preview');
  image.alt = project.name + ' concept artwork';
  const art = artFor(project, index);
  image.src = art.image.toDataURL('image/webp', .88); art.dispose();
  const body = element('div', 'nexus-card-body');
  body.append(element('span', 'card-eyebrow', project.kind), element('h4', '', project.name));
  const tags = element('div', 'nexus-tags');
  project.tags.forEach(tag => tags.append(element('span', '', tag)));
  const actions = element('div', 'card-actions');
  const overview = element('button', 'nexus-action', 'View overview ↗');
  overview.type = 'button';
  overview.addEventListener('click', () => {
    mark('project');
    document.dispatchEvent(new CustomEvent('portfolio:open-project', {
      detail: { id: project.id, trigger: overview }
    }));
  });
  actions.append(overview);
  for (const [label, url] of [['Live site', project.live], ['GitHub', project.github]]) {
    if (url) {
      const link = element('a', 'nexus-action', label + ' ↗');
      link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; actions.append(link);
    } else actions.append(element('span', 'link-pending', label + ' not added'));
  }
  body.append(tags, actions); card.append(image, body); $('#nexus-projects').append(card);
});

inspirations.forEach(site => {
  const card = element('article', 'nexus-card inspiration-card');
  const image = element('img', 'card-preview');
  image.src = './nexus-art/' + site.art + '.svg'; image.alt = 'Illustrated thumbnail for ' + site.name;
  image.loading = 'lazy'; image.width = 640; image.height = 360;
  const body = element('div', 'nexus-card-body');
  body.append(element('span', 'card-eyebrow', site.type), element('h4', '', site.name), element('p', '', site.description));
  const link = element('a', 'nexus-action', 'Visit website ↗');
  link.href = site.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Visit ' + site.name + ' in a new tab');
  body.append(link); card.append(image, body); $('#inspiration-cards').append(card);
});

milestones.forEach(([key, name, description, icon]) => {
  const card = element('article', 'reward-card');
  card.append(element('div', 'reward-icon', icon), element('span', 'reward-state', 'Locked'),
    element('h4', '', name), element('p', '', description));
  $('#nexus-rewards').append(card);
});
const profileObserver = new IntersectionObserver(entries => {
  if (entries.some(e => e.isIntersecting)) { mark('profile'); profileObserver.disconnect(); }
}, { threshold: .25 });
profileObserver.observe($('#player-profile'));
document.addEventListener('click', e => {
  if (e.target.closest('[data-project], #world-open, #world-info-open')) mark('project');
  if (e.target.closest('#open-game')) mark('district');
});
if (contactEmail) {
  const email = $('#nexus-email'); email.href = 'mailto:' + contactEmail; email.hidden = false;
  $('#email-unavailable').hidden = true;
}
updateProgress();

const toggle = $('.nexus-menu-toggle'), nav = $('#main-nav');
function closeMenu() { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('menu-open'); }
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('menu-open', open);
});
nav.addEventListener('click', e => { if (e.target.closest('a,button')) closeMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
const desktop = matchMedia('(min-width: 901px)');
desktop.addEventListener('change', closeMenu);
const links = [...nav.querySelectorAll('a[href^="#"]')];
let navFrame = 0;
function updateNav() {
  navFrame = 0;
  let current = links[0];
  for (const link of links) {
    const target = document.querySelector(link.getAttribute('href'));
    if (target && target.getBoundingClientRect().top < innerHeight * .35) current = link;
  }
  links.forEach(link => link === current ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
}
function queueNav() { if (!navFrame) navFrame = requestAnimationFrame(updateNav); }
window.addEventListener('scroll', queueNav, { passive: true });
window.addEventListener('resize', queueNav); queueNav();

