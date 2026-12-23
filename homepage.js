(function () {
  'use strict';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function image(src, alt, className, eager) {
    const node = element('img', className);
    node.src = src;
    node.alt = alt;
    node.loading = eager ? 'eager' : 'lazy';
    node.decoding = 'async';
    return node;
  }

  function link(text, href, className, external) {
    const node = element('a', className, text);
    node.href = href;
    if (external) {
      node.target = '_blank';
      node.rel = 'noopener noreferrer';
    }
    return node;
  }

  function action(text, className, eventName, id) {
    const node = element('button', className, text);
    node.type = 'button';
    node.addEventListener('click', function () {
      window.dispatchEvent(new CustomEvent(eventName, { detail: { id: id } }));
    });
    return node;
  }

  function sectionHeading(title, description, index, english) {
    const header = element('header', 'home-section-heading');
    const titleGroup = element('div', 'home-section-heading-copy');
    if (index) titleGroup.append(element('p', 'home-section-index', index + ' / ' + english));
    titleGroup.append(element('h2', 'home-section-title', title));
    header.append(titleGroup);
    if (description) header.append(element('p', 'home-section-description', description));
    return header;
  }

  function figure(src, alt, caption, className, eager) {
    const node = element('figure', className);
    node.append(image(src, alt, 'home-image', eager));
    if (caption) node.append(element('figcaption', 'home-image-caption', caption));
    return node;
  }

  const games = window.GamePortfolio;

  function renderHero(data, projects) {
    const hero = element('header', 'portfolio-opening');
    const main = element('div', 'opening-stage');
    const identity = element('div', 'opening-copy');
    const byline = element('p', 'opening-byline');
    byline.append(element('strong', '', data.name), element('span', '', '系统与玩法策划'));
    const title = element('h1', 'opening-title');
    title.append('游戏策划', element('span', '', '作品集'));
    const bio = element('p', 'opening-bio');
    bio.append('我在巨人网络《名将杀》项目组实习。', element('br'), '平时用 Unity 和 Godot 做游戏。');
    const browse = link('浏览游戏项目', '#games', 'opening-browse');
    browse.append(games.icon('arrow'));
    identity.append(byline, title, bio, browse);
    const art = element('div', 'opening-scenes');
    art.setAttribute('aria-hidden', 'true');
    const focus = element('div', 'opening-focus');
    const plaque = link('', '#games', 'opening-feature');
    const plaqueTitle = element('span');
    plaqueTitle.setAttribute('aria-live', 'polite');
    plaque.append(plaqueTitle, games.icon('arrow'));
    const rail = element('nav', 'opening-rail');
    rail.setAttribute('aria-label', '游戏作品预览');
    const featured = ['sheep-castle', ...games.order.filter(id => id !== 'sheep-castle')]
      .map(id => projects.get(id)).filter(Boolean);
    let active = 0;
    const items = featured.map((project, i) => {
      const scene = games.artwork(project, 'opening-scene', i === 0);
      scene.dataset.game = project.id;
      art.append(scene);
      const entry = link('', '#work/' + project.id + '/overview', 'opening-link');
      entry.dataset.game = project.id;
      entry.setAttribute('aria-label', '查看' + project.title);
      const emblem = element('span', 'opening-mark');
      emblem.append(games.icon(games.catalogue[project.id].emblem));
      const caption = element('span', 'opening-name', games.name(project));
      entry.append(emblem, caption, games.icon('arrow'));
      entry.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') show(i);
      });
      entry.addEventListener('focus', () => show(i));
      entry.addEventListener('keydown', e => {
        const moves = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: featured.length - 1 };
        if (!(e.key in moves)) return;
        e.preventDefault();
        items[(moves[e.key] + items.length) % items.length].entry.focus();
      });
      rail.append(entry);
      return { scene, entry };
    });
    function show(index) {
      if (!featured.length) return;
      active = (index + featured.length) % featured.length;
      const current = featured[active];
      hero.dataset.game = current.id;
      items.forEach(({scene, entry}, i) => {
        scene.classList.toggle('featured', i === active);
        entry.classList.toggle('featured', i === active);
      });
      plaque.href = items[active].entry.href;
      plaqueTitle.textContent = games.name(current);
      plaque.setAttribute('aria-label', '查看' + current.title + '项目详情');
    }
    function turn(delta) {
      const button = element('button', 'opening-turn');
      button.type = 'button';
      button.setAttribute('aria-label', delta < 0 ? '预览上一款游戏' : '预览下一款游戏');
      button.append(games.icon(delta < 0 ? 'left' : 'right'));
      button.addEventListener('click', () => show(active + delta));
      return button;
    }
    let start;
    main.addEventListener('touchcancel', () => { start = null; }, { passive: true });
    main.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    main.addEventListener('touchend', e => {
      if (!start) return;
      const end = e.changedTouches[0];
      const dx = end.clientX - start.clientX;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5) {
        show(active + (dx < 0 ? 1 : -1));
      }
      start = null;
    }, { passive: true });
    if (featured.length) {
      focus.append(turn(-1), plaque, turn(1));
      show(0);
    }
    main.append(art, identity, focus);
    hero.append(main, rail);
    return hero;
  }

  function renderBackground(data) {
    const introduction = element('div', 'home-introduction');
    if (data.introHighlights && data.introHighlights.length) {
      const highlights = element('ul', 'home-highlights');
      data.introHighlights.forEach(function (highlight, index) {
        const item = element('li', 'home-highlight');
        const mark = element('span', 'home-highlight-index');
        mark.append(games.icon(['role', 'game', 'keys'][index] || 'note'));
        item.append(mark);
        item.append(element('strong', 'home-highlight-title', highlight.title));
        item.append(element('p', 'home-highlight-text', highlight.text));
        highlights.append(item);
      });
      introduction.append(highlights);
    } else if (data.intro) {
      introduction.append(element('p', 'home-intro', data.intro));
    }
    return introduction;
  }

  function renderGameCard(project) {
    const info = games.catalogue[project.id];
    const card = element('article', 'home-game-card');
    card.dataset.project = project.id;
    const detail = '#work/' + project.id + '/overview';
    const art = element('div', 'shelf-art');
    art.append(games.artwork(project, 'shelf-cover'));
    if (info.award) {
      const award = element('span', 'shelf-award', info.award);
      award.prepend(games.icon('trophy'));
      art.append(award);
    }
    const watch = link('', project.reelPageUrl || '#work/' + project.id + '/media', 'shelf-watch', !!project.reelPageUrl);
    watch.setAttribute('aria-label', (project.reelPageUrl ? '在 TapTap 观看' : '播放') + project.title + '实机演示');
    if (project.reelUrl) {
      watch.addEventListener('click', function (event) {
        if (event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        window.dispatchEvent(new CustomEvent('portfolio:video', { detail: { id: project.id } }));
      });
    }
    watch.append(games.icon('play'), element('span', '', project.reelDuration));
    art.append(watch);
    const copy = element('div', 'shelf-copy');
    const eyebrow = element('p', 'shelf-kicker');
    const genre = element('span', '', info.genre);
    genre.prepend(games.icon(info.emblem));
    eyebrow.append(genre, element('span', '', project.period));
    const title = element('h3', 'shelf-title');
    const open = link(games.name(project), detail, 'shelf-link');
    open.append(games.icon('arrow'));
    title.append(open);
    const bottom = element('div', 'shelf-bottom');
    bottom.append(element('span', '', project.role));
    if (project.playUrl) {
      const play = link(project.playLabel || '在线试玩', project.playUrl, 'shelf-play home-demo-link', true);
      play.setAttribute('aria-label', '试玩' + project.title);
      play.append(games.icon('out'));
      bottom.append(play);
    }
    copy.append(eyebrow, title, element('p', 'shelf-summary', info.blurb), bottom);
    card.append(art, copy);
    return card;
  }

  function renderWorkflow(data) {
    const workflow = element('section', 'home-workflow');
    const title = element('h3', 'home-workflow-title', '项目中我做了什么');
    title.id = 'workflow-title';
    workflow.setAttribute('aria-labelledby', title.id);
    workflow.append(title);
    const steps = element('ol', 'home-workflow-steps');
    (data.developmentWorkflow || []).forEach(function (step, index) {
      const item = element('li', 'home-workflow-step');
      item.append(element('span', 'home-workflow-index', '0' + (index + 1)));
      item.append(element('h4', '', step.title));
      item.append(element('p', 'home-workflow-description', step.description));
      item.append(element('p', 'home-workflow-evidence', step.evidence));
      steps.append(item);
    });
    workflow.append(steps);
    return workflow;
  }

  function renderGames(projects, data) {
    const section = element('section', 'home-section home-games');
    section.id = 'games';
    section.append(sectionHeading('游戏项目', '', '01', 'GAME PROJECTS'));
    const grid = element('div', 'home-games-grid');
    games.order.forEach(function (id) {
      if (projects.has(id)) grid.append(renderGameCard(projects.get(id)));
    });
    section.append(grid);
    if (data.developmentWorkflow && data.developmentWorkflow.length) section.append(renderWorkflow(data));
    return section;
  }

  function renderAnalysis(project) {
    const section = element('section', 'home-section home-analysis');
    section.id = 'analysis';
    section.append(sectionHeading('游戏拆解', '', '02', 'DESIGN ANALYSIS'));
    const panel = element('article', 'home-analysis-panel');
    const copy = element('div', 'home-analysis-copy');
    copy.append(element('p', 'home-eyebrow', '独立拆解 · 42页报告'));
    copy.append(element('h3', 'home-analysis-title', '《三国志幻想大陆2：枭之歌》'));
    copy.append(element('p', 'home-analysis-summary', project.summary));
    const systems = element('div', 'home-analysis-systems');
    (project.analysisHighlights || []).forEach(function (highlight) {
      const system = element('section', 'home-analysis-system');
      const heading = element('div', 'home-analysis-system-heading');
      heading.append(element('h4', '', highlight.title));
      if (highlight.sourcePage && project.slideDeck && project.slideDeck.pdfUrl) {
        const pageUrl = project.slideDeck.pdfUrl + '#page=' + highlight.sourcePage;
        heading.append(link(highlight.reference, pageUrl, 'home-analysis-reference', true));
      } else {
        heading.append(element('span', 'home-analysis-reference', highlight.reference));
      }
      system.append(heading);
      system.append(element('p', 'home-analysis-insight', highlight.insight));
      systems.append(system);
    });
    copy.append(systems);
    copy.append(link('阅读拆解', '#work/' + project.id + '/overview', 'home-button home-button-primary'));
    panel.append(copy);
    const pages = element('div', 'home-analysis-pages');
    pages.append(figure('./assets/work/sanhuan-cover.jpg', '三国志幻想大陆2枭之歌拆解原报告第1页封面，保留完整标题',
      '报告封面', 'home-report-page home-report-cover'));
    pages.append(figure('./assets/documents/sanhuan-pages/page-10.webp', '战斗系统拆解 · 原报告第10页',
      '战斗系统 · 第10页', 'home-report-page'));
    pages.append(figure('./assets/documents/sanhuan-pages/page-21.webp', '养成与追赶压力分析 · 原报告第21页',
      '养成分析 · 第21页', 'home-report-page'));
    panel.append(pages);
    section.append(panel);
    return section;
  }

  function renderAigc(project) {
    const section = element('section', 'home-section home-aigc');
    section.id = 'aigc';
    section.append(sectionHeading('AIGC 影像', '', '03', 'MOVING IMAGE'));
    section.append(window.PortfolioFilm.create(project, { headingLevel: 3 }));
    return section;
  }

  function renderCapabilities(data) {
    const section = element('section', 'home-section home-capabilities');
    section.id = 'capabilities';
    section.setAttribute('aria-labelledby', 'capabilities-title');
    const heading = sectionHeading('工具与实践', '', '04', 'TOOLKIT');
    heading.querySelector('h2').id = 'capabilities-title';
    section.append(heading);
    const list = element('div', 'home-capability-list');
    (data.skillApplications || []).forEach(function (skill) {
      const row = element('article', 'home-capability');
      const name = element('div', 'home-capability-name');
      name.append(element('h3', '', skill.title), element('p', 'home-capability-tools', skill.tools));
      const copy = element('div', 'home-capability-copy');
      copy.append(element('p', 'home-capability-application', skill.application));
      copy.append(element('p', 'home-capability-evidence', skill.evidence));
      row.append(name, copy);
      list.append(row);
    });
    section.append(list);
    return section;
  }

  function render() {
    const mount = document.getElementById('home-content');
    const data = window.PORTFOLIO_DATA;
    if (!mount || !data) return false;
    const projects = new Map((data.projects || []).map(function (project) {
      return [project.id, project];
    }));
    const page = element('div', 'home-page');
    page.append(renderHero(data, projects), renderBackground(data), renderGames(projects, data));
    if (projects.has('sanhuan-analysis')) page.append(renderAnalysis(projects.get('sanhuan-analysis')));
    if (projects.has('aruna-story')) page.append(renderAigc(projects.get('aruna-story')));
    if (data.skillApplications && data.skillApplications.length) page.append(renderCapabilities(data));
    mount.replaceChildren(page);
    return true;
  }

  window.PortfolioHome = { render: render };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render, { once: true });
  } else {
    render();
  }
}());
