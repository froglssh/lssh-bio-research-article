/* 生物專題教學文章・完整版：分頁、字級、全螢幕、搜尋、燈箱 */
(function () {
  'use strict';

  var pages = [].slice.call(document.querySelectorAll('.page'));
  var tabsEl = document.getElementById('tabs');
  var resultsEl = document.getElementById('results');
  var outlineEl = document.getElementById('outline');
  var qEl = document.getElementById('q');
  var qClear = document.getElementById('qclear');
  var current = 0;
  var index = [];
  var hits = [];
  var hitCursor = -1;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 分頁 ---------- */
  pages.forEach(function (pg, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab';
    b.setAttribute('role', 'tab');
    b.id = 'tab-' + pg.id;
    b.innerHTML = '<span class="tn">' + i + '</span>' + (pg.dataset.tab || ('PART ' + i));
    b.addEventListener('click', function () { go(i); });
    tabsEl.appendChild(b);
  });

  function go(i, updateHash) {
    i = Math.max(0, Math.min(pages.length - 1, i));
    if (updateHash !== false) {
      try { history.replaceState(null, '', '#' + pages[i].id); } catch (e) { }
    }
    pages.forEach(function (p, j) { p.classList.toggle('active', j === i); });
    [].forEach.call(tabsEl.children, function (t, j) {
      t.setAttribute('aria-selected', j === i ? 'true' : 'false');
      if (j === i && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    document.body.classList.toggle('home', pages[i].id === 'p0');
    document.body.classList.toggle('last', i === pages.length - 1);
    current = i;
    closePanels();
    var html = document.documentElement;
    var prev = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    html.style.scrollBehavior = prev;
  }

  function showElement(el, query) {
    var pg = el.closest ? el.closest('.page') : null;
    var idx = pg ? pages.indexOf(pg) : -1;
    if (idx >= 0 && idx !== current) go(idx, false);
    function place() {
      var bar = document.querySelector('.topbar');
      var off = (bar ? bar.offsetHeight : 56) + 12;
      var html = document.documentElement;
      var prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      var r = el.getBoundingClientRect();
      window.scrollBy(0, Math.round(r.top - off));
      html.style.scrollBehavior = prev;
    }
    [150, 700].forEach(function (ms) { setTimeout(place, ms); });
    if (query) {
      setTimeout(function () {
        markIn(el, query);
        el.classList.add('flash');
        setTimeout(function () { el.classList.remove('flash'); }, 1900);
      }, 60);
    }
  }

  /* ---------- 每頁小目錄與翻頁 ---------- */
  pages.forEach(function (pg, i) {
    var hs = [].slice.call(pg.querySelectorAll('h3[id]')).filter(function (h) {
      return !h.classList.contains('topic-title');
    });
    if (hs.length) {
      var box = document.createElement('div');
      box.className = 'pageoutline';
      var lb = document.createElement('span');
      lb.className = 'pol-label';
      lb.textContent = '本章';
      box.appendChild(lb);
      hs.forEach(function (h) {
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = tidy(h.textContent);
        a.addEventListener('click', function (e) {
          e.preventDefault();
          showElement(h);
        });
        box.appendChild(a);
      });
      var head = pg.querySelector('.part-head');
      if (head) head.insertAdjacentElement('afterend', box);
    }

    var nav = document.createElement('div');
    nav.className = 'pagenav';
    if (i > 0) nav.appendChild(pageLink(pages[i - 1], '← 上一頁', ''));
    else nav.appendChild(document.createElement('span'));
    if (i < pages.length - 1) nav.appendChild(pageLink(pages[i + 1], '下一頁 →', 'next'));
    pg.appendChild(nav);
  });

  function pageLink(target, label, cls) {
    var a = document.createElement('a');
    a.href = '#' + target.id;
    if (cls) a.className = cls;
    a.innerHTML = '<span class="lbl">' + label + '</span><span class="ttl">' +
      esc(target.dataset.tab || target.id) + '</span>';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      go(pages.indexOf(target));
    });
    return a;
  }

  function tidy(s) {
    return s.replace(/\s+/g, ' ')
      .replace(/^[▸▾\s]+/, '')
      .replace(/^p\.\d+\s*/, '')
      .trim();
  }

  /* ---------- 目錄面板 ---------- */
  var outlineBtn = document.getElementById('outlineBtn');
  outlineBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = outlineEl.hidden;
    closePanels();
    if (open) {
      buildOutline();
      outlineEl.hidden = false;
      outlineBtn.setAttribute('aria-expanded', 'true');
    }
  });

  function buildOutline() {
    if (outlineEl.dataset.ready) return;
    var html = '<div class="panel-inner"><div class="outgrid">';
    pages.forEach(function (pg, i) {
      html += '<div class="outcol"><h5>PART ' + i + '</h5>' +
        '<a class="page-link" href="#' + pg.id + '" data-page="' + i + '">' +
        esc(pg.dataset.tab || pg.id) + '</a>';
      [].forEach.call(pg.querySelectorAll('h3[id]'), function (h) {
        if (h.classList.contains('topic-title')) return;
        html += '<a href="#' + h.id + '" data-el="' + h.id + '">' + esc(tidy(h.textContent)) + '</a>';
      });
      html += '</div>';
    });
    html += '</div></div>';
    outlineEl.innerHTML = html;
    outlineEl.dataset.ready = '1';
    outlineEl.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      if (a.dataset.page != null) { go(parseInt(a.dataset.page, 10)); return; }
      var el = document.getElementById(a.dataset.el);
      if (el) { closePanels(); showElement(el); }
    });
  }

  /* ---------- 搜尋 ---------- */
  function buildIndex() {
    pages.forEach(function (pg, pi) {
      var section = '', secTitle = '';
      [].forEach.call(pg.querySelectorAll('h3,h4,p,li,figcaption,td,th'), function (el) {
        if (el.closest('.pageoutline') || el.closest('.pagenav')) return;
        if (el.tagName === 'H3') {
          section = el.id || '';
          secTitle = tidy(el.textContent);
          return;
        }
        var t = tidy(el.textContent);
        if (t.length < 4) return;
        index.push({ el: el, page: pi, text: t, sec: section, secTitle: secTitle });
      });
    });
  }

  var timer = null;
  qEl.addEventListener('input', function () {
    qClear.hidden = !qEl.value;
    clearTimeout(timer);
    timer = setTimeout(function () { runSearch(qEl.value); }, 160);
  });
  qEl.addEventListener('focus', function () { if (qEl.value.trim()) runSearch(qEl.value); });
  qClear.addEventListener('click', function () {
    qEl.value = '';
    qClear.hidden = true;
    closePanels();
    qEl.focus();
  });
  qEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && hits.length) { e.preventDefault(); choose(hitCursor < 0 ? 0 : hitCursor); }
    else if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') { closePanels(); qEl.blur(); }
  });

  function runSearch(raw) {
    var q = raw.trim();
    if (!q) { closePanels(); return; }
    var ql = q.toLowerCase();
    var found = [];
    for (var i = 0; i < index.length && found.length < 80; i++) {
      var t = index[i].text;
      var pos = t.toLowerCase().indexOf(ql);
      if (pos >= 0) found.push({ item: index[i], pos: pos });
    }
    hits = found;
    hitCursor = -1;
    renderResults(found, q);
  }

  function renderResults(found, q) {
    var html = '<div class="panel-inner">';
    if (!found.length) {
      html += '<div class="res-head">搜尋「' + esc(q) + '」</div><div class="nores">沒有找到，換個關鍵字試試（例如：文獻、日誌、海報、競賽）。</div>';
    } else {
      html += '<div class="res-head">搜尋「' + esc(q) + '」：' + found.length + (found.length >= 80 ? '+' : '') + ' 筆結果（↑↓ 選擇，Enter 前往）</div>';
      found.forEach(function (r, k) {
        var it = r.item;
        var t = it.text, pos = r.pos;
        var s = Math.max(0, pos - 26), e = Math.min(t.length, pos + q.length + 54);
        var pre = (s > 0 ? '…' : '') + t.slice(s, pos);
        var mid = t.slice(pos, pos + q.length);
        var post = t.slice(pos + q.length, e) + (e < t.length ? '…' : '');
        html += '<button type="button" class="res" data-k="' + k + '">' +
          '<span class="crumb">PART ' + it.page + ' › ' + esc(it.secTitle || it.el.closest('.page').dataset.tab) + '</span>' +
          '<span class="snip">' + esc(pre) + '<mark>' + esc(mid) + '</mark>' + esc(post) + '</span></button>';
      });
    }
    html += '</div>';
    resultsEl.innerHTML = html;
    resultsEl.hidden = false;
    resultsEl.querySelectorAll('.res').forEach(function (b) {
      b.addEventListener('click', function () { choose(parseInt(b.dataset.k, 10)); });
    });
  }

  function move(d) {
    if (!hits.length) return;
    hitCursor = (hitCursor + d + hits.length) % hits.length;
    var nodes = resultsEl.querySelectorAll('.res');
    nodes.forEach(function (n, i) { n.classList.toggle('on', i === hitCursor); });
    if (nodes[hitCursor]) nodes[hitCursor].scrollIntoView({ block: 'nearest' });
  }

  function choose(k) {
    var r = hits[k];
    if (!r) return;
    var q = qEl.value.trim();
    closePanels();
    showElement(r.item.el, q);
  }

  /* ---------- 標記 ---------- */
  function clearHits() {
    [].forEach.call(document.querySelectorAll('mark.hit'), function (m) {
      var t = document.createTextNode(m.textContent);
      m.parentNode.replaceChild(t, m);
    });
  }

  function markIn(el, q) {
    clearHits();
    if (!q) return;
    var ql = q.toLowerCase(), count = 0;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      var pn = n.parentNode && n.parentNode.nodeName;
      if (pn === 'SCRIPT' || pn === 'STYLE' || pn === 'MARK') continue;
      if (n.nodeValue && n.nodeValue.toLowerCase().indexOf(ql) >= 0) nodes.push(n);
    }
    nodes.forEach(function (node) {
      var text = node.nodeValue, lower = text.toLowerCase();
      var pos, last = 0, frag = document.createDocumentFragment(), found = false;
      while ((pos = lower.indexOf(ql, last)) >= 0 && count < 40) {
        found = true;
        if (pos > last) frag.appendChild(document.createTextNode(text.slice(last, pos)));
        var mk = document.createElement('mark');
        mk.className = 'hit';
        mk.textContent = text.substr(pos, q.length);
        frag.appendChild(mk);
        last = pos + q.length;
        count++;
      }
      if (found) {
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }

  /* ---------- 面板開關 ---------- */
  function closePanels() {
    resultsEl.hidden = true;
    outlineEl.hidden = true;
    outlineBtn.setAttribute('aria-expanded', 'false');
    hits = [];
    hitCursor = -1;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#results') && !e.target.closest('#outline') &&
      !e.target.closest('#outlineBtn') && !e.target.closest('.searchbox')) closePanels();
  });

  /* ---------- 字級 ---------- */
  var STEPS = [0.9, 1, 1.1, 1.25, 1.4];
  var fsPct = document.getElementById('fsPct');
  var fsIndex = 1;
  try {
    var saved = parseFloat(localStorage.getItem('bio_fs'));
    if (!isNaN(saved)) {
      var near = STEPS.map(function (v) { return Math.abs(v - saved); });
      fsIndex = near.indexOf(Math.min.apply(null, near));
    }
  } catch (e) { }

  function applyFs() {
    var v = STEPS[fsIndex];
    document.documentElement.style.setProperty('--fs', v);
    fsPct.textContent = Math.round(v * 100) + '%';
    try { localStorage.setItem('bio_fs', v); } catch (e) { }
  }
  document.getElementById('fsUp').addEventListener('click', function () {
    fsIndex = Math.min(STEPS.length - 1, fsIndex + 1); applyFs();
  });
  document.getElementById('fsDown').addEventListener('click', function () {
    fsIndex = Math.max(0, fsIndex - 1); applyFs();
  });
  fsPct.addEventListener('click', function () { fsIndex = 1; applyFs(); });
  applyFs();

  /* ---------- 全螢幕 ---------- */
  var fsBtn = document.getElementById('fsBtn');
  fsBtn.addEventListener('click', function () {
    if (!document.fullscreenElement) {
      var el = document.documentElement;
      var p = el.requestFullscreen ? el.requestFullscreen() : null;
      if (p && p.catch) p.catch(function () { });
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });
  document.addEventListener('fullscreenchange', function () {
    fsBtn.textContent = document.fullscreenElement ? '⤫ 退出全螢幕' : '⛶ 全螢幕';
  });

  /* ---------- 快捷鍵 ---------- */
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault(); qEl.focus(); return;
    }
    if (e.key === '/' && !typing) { e.preventDefault(); qEl.focus(); return; }
    if (e.key === 'Escape') { closePanels(); return; }
    if (!typing && (e.altKey || e.metaKey || e.ctrlKey)) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    }
  });

  /* ---------- 燈箱（2026.12：原尺寸、左右切換、張數） ---------- */
  var lb = document.getElementById('lb');
  var lbImg = lb.querySelector('img');
  var lbCap = lb.querySelector('.cap');
  var lbNo = document.createElement('div'); lbNo.className = 'no'; lb.appendChild(lbNo);
  var lbPrev = document.createElement('button'); lbPrev.className = 'nav prev'; lbPrev.type = 'button'; lbPrev.setAttribute('aria-label', '上一張'); lbPrev.textContent = '‹'; lb.appendChild(lbPrev);
  var lbNext = document.createElement('button'); lbNext.className = 'nav next'; lbNext.type = 'button'; lbNext.setAttribute('aria-label', '下一張'); lbNext.textContent = '›'; lb.appendChild(lbNext);
  var lbList = [], lbIdx = 0;
  function lbShow(i) {
    if (!lbList.length) return;
    lbIdx = (i + lbList.length) % lbList.length;
    var im = lbList[lbIdx];
    lbImg.src = im.getAttribute('data-full') || im.currentSrc || im.src;
    lbCap.textContent = im.alt || '';
    lbNo.textContent = lbList.length > 1 ? (lbIdx + 1) + ' / ' + lbList.length : '';
    lbPrev.hidden = lbNext.hidden = lbList.length < 2;
  }
  function lbClose() { lb.classList.remove('show'); lbImg.src = ''; }
  document.addEventListener('click', function (e) {
    if (e.target === lbPrev) { lbShow(lbIdx - 1); return; }
    if (e.target === lbNext) { lbShow(lbIdx + 1); return; }
    var img = e.target.closest('.gallery img, .shots img');
    if (img) {
      var sec = img.closest('section.part') || document;
      lbList = Array.prototype.slice.call(sec.querySelectorAll('.gallery img, .shots img'));
      lb.classList.add('show');
      lbShow(lbList.indexOf(img));
      e.preventDefault();
    } else if (e.target.closest('#lb')) {
      lbClose();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('show')) return;
    if (e.key === 'Escape') { lbClose(); }
    else if (e.key === 'ArrowRight') { lbShow(lbIdx + 1); }
    else if (e.key === 'ArrowLeft') { lbShow(lbIdx - 1); }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  /* ---------- 進度條與回頂端 ---------- */
  var bar = document.getElementById('bar'), top = document.getElementById('top');
  function onScroll() {
    var h = document.documentElement;
    var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    bar.style.width = (p * 100) + '%';
    top.classList.toggle('show', h.scrollTop > 600);
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  top.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- 路由 ---------- */
  function route() {
    var h = (location.hash || '').replace('#', '');
    if (!h) { go(0, false); return; }
    var el = document.getElementById(h);
    if (!el) { go(0, false); return; }
    if (el.classList.contains('page')) { go(pages.indexOf(el), false); return; }
    var pg = el.closest('.page');
    var idx = pg ? pages.indexOf(pg) : 0;
    go(idx, false);
    showElement(el);
  }
  window.addEventListener('hashchange', route);

  /* ---------- 列印 ---------- */
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('details').forEach(function (d) {
      d.open = true;
      var s = d.querySelector('summary');
      if (s && tidy(s.textContent) === '看答案') d.classList.add('ans-only');
    });
  });

  buildIndex();
  route();
})();
