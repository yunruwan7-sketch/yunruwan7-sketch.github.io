/* Artwork and editorial details shared by the game index and the four case studies. */
(() => {
  'use strict';
  const catalogue = {
    'train-rescue': {
      genre: '悬疑解谜', art: 'folio-carriage.webp', emblem: 'clock',
      blurb: '在列车爆炸前，核对证言和物证，找到逃生路线。',
      award: '最佳潜力奖 · 第四名', event: '第十届网易雷火 MAKERS 游戏开发大赛',
      featureTitle: '物品栏与调查册',
      feature: 'train-investigation-gameplay.png',
      extra: [
        ['train-title-gameplay.png', '主界面'],
        ['train-dorm-awake.png', '白天的卧铺车厢'],
        ['train-dorm-rest.png', '入夜后的卧铺车厢']
      ]
    },
    'workplace-oasis': {
      genre: '合成养成', art: 'folio-oasis.webp', emblem: 'sprout',
      blurb: '把阳光、雨水和情绪调成天气瓶，养一株植物。',
      featureTitle: '水分与植物形态',
      feature: 'oasis-design-ui.jpg',
      extra: [['oasis-design-ui.jpg', '新手引导']]
    },
    'band-rhythm': {
      genre: '节奏战斗', art: 'band-cover.jpg', emblem: 'beat',
      blurb: '踩着节拍抢音符，选择进攻或反弹。',
      featureTitle: '漏拍与 Boss 血量',
      feature: 'band-gameplay-taptap.jpg'
    },
    'sheep-castle': {
      genre: '3D 跑酷解谜', art: 'castle-3d-cover.webp', emblem: 'moon',
      blurb: '逃过女巫的追击，和自己的倒影一起解谜。',
      featureTitle: '倒影与双踏板机关', feature: 'castle-3d-map.webp'
    }
  };
  const order = Object.keys(catalogue);
  const root = './assets/work/';
  const previews = {
    'train-title-gameplay.png': 'folio-train.webp',
    'train-investigation-gameplay.png': 'folio-clues.webp',
    'train-interaction-gameplay.png': 'folio-workroom.webp'
  };
  const icons = {
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2M6 3 3 6m15-3 3 3',
    sprout: 'M12 21v-5C12 9 7 9 2 9c0 5 3 8 10 7m0-3C12 6 16 3 22 3c0 6-3 10-10 10',
    beat: 'M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-8v2',
    moon: 'M20.5 14a9 9 0 1 1-10-11 8.5 8.5 0 0 0 10 11ZM17 2v7m-3.5-3.5h7m.5 3.5v3m-1.5-1.5h3',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    back: 'M20 12H4m6-6-6 6 6 6',
    left: 'm15 5-7 7 7 7',
    right: 'm9 5 7 7-7 7',
    out: 'M5 19 19 5M6 5h13v13',
    play: 'M7 4.5 20 12 7 19.5Z',
    zoom: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
    game: 'M8 5h8c3 0 4.5 2.2 5.7 11.1.5 3.9-2.4 4.7-4.4 2.1L15 15H9l-2.3 3.2C4.7 20.8 1.8 20 2.3 16.1 3.5 7.2 5 5 8 5Zm-2 5h4M8 8v4m7-1h.2m2.3-2h.2',
    file: 'M5 2.5h9l5 5v14H5z M14 2.5v5h5M8.5 12H15m-6.5 4H13',
    folder: 'M2 5h7l3 3h10v12H2zM2 10h20',
    role: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 20a8 7 0 0 1 16 0',
    time: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
    flag: 'M5 22V4m0 0c6-5 9 4 15 0v10c-6 4-9-5-15 0',
    trophy: 'M6 3h12v5c0 5-3 8-6 8s-6-3-6-8ZM6 5H2c0 5 2 7 5 7m11-7h4c0 5-2 7-5 7m-7 4v2l-3 3h10l-3-3v-2',
    note: 'm15 6 3 3M3 21l5-1 13-13a3 3 0 0 0-4-4L4 16zM4 16l4 4',
    keys: 'M2 5h20v14H2zM6 9h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M6 12h.2m3.8 0h.2m3.8 0h.2m3.8 0h.2M9 15h6'
  };
  function icon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'folio-icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', icons[name]);
    if (name === 'play') path.setAttribute('fill', 'currentColor');
    svg.append(path);
    return svg;
  }
  const name = project => project.title.replace(/^《|》$/g, '');
  const art = project => root + catalogue[project.id].art;
  // The music poster includes a printed heading and a QR code above the two portraits.
  // Frame the artwork in the browser so the original file stays intact.
  function artwork(project, frameClass, eager = false) {
    const box = document.createElement('span');
    box.className = 'key-art ' + frameClass;
    box.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    if (eager) img.fetchPriority = 'high';
    else img.loading = 'lazy';
    img.src = art(project);
    if (project.id === 'band-rhythm') box.classList.add('key-portraits');
    box.append(img);
    return box;
  }
  function thumbnail(src) {
    const preview = previews[src.split('/').pop()];
    return preview ? root + preview : src;
  }
  function stills(project) {
    const shots = project.gallery.filter(item => item.type === 'screenshot' && item.src);
    for (const [file, caption] of catalogue[project.id].extra || []) {
      shots.push({ src: root + file, caption, alt: caption });
    }
    return shots;
  }
  window.GamePortfolio = { catalogue, order, icon, name, art, artwork, stills, thumbnail };
})();
