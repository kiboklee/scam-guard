/* =========================================================================
   사기 감별기 — 화면 동작
   · 엔진(ScamEngine)은 규칙만 계산합니다. 이 파일은 표시만 담당합니다.
   ========================================================================= */
(function () {
  'use strict';

  var E = window.ScamEngine;
  var C = window.SCAM_CONTENT || {};
  var RULES = window.SCAM_RULES || [];

  var RULE_TITLE = {};
  RULES.forEach(function (r) { RULE_TITLE[r.id] = r.title; });
  var URL_TITLES = {
    'URL-SHORT': '단축 주소', 'URL-IP': 'IP 주소 링크', 'URL-APK': '설치 파일 주소',
    'URL-BRAND': '브랜드 이름 위장 주소', 'URL-OFFICIAL-MID': '공식 주소 위장',
    'URL-TYPO': '공식 주소와 비슷한 주소', 'URL-PUNY': '비슷한 글자 위장',
    'URL-USERINFO': '주소에 @ 포함', 'URL-PORT': '비정상 포트',
    'URL-HTTP': 'http 주소', 'URL-TLD': '주의 도메인', 'URL-TELEGRAM': '텔레그램 링크',
    'URL-OPENCHAT': '오픈채팅 링크', 'URL-LOGIN': '로그인 화면 위장',
    'URL-LONG': '긴 임의 주소', 'URL-PARSE': '주소 형식 오류', 'URL-OFFICIAL': '공식 주소'
  };

  var MUST_NOT = [
    '문자에 적힌 번호로 다시 전화하지 않습니다.',
    '문자에 온 링크를 누르지 않습니다.',
    '출처를 모르는 앱(특히 .apk)을 설치하지 않습니다.',
    '선입금·충전금·수수료·세금을 보내지 않습니다.',
    '상품권 핀번호를 보내지 않습니다. 현금과 같습니다.',
    '인증번호·보안카드·비밀번호를 알려 주지 않습니다.',
    '신분증 사진을 보내지 않습니다.',
    '원격제어 앱(팀뷰어·애니데스크)을 설치하지 않습니다.',
    '현금을 직접 전달하지 않습니다.',
    '“가족에게 알리지 마세요”라는 말에 따르지 않습니다.'
  ];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ── 탭 ───────────────────────────────────────────────────────────── */
  var TABS = ['check', 'types', 'help'];

  function showTab(name, keepScroll) {
    if (TABS.indexOf(name) === -1) name = 'check';
    TABS.forEach(function (t) {
      var btn = $('#tabbtn-' + t), panel = $('#panel-' + t);
      var on = t === name;
      if (btn) { btn.classList.toggle('is-active', on); btn.setAttribute('aria-selected', on ? 'true' : 'false'); }
      if (panel) panel.hidden = !on;
    });
    if (history.replaceState) history.replaceState(null, '', '#' + name);
    if (!keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── 예시 ─────────────────────────────────────────────────────────── */
  function exampleButton(e) {
    return '<button type="button" class="example-btn" data-example="' + e.id + '">' +
      '<span class="example-no" aria-hidden="true">' + e.no + '</span>' +
      '<span>' + esc(e.label) + '</span></button>';
  }

  function renderExamples() {
    var ex = C.EXAMPLES || [];
    var main = $('#example-grid'), extra = $('#example-grid-extra');
    var mainHtml = '', extraHtml = '';
    ex.forEach(function (e, i) {
      if (i < 6) mainHtml += exampleButton(e); else extraHtml += exampleButton(e);
    });
    if (main) main.innerHTML = mainHtml;
    if (extra) extra.innerHTML = extraHtml;
  }

  /* ── 상황별 대처 ──────────────────────────────────────────────────── */
  var currentSituation = 0;

  function renderSituations() {
    var list = C.SITUATIONS || [];
    var tabs = $('#situation-tabs');
    if (!tabs) return;
    tabs.innerHTML = list.map(function (s, i) {
      return '<button type="button" role="tab" class="situation-tab' + (i === currentSituation ? ' is-active' : '') +
        '" aria-selected="' + (i === currentSituation) + '" data-situation="' + i + '">' +
        '<span aria-hidden="true">' + s.emoji + '</span> ' + esc(s.title) + '</button>';
    }).join('');
    renderSituationBody();
  }

  function renderSituationBody() {
    var list = C.SITUATIONS || [];
    var s = list[currentSituation];
    var body = $('#situation-body');
    if (!s || !body) return;
    var steps = s.steps.map(function (st) {
      return '<li><div class="step-t">' + esc(st.t) + '</div>' +
        (st.d ? '<div class="step-d">' + esc(st.d) + '</div>' : '') + '</li>';
    }).join('');
    body.innerHTML =
      '<div class="situation-head"><h3>' + esc(s.emoji + ' ' + s.title) + '</h3>' +
      '<span class="situation-sub">' + esc(s.sub) + '</span></div>' +
      '<ol class="steps">' + steps + '</ol>' +
      (s.caution ? '<div class="caution-box">' + esc(s.caution) + '</div>' : '');
  }

  /* ── 백과 ─────────────────────────────────────────────────────────── */
  function renderPrinciples() {
    var box = $('#principles');
    if (!box) return;
    box.innerHTML = (C.PRINCIPLES || []).map(function (p) {
      return '<div class="principle"><span class="p-n">' + esc(p.n) + '</span>' +
        '<div><div class="p-t">' + esc(p.t) + '</div><div class="p-d">' + esc(p.d) + '</div></div></div>';
    }).join('');
  }

  function renderTypes() {
    var box = $('#type-list');
    if (!box) return;
    box.innerHTML = (C.TYPES || []).map(function (t) {
      var baits = t.baits.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('');
      var flow = t.flow.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
      var never = t.never.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
      var chips = (t.ruleIds || []).map(function (id) {
        return '<span class="chip">' + esc(RULE_TITLE[id] || URL_TITLES[id] || id) + '</span>';
      }).join('');
      return '<details class="type-card">' +
        '<summary><span class="type-no">' + esc(t.no) + '</span>' +
        '<span class="type-name">' + esc(t.emoji + ' ' + t.name) + '</span>' +
        '<span class="type-channel">' + esc(t.channel) + '</span></summary>' +
        '<div class="type-body">' +
        '<p class="type-line">' + esc(t.oneLine) + '</p>' +
        '<div class="block-h">이런 문구로 접근합니다</div>' +
        '<ul class="bait-list">' + baits + '</ul>' +
        '<div class="block-h">진행 순서</div><ol>' + flow + '</ol>' +
        '<div class="block-h">절대 하면 안 되는 것</div>' +
        '<div class="never-block"><ul>' + never + '</ul></div>' +
        '<div class="lesson">💡 ' + esc(t.lesson) + '</div>' +
        '<div class="block-h">이 앱이 잡는 신호</div><div class="chips">' + chips + '</div>' +
        '<div class="type-actions">' +
        (t.exampleId ? '<button type="button" class="btn btn-ghost btn-sm" data-example="' + t.exampleId + '">이 수법으로 검사해 보기</button>' : '') +
        '</div></div></details>';
    }).join('');
  }

  /* ── 연락처 / 금지 목록 ───────────────────────────────────────────── */
  function renderContacts() {
    var box = $('#contact-list');
    if (!box) return;
    box.innerHTML = (C.CONTACTS || []).map(function (c) {
      var links = '', host = '';
      if (c.tel) links += '<a class="btn btn-danger" href="tel:' + esc(c.tel) + '">' + esc(c.tel) + ' 전화</a>';
      if (c.url) {
        try { host = new URL(c.url).hostname; } catch (e) { host = ''; }
        links += '<a class="btn btn-ghost" href="' + esc(c.url) + '" target="_blank" rel="noopener">' +
          (c.linkLabel ? esc(c.linkLabel) : '사이트 열기') + '</a>';
      }
      return '<li class="contact"><div class="contact-org">' + esc(c.org) +
        (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '') + '</div>' +
        '<div class="contact-note">' + esc(c.note) + '</div>' +
        (host ? '<div class="contact-url">' + esc(host) + '</div>' : '') +
        '<div class="contact-links">' + links + '</div></li>';
    }).join('');
  }

  function renderNeverAll() {
    var box = $('#never-all');
    if (!box) return;
    box.innerHTML = MUST_NOT.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('');
  }

  /* ── 결과 ─────────────────────────────────────────────────────────── */
  function severityText(sev) {
    return sev === 'critical' ? '치명' : (sev === 'caution' ? '주의' : '참고');
  }

  function hitHtml(r, text) {
    var cls = r.sev === 'critical' ? 'high' : (r.sev === 'caution' ? 'caution' : 'info');
    var ev = (r.matches || []).map(function (m) {
      var s = Math.max(0, m.start - 26), e = Math.min(text.length, m.end + 26);
      var before = text.slice(s, m.start).replace(/\s+/g, ' ').replace(/^ /, '');
      var hit = text.slice(m.start, m.end).replace(/\s+/g, ' ');
      var after = text.slice(m.end, e).replace(/\s+/g, ' ').replace(/ $/, '');
      var line = (s > 0 ? '…' : '') + esc(before) + '<b>' + esc(hit) + '</b>' + esc(after) + (e < text.length ? '…' : '');
      return '<li>' + line + '</li>';
    }).join('');
    var chips = (r.cats || []).map(function (k) {
      var c = (window.SCAM_CATEGORIES || {})[k];
      return '<span class="chip">' + esc(c ? c.emoji + ' ' + c.name : k) + '</span>';
    }).join('');
    var urls = (r.urls || []).length
      ? '<div class="url-host">해당 주소: ' + esc(r.urls.join(' , ')) + '</div>' : '';
    return '<div class="hit ' + cls + '">' +
      '<div class="hit-head"><span class="sev ' + cls + '">' + severityText(r.sev) + '</span>' +
      '<span class="hit-title">' + esc(r.title) + '</span>' +
      '<span class="rule-id">' + esc(r.id) + '</span></div>' +
      '<p class="hit-why">' + esc(r.why) + '</p>' +
      '<ul class="evidence">' + ev + '</ul>' + urls +
      (chips ? '<div class="chips">' + chips + '</div>' : '') +
      '</div>';
  }

  function urlHtml(u) {
    var flags = (u.flags || []).filter(function (f) { return f.id !== 'URL-OFFICIAL'; });
    var inner = '';
    if (u.official && !flags.length) {
      inner = '<p class="url-ok">✓ 이 앱의 공식 주소 목록과 일치합니다.</p>';
    }
    if (flags.length) {
      inner += '<ul class="url-flags">' + flags.map(function (f) {
        var cls = f.sev === 'critical' ? 'high' : (f.sev === 'caution' ? 'caution' : 'info');
        return '<li><span class="sev ' + cls + '">' + severityText(f.sev) + '</span> <strong>' +
          esc(f.title) + '</strong> — ' + esc(f.why) + '</li>';
      }).join('') + '</ul>';
    }
    if (!inner) {
      inner = '<p class="muted small">이 주소에서는 규칙에 걸린 신호가 없습니다. (안전 판정 아님)</p>';
    }
    return '<div class="url-item"><div class="url-raw">' + esc(u.raw) + '</div>' +
      '<div class="url-host">접속 도메인: ' + esc(u.host || '확인 불가') + '</div>' +
      inner + '</div>';
  }

  function highlightHtml(text, ranges) {
    if (!ranges.length) return esc(text);
    var out = '', pos = 0;
    ranges.forEach(function (r) {
      if (r.start < pos) return;
      out += esc(text.slice(pos, r.start));
      out += '<mark class="' + (r.sev === 'high' ? 'hh' : 'hc') + '">' +
        esc(text.slice(r.start, r.end)) + '</mark>';
      pos = r.end;
    });
    out += esc(text.slice(pos));
    return out;
  }

  function renderEmpty() {
    var box = $('#result');
    if (!box) return;
    box.innerHTML = '<div class="card empty-result">' +
      '<p class="empty-title">아직 검사한 내용이 없습니다.</p>' +
      '<p class="muted">위에 문자를 붙여넣고 <strong>검사하기</strong>를 누르거나, 예시 버튼을 눌러 보세요.</p>' +
      '<p class="muted small">이 앱은 사기 여부를 확정하지 않습니다. 규칙에 걸린 <strong>실제 문구</strong>만 근거로 보여 줍니다.</p>' +
      '</div>';
  }

  function renderResult(res, text) {
    var box = $('#result');
    if (!box) return;
    if (!text || !text.trim()) { renderEmpty(); return; }

    var pct = Math.min(100, Math.round(res.score / 150 * 100));
    var verdict =
      '<div class="verdict ' + res.levelColor + '">' +
      '<div class="verdict-top"><span class="level-badge">' + esc(res.levelLabel) + '</span>' +
      '<p class="verdict-headline">' + esc(res.headline) + '</p></div>' +
      (res.categoryLine ? '<p class="verdict-sub">가장 강한 신호: ' + esc(res.categoryLine) + '</p>' : '') +
      '<div class="scorebar"><span style="width:' + pct + '%"></span></div>' +
      '<p class="score-note">위험 점수 ' + res.score + '점(높을수록 위험) · 걸린 규칙 ' + res.stats.hitRules +
      '개 / 검사한 규칙 ' + res.stats.textRulesChecked + '개 · 찾은 주소 ' + res.stats.urls + '개</p>' +
      '</div>' +
      '<div class="notice"><span aria-hidden="true">⚠️</span><span>' + esc(res.note) + '</span></div>';

    var hits = res.rules.length
      ? res.rules.map(function (r) { return hitHtml(r, text); }).join('')
      : '<div class="hit info"><div class="hit-head"><span class="sev info">참고</span>' +
        '<span class="hit-title">걸린 규칙이 없습니다</span></div>' +
        '<p class="hit-why">사기 문구·주소 규칙 ' + res.stats.textRulesChecked + '개와 비교했지만 일치한 것이 없습니다. ' +
        '이것은 안전을 뜻하지 않습니다. 처음 보는 수법은 규칙에 없을 수 있습니다.</p></div>';

    var urls = res.urls.length
      ? '<div class="urls"><h3>🔗 추출한 주소 ' + res.urls.length + '개</h3>' +
        res.urls.map(urlHtml).join('') + '</div>'
      : '';

    var hl = '<details class="hlbox" open><summary>입력한 글에서 걸린 부분 보기</summary>' +
      '<div class="hl-text">' + highlightHtml(text, res.highlights) + '</div>' +
      '<p class="muted small">빨간 표시 = 치명 신호, 노란 표시 = 주의 신호</p></details>';

    var actions = '<div class="result-actions">' +
      '<a class="btn btn-danger" href="tel:112">112 경찰</a>' +
      '<a class="btn btn-ghost" href="tel:1332">1332 금융감독원</a>' +
      '<a class="btn btn-ghost" href="tel:118">118 KISA</a>' +
      '<button type="button" class="btn btn-ghost" data-goto="help">긴급 대처 보기</button>' +
      '</div>';

    box.innerHTML = verdict +
      '<div class="hits"><h3>걸린 신호와 근거 ' + res.rules.length + '개</h3>' + hits + '</div>' +
      urls + hl + actions +
      '<p class="naebi-inline">수상한 전화·방문이 이어지면 혼자 판단하지 마세요. ' +
      '<a href="https://kiboklee.github.io/iutcall-ai/">내비서 AI</a>에서 사람에게 확인·부탁하거나 ' +
      '<a href="https://pf.kakao.com/_McwxmX" target="_blank" rel="noopener">카톡 상담</a>을 받을 수 있어요.</p>';
  }

  /* ── 검사 ─────────────────────────────────────────────────────────── */
  var input = $('#input');
  var autoTimer = null;

  function runCheck(scroll) {
    var text = input ? input.value : '';
    var res = E.analyze(text);
    renderResult(res, text);
    if (scroll) {
      var box = $('#result');
      if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return res;
  }

  function updateStatus() {
    var text = input ? input.value : '';
    var n = E.extractUrls(text).length;
    var el = $('#live-status');
    if (el) el.textContent = '글자 ' + text.length + '자 · 주소 ' + n + '개 · 입력하면 자동으로 검사됩니다';
  }

  function fillExample(id) {
    var ex = (C.EXAMPLES || []).filter(function (e) { return e.id === id; })[0];
    if (!ex || !input) return;
    input.value = ex.text;
    updateStatus();
    showTab('check', true);
    runCheck(true);
    if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }
  }

  /* ── 자가검증 ─────────────────────────────────────────────────────── */
  function runSelfTest() {
    var box = $('#selftest-result');
    if (!box) return;
    var r = E.runSelfTest(window.SCAM_TESTS);
    var ok = r.failed.length === 0;
    var html = (ok ? '✓ ' : '✕ ') + r.total + '건 중 ' + r.passed + '건 통과' +
      (ok ? ' · 같은 입력에 같은 결과(결정성 확인)' : '');
    if (!ok) {
      html += '<ul>' + r.failed.map(function (f) {
        return '<li>' + esc(f.name) + ' — ' + esc(f.reason) + '</li>';
      }).join('') + '</ul>';
    }
    box.className = 'selftest-result ' + (ok ? 'ok' : 'ng');
    box.innerHTML = html;
  }

  /* ── 초기화 ───────────────────────────────────────────────────────── */
  function init() {
    /* 숫자 표기 */
    var rc = E.ruleCount;
    ['#rule-count', '#rule-count-2'].forEach(function (s) { var el = $(s); if (el) el.textContent = rc; });
    var ov = $('#engine-version'); if (ov) ov.textContent = E.VERSION;
    var oc = $('#official-count'); if (oc) oc.textContent = E.officialDomains.length;
    var fm = $('.foot-meta');
    if (fm) fm.textContent = '엔진 v' + E.VERSION + ' · 규칙 ' + rc + '개 · 2026-12-11';

    renderExamples();
    renderSituations();
    renderPrinciples();
    renderTypes();
    renderContacts();
    renderNeverAll();
    updateStatus();

    /* 탭 */
    $all('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () { showTab(btn.getAttribute('data-tab')); });
    });

    /* 검사 버튼 */
    var btnCheck = $('#btn-check');
    if (btnCheck) btnCheck.addEventListener('click', function () { runCheck(true); });
    var btnClear = $('#btn-clear');
    if (btnClear) btnClear.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      updateStatus(); renderEmpty();
    });

    /* 예시·이동 버튼 (위임) */
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-example],[data-situation],[data-goto]') : null;
      if (!t) return;
      if (t.hasAttribute('data-example')) { fillExample(t.getAttribute('data-example')); return; }
      if (t.hasAttribute('data-situation')) {
        currentSituation = parseInt(t.getAttribute('data-situation'), 10) || 0;
        renderSituations();
        return;
      }
      if (t.getAttribute('data-goto') === 'help') {
        showTab('help');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    /* 입력 */
    if (input) {
      input.addEventListener('input', function () {
        updateStatus();
        clearTimeout(autoTimer);
        autoTimer = setTimeout(function () {
          if (input.value.trim().length >= 8) runCheck(false);
          else if (!input.value.trim()) renderEmpty();
        }, 650);
      });
    }

    /* 자가검증 */
    var btnSelf = $('#btn-selftest');
    if (btnSelf) btnSelf.addEventListener('click', runSelfTest);

    /* 시작 탭 */
    var h = (location.hash || '').replace('#', '');
    if (TABS.indexOf(h) !== -1) showTab(h, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
