(() => {
  'use strict';
  const data = window.PORTFOLIO_DATA || {};
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const isTemplate = data.isTemplate !== false;
  const $ = (selector) => document.querySelector(selector);
  const array = (value) => Array.isArray(value) ? value : [];
  const string = (value) => value == null ? '' : String(value);
  const clean = (value) => string(value).replace(/^待补充[：:]\s*/, '').trim();
  const pending = (value) => /待填写|待补充|^填写/.test(string(value));
  const compact = (value) => !value || pending(value) ? '—' : string(value);
  const categories = { game: '游戏项目', analysis: '游戏拆解', aigc: 'AIGC 影像' };
  const collectionAnchors = { game: 'games', analysis: 'analysis', aigc: 'aigc' };
  const tabs = ['materials', 'overview', 'media'];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let selectedProject = null;
  let slideReader = null;
  const resourceGroups = new Map();
  let toastTimer;
  let navigationFrame = 0;

  function setActiveCollection(category) {
    document.querySelectorAll('.main-nav [data-collection]').forEach((anchor) => {
      if (anchor.dataset.collection === category) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    });
  }

  function syncSectionNavigation() {
    const home = $('#home-content');
    if (document.body.dataset.view !== 'home' || !home || home.hidden) return;
    const header = $('.site-header');
    const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const bottom = window.innerHeight;
    let active = 'game';
    let fallback = 'game';
    let largestVisibleHeight = 0;
    Object.entries(collectionAnchors).forEach(([category, id]) => {
      const section = document.getElementById(id);
      if (!section || !section.getClientRects().length) return;
      const bounds = section.getBoundingClientRect();
      if (bounds.top <= top) fallback = category;
      const visibleHeight = Math.max(0, Math.min(bounds.bottom, bottom) - Math.max(bounds.top, top));
      if (visibleHeight > largestVisibleHeight) {
        largestVisibleHeight = visibleHeight;
        active = category;
      }
    });
    setActiveCollection(largestVisibleHeight > 0 ? active : fallback);
  }

  function scheduleSectionNavigation() {
    if (navigationFrame) return;
    navigationFrame = requestAnimationFrame(() => {
      navigationFrame = 0;
      syncSectionNavigation();
    });
  }
  window.addEventListener('scroll', scheduleSectionNavigation, { passive: true });
  window.addEventListener('resize', scheduleSectionNavigation);
  window.addEventListener('load', scheduleSectionNavigation, { once: true });

  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content != null) element.textContent = string(content);
    return element;
  }
  function safeUrl(value) {
    const raw = string(value).trim();
    if (!raw || /[\u0000-\u0020\u007f\\]/.test(raw) || raw.startsWith('//')) return '';
    if (/^https?:\/\//i.test(raw)) {
      try {
        const parsed = new URL(raw);
        return parsed.hostname && !parsed.username && !parsed.password ? parsed.href : '';
      } catch (_) { return ''; }
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('#')) return '';
    return raw;
  }
  function link(label, url, className) {
    const anchor = node('a', className, label);
    anchor.href = url;
    if (/^https?:\/\//i.test(url)) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    return anchor;
  }
  function setText(selector, value) {
    document.querySelectorAll(selector).forEach((element) => { element.textContent = string(value); });
  }
  function animateIn(element) {
    if (!reducedMotion && element && typeof element.animate === 'function') {
      element.animate([{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 190, easing: 'ease-out' });
    }
  }
  setText('[data-name]', data.name || '你的名字');
  setText('[data-role]', data.role || '游戏策划');
  setText('[data-initials]', data.initials || 'WY');
  setText('#year', new Date().getFullYear());
  setText('[data-focus]', data.focus || '系统／玩法方向');
  setText('[data-education-summary]', [data.location, data.graduation].filter(Boolean).join(' · '));
  setText('#site-status', isTemplate ? '框架预览 · 项目与履历资料待接入' : '项目演示与设计材料持续整理中');

  const choiceButtons = [];
  const projectList = $('#project-list');
  if (projectList) projects.forEach((project, index) => {
    const button = node('button', 'project-choice');
    button.type = 'button';
    button.dataset.projectId = string(project.id);
    const copy = node('span', 'choice-copy');
    copy.append(node('strong', '', project.shortTitle || project.title), node('small', '', categories[project.category] || '项目案例'));
    button.append(node('span', 'choice-icon', '📁'), copy, node('span', 'choice-count', `${array(project.resources).length} 份资料`), node('span', 'choice-arrow', '打开'));
    button.setAttribute('aria-label', `查看${string(project.title)}`);
    button.addEventListener('click', () => navigate(project.id, 'materials'));
    button.addEventListener('keydown', (event) => {
      let next = index;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % projects.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + projects.length) % projects.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = projects.length - 1;
      else return;
      event.preventDefault();
      choiceButtons[next].focus({ preventScroll: true });
      navigate(projects[next].id, 'materials');
    });
    projectList.append(button);
    choiceButtons.push(button);
  });
  setText('#project-count', String(projects.length).padStart(2, '0'));
  const supportingTarget = $('#supporting-works');
  if (supportingTarget) {
    const otherWorks = array(data.supportingWorks).filter((work) => safeUrl(work.url) && !projects.some((project) => safeUrl(project.playUrl) === safeUrl(work.url)));
    supportingTarget.hidden = !otherWorks.length;
    if (otherWorks.length) {
      supportingTarget.append(node('h3', '', '其他可试玩作品'));
      otherWorks.forEach((work) => supportingTarget.append(link(`${string(work.title)} · 试玩`, safeUrl(work.url), 'supporting-play')));
    }
  }


  function route() {
    let parts;
    try { parts = location.hash.replace(/^#/, '').split('/').map(decodeURIComponent); }
    catch (_) { parts = []; }
    return {
      project: parts[0] === 'work' ? projects.find((item) => string(item.id) === parts[1]) : null,
      section: parts[0] === 'work' ? '' : parts[0],
      tab: parts[0] === 'work' && tabs.includes(parts[2]) ? parts[2] : 'overview'
    };
  }
  function navigate(id, tab) {
    const hash = `#work/${encodeURIComponent(id)}/${tabs.includes(tab) ? tab : 'overview'}`;
    if (location.hash === hash) return;
    location.hash = hash;
  }
  const games = window.GamePortfolio;
  const gameList = games.order.map(id => projects.find(p => p.id === id)).filter(Boolean);
  const pad = n => String(n).padStart(2, '0');
  const gameHref = (p, section = 'overview') => '#work/' + p.id + '/' + section;
  let currentStage;

  function picture(src, alt, lazy = false) {
    const image = node('img');
    image.alt = alt;
    image.decoding = 'async';
    if (lazy) image.loading = 'lazy';
    image.src = src;
    return image;
  }
  function control(label, className) {
    const button = node('button', className);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    return button;
  }
  function swipeOn(element, move) {
    let start;
    element.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    element.addEventListener('touchend', e => {
      if (!start) return;
      const end = e.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5) move(dx < 0 ? 1 : -1);
      start = null;
    }, { passive: true });
  }
  function renderStage(project, shots) {
    const host = $('#stage-host');
    const oldVideo = host.querySelector('video[src]');
    if (oldVideo) {
      oldVideo.pause();
      oldVideo.removeAttribute('src');
      oldVideo.load();
    }
    host.replaceChildren();
    const source = safeUrl(project.reelUrl);
    const external = safeUrl(project.reelPageUrl);
    const label = external ? '在 TapTap 观看' : '实机演示';
    const frame = node('div', 'reel-frame');
    const cover = external ? link('', external, 'reel-cover') : control('播放实机演示', 'reel-cover');
    cover.setAttribute('aria-label', (external ? label : '播放实机演示') + ' · ' + project.title + ' ' + project.reelDuration);
    const playIcon = node('span', 'reel-play');
    playIcon.append(games.icon('play'));
    const reelLabel = node('strong', 'reel-label', label);
    if (external) reelLabel.append(games.icon('out'));
    const watch = node('span', 'reel-watch');
    watch.append(playIcon, reelLabel, node('span', 'reel-runtime', project.reelDuration));
    cover.append(games.artwork(project, 'mural', true), watch);
    frame.append(cover);

    // Attach the movie only on demand. Opening a project should never fetch a 28 MB recording.
    let video;
    if (source) {
      video = node('video', 'project-video');
      video.playsInline = true;
      video.controls = true;
      video.hidden = true;
      video.preload = 'none';
      video.poster = games.art(project);
      video.setAttribute('aria-label', project.title + '实机演示');
      const error = node('p', 'reel-error');
      error.hidden = true;
      error.append('视频暂时无法播放。', link('打开视频文件', source, 'reel-original'));
      video.addEventListener('error', () => { error.hidden = false; });
      frame.append(video, error);
    }
    const still = control('查看大图', 'reel-zoom');
    still.setAttribute('aria-haspopup', 'dialog');
    still.hidden = true;
    const photo = node('img');
    still.append(photo, games.icon('zoom'));
    frame.append(still);
    const track = node('div', 'reel-thumbs');
    track.setAttribute('role', 'group');
    track.setAttribute('aria-label', '选择演示或截图');
    const readout = node('p', 'reel-caption');
    readout.setAttribute('aria-live', 'polite');
    // Sharing one grid cell keeps the next section fixed when a caption wraps.
    const overview = external ? '在 TapTap 作品页选择「实机画面」观看。'
      : project.reelNote || games.catalogue[project.id].reelNote || '';
    const captions = [overview, ...shots.map(shot => shot.caption || shot.alt)].map(text => node('span', '', text));
    readout.append(...captions);
    const count = captions.length;
    let current = 0;
    const thumbs = [null, ...shots].map((item, i) => {
      const thumb = control(i ? '查看截图 · ' + item.alt : label, i ? 'reel-thumb game-screenshot-button' : 'reel-thumb');
      if (i) thumb.title = item.caption || item.alt;
      thumb.append(i ? picture(games.thumbnail(item.src), '') : games.artwork(project, 'film-thumb'));
      if (!i) thumb.append(games.icon('play'));
      thumb.addEventListener('click', () => {
        if (i === 0 && current === 0) {
          if (video && !video.hidden && !video.paused) video.pause();
          else cover.click();
          return;
        }
        if (i && i === current) return openGallery(project, shots, current - 1, thumb);
        select(i);
      });
      track.append(thumb);
      return thumb;
    });
    function select(index) {
      current = (index + count) % count;
      if (video && current) video.pause();
      if (video) video.hidden = current !== 0 || !video.hasAttribute('src');
      cover.hidden = !!current || !!(video && !video.hidden);
      still.hidden = !current;
      frame.classList.toggle('show-still', !!current);
      host.classList.toggle('framed', cover.hidden);
      captions.forEach((caption, i) => caption.setAttribute('aria-hidden', String(i !== current)));
      const item = shots[current - 1];
      if (item) {
        photo.src = item.src;
        photo.alt = item.alt;
        still.setAttribute('aria-label', '放大 · ' + item.alt);
      }
      thumbs.forEach((thumb, i) => {
        thumb.setAttribute('aria-pressed', String(i === current));
        thumb.tabIndex = i === current ? 0 : -1;
      });
      const active = thumbs[current];
      const target = active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2;
      if (track.scrollWidth > track.clientWidth) track.scrollLeft = Math.max(0, target);
    }
    function play() {
      select(0);
      if (!video) return;
      if (!video.hasAttribute('src')) video.src = source;
      cover.hidden = true;
      video.hidden = false;
      host.classList.add('framed');
      video.focus({ preventScroll: true });
      video.play().catch(() => { /* Native controls remain available if playback needs a gesture. */ });
    }
    if (video) cover.addEventListener('click', play);
    still.addEventListener('click', () => openGallery(project, shots, current - 1, still));
    swipeOn(cover, delta => select(current + delta));
    swipeOn(still, delta => select(current + delta));
    track.addEventListener('keydown', event => {
      const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      select(keys[event.key]);
      thumbs[current].focus({ preventScroll: true });
    });
    const strip = node('div', 'reel-strip');
    const step = delta => {
      const button = control(delta < 0 ? '上一幅画面' : '下一幅画面', 'reel-step');
      button.append(games.icon(delta < 0 ? 'left' : 'right'));
      button.addEventListener('click', () => select(current + delta));
      return button;
    };
    strip.append(step(-1), track, step(1));
    host.append(frame, strip, readout);
    select(0);
    return { play, select, pause: () => video?.pause() };
  }

  function renderGameNav(project) {
    const at = gameList.indexOf(project);
    const page = $('#game-pager');
    const counter = node('span', 'folio-count');
    counter.append(node('strong', '', pad(at + 1)), ' / ' + pad(gameList.length));
    const arrow = delta => {
      const other = gameList[(at + delta + gameList.length) % gameList.length];
      const go = link('', gameHref(other), 'folio-step');
      go.append(games.icon(delta > 0 ? 'right' : 'left'));
      go.title = (delta > 0 ? '下一个' : '上一个') + ' · ' + games.name(other);
      go.setAttribute('aria-label', go.title);
      return go;
    };
    page.replaceChildren(arrow(-1), counter, arrow(1));
    $('#collection-link').replaceChildren(games.icon('back'), '游戏项目');
    const related = $('#related-projects');
    const header = node('div', 'more-heading');
    const back = link('全部项目', '#games', 'all-games');
    back.append(games.icon('arrow'));
    header.append(node('h2', '', '其他游戏项目'), back);
    const list = node('div', 'more-list');
    for (const other of gameList) {
      if (other === project) continue;
      const card = link('', gameHref(other), 'more-game');
      const title = node('span', '', games.name(other));
      title.append(games.icon('arrow'));
      card.append(games.artwork(other, 'more-cover'), title);
      list.append(card);
    }
    related.replaceChildren(header, list);
  }

  function renderGameStory(project, info, shots) {
    const panel = $('#case-panel');
    const text = node('div', 'design-copy');
    const title = node('h2', '', info.question);
    title.id = 'design-title';
    const eyebrow = node('p', 'folio-label', '设计思路');
    eyebrow.prepend(games.icon('note'));
    text.append(eyebrow, title);
    for (const paragraph of [project.designGoal || info.lead, project.coreDesign]) {
      if (paragraph) text.append(node('p', 'design-prose', paragraph));
    }
    const index = shots.findIndex(shot => shot.src.endsWith('/' + info.feature));
    const feature = shots[index];
    const art = node('figure', 'design-figure');
    if (feature) {
      const zoom = control('放大 · ' + feature.alt, 'reel-zoom');
      zoom.setAttribute('aria-haspopup', 'dialog');
      zoom.append(picture(games.thumbnail(feature.src), feature.alt, true), games.icon('zoom'));
      zoom.addEventListener('click', () => openGallery(project, shots, index, zoom));
      art.append(zoom, node('figcaption', '', feature.caption || feature.alt));
    }
    const work = node('div', 'design-work');
    work.append(node('h3', '', project.contributionTitle || '我的职责'));
    const items = node('ul');
    for (const task of project.contributions) items.append(node('li', '', task));
    work.append(items);
    if (project.eventBackground) {
      const line = node('p', 'design-context', project.eventBackground);
      if (safeUrl(project.eventSourceUrl)) {
        const event = link('赛事介绍', project.eventSourceUrl, 'event-more');
        event.append(games.icon('out'));
        line.append(event);
      }
      work.append(line);
    }
    panel.replaceChildren(text, art, work);
  }

  function renderProject(project) {
    const info = games.catalogue[project.id];
    const shots = games.stills(project).filter(shot => safeUrl(shot.src));
    document.title = project.title + ' · ' + data.name + '的作品集';
    $('#project-page').dataset.game = project.id;
    renderGameNav(project);
    $('#project-kicker').replaceChildren(games.icon(info.emblem), node('span', '', info.genre), node('span', '', project.engine));
    setText('#project-title', games.name(project));
    setText('#project-summary', info.synopsis || project.summary);
    const meta = $('#project-meta');
    meta.replaceChildren();
    function fact(icon, label, value) {
      const key = node('dt', '', label);
      key.prepend(games.icon(icon));
      const item = node('div', 'game-credit');
      item.append(key, node('dd', '', value));
      meta.append(item);
    }
    fact('role', '我的角色', project.role);
    fact('time', project.eventPeriod ? '赛事时间' : '项目时间', project.eventPeriod || project.period);
    fact('flag', '所属赛事', info.event || project.team);
    if (info.award) fact('trophy', '获奖情况', info.award);
    const tryGame = link(project.playLabel || '在线试玩', safeUrl(project.playUrl), 'project-play');
    tryGame.prepend(games.icon('game'));
    tryGame.target = '_blank';
    tryGame.rel = 'noopener noreferrer';
    tryGame.addEventListener('click', () => currentStage.pause());
    const docs = link('策划文档', gameHref(project, 'materials'), 'docs-jump');
    docs.prepend(games.icon('file'));
    docs.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      currentStage.pause();
      if (location.hash === docs.hash) {
        event.preventDefault();
        jumpToResources();
      }
    });
    $('#project-actions').replaceChildren(tryGame, docs);
    $('#game-keys').replaceChildren(games.icon('keys'), node('span', '', info.controls || project.playInstructions));
    currentStage = renderStage(project, shots);
    renderGameStory(project, info, shots);
    renderResourceBrowser(project);
    animateIn($('#project-view'));
  }
  function jumpToResources() {
    currentStage?.pause();
    const papers = $('#resource-browser');
    papers.focus({ preventScroll: true });
    papers.scrollIntoView({ block: 'start', behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  function projectResources(project) {
    return array(project.resources).filter((resource) => project.category !== 'game' || ['document', 'folder'].includes(resource.kind)).map((resource, index) => ({
      ...resource,
      id: string(resource.id) || `${project.id}-resource-${index}`,
      title: string(resource.title),
      group: string(resource.group) || '其他资料',
      kind: string(resource.kind) || 'document',
      url: safeUrl(resource.url),
      previewImage: safeUrl(resource.previewImage),
      previewPages: array(resource.previewPages)
    })).filter((resource) => resource.title && (resource.url || resource.previewImage || resource.previewPages.length));
  }
  function renderResourceBrowser(project) {
    const filters = $('#resource-filters');
    const results = $('#resource-results');
    if (!filters || !results) return;
    const resources = projectResources(project);
    const order = project.category === 'aigc' ? ['试玩与视频', '美术', '分析与创作'] : ['策划', '程序', '美术', '音频', '试玩与视频', '分析与创作'];
    const actualGroups = [...new Set(resources.map((resource) => resource.group))];
    actualGroups.sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)));
    const allLabel = project.category === 'game' ? '全部文档' : '全部资料';
    const itemLabel = project.category === 'game' ? '份文档' : '份资料';
    let current = resourceGroups.get(project.id) || allLabel;
    if (current !== allLabel && !actualGroups.includes(current)) current = allLabel;
    const groupLabel = (group) => project.category === 'aigc'
      ? ({ '试玩与视频': '影片与剧照', '美术': '海报', '分析与创作': '创作说明与源文件' }[group] || group)
      : project.category === 'analysis' && group === '分析与创作' ? '拆解报告与原页' : group;
    filters.replaceChildren();
    filters.hidden = actualGroups.length <= 1;
    function show(group) {
      current = group;
      resourceGroups.set(project.id, group);
      filters.querySelectorAll('button').forEach((button) => {
        const active = button.dataset.group === group;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      const visible = group === allLabel ? actualGroups.flatMap((name) => resources.filter((resource) => resource.group === name)) : resources.filter((resource) => resource.group === group);
      setText('#resource-summary', group === allLabel ? `${resources.length} ${itemLabel}` : `${groupLabel(group)} · ${visible.length} ${itemLabel}`);
      results.replaceChildren();
      results.removeAttribute('role');
      if (visible.length) results.setAttribute('role', 'list');
      for (const resource of visible) {
        const folder = resource.kind === 'folder';
        const item = node('div', 'paper-item');
        item.setAttribute('role', 'listitem');
        const card = link('', resource.url, 'paper-link');
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.setAttribute('aria-label', '打开' + (folder ? '文件夹' : '文档') + ' · ' + resource.title);
        const caption = node('span', 'paper-name');
        caption.append(node('small', '', groupLabel(resource.group) + (folder ? ' · 文件夹' : '')), node('strong', '', resource.title));
        if (resource.description && !/^原文修改于/.test(resource.description)) caption.append(node('span', 'paper-hint', resource.description));
        card.append(games.icon(folder ? 'folder' : 'file'), caption, games.icon('out'));
        item.append(card);
        results.append(item);
      }
      if (!visible.length) results.append(node('p', 'material-note', project.category === 'game' ? '策划文档待补充。' : '该项目暂无已接入的资料。'));
    }
    [allLabel, ...actualGroups].forEach((group) => {
      const count = group === allLabel ? resources.length : resources.filter((resource) => resource.group === group).length;
      const button = node('button', 'resource-filter', groupLabel(group));
      button.append(node('span', 'resource-filter-count', count));
      button.type = 'button'; button.dataset.group = group;
      button.addEventListener('click', () => show(group));
      filters.append(button);
    });
    const summary = $('#resource-summary');
    if (summary) summary.setAttribute('aria-live', 'polite');
    show(current);
  }
  function openGallery(project, media, index, trigger) {
    const target = $('#document-content');
    if (!target || !media[index]) return;
    target.replaceChildren();
    const heading = node('h2', 'document-heading', `${string(project.title)} · ${project.category === 'game' ? project.galleryLabel || '游戏截图' : '图片与原稿'}`);
    heading.id = 'document-title';
    const image = node('img', 'gallery-lightbox-image');
    const caption = node('p', 'gallery-lightbox-caption');
    const original = node('a', 'document-original', '打开该图片的原文件');
    original.target = '_blank'; original.rel = 'noopener noreferrer';
    const controls = node('div', 'gallery-lightbox-controls');
    const count = node('span', 'gallery-count');
    let current = index;
    function show(next) {
      current = (next + media.length) % media.length;
      const item = media[current];
      image.src = item.src; image.alt = item.alt;
      image.classList.toggle('is-poster', item.type === 'poster');
      caption.textContent = item.caption || item.alt;
      original.hidden = !item.sourceUrl;
      if (item.sourceUrl) original.href = item.sourceUrl;
      count.textContent = `${current + 1} / ${media.length}`;
    }
    if (media.length > 1) {
      swipeOn(image, delta => show(current + delta));
      $('#document-dialog').onkeydown = event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        show(current + (event.key === 'ArrowRight' ? 1 : -1));
      };
      const previous = node('button', 'gallery-arrow', '上一张');
      const next = node('button', 'gallery-arrow', '下一张');
      previous.type = next.type = 'button';
      previous.setAttribute('aria-label', '上一张作品画面');
      next.setAttribute('aria-label', '下一张作品画面');
      previous.addEventListener('click', () => show(current - 1));
      next.addEventListener('click', () => show(current + 1));
      controls.append(previous, count, next);
    }
    target.append(heading, controls, image, caption, original);
    show(current);
    const dialog = $('#document-dialog');
    dialog.classList.add('expanded-still');
    dialog.addEventListener('close', () => {
      dialog.classList.remove('expanded-still');
      dialog.onkeydown = null;
    }, { once: true });
    showDialog(dialog, trigger);
    (controls.querySelector('button') || dialog.querySelector('button')).focus({ preventScroll: true });
  }
  function projectDocumentPages(project) {
    return array(project.documentPages).map((page, index) => ({
      src: safeUrl(page && page.src),
      alt: string(page && page.alt) || `${string(project.title)}原稿第${index + 1}页`,
      caption: string(page && page.caption),
      width: Number(page && page.width) || 0,
      height: Number(page && page.height) || 0
    })).filter((page) => page.src);
  }
  function previewDocument(project, url, trigger) {
    const target = $('#document-content');
    if (!target) return;
    target.replaceChildren();
    const resourceLabel = project.resourceType === 'resume' ? '个人简历' : (project.documentTitle || (project.resourceType === 'creation' ? '创作说明' : '策划文档'));
    const heading = node('h2', 'document-heading', `${string(project.title)} · ${resourceLabel}`);
    heading.id = 'document-title';
    target.append(heading, link('在新窗口打开原文件', url, 'document-original'));
    const resumePreview = project.resourceType === 'resume' && safeUrl(data.resumePreview);
    const pages = projectDocumentPages(project);
    if (pages.length) {
      const excerpt = project.documentExcerpt === true;
      if (excerpt) target.append(node('p', 'document-excerpt-note', '以下为原稿节选，完整内容请打开原文件。'));
      const stack = node('div', 'document-pages');
      stack.setAttribute('aria-label', excerpt ? '原页节选' : `${resourceLabel}完整原页`);
      pages.forEach((page, index) => {
        const figure = node('figure', 'document-page');
        const image = node('img', 'document-page-image');
        image.src = page.src; image.alt = page.alt;
        if (page.width > 0 && page.height > 0) { image.width = page.width; image.height = page.height; }
        image.loading = 'lazy'; image.decoding = 'async';
        figure.append(image, node('figcaption', 'document-page-number', page.caption || `第 ${index + 1} / ${pages.length} 页`));
        stack.append(figure);
      });
      target.append(stack);
    } else if (resumePreview) {
      const image = node('img', 'resume-page-preview');
      image.src = resumePreview;
      image.alt = `${string(project.title)}原版简历页面`;
      target.append(image);
    } else {
      const frame = node('iframe', 'document-frame');
      frame.title = `${string(project.title)}${resourceLabel}预览`;
      frame.src = url;
      frame.referrerPolicy = 'no-referrer';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
      target.append(frame);
    }
    showDialog($('#document-dialog'), trigger);
  }
  function renderRoute() {
    const current = route();
    const projectPage = $('#project-page');
    const homePage = $('#home-content');
    const analysisPage = $('#analysis-page');
    const filmPage = $('#film-page');
    const category = current.project && current.project.category;
    if (selectedProject !== current.project && $('#document-dialog')?.classList.contains('expanded-still')) {
      $('#document-dialog').close();
    }
    if (category !== 'analysis' && slideReader) { slideReader.destroy(); slideReader = null; }
    if (analysisPage) analysisPage.hidden = category !== 'analysis';
    if (filmPage) filmPage.hidden = category !== 'aigc';
    if (!current.project) {
      if (projectPage) projectPage.hidden = true;
      if (homePage) homePage.hidden = false;
      document.body.dataset.view = 'home';
      document.querySelectorAll('video').forEach((video) => video.pause());
      const section = current.section === 'demo' || current.section === 'plans' ? 'games' : current.section;
      setActiveCollection(Object.keys(collectionAnchors).find((key) => collectionAnchors[key] === section) || 'game');
      selectedProject = null;
      document.title = `${data.name || '个人'} · 游戏策划作品集`;
      requestAnimationFrame(() => {
        const target = document.getElementById(section);
        if (target && ['games', 'analysis', 'aigc'].includes(section)) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        else if (!section || section === 'home') window.scrollTo({ top: 0, behavior: 'instant' });
        scheduleSectionNavigation();
      });
      return;
    }
    if (category === 'analysis' || category === 'aigc') {
      if (projectPage) projectPage.hidden = true;
      if (homePage) homePage.hidden = true;
      document.body.dataset.view = category;
      document.body.dataset.collection = category;
      document.title = `${current.project.title} · ${data.name || '作品集'}`;
      setActiveCollection(category);
      if (selectedProject !== current.project) {
        document.querySelectorAll('video').forEach((video) => video.pause());
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
      if (category === 'analysis' && !slideReader && window.PortfolioSlides) {
        slideReader = window.PortfolioSlides.render($('#analysis-content'), current.project);
      }
      if (category === 'aigc' && window.PortfolioFilm && (selectedProject !== current.project || !$('#film-content').children.length)) {
        window.PortfolioFilm.render($('#film-content'), current.project, { headingLevel: 1 });
      }
      selectedProject = current.project;
      return;
    }
    if (homePage) homePage.hidden = true;
    if (projectPage) projectPage.hidden = false;
    document.body.dataset.view = 'project';
    document.body.dataset.collection = 'game';
    setActiveCollection('game');
    if (selectedProject !== current.project) {
      document.querySelectorAll('video').forEach(video => video.pause());
      selectedProject = current.project;
      renderProject(selectedProject);
    }
    // Previously shared /media and /materials links still land at the right place.
    if (current.tab === 'materials') {
      jumpToResources();
    } else {
      if (current.tab === 'media') currentStage.select(0);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
  if ($('#home-button')) $('#home-button').addEventListener('click', (event) => {
    event.preventDefault();
    if (location.hash === '#home') renderRoute();
    else location.hash = '#home';
  });
  window.addEventListener('hashchange', renderRoute);

  const dialogTriggers = new WeakMap();
  function showDialog(dialog, trigger) {
    if (!dialog || dialog.open) return;
    document.querySelectorAll('video').forEach((video) => video.pause());
    dialogTriggers.set(dialog, trigger || document.activeElement);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  document.querySelectorAll('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => {
    const dialog = button.closest('dialog');
    if (dialog) dialog.close();
  }));
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      const trigger = dialogTriggers.get(dialog);
      if (trigger && trigger.isConnected && typeof trigger.focus === 'function') trigger.focus({ preventScroll: true });
    });
  });
  const publicEmail = string(data.email).trim();
  const validEmail = /^[A-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9.-]*[A-Z0-9])?\.[A-Z]{2,}$/i.test(publicEmail);
  const github = safeUrl(data.githubUrl);
  const itch = safeUrl(data.itchUrl);
  const resumePdf = safeUrl(data.resumePdf);
  function renderResume() {
    const content = node('div', 'resume-document');
    const heading = node('div', 'resume-heading');
    heading.append(node('h2', '', data.name || '你的名字'), node('p', 'resume-subtitle', data.role || '游戏策划'));
    content.append(heading, node('p', 'resume-note', isTemplate ? '当前为资料框架，经历与技能需替换为真实内容。' : [data.location, data.graduation, data.availability].filter(Boolean).join(' · ')));
    if (validEmail || github) {
      const contact = node('p', 'resume-contact');
      if (validEmail) contact.append(node('span', '', publicEmail));
      if (github) contact.append(link('GitHub', github));
      content.append(contact);
    }
    [['实习经历', data.experience], ['教育背景', data.education]].forEach(([title, values]) => {
      const section = node('section', 'resume-section');
      section.append(node('h3', '', title));
      const timeline = node('div', 'timeline');
      array(values).forEach((item) => {
        const entry = node('article', 'timeline-item');
        entry.append(node('span', 'timeline-period', compact(item.period)), node('h4', '', string(item.title).replace(/待填写|待补充/g, '').trim() || '资料待补充'));
        if (item.organization && !pending(item.organization)) entry.append(node('p', 'timeline-org', item.organization));
        if (item.description && !pending(item.title)) entry.append(node('p', '', clean(item.description)));
        else entry.append(node('p', 'empty-line', '具体资料待补充。'));
        timeline.append(entry);
      });
      section.append(timeline);
      content.append(section);
    });
    const skills = node('section', 'resume-section');
    skills.append(node('h3', '', '相关能力'));
    array(data.skills).forEach((group) => {
      const section = node('div', 'skill-group');
      section.append(node('h4', '', group.group));
      const items = node('div', 'skill-tags');
      const actual = array(group.items).filter((item) => !pending(item));
      if (actual.length) actual.forEach((item) => items.append(node('span', '', item)));
      else items.append(node('span', 'empty-line', '待补充'));
      section.append(items);
      skills.append(section);
    });
    content.append(skills);
    if (array(data.supportingWorks).length) {
      const works = node('section', 'resume-section');
      works.append(node('h3', '', '其他作品'));
      array(data.supportingWorks).forEach((work) => {
        const url = safeUrl(work.url);
        if (url) works.append(link(`${string(work.title)} · ${work.type || '作品'}`, url, 'supporting-work'));
      });
      content.append(works);
    }
    if (array(data.gameExperience).length) {
      const games = node('section', 'resume-section');
      games.append(node('h3', '', '游戏经历'));
      array(data.gameExperience).forEach((group) => {
        const section = node('div', 'game-experience-group');
        section.append(node('h4', '', `${group.group || '游戏体验'}${group.hours ? ` · ${group.hours}` : ''}`), node('p', '', array(group.games).join('、')));
        games.append(section);
      });
      content.append(games);
    }
    return content;
  }
  const resumeContent = $('#resume-content');
  if (resumeContent) {
    resumeContent.append(renderResume());
    resumeContent.querySelector('h2').id = 'resume-title';
    const actions = node('div', 'resume-actions');
    if (resumePdf) {
      const openPdf = link('打开简历 PDF', resumePdf, 'resume-pdf');
      openPdf.target = '_blank';
      openPdf.rel = 'noopener noreferrer';
      actions.append(openPdf);
    }
    else {
      const print = node('button', 'resume-print', '打印 / 保存网页简历');
      print.type = 'button'; print.id = 'print-resume';
      print.addEventListener('click', () => window.print());
      actions.append(print);
    }
    projects.filter((project) => project.showDemoOnResume && safeUrl(project.playUrl)).forEach((project) => {
      const play = link(project.title + ' · ' + project.playLabel, safeUrl(project.playUrl), 'resume-pdf');
      play.target = '_blank';
      play.rel = 'noopener noreferrer';
      actions.append(play);
    });
    const actionAnchor = resumeContent.querySelector('.resume-contact') || resumeContent.querySelector('.resume-note');
    if (actionAnchor) actionAnchor.after(actions);
    else resumeContent.append(actions);
  }
  const printContent = $('#print-resume-content');
  if (printContent) printContent.append(renderResume());
  ['#resume-trigger', '#resume-footer'].forEach((selector) => {
    const trigger = $(selector);
    if (trigger) trigger.addEventListener('click', (event) => { event.preventDefault(); showDialog($('#resume-dialog'), trigger); });
  });
  function toast(message) {
    const target = $('#toast');
    if (!target) return;
    clearTimeout(toastTimer);
    target.textContent = message;
    target.classList.add('visible');
    toastTimer = setTimeout(() => { target.classList.remove('visible'); }, 2600);
  }
  const contactContent = $('#contact-content');
  if (contactContent) {
    const title = node('h2', '', '联系我');
    title.id = 'contact-title';
    contactContent.append(title, node('p', 'contact-label', '联系邮箱'), node('p', 'contact-email', validEmail ? publicEmail : '联系邮箱待补充'));
    const actions = node('div', 'contact-actions');
    const copy = node('button', 'copy-email', '复制邮箱');
    copy.type = 'button'; copy.disabled = !validEmail;
    copy.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('unavailable');
        await navigator.clipboard.writeText(publicEmail);
        toast('邮箱已复制');
      } catch (_) { toast('复制未完成，请手动选择邮箱。'); }
    });
    actions.append(copy);
    if (validEmail) {
      const emailLink = node('a', 'email-link', '写邮件');
      emailLink.href = `mailto:${encodeURIComponent(publicEmail).replace(/%40/g, '@')}`;
      actions.append(emailLink);
    }
    if (github) actions.append(link('GitHub', github));
    if (itch) actions.append(link('itch.io', itch));
    contactContent.append(actions);
  }
  document.querySelectorAll('#contact-trigger, #contact-footer').forEach((trigger) => {
    trigger.addEventListener('click', (event) => { event.preventDefault(); showDialog($('#contact-dialog'), trigger); });
  });
  window.addEventListener('portfolio:document', (event) => {
    const project = projects.find((item) => item.id === (event.detail && event.detail.id));
    if (project && safeUrl(project.documentUrl)) previewDocument(project, safeUrl(project.documentUrl), document.activeElement);
  });
  window.addEventListener('portfolio:video', (event) => {
    const project = projects.find((item) => item.id === (event.detail && event.detail.id));
    if (!project || !safeUrl(project.reelUrl)) return;
    if (project.category === 'aigc' && window.PortfolioFilm) {
      navigate(project.id, 'overview');
      renderRoute();
      window.PortfolioFilm.play($('#film-content'));
    } else if (project.category === 'game') {
      navigate(project.id, 'media');
      renderRoute();
      currentStage.play();
    }
  });
  renderRoute();
})();
