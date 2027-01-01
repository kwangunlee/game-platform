'use strict';
const $ = selector => document.querySelector(selector);
const symbols = {
  add: '<path d="M12 3v18M3 12h18"/>',
  play: '<path d="M5 4q0-2 2-1l14 8q1.8 1 0 2L7 21q-2 1-2-1Z" fill="currentColor" stroke="none"/>',
  heart: '<path d="M20.4 5.4a5.7 5.7 0 0 0-8 0l-.4.4-.4-.4a5.7 5.7 0 0 0-8 8L12 21l8.4-7.6a5.7 5.7 0 0 0 0-8Z"/>',
  find: '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  info: '<circle cx="12" cy="12" r="9.4"/><path d="M12 11v5M12 7.7v.1" stroke-width="2.5"/>',
  help: '<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 5 2.4c-1.4 1-2 1-2 2.4M12 17v.1"/>',
  install: '<path d="M5 11H3v10h18V11h-2M12 15V2m-5 5 5-5 5 5"/>',
  prev: '<path d="m14.7 5.6-6.4 6.4 6.4 6.4"/>',
  next: '<path d="m9.3 5.6 6.4 6.4-6.4 6.4"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  clear: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  grid: [3,14].flatMap(x=>[3,14].map(y=>'<rect fill="currentColor" stroke="none" x="'+x+'" y="'+y+'" width="7.4" height="7.4" rx="1.4"/>')).join(''),
  list: '<path d="M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1" stroke-width="2.5"/>',
  recent: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pad: '<path d="M8 5h8c3 0 4.4 2.2 5.2 6l1 5.3c.7 3.7-2.5 4.4-4.3 2.6L15.5 16h-7L6 19c-1.7 1.7-5 1-4.2-2.7l1-5.3C3.6 7.2 5 5 8 5Z"/><path d="M6.3 10.5h4M8.3 8.5v4M15 11.8h.1M17.6 9.2h.1"/>',
  players: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5.1 0 0 1 6-5h2a6 5.1 0 0 1 6 5v1M16 4.8c4.2 0 4.2 6.4 0 6.4M18.5 14c2.5.7 3.5 2 3.5 5v1"/>',
  user: '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-1c0-8 15-8 15 0v1"/>',
  pencil: '<path d="m15 5 4 4m-1-7 4 4L8 20l-6 2 2-6Z"/>'
};
const icon = name => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
for (const id of ['find','clear','grid','list','prev','next','install','help','add']) {
  $('#'+id).insertAdjacentHTML('afterbegin',icon(id));
}
$('.close').innerHTML = icon('clear');
const dialog = $('dialog'), search = $('#search'), feature = $('#feature');
const key = 'playdock:v1';
const lookup = id => games.find(g => g.id === id) || profile().links.find(g => g.id === id);
function webAddress(value) {
  try {
    const url = new URL(value);
    return url.protocol==='https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function textHTML(value) {
  return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
const tabs = { home: '전체 게임', recent: '최근 플레이', favorites: '즐겨찾기' };
const faces = ['cat','otter','bunny'];
let noticeTimeout;
function notify(message) {
  clearTimeout(noticeTimeout);
  $('#notice').textContent = message;
  noticeTimeout = setTimeout(() => { $('#notice').textContent = ''; },2400);
}

// The launcher owns only this key. Each game manages its own players and saves.
function readState() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const profiles = faces.map((face,i) => {
    const profile = raw.profiles?.[i];
    const links = [];
    const keys = new Set(games.map(g=>g.id));
    for(const link of Array.isArray(profile?.links) ? profile.links : []) {
      const url = webAddress(link?.url);
      if(!url || typeof link.name!=='string' || !link.name.trim() ||
         typeof link.id!=='string' || !/^local-\d+$/.test(link.id) || keys.has(link.id)) continue;
      links.push({id:link.id, name:link.name.trim().slice(0,28), url, local:true});
      keys.add(link.id);
    }
    const valid = ids => Array.isArray(ids) ? [...new Set(ids.filter(id=>keys.has(id)))] : [];
    return {
      name: typeof profile?.name === 'string' && profile.name.trim() ? profile.name.slice(0,10) : '플레이어 '+(i+1),
      links, favorites: valid(profile?.favorites), recent: valid(profile?.recent)
    };
  });
  return {active: [1,2].includes(raw.active) ? raw.active : 0, list: raw.list === true, profiles};
}
let state = readState(), slide = 0, tab = 'home', volatile = false;
const profile = () => state.profiles[state.active];
function save() {
  try { localStorage.setItem(key,JSON.stringify(state)); volatile = false; }
  catch { volatile = true; notify('저장 공간을 쓸 수 없어 이번 화면에서만 기억해요.'); }
}
const face = i => `<span class="avatar ${faces[i]}" aria-hidden="true"></span>`;
function drawProfile() {
  $('#profile').innerHTML = face(state.active) + '<span></span>' + icon('down');
  $('#profile span:nth-child(2)').textContent = profile().name;
  $('#profile').setAttribute('aria-label',profile().name+' · 프로필 선택');
}
function launch(g,text='지금 플레이',style='primary') {
  return `<a href="${textHTML(g.url)}" rel="noreferrer" data-open="${g.id}" class="${style}" aria-label="${textHTML(g.name)} 플레이">${icon('play')}${text}</a>`;
}
function heart(g) {
  return `<button class="glass like" data-like="${g.id}" aria-pressed="${profile().favorites.includes(g.id)}" aria-label="${textHTML(g.name)} 즐겨찾기">${icon('heart')}</button>`;
}
const meta = g => `<span class="meta"><span>${icon('pad')}${g.genre}</span><span>${icon(g.players==='1인'?'user':'players')}${g.players}</span></span>`;
function showSlide(index) {
  slide = (index + games.length) % games.length;
  const g = games[slide];
  $('#scene').innerHTML = `
    <img class="banner" src="${g.hero}" alt="" fetchpriority="high">
    <div class="hero-content">
      <div class="eyebrow"><i></i>추천 게임</div>
      <h1>${g.name}</h1>
      <p>${g.tagline}</p>
      <div class="actions">${launch(g)}
        <button data-info="${g.id}" class="secondary">${icon('info')}상세 정보</button>
      </div>
    </div>`;
  $('.arrows').hidden = games.length < 2;
  $('#indicator').hidden = games.length < 2;
  document.querySelectorAll('[data-slide]').forEach((b,i)=>b.setAttribute('aria-pressed',slide===i));
}
$('#indicator').innerHTML = games.map((g,i)=>`<button class="bare" aria-label="${g.name} 추천 보기" data-slide="${i}"></button>`).join('');
$('#prev').onclick = () => showSlide(slide - 1);
$('#next').onclick = () => showSlide(slide + 1);
$('#indicator').onclick = e => {
  const button = e.target.closest('button');
  if (button) showSlide(+button.dataset.slide);
};
feature.onkeydown = e => {
  if (['ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
    showSlide(slide + (e.key==='ArrowRight'?1:-1));
  }
};
let swipe;
feature.addEventListener('touchstart',e=>{
  swipe = e.touches.length===1 && !e.target.closest('a,button') ? e.touches[0] : null;
},{passive:true});
feature.addEventListener('touchend',e=>{
  if (!swipe || e.touches.length) return;
  const dx = e.changedTouches[0].clientX-swipe.clientX, dy = e.changedTouches[0].clientY-swipe.clientY;
  if(Math.abs(dx)>45 && Math.abs(dx)>1.6*Math.abs(dy)) showSlide(slide+(dx<0?1:-1));
  swipe = null;
},{passive:true});

function card(g) {
  const name = textHTML(g.name);
  const cover = g.local ? `<span class="custom-cover">${icon('pad')}</span>` : `<img src="${g.cover}" alt="">`;
  const label = g.local ? `<span class="meta"><span>${icon('pad')}내가 추가한 게임</span></span>` : meta(g);
  return `<article class="game">
    <button class="summary bare" data-info="${g.id}" aria-label="${name} 상세 정보">
      ${cover}
      <span class="caption"><strong>${name}</strong>${label}</span>
    </button>
    ${heart(g)}
    ${launch(g,'','quick')}
  </article>`;
}
const normalize = s => s.toLowerCase().replace(/\s/g,'');
function drawLibrary() {
  const q = normalize(search.value);
  let rows = tab === 'home' || q ? [...profile().links,...games.slice().reverse()] : profile()[tab].map(lookup);
  if (q) rows = rows.filter(g=>normalize([g.name,g.genre,g.players,g.tags].join(' ')).includes(q));
  document.querySelectorAll('nav a').forEach(a=>{
    if (!q && a.hash === '#'+tab) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  feature.hidden = Boolean(q) || tab !== 'home';
  $('#heading').innerHTML = (q ? '검색 결과' : tabs[tab]) + ' <span>'+rows.length+'</span>';
  $('#views').hidden = rows.length===0;
  $('#list').setAttribute('aria-pressed',state.list);
  $('#grid').setAttribute('aria-pressed',!state.list);
  $('#library').classList.toggle('as-list',state.list);
  $('#library').innerHTML = rows.map(card).join('');
  if (!rows.length) {
    const message = q ? '다른 게임 이름이나 장르로 검색해 봐.' :
      tab==='favorites' ? '좋아하는 게임의 하트를 누르면 여기에 모여.' : '플레이독에서 시작한 게임을 여기서 다시 찾을 수 있어.';
    $('#library').innerHTML = `<div class="empty">${icon(q?'find':tab==='favorites'?'heart':'recent')}<p>${message}</p><a href="#home" class="secondary">전체 게임 보기</a></div>`;
  }
}
function redraw() {
  drawProfile();
  drawLibrary();
}
for (const mode of ['grid','list']) {
  $('#'+mode).onclick = () => {state.list = mode==='list'; save(); drawLibrary();};
}

function toggleFavorite(g) {
  const f = profile().favorites;
  const adding = !f.includes(g.id);
  if (adding) f.unshift(g.id);
  else f.splice(f.indexOf(g.id),1);
  save();
  document.querySelectorAll('[data-like]').forEach(b=>{
    if (b.dataset.like===g.id) b.setAttribute('aria-pressed',adding);
  });
  if (tab==='favorites') drawLibrary();
  if (!dialog.open && !volatile) notify(adding?'즐겨찾기에 담았어!':'즐겨찾기에서 뺐어.');
}

function resetSearch() {
  search.value = '';
  search.blur();
  $('#clear').hidden = true;
  $('.bar').classList.remove('searching');
}
function goToTab(){
  const hash = location.hash.slice(1);
  tab = Object.keys(tabs).includes(hash) ? hash : 'home';
  resetSearch();
  if (dialog.open) dialog.close();
  redraw();
  window.scrollTo(0,0);
}
function focusSearch() {
  $('.bar').classList.add('searching');
  $('#clear').hidden = false;
  search.focus();
}
$('#find').onclick = focusSearch;
search.onfocus = () => {$('#clear').hidden = false;};
$('#clear').onclick = () => { resetSearch(); drawLibrary(); };
search.oninput = drawLibrary;
search.onkeydown = e => {
  if (e.isComposing) return;
  if (e.key==='Escape') { e.preventDefault(); $('#clear').click(); }
  if (e.key==='Enter') search.blur();
};
document.addEventListener('keydown',e=>{
  if (!activeGame && !dialog.open && document.activeElement!==search && e.key==='/' && !e.ctrlKey && !e.metaKey) {e.preventDefault(); focusSearch();}
});
window.addEventListener('hashchange',goToTab);
window.addEventListener('pageshow',e=>{
  if (!e.persisted) return;
  if (!volatile) state = readState();
  if (dialog.open) dialog.close();
  redraw();
});
window.addEventListener('storage',e=>{
  if (e.key!==key) return;
  state = readState();
  if (dialog.open) dialog.close();
  redraw();
});

function showDialog(html,kind='') {
  dialog.className = kind;
  $('.dialog-body').innerHTML = html;
  if(!dialog.open) dialog.showModal();
  $('.dialog-body').scrollTop = 0;
}
const notes = rows => '<dl>'+rows.map(([title,desc])=>`<div><dt>${title}</dt><dd>${desc}</dd></div>`).join('')+'</dl>';
function details(g) {
  if (g.local) return linkDetails(g);
  showDialog(`
    <div class="shot"><img src="${g.scene}" alt="${g.name} 실제 게임 화면"></div>
    <div class="copy">
      <h2 id="dialog-title">${g.name}</h2>
      ${meta(g)}
      <p>${g.about}</p>
      ${notes(g.tips)}
    </div>
    <div class="dialog-actions">${launch(g)}${heart(g)}</div>`,'details');
}
function profiles() {
  showDialog(`
    <h2 id="dialog-title">누가 플레이할까?</h2>
    <p>프로필마다 최근 플레이와 즐겨찾기를 따로 기억해.</p>
    <div class="profiles">${faces.map((_,i)=>`
      <div><button class="bare choose" data-slot="${i}" aria-pressed="${i===state.active}">
        ${face(i)}<strong></strong>${i===state.active?icon('check'):''}
      </button><button class="bare edit" data-edit="${i}">${icon('pencil')}</button></div>`).join('')}
    </div>
    <p class="hint">프로필을 바꿔도 게임의 저장 칸은 바뀌지 않아. 한자 마법 대모험의 주인공은 게임 안에서 골라 줘.</p>`);
  state.profiles.forEach((p,i)=>{
    $('[data-slot="'+i+'"] strong').textContent = p.name;
    $('[data-edit="'+i+'"]').setAttribute('aria-label',p.name+' 이름 바꾸기');
  });
}
function rename(i) {
  showDialog(`
    <h2 id="dialog-title">프로필 이름 바꾸기</h2>
    <form id="rename">
      <label for="nickname">이 기기에서 쓸 별명을 열 글자 안으로 적어 줘.</label>
      <input id="nickname" maxlength="10" required autocomplete="off">
      <div class="actions">
        <button type="button" class="secondary" id="cancel">취소</button>
        <button class="primary">저장</button>
      </div>
    </form>`);
  $('#nickname').value = state.profiles[i].name;
  $('#nickname').focus();
  $('#nickname').select();
  $('#cancel').onclick = profiles;
  $('#rename').onsubmit = e => {
    e.preventDefault();
    const name = $('#nickname').value.trim();
    if (!name) { $('#nickname').focus(); return; }
    state.profiles[i].name = name;
    save(); drawProfile(); profiles();
  };
}
$('#profile').onclick = profiles;
$('#help').onclick = () => showDialog(`
  <h2 id="dialog-title">플레이독 도움말</h2>${notes([
    ['게임 시작', '기본 게임은 플레이독 안에서 열려. 화살표를 누르면 게임을 종료하고 목록으로 돌아와. 직접 추가한 게임은 원래 주소로 이동해.'],
    ['기록 찾기', '진행 상황은 각 게임이 저장해. 하던 기기와 브라우저에서 열어 줘. 다른 브라우저나 홈 화면 앱에서는 기록이 다를 수 있어.'],
    ['내 목록', '플레이독은 이 브라우저에 프로필, 즐겨찾기와 여기에서 시작한 게임 목록을 기억해. 다른 기기와 자동으로 공유되지는 않아.']
  ])}`);
$('#install').onclick = () => showDialog(`
  <h2 id="dialog-title">홈 화면에 추가</h2>
  <p>플레이독을 아이콘으로 열 수 있어. 게임을 하려면 인터넷 연결이 필요해.</p>
  ${notes([
    ['아이폰 · 아이패드', '사파리에서 공유 버튼을 누르고 ‘홈 화면에 추가’를 골라 줘. 마지막에 ‘추가’를 눌러 줘.'],
    ['안드로이드', '크롬에서 오른쪽 위 메뉴를 열고 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 골라 줘.']
  ])}
  <p class="hint">홈 화면에서 기록이 보이지 않으면 새로 시작하기 전에 원래 쓰던 브라우저로 돌아가 확인해 줘.</p>`);
$('.close').onclick = () => dialog.close();
dialog.addEventListener('click',e=>{
  if (e.target===dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  }
});

// The parent stays inside the installed app's scope. Only trusted catalog games
// on the same origin use this view. Keep personal shortcuts as normal links.
const player = $('#player'), view = $('#player-view'), loading = $('#player-loading');
const back = $('#player-back'), full = $('#player-full');
let activeGame = null, openerButton, loadTimer;
function embeddedGame(id) {
  return games.find(g=>g.id===id && new URL(g.url,location.href).origin===location.origin && location.protocol==='https:');
}
function updateFull() {
  const active = document.fullscreenElement===player;
  full.hidden = !document.fullscreenEnabled;
  full.setAttribute('aria-pressed',String(active));
  full.setAttribute('aria-label',active?'전체 화면 종료':'전체 화면');
  full.title = full.getAttribute('aria-label');
  full.querySelector('path').setAttribute('d',active?
    'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
}
async function toggleFull() {
  try {
    if (document.fullscreenElement===player) await document.exitFullscreen();
    else await player.requestFullscreen({navigationUI:'hide'});
  } catch { /* A denied request still leaves an in-app, full-viewport game. */ }
  updateFull();
  view.querySelector('iframe')?.focus({preventScroll:true});
}
document.addEventListener('fullscreenchange',updateFull);
full.onclick = toggleFull;

function unloadFrame() {
  clearTimeout(loadTimer);
  view.querySelector('iframe')?.remove();
}
function loadGame() {
  unloadFrame();
  const frame = document.createElement('iframe');
  frame.title = activeGame.name;
  frame.src = activeGame.url;
  frame.referrerPolicy = 'no-referrer';
  frame.allow = 'fullscreen; gamepad';
  $('#player-direct').href = activeGame.url;
  loading.hidden = false;
  const message = loading.querySelector('span'), actions = loading.querySelector('div');
  message.textContent = '게임을 불러오는 중…';
  actions.hidden = true;
  const problem = text => {
    if (!frame.isConnected) return;
    message.textContent = text;
    actions.hidden = false;
  };
  frame.onload = () => {
    if (!frame.isConnected) return;
    clearTimeout(loadTimer);
    if (!frame.contentDocument?.body || frame.contentDocument.title.includes('Page not found · GitHub Pages')) {
      return problem('게임을 열지 못했어. 인터넷 연결을 확인해 줘.');
    }
    loading.hidden = true;
    frame.focus({preventScroll:true});
  };
  loadTimer = setTimeout(()=>problem('게임을 불러오는 데 시간이 걸리고 있어.'),15000);
  view.append(frame);
}
$('#player-retry').onclick = loadGame;
function showPlayer(game, fromTap=false) {
  activeGame = game;
  $('#player-name').textContent = game.name;
  for (const el of document.querySelectorAll('body > header, body > main, body > footer')) el.inert = true;
  document.documentElement.classList.add('playing');
  player.hidden = false;
  updateFull();
  back.focus({preventScroll:true});
  if (fromTap && !full.hidden && !document.fullscreenElement &&
      matchMedia('(display-mode: standalone), (pointer: coarse)').matches) toggleFull();
  loadGame();
}
function hidePlayer() {
  if (!activeGame) return;
  activeGame = null;
  unloadFrame();
  if (document.fullscreenElement===player) document.exitFullscreen().catch(()=>{});
  player.hidden = true;
  document.documentElement.classList.remove('playing');
  for (const el of document.querySelectorAll('body > header, body > main, body > footer')) el.inert = false;
  if (openerButton?.isConnected && !openerButton.closest('dialog')) openerButton.focus({preventScroll:true});
  openerButton = null;
}
function restorePlayer() {
  const game = embeddedGame(history.state?.playDockGame);
  if (!game) hidePlayer();
  else if (game!==activeGame) showPlayer(game);
}
back.onclick = () => history.back();
window.addEventListener('popstate',restorePlayer);

document.addEventListener('click',e=>{
  const el = e.target.closest('button,a');
  if (!el) {
    if (!search.value && !e.target.closest('.searchbox')) resetSearch();
    return;
  }
  const data = el.dataset;
  if (data.open) {
    const game = embeddedGame(data.open);
    if (game && el.href===game.url && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      history.pushState({playDockGame:game.id},'');
      e.preventDefault();
      openerButton = el;
      if (dialog.open) dialog.close();
      showPlayer(game,true);
    }
    const p = profile();
    p.recent = [data.open,...p.recent.filter(id => id!==data.open)];
    save();
    if (dialog.open) dialog.close();
    if (tab==='recent') setTimeout(drawLibrary,0);
  } else if (data.info) details(lookup(data.info));
  else if (data.like) toggleFavorite(lookup(data.like));
  else if (data.slot) {
    state.active = +data.slot;
    save(); dialog.close(); redraw();
  } else if (data.edit) rename(+data.edit);
  else if (el.hash && el.hash===location.hash) goToTab();
});
showSlide(0);
goToTab();
restorePlayer();

// Optional personal shortcuts are never added to the shared catalog.
function linkForm(current) {
  showDialog(`<h2 id="dialog-title">${current?'게임 수정':'게임 추가'}</h2>
    <p>이 브라우저의 현재 프로필에서만 보여. 믿을 수 있는 게임의 주소를 넣어 줘.</p>
    <form id="link-form">
      <label for="game-name">게임 이름</label>
      <input id="game-name" required maxlength="28" autocomplete="off" placeholder="게임 이름">
      <label for="game-url">게임 주소</label>
      <input id="game-url" required maxlength="2048" type="url" placeholder="https://" autocomplete="off" autocapitalize="none" spellcheck="false">
      <p id="link-error" role="alert"></p>
      <div class="actions"><button id="cancel" class="secondary" type="button">취소</button><button class="primary">저장</button></div>
    </form>`);
  const title = $('#game-name'), address = $('#game-url');
  title.value = current?.name || '';
  address.value = current?.url || '';
  $('#cancel').onclick = () => current ? linkDetails(current) : dialog.close();
  $('#link-form').onsubmit = event => {
    event.preventDefault();
    const name = title.value.trim(), url = webAddress(address.value);
    const duplicate = [...games,...profile().links].some(g=>g.url===url && g!==current);
    const error = !name ? '게임 이름을 적어 줘.' : !url ? 'https://로 시작하는 게임 주소를 넣어 줘.' :
      duplicate ? '이미 목록에 있는 게임이야.' : '';
    $('#link-error').textContent = error;
    if (error) return;
    if(current) Object.assign(current,{name,url});
    else profile().links.unshift({id:'local-'+Date.now(), name, url, local:true});
    save();
    dialog.close();
    if (location.hash==='#home') goToTab();
    else location.hash = 'home';
    if(!volatile) notify(current?'게임을 수정했어.':'내 게임 목록에 추가했어!');
    requestAnimationFrame(()=>$('.collection').scrollIntoView({block:'start'}));
  };
}
function linkDetails(g) {
  showDialog(`<h2 id="dialog-title">${textHTML(g.name)}</h2>
    <p class="hint">내가 추가한 게임</p><p class="address">${textHTML(g.url)}</p>
    <div class="actions">${launch(g)}${heart(g)}</div>
    <div class="manage"><button id="edit-link">게임 수정</button><button id="remove-link">목록에서 빼기</button></div>`,'personal');
  $('#edit-link').onclick = () => linkForm(g);
  $('#remove-link').onclick = () => {
    showDialog(`<h2 id="dialog-title">목록에서 뺄까?</h2>
      <p>이 프로필에서 ‘${textHTML(g.name)}’ 바로가기와 즐겨찾기, 최근 플레이만 사라져. 게임 속 저장 기록은 그대로야.</p>
      <div class="actions"><button id="cancel" class="secondary">취소</button><button id="confirm" class="primary">목록에서 빼기</button></div>`);
    $('#cancel').onclick = () => linkDetails(g);
    $('#confirm').onclick = () => {
      const p = profile();
      p.links = p.links.filter(link=>link!==g);
      p.recent = p.recent.filter(id=>id!==g.id);
      p.favorites = p.favorites.filter(id=>id!==g.id);
      save(); dialog.close(); drawLibrary();
    };
  };
}
$('#add').onclick = () => linkForm(null);
