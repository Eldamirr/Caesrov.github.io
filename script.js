/*!
 * © 2026 Zhenya (@zhenyavnov). All rights reserved.
 * Do not copy, reuse or redistribute this code without permission.
 */
const showIntro = !matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('loading', showIntro);

const counted = new WeakSet();
function animateCount(el){
  if(counted.has(el)) return;
  counted.add(el);
  const target = Number(el.dataset.count || 0);
  const suffix = el.dataset.suffix || '';
  const start = performance.now();
  const duration = 1350;

  function tick(now){
    const p = Math.min(1,(now-start)/duration);
    const eased = 1-Math.pow(1-p,4);
    el.textContent = Math.floor(target*eased) + suffix;
    if(p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const revealEls = Array.from(document.querySelectorAll('.reveal'));
const io = new IntersectionObserver(function(entries){
  entries.forEach(function(entry){
    if(!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    io.unobserve(entry.target);

    const stat = entry.target.matches('[data-count]')
      ? entry.target
      : entry.target.querySelector('[data-count]');
    if(stat) animateCount(stat);
  });
},{threshold:.12,rootMargin:'0px 0px -8% 0px'});

let revealsStarted = false;
function startRevealSystem(){
  if(revealsStarted) return;
  revealsStarted = true;

  revealEls.forEach(function(el){
    const r = el.getBoundingClientRect();
    if(r.top < innerHeight * .92 && r.bottom > 0){
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          el.classList.add('visible');
          const stat = el.matches('[data-count]') ? el : el.querySelector('[data-count]');
          if(stat) animateCount(stat);
        });
      });
    } else {
      io.observe(el);
    }
  });
}

function enterPortfolio(){
  document.body.classList.remove('loading', 'intro-ready');
  document.body.classList.add('site-ready');
  startRevealSystem();
  startWritingReveal();
}

function startWritingReveal(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const headings = document.querySelectorAll([
    'main :is(h1,h2,h3,h4,h5,h6,[role=heading],.role-group-head > span:first-child)',
    'main :is(.eyebrow,.group-kicker,.marquee-label,.role-label,.project-head > span,.card-top > span)',
  ].join(', '));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      typeHeading(entry.target);
      observer.unobserve(entry.target);
    }
  }, {threshold:.2});

  headings.forEach(heading => observer.observe(heading));
}

function typeHeading(heading){
  const label = heading.textContent.replace(/\s+/g,' ').trim();
  const namedElement = heading.closest('summary,h1,h2,h3,h4,h5,h6,[role=heading]');
  if (namedElement) namedElement.setAttribute('aria-label', label);
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  if (!namedElement) {
    const accessibleText = document.createElement('span');
    accessibleText.className = 'typing-accessible-text';
    accessibleText.textContent = label;
    heading.prepend(accessibleText);
  }

  let position = 0;
  const startDelay = heading.tagName === 'H1' ? 250 : 100;
  for (const text of textNodes) {
    const letters = document.createDocumentFragment();
    for (const character of text.data) {
      if (/\s/.test(character)) {
        letters.append(character);
        continue;
      }
      const letter = document.createElement('i');
      letter.className = 'typed-letter';
      letter.setAttribute('aria-hidden', 'true');
      letter.style.setProperty('--letter-delay', `${startDelay + position++ * 24}ms`);
      letter.textContent = character;
      letters.append(letter);
    }
    text.replaceWith(letters);
  }
}

if(showIntro){
  const portrait = document.querySelector('.loader-portrait');
  const portraitReady = portrait ? portrait.decode().catch(() => {}) : Promise.resolve();
  const portraitDeadline = new Promise(resolve => setTimeout(resolve, 320));

  Promise.race([portraitReady, portraitDeadline]).then(() => {
    document.body.classList.add('intro-ready');
    setTimeout(enterPortfolio, 1850);
  });
} else {
  enterPortfolio();
}

async function hydrateB64Icons(){
  const icons = Array.from(document.querySelectorAll('.b64-icon[data-b64]'));
  await Promise.all(icons.map(async function(img){
    try{
      const res = await fetch(img.dataset.b64,{cache:'no-store'});
      if(!res.ok) throw new Error('icon file unavailable');
      const b64 = (await res.text()).replace(/\s+/g,'');
      await new Promise(function(resolve,reject){
        img.onload = resolve;
        img.onerror = reject;
        img.src = 'data:image/webp;base64,' + b64;
      });
      img.classList.add('loaded');
    }catch(err){
      console.warn('Could not load icon',img.dataset.b64);
    }
  }));
}
hydrateB64Icons();

const viewAllBtn = document.getElementById('viewAllBtn');
const currentGrid = document.getElementById('currentGrid');
const viewAllLabel = viewAllBtn.firstChild;
const collapsedLabel = viewAllLabel.nodeValue;
viewAllBtn.addEventListener('click',function(){
  const open = viewAllBtn.getAttribute('aria-expanded') === 'true';
  viewAllBtn.setAttribute('aria-expanded',String(!open));
  currentGrid.classList.toggle('expanded',!open);
  viewAllLabel.nodeValue = open ? collapsedLabel : 'Show fewer servers ';

  if(!open){
    requestAnimationFrame(function(){
      currentGrid.querySelectorAll('.extra-current').forEach(function(el,index){
        setTimeout(function(){ el.classList.add('visible'); },index*85);
      });
    });
  }
});

const topbar = document.querySelector('.topbar');
addEventListener('scroll',function(){
  topbar.classList.toggle('scrolled',scrollY > 24);
},{passive:true});

const cursorGlow = document.getElementById('cursorGlow');
const glowPreference = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
let pointerFrame = 0;
let latestPointer;

addEventListener('pointermove', event => {
  if (!glowPreference.matches || event.pointerType === 'touch') return;

  latestPointer = event;
  if (pointerFrame) return;

  pointerFrame = requestAnimationFrame(() => {
    pointerFrame = 0;
    const {clientX, clientY} = latestPointer;
    cursorGlow.style.transform = `translate3d(${clientX}px,${clientY}px,0)`;
    cursorGlow.classList.add('is-visible');
  });
}, { passive: true });

function hideCursorGlow() {
  cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  cursorGlow.classList.remove('is-visible');
}

document.documentElement.addEventListener('pointerleave', hideCursorGlow);
addEventListener('blur', hideCursorGlow);
glowPreference.addEventListener('change', hideCursorGlow);

const statuses = {
  online:'online',
  idle:'idle',
  dnd:'do not disturb',
  offline:'offline'
};

async function loadDiscord(){
  try{
    const res = await fetch('https://api.lanyard.rest/v1/users/1019613116209823874',{
      cache:'no-store',
      signal:AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined
    });
    if(!res.ok) throw new Error('presence unavailable');

    const json = await res.json();
    if(!json.success || !json.data) throw new Error('presence unavailable');

    const data = json.data;
    const user = data.discord_user;
    const status = data.discord_status || 'offline';

    // Keep the portfolio portrait in sync with the current Discord profile.
    const avatar = document.getElementById('discordAvatar');
    if(avatar && typeof user.avatar === 'string' && /^(?:a_)?[a-f0-9]{32}$/i.test(user.avatar)){
      const extension = user.avatar.startsWith('a_') ? 'gif' : 'webp';
      const url = `https://cdn.discordapp.com/avatars/1019613116209823874/${user.avatar}.${extension}?size=128`;
      if(avatar.getAttribute('src') !== url){
        avatar.onerror = () => {
          avatar.onerror = null;
          avatar.src = 'assets/zhenya-profile.webp';
        };
        avatar.src = url;
      }
    }

    document.getElementById('discordName').textContent =
      user.global_name || user.display_name || 'Caesrov';
    document.getElementById('discordStatus').textContent =
      statuses[status] || status;

    const dot = document.getElementById('statusDot');
    dot.className = 'status-dot '+status;
  }catch(err){
    document.getElementById('discordStatus').textContent='status unavailable';
  }
}

loadDiscord();
let discordTimer = setInterval(function(){
  if(!document.hidden) loadDiscord();
},30000);

document.addEventListener('visibilitychange',function(){
  if(!document.hidden) loadDiscord();
});

const params = new URLSearchParams(location.search);
if(params.get('sent')==='1'){
  document.getElementById('workForm').hidden=true;
  document.getElementById('sentState').hidden=false;
}

document.getElementById('sendAnother').addEventListener('click',function(){
  const url = new URL(location.href);
  url.searchParams.delete('sent');
  history.replaceState({},'',url.pathname+url.hash);
  document.getElementById('sentState').hidden=true;
  document.getElementById('workForm').hidden=false;
});

document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener('click',function(e){
    const id = a.getAttribute('href');
    const el = document.querySelector(id);
    if(el){
      e.preventDefault();
      el.scrollIntoView({behavior:'smooth',block:'start'});
    }
  });
});

/* Reactive cream-and-gold surfaces: one pointer update per animation frame. */
const reactiveSurfaces = document.querySelectorAll([
  '.big-project', '.role-card', '.capability-card', '.server-layout-card',
  '.role-group-card', '.icon-tile', '.bot-showcase-inner', '.discord-profile',
  '.retired-row', '.hero-copy'
].join(','));
const reactivePreference = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
reactiveSurfaces.forEach(surface => {
  surface.classList.add('reactive-surface');
  const tilts = surface.matches('.big-project, .role-card');
  if (tilts) surface.dataset.tilt = '';
  let frame = 0;
  let latest = null;

  function reset(){
    cancelAnimationFrame(frame);
    frame = 0;
    latest = null;
    surface.style.removeProperty('--spot-x');
    surface.style.removeProperty('--spot-y');
    surface.style.removeProperty('--tilt-x');
    surface.style.removeProperty('--tilt-y');
  }

  surface.addEventListener('pointermove', event => {
    if (!reactivePreference.matches || event.pointerType === 'touch') return;
    latest = {x:event.clientX, y:event.clientY};
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!latest || !reactivePreference.matches) return;
      const rect = surface.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(1, (latest.x - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (latest.y - rect.top) / rect.height));
      surface.style.setProperty('--spot-x', (x * 100).toFixed(2) + '%');
      surface.style.setProperty('--spot-y', (y * 100).toFixed(2) + '%');
      if(tilts){
        surface.style.setProperty('--tilt-x', ((.5-y)*4).toFixed(2)+'deg');
        surface.style.setProperty('--tilt-y', ((x-.5)*4).toFixed(2)+'deg');
      }
    });
  }, {passive:true});
  surface.addEventListener('pointerleave', reset, {passive:true});
  surface.addEventListener('pointercancel', reset, {passive:true});
  reactivePreference.addEventListener('change', reset);
});

const scrollProgress = document.getElementById('scrollProgress');
function updateScrollProgress(){
  if(!scrollProgress) return;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress.style.width = (maxScroll > 0 ? Math.min(100,window.scrollY/maxScroll*100) : 0) + '%';
}
window.addEventListener('scroll',updateScrollProgress,{passive:true});
window.addEventListener('resize',updateScrollProgress,{passive:true});
updateScrollProgress();
const sectionLinks = [...document.querySelectorAll('.topbar nav a[href^="#"]')];
const sections = sectionLinks.map(link=>document.querySelector(link.getAttribute('href'))).filter(Boolean);
if(sections.length && 'IntersectionObserver' in window){
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if(!entry.isIntersecting) return;
      sectionLinks.forEach(link=>link.classList.toggle('is-active',link.getAttribute('href')==='#'+entry.target.id));
    });
  },{rootMargin:'-25% 0px -60% 0px'});
  sections.forEach(section=>navObserver.observe(section));
}
