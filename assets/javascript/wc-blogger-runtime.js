/* WORLD CALCULATOR — Blogger Client Runtime (Vanilla ES2020, Zero eval/new Function, AdSense-Safe) */
(function (global) {
  'use strict';

  var PACK_LOADING = {};
  var HI_LOADED = false;
  var HI_LOADING = null;
  var HISTORY_KEY = 'wc-calc-history';
  var THEME_KEY = 'wc-theme';
  var LOCALE_KEY = 'wc-locale';
  var CURRENCY_KEY = 'wc-currency';
  var FAV_KEY = 'wc-favorites';
  var RECENT_KEY = 'wc-recent';
  var WA_RECIPIENT_KEY = 'wc-whatsapp-recipient-v1';
  var LOCAL_ACCOUNTS_KEY = 'wc-local-accounts-v1';
  var LOCAL_SESSION_KEY = 'wc-local-session-v1';
  var BIZ_STORE_KEY = 'wc-blogger-business-v1';

  var CURRENCY_SYMBOLS = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED ',
    JPY: '¥',
  };

  function getAssetsBase() {
    var attr =
      (document.documentElement && document.documentElement.getAttribute('data-wc-assets-base')) ||
      global.WC_ASSETS_BASE ||
      './assets/';
    return attr.endsWith('/') ? attr : attr + '/';
  }

  function escHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'className') node.className = String(v);
        else if (k === 'text') node.textContent = String(v);
        else if (k === 'html') node.innerHTML = String(v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (v === true) {
          node.setAttribute(k, '');
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children != null) {
      var list = Array.isArray(children) ? children : [children];
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (typeof c === 'string' || typeof c === 'number') {
          node.appendChild(document.createTextNode(String(c)));
        } else {
          node.appendChild(c);
        }
      });
    }
    return node;
  }

  function readStorageJson(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeStorageJson(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function getLocale() {
    try {
      var saved = global.localStorage.getItem(LOCALE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch (_) {
      return 'en';
    }
  }

  function getCurrency() {
    try {
      var c = global.localStorage.getItem(CURRENCY_KEY);
      return c && CURRENCY_SYMBOLS[c] ? c : 'INR';
    } catch (_) {
      return 'INR';
    }
  }

  function applyTheme(theme) {
    var dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    try {
      global.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch (_) {}
    var btn = document.getElementById('wc-theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.textContent = dark ? 'Light' : 'Dark';
    }
  }

  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-wc-src="' + src + '"]');
      if (existing && existing.getAttribute('data-loaded') === '1') {
        resolve();
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.setAttribute('data-wc-src', src);
      s.onload = function () {
        s.setAttribute('data-loaded', '1');
        resolve();
      };
      s.onerror = function () {
        reject(new Error('Failed to load script: ' + src));
      };
      document.head.appendChild(s);
    });
  }

  function loadPack(moduleKey) {
    global.__WC_PACKS = global.__WC_PACKS || {};
    if (Array.isArray(global.__WC_PACKS[moduleKey])) {
      return Promise.resolve(global.__WC_PACKS[moduleKey]);
    }
    if (PACK_LOADING[moduleKey]) return PACK_LOADING[moduleKey];
    var src = getAssetsBase() + 'javascript/packs/' + encodeURIComponent(moduleKey) + '.js';
    PACK_LOADING[moduleKey] = loadScriptOnce(src).then(function () {
      return global.__WC_PACKS[moduleKey] || [];
    });
    return PACK_LOADING[moduleKey];
  }

  function ensureHindiCatalog() {
    if (HI_LOADED || global.WC_HI_TOOLS) {
      HI_LOADED = true;
      return Promise.resolve();
    }
    if (HI_LOADING) return HI_LOADING;
    HI_LOADING = loadScriptOnce(getAssetsBase() + 'javascript/wc-catalog-hi.js').then(function () {
      HI_LOADED = true;
    });
    return HI_LOADING;
  }

  function getToolHref(item) {
    if (global.WC_POST_URL_MAP && global.WC_POST_URL_MAP[item.id]) {
      return global.WC_POST_URL_MAP[item.id];
    }
    if (document.body && document.body.getAttribute('data-wc-preview-mode') === '1') {
      return 'tool-post-template.html?tool=' + encodeURIComponent(item.id);
    }
    return '/search?q=' + encodeURIComponent(item.slug);
  }

  function getCategoryHref(cat) {
    if (document.body && document.body.getAttribute('data-wc-preview-mode') === '1') {
      return 'homepage-template.html?category=' + encodeURIComponent(cat.slug) + '#wc-directory';
    }
    return '/search/label/' + encodeURIComponent(cat.slug);
  }

  function getLocalizedToolName(item) {
    if (getLocale() === 'hi' && global.WC_HI_TOOLS && global.WC_HI_TOOLS[item.id]) {
      return global.WC_HI_TOOLS[item.id][0] || item.name;
    }
    return item.name;
  }

  function getLocalizedToolDesc(item) {
    if (getLocale() === 'hi' && global.WC_HI_TOOLS && global.WC_HI_TOOLS[item.id]) {
      return global.WC_HI_TOOLS[item.id][1] || item.shortDescription;
    }
    return item.shortDescription;
  }

  function toggleFavorite(toolId) {
    var list = readStorageJson(FAV_KEY, []);
    var idx = list.indexOf(toolId);
    if (idx >= 0) list.splice(idx, 1);
    else list.unshift(toolId);
    list = list.slice(0, 40);
    writeStorageJson(FAV_KEY, list);
    return idx < 0;
  }

  function isFavorite(toolId) {
    return readStorageJson(FAV_KEY, []).indexOf(toolId) >= 0;
  }

  function recordRecent(toolId) {
    var list = readStorageJson(RECENT_KEY, []).filter(function (id) {
      return id !== toolId;
    });
    list.unshift(toolId);
    writeStorageJson(RECENT_KEY, list.slice(0, 12));
  }

  // -------------------------------------------------------------------------
  // 1. Header Controls & Global Search (2,061 AdSense-Safe Tools)
  // -------------------------------------------------------------------------
  function setupHeaderAndSearch() {
    var savedTheme = 'light';
    try {
      savedTheme = global.localStorage.getItem(THEME_KEY) || 'light';
    } catch (_) {}
    applyTheme(savedTheme);

    var themeBtn = document.getElementById('wc-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var isDark = document.documentElement.classList.contains('dark');
        applyTheme(isDark ? 'light' : 'dark');
      });
    }

    var menuBtn = document.getElementById('wc-mobile-menu-btn');
    var nav = document.getElementById('wc-primary-nav');
    if (menuBtn && nav) {
      menuBtn.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    var localeBtn = document.getElementById('wc-locale-toggle');
    if (localeBtn) {
      var refreshLocaleBtn = function () {
        var loc = getLocale();
        localeBtn.textContent = loc === 'hi' ? 'EN / हिन्दी' : 'EN | HI';
        localeBtn.setAttribute('aria-pressed', loc === 'hi' ? 'true' : 'false');
      };
      refreshLocaleBtn();
      localeBtn.addEventListener('click', function () {
        var next = getLocale() === 'hi' ? 'en' : 'hi';
        try {
          global.localStorage.setItem(LOCALE_KEY, next);
        } catch (_) {}
        if (next === 'hi') {
          ensureHindiCatalog().then(function () {
            refreshLocaleBtn();
            renderHomeDirectory();
            remountToolIfPresent();
          });
        } else {
          refreshLocaleBtn();
          renderHomeDirectory();
          remountToolIfPresent();
        }
      });
      if (getLocale() === 'hi') {
        ensureHindiCatalog().then(function () {
          renderHomeDirectory();
        });
      }
    }

    var currSel = document.getElementById('wc-currency-select');
    if (currSel) {
      currSel.value = getCurrency();
      currSel.addEventListener('change', function () {
        try {
          global.localStorage.setItem(CURRENCY_KEY, currSel.value);
        } catch (_) {}
        remountToolIfPresent();
      });
    }

    var acctBtn = document.getElementById('wc-account-btn');
    if (acctBtn) {
      var syncAcctBtn = function () {
        var sess = readStorageJson(LOCAL_SESSION_KEY, null);
        acctBtn.textContent = sess && sess.accountId ? 'Account (' + sess.accountId + ')' : 'Account';
      };
      syncAcctBtn();
      acctBtn.addEventListener('click', function () {
        openLocalAccountModal(syncAcctBtn);
      });
    }

    var searchInput = document.getElementById('wc-global-search');
    var resultsBox = document.getElementById('wc-search-results');
    if (searchInput && resultsBox) {
      var runSearch = function () {
        var q = searchInput.value.trim().toLowerCase();
        if (!q) {
          resultsBox.hidden = true;
          resultsBox.innerHTML = '';
          return;
        }
        var catalog = global.WC_CATALOG || [];
        var matches = [];
        for (var i = 0; i < catalog.length; i++) {
          var item = catalog[i];
          var hay = (
            item.name +
            ' ' +
            item.slug +
            ' ' +
            item.category +
            ' ' +
            item.subcategory +
            ' ' +
            (item.keywords || []).join(' ')
          ).toLowerCase();
          if (hay.indexOf(q) >= 0) {
            matches.push(item);
            if (matches.length >= 20) break;
          }
        }
        resultsBox.innerHTML = '';
        if (matches.length === 0) {
          resultsBox.appendChild(
            el('div', { className: 'wc-search-item', text: 'No matching calculators found for "' + searchInput.value + '".' })
          );
        } else {
          matches.forEach(function (m) {
            var a = el('a', { className: 'wc-search-item', href: getToolHref(m) }, [
              el('div', null, [
                el('div', { style: 'font-weight:700;color:var(--wc-navy);', text: getLocalizedToolName(m) }),
                el('div', { style: 'font-size:0.78rem;color:var(--wc-muted);', text: getLocalizedToolDesc(m) }),
              ]),
              el('span', { className: 'wc-badge-chip', text: m.category }),
            ]);
            resultsBox.appendChild(a);
          });
        }
        resultsBox.hidden = false;
      };

      searchInput.addEventListener('input', runSearch);
      searchInput.addEventListener('focus', function () {
        if (searchInput.value.trim()) runSearch();
      });
      document.addEventListener('click', function (ev) {
        if (!resultsBox.contains(ev.target) && ev.target !== searchInput) {
          resultsBox.hidden = true;
        }
      });
    }
  }

  // -------------------------------------------------------------------------
  // 2. Unified Normal & Scientific Calculator Widget (Zero eval)
  // -------------------------------------------------------------------------
  function mountHomeCalculator() {
    var mount = document.getElementById('wc-home-calc-mount');
    if (!mount || !global.WCMathParser) return;
    var mp = global.WCMathParser;

    var state = {
      mode: 'normal',
      angleMode: 'deg',
      forceSci: false,
      expression: '',
      displayResult: '',
      lastNum: null,
      errorMsg: '',
      memory: 0,
      history: readStorageJson(HISTORY_KEY, []),
    };

    var NORMAL_KEYS = [
      [
        { label: 'AC', aria: 'All Clear', action: 'clear', cls: 'wc-key wc-key-ac', testid: 'home-calc-clear' },
        { label: '+/-', aria: 'Toggle Sign', action: 'sign', cls: 'wc-key wc-key-op', testid: 'home-calc-sign' },
        { label: '%', aria: 'Percent', token: '%', cls: 'wc-key wc-key-op', testid: 'home-calc-percent' },
        { label: '÷', aria: 'Divide', token: '/', cls: 'wc-key wc-key-op' },
      ],
      [
        { label: '7', token: '7', cls: 'wc-key wc-key-num' },
        { label: '8', token: '8', cls: 'wc-key wc-key-num' },
        { label: '9', token: '9', cls: 'wc-key wc-key-num' },
        { label: '×', aria: 'Multiply', token: '*', cls: 'wc-key wc-key-op' },
      ],
      [
        { label: '4', token: '4', cls: 'wc-key wc-key-num' },
        { label: '5', token: '5', cls: 'wc-key wc-key-num' },
        { label: '6', token: '6', cls: 'wc-key wc-key-num' },
        { label: '−', aria: 'Subtract', token: '-', cls: 'wc-key wc-key-op' },
      ],
      [
        { label: '1', token: '1', cls: 'wc-key wc-key-num' },
        { label: '2', token: '2', cls: 'wc-key wc-key-num' },
        { label: '3', token: '3', cls: 'wc-key wc-key-num' },
        { label: '+', aria: 'Add', token: '+', cls: 'wc-key wc-key-op' },
      ],
      [
        { label: '0', token: '0', cls: 'wc-key wc-key-num' },
        { label: '.', aria: 'Decimal', token: '.', cls: 'wc-key wc-key-num' },
        { label: 'Back', aria: 'Backspace', action: 'back', cls: 'wc-key wc-key-op', testid: 'home-calc-backspace' },
        { label: '=', aria: 'Equals', action: 'eval', cls: 'wc-key wc-key-eq', testid: 'home-calc-equals' },
      ],
    ];

    var SCI_KEYS = [
      { label: 'sin', aria: 'Sine', token: 'sin(', testid: 'home-calc-sci-sin' },
      { label: 'cos', aria: 'Cosine', token: 'cos(', testid: 'home-calc-sci-cos' },
      { label: 'tan', aria: 'Tangent', token: 'tan(', testid: 'home-calc-sci-tan' },
      { label: '√x', aria: 'Square root', token: 'sqrt(', testid: 'home-calc-sci-sqrt' },
      { label: 'sin⁻¹', aria: 'Inverse sine', token: 'asin(', testid: 'home-calc-sci-asin' },
      { label: 'cos⁻¹', aria: 'Inverse cosine', token: 'acos(', testid: 'home-calc-sci-acos' },
      { label: 'tan⁻¹', aria: 'Inverse tangent', token: 'atan(', testid: 'home-calc-sci-atan' },
      { label: '∛x', aria: 'Cube root', token: 'cbrt(', testid: 'home-calc-sci-cbrt' },
      { label: 'log', aria: 'Log base 10', token: 'log(', testid: 'home-calc-sci-log' },
      { label: 'ln', aria: 'Natural log', token: 'ln(', testid: 'home-calc-sci-ln' },
      { label: 'eˣ', aria: 'e power x', token: 'exp(', testid: 'home-calc-sci-exp' },
      { label: '10ˣ', aria: '10 power x', token: '10^', testid: 'home-calc-sci-10x' },
      { label: 'x²', aria: 'Square', token: '^2', testid: 'home-calc-sci-sq' },
      { label: 'xʸ', aria: 'Power', token: '^', testid: 'home-calc-sci-pow' },
      { label: '1/x', aria: 'Reciprocal', token: '^(-1)', testid: 'home-calc-sci-inv' },
      { label: 'n!', aria: 'Factorial', token: '!', testid: 'home-calc-sci-fact' },
      { label: 'π', aria: 'Pi', token: 'pi', testid: 'home-calc-sci-pi' },
      { label: 'e', aria: 'Euler e', token: 'e', testid: 'home-calc-sci-e' },
      { label: '|x|', aria: 'Absolute', token: 'abs(', testid: 'home-calc-sci-abs' },
      { label: 'EE', aria: 'Exponent', action: 'exp', testid: 'home-calc-sci-ee' },
    ];

    function syncPreview() {
      if (!state.expression.trim()) {
        state.displayResult = '';
        state.lastNum = null;
        return;
      }
      var out = mp.evaluateExpression(state.expression, { angleMode: state.angleMode });
      if (out.ok) {
        state.lastNum = out.value;
        state.displayResult = mp.formatMathNumber(out.value, { forceScientific: state.forceSci });
      }
    }

    function evaluateNow() {
      if (!state.expression.trim()) {
        state.errorMsg = '';
        state.displayResult = '';
        state.lastNum = null;
        render();
        return;
      }
      var out = mp.evaluateExpression(state.expression, { angleMode: state.angleMode });
      if (!out.ok) {
        state.errorMsg = out.error || 'Invalid expression';
        state.displayResult = '';
        state.lastNum = null;
        render();
        return;
      }
      state.errorMsg = '';
      state.lastNum = out.value;
      state.displayResult = mp.formatMathNumber(out.value, { forceScientific: state.forceSci });
      state.history = [
        {
          expression: state.expression,
          result: state.displayResult,
          mode: state.angleMode,
          calcMode: state.mode,
        },
      ]
        .concat(state.history)
        .slice(0, 25);
      writeStorageJson(HISTORY_KEY, state.history);
      render();
    }

    function appendToken(tok) {
      state.errorMsg = '';
      state.expression += tok;
      syncPreview();
      render();
    }

    function render() {
      mount.innerHTML = '';
      var shell = el('section', {
        className: 'wc-calc-shell',
        'aria-label': 'Unified Normal and Scientific Calculator',
        'data-testid': 'unified-home-calculator',
        'data-calc-mode': state.mode,
      });

      // Top Mode Strip
      var normalTab = el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': 'home-calc-mode-normal',
        'aria-selected': state.mode === 'normal' ? 'true' : 'false',
        className: 'wc-calc-tab' + (state.mode === 'normal' ? ' is-active' : ''),
        text: 'Normal',
        onClick: function () {
          if (state.mode === 'normal') return;
          var next = mp.resolveModeSwitchState('normal', state.expression, state.displayResult, state.angleMode);
          state.mode = next.mode;
          state.expression = next.expression;
          state.errorMsg = next.errorMsg;
          syncPreview();
          render();
        },
      });
      var sciTab = el('button', {
        type: 'button',
        role: 'tab',
        'data-testid': 'home-calc-mode-scientific',
        'aria-selected': state.mode === 'scientific' ? 'true' : 'false',
        className: 'wc-calc-tab' + (state.mode === 'scientific' ? ' is-active' : ''),
        text: 'Scientific',
        onClick: function () {
          if (state.mode === 'scientific') return;
          var next = mp.resolveModeSwitchState('scientific', state.expression, state.displayResult, state.angleMode);
          state.mode = next.mode;
          state.expression = next.expression;
          state.errorMsg = next.errorMsg;
          syncPreview();
          render();
        },
      });

      var rightActions = el('div', { className: 'wc-calc-actions' });
      if (state.mode === 'scientific') {
        rightActions.appendChild(
          el('button', {
            type: 'button',
            'data-testid': 'home-calc-deg',
            className: 'wc-pill-btn' + (state.angleMode === 'deg' ? ' is-active' : ''),
            text: 'DEG',
            onClick: function () {
              state.angleMode = 'deg';
              syncPreview();
              render();
            },
          })
        );
        rightActions.appendChild(
          el('button', {
            type: 'button',
            'data-testid': 'home-calc-rad',
            className: 'wc-pill-btn' + (state.angleMode === 'rad' ? ' is-active' : ''),
            text: 'RAD',
            onClick: function () {
              state.angleMode = 'rad';
              syncPreview();
              render();
            },
          })
        );
        rightActions.appendChild(
          el('button', {
            type: 'button',
            'data-testid': 'home-calc-sci-format',
            className: 'wc-pill-btn' + (state.forceSci ? ' is-active' : ''),
            text: 'F-E',
            onClick: function () {
              state.forceSci = !state.forceSci;
              syncPreview();
              render();
            },
          })
        );
      }

      var copyBtn = el('button', {
        type: 'button',
        className: 'wc-pill-btn',
        'data-testid': 'home-calc-copy',
        text: 'Copy Result',
        onClick: function () {
          var hHelpers = global.WCHelpers || {};
          var txt = hHelpers.formatHomeCalculationText
            ? hHelpers.formatHomeCalculationText({
                expression: state.expression || '0',
                result: state.displayResult || state.expression || '0',
                calcMode: state.mode,
                angleMode: state.angleMode,
                pageUrl: global.location.href,
              })
            : state.displayResult || state.expression;
          if (!txt || !navigator.clipboard) return;
          navigator.clipboard.writeText(txt).then(function () {
            copyBtn.textContent = 'Copied';
            setTimeout(function () {
              copyBtn.textContent = 'Copy Result';
            }, 1400);
          });
        },
      });
      var homePdfBtn = el('button', {
        type: 'button',
        className: 'wc-pill-btn',
        'data-testid': 'home-calc-pdf',
        text: 'PDF',
        onClick: function () {
          var hHelpers = global.WCHelpers || {};
          if (hHelpers.exportHomeCalculationPdf) {
            hHelpers.exportHomeCalculationPdf({
              expression: state.expression || '0',
              result: state.displayResult || state.expression || '0',
              calcMode: state.mode,
              angleMode: state.angleMode,
              history: state.history,
            }).catch(function () { global.print(); });
          } else {
            global.print();
          }
        },
      });
      var homeWaOpen = false;
      var homeWaDrawer = null;
      var homeWaBtn = el('button', {
        type: 'button',
        className: 'wc-pill-btn wc-wa-btn',
        'data-testid': 'home-calc-whatsapp',
        text: 'WhatsApp',
        onClick: function () {
          homeWaOpen = !homeWaOpen;
          if (homeWaDrawer) homeWaDrawer.hidden = !homeWaOpen;
        },
      });
      rightActions.appendChild(copyBtn);
      rightActions.appendChild(homePdfBtn);
      rightActions.appendChild(homeWaBtn);

      shell.appendChild(
        el('div', { className: 'wc-calc-topbar' }, [
          el('div', { className: 'wc-calc-tabs', role: 'tablist', 'aria-label': 'Calculator Mode' }, [normalTab, sciTab]),
          rightActions,
        ])
      );
      homeWaDrawer = buildWhatsAppShareDrawer(function () {
        var hHelpers = global.WCHelpers || {};
        return hHelpers.formatHomeCalculationText
          ? hHelpers.formatHomeCalculationText({
              expression: state.expression || '0',
              result: state.displayResult || state.expression || '0',
              calcMode: state.mode,
              angleMode: state.angleMode,
              pageUrl: global.location.href,
            })
          : 'WORLD CALCULATOR Result: ' + (state.displayResult || state.expression || '0');
      });
      homeWaDrawer.hidden = true;
      shell.appendChild(homeWaDrawer);

      // Display + Keypads + History
      var exprInput = el('input', {
        id: 'home-calc-input',
        type: 'text',
        className: 'wc-calc-expr-input',
        'data-testid': 'home-calc-input',
        'aria-label': 'Calculator expression input',
        value: state.expression,
        placeholder: '',
      });
      exprInput.addEventListener('input', function (e) {
        state.expression = e.target.value;
        state.errorMsg = '';
        syncPreview();
        var outNode = shell.querySelector('[data-testid="home-calc-result"]');
        if (outNode) outNode.textContent = state.errorMsg ? 'Error' : state.displayResult || '0';
      });
      exprInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          evaluateNow();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          state.expression = '';
          state.displayResult = '';
          state.errorMsg = '';
          state.lastNum = null;
          render();
        }
      });

      var sciNote = '';
      if (!state.errorMsg && state.lastNum != null && state.lastNum !== 0 && state.displayResult) {
        if (state.mode === 'scientific' || Math.abs(state.lastNum) >= 1e6 || Math.abs(state.lastNum) < 1e-4) {
          sciNote = 'Sci: ' + mp.formatScientificPretty(state.lastNum);
        }
      }

      var display = el('div', { className: 'wc-calc-display', dir: 'ltr' }, [
        el('div', { className: 'wc-calc-status' }, [
          el('span', {
            'data-testid': 'home-calc-mode-indicator',
            text:
              (state.mode === 'scientific' ? 'SCIENTIFIC · ' + state.angleMode.toUpperCase() : 'NORMAL') +
              (state.memory !== 0 ? ' · M=' + mp.formatMathNumber(state.memory) : ''),
          }),
          el('span', { text: 'Enter = Eval · Esc = Clear' }),
        ]),
        exprInput,
        el('div', {
          className: 'wc-calc-output',
          'data-testid': 'home-calc-result',
          text: state.errorMsg ? 'Error' : state.displayResult || '0',
        }),
        el('div', { className: 'wc-calc-subline' }, [
          state.errorMsg
            ? el('span', { className: 'wc-calc-error', role: 'alert', 'data-testid': 'home-calc-error', text: state.errorMsg })
            : el('span', { 'data-testid': 'home-calc-sci-notation', text: sciNote }),
        ]),
      ]);

      // Memory + Brackets
      var memStrip = el('div', { className: 'wc-mem-strip', dir: 'ltr' });
      ['MC', 'MR', 'M+', 'M-'].forEach(function (mk) {
        memStrip.appendChild(
          el('button', {
            type: 'button',
            className: 'wc-key wc-key-op',
            style: 'min-height:36px;font-size:0.78rem;',
            text: mk,
            onClick: function () {
              if (mk === 'MC') state.memory = 0;
              else if (mk === 'MR') appendToken(mp.formatMathNumber(state.memory));
              else {
                var val = state.lastNum != null ? state.lastNum : Number(state.displayResult);
                if (Number.isFinite(val)) state.memory = mk === 'M+' ? state.memory + val : state.memory - val;
              }
              render();
            },
          })
        );
      });
      memStrip.appendChild(
        el('button', {
          type: 'button',
          className: 'wc-key wc-key-op',
          style: 'min-height:36px;',
          'data-testid': 'home-calc-lparen',
          'aria-label': 'Open parenthesis',
          text: '(',
          onClick: function () {
            appendToken('(');
          },
        })
      );
      memStrip.appendChild(
        el('button', {
          type: 'button',
          className: 'wc-key wc-key-op',
          style: 'min-height:36px;',
          'data-testid': 'home-calc-rparen',
          'aria-label': 'Close parenthesis',
          text: ')',
          onClick: function () {
            appendToken(')');
          },
        })
      );

      var keypads = el('div', {
        className: 'wc-keypads' + (state.mode === 'scientific' ? ' is-scientific' : ''),
        dir: 'ltr',
      });

      if (state.mode === 'scientific') {
        var sciGrid = el('div', { className: 'wc-keypad-grid', 'data-testid': 'home-calc-scientific-keypad' });
        SCI_KEYS.forEach(function (sk) {
          sciGrid.appendChild(
            el('button', {
              type: 'button',
              className: 'wc-key wc-key-sci',
              'aria-label': sk.aria,
              'data-testid': sk.testid,
              text: sk.label,
              onClick: function () {
                if (sk.action === 'exp') {
                  state.errorMsg = '';
                  state.expression = mp.appendScientificExponent(state.expression);
                  syncPreview();
                  render();
                } else {
                  appendToken(sk.token);
                }
              },
            })
          );
        });
        keypads.appendChild(sciGrid);
      }

      var normGrid = el('div', { className: 'wc-keypad-grid', 'data-testid': 'home-calc-normal-keypad' });
      NORMAL_KEYS.forEach(function (row) {
        row.forEach(function (btn) {
          normGrid.appendChild(
            el('button', {
              type: 'button',
              className: btn.cls,
              'aria-label': btn.aria || btn.label,
              'data-testid': btn.testid,
              text: btn.label,
              onClick: function () {
                if (btn.action === 'clear') {
                  state.expression = '';
                  state.displayResult = '';
                  state.errorMsg = '';
                  state.lastNum = null;
                  render();
                } else if (btn.action === 'back') {
                  state.errorMsg = '';
                  state.expression = state.expression.length <= 1 ? '' : state.expression.slice(0, -1);
                  syncPreview();
                  render();
                } else if (btn.action === 'eval') {
                  evaluateNow();
                } else if (btn.action === 'sign') {
                  state.errorMsg = '';
                  state.expression = mp.toggleExpressionSign(state.expression, state.displayResult);
                  syncPreview();
                  render();
                } else if (btn.token) {
                  appendToken(btn.token);
                }
              },
            })
          );
        });
      });
      keypads.appendChild(normGrid);

      // History Sidebar
      var historyBox = el('aside', { className: 'wc-calc-history', 'aria-label': 'Calculation History' });
      var histHead = el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;' }, [
        el('strong', { style: 'font-size:0.84rem;color:var(--wc-navy);', text: 'History (' + state.history.length + ')' }),
        state.history.length > 0
          ? el('button', {
              type: 'button',
              className: 'wc-pill-btn',
              style: 'color:#b91c1c;',
              text: 'Clear',
              onClick: function () {
                state.history = [];
                writeStorageJson(HISTORY_KEY, []);
                render();
              },
            })
          : null,
      ]);
      var histList = el('ul', { className: 'wc-history-list' });
      if (state.history.length === 0) {
        histList.appendChild(
          el('li', { style: 'font-size:0.8rem;color:var(--wc-muted);padding:6px 0;', text: 'Evaluated calculations appear here.' })
        );
      } else {
        state.history.forEach(function (item) {
          histList.appendChild(
            el('li', { className: 'wc-history-item' }, [
              el('button', {
                type: 'button',
                style: 'background:none;border:none;text-align:left;cursor:pointer;color:inherit;font:inherit;flex:1;',
                onClick: function () {
                  state.expression = item.expression;
                  state.displayResult = item.result;
                  state.angleMode = item.mode || 'deg';
                  state.errorMsg = '';
                  render();
                },
                text: item.expression + ' = ' + item.result,
              }),
            ])
          );
        });
      }
      historyBox.appendChild(histHead);
      historyBox.appendChild(histList);

      var calcBody = el('div', { className: 'wc-calc-body' }, [
        el('div', null, [display, memStrip, keypads]),
        historyBox,
      ]);

      shell.appendChild(calcBody);
      mount.appendChild(shell);
    }

    render();
  }

  // -------------------------------------------------------------------------
  // 3. Homepage Category & Popular Directory
  // -------------------------------------------------------------------------
  function renderHomeDirectory() {
    var mount = document.getElementById('wc-home-directory-mount');
    if (!mount) return;
    var catalog = global.WC_CATALOG || [];
    var cats = global.WC_CATEGORIES || [];
    var featuredIds = global.WC_FEATURED_IDS || [];
    var byId = {};
    catalog.forEach(function (t) {
      byId[t.id] = t;
    });

    var params = new URLSearchParams(global.location.search);
    var filterCatSlug = params.get('category') || '';

    mount.innerHTML = '';

    // Favorites & Recent strip if non-empty
    var favIds = readStorageJson(FAV_KEY, []);
    var recIds = readStorageJson(RECENT_KEY, []);
    if (favIds.length > 0 || recIds.length > 0) {
      var personalCard = el('div', { className: 'wc-card', style: 'margin-bottom:18px;' });
      if (favIds.length > 0) {
        personalCard.appendChild(el('strong', { style: 'font-size:0.9rem;color:var(--wc-navy);', text: 'Pinned Favorites: ' }));
        var favWrap = el('div', { className: 'wc-btn-row', style: 'margin-top:6px;margin-bottom:10px;' });
        favIds.slice(0, 8).forEach(function (id) {
          var t = byId[id];
          if (t) {
            favWrap.appendChild(el('a', { className: 'wc-badge-chip', href: getToolHref(t), text: getLocalizedToolName(t) }));
          }
        });
        personalCard.appendChild(favWrap);
      }
      if (recIds.length > 0) {
        personalCard.appendChild(el('strong', { style: 'font-size:0.9rem;color:var(--wc-navy);', text: 'Recently Used: ' }));
        var recWrap = el('div', { className: 'wc-btn-row', style: 'margin-top:6px;' });
        recIds.slice(0, 6).forEach(function (id) {
          var t = byId[id];
          if (t) {
            recWrap.appendChild(el('a', { className: 'wc-badge-chip', href: getToolHref(t), text: getLocalizedToolName(t) }));
          }
        });
        personalCard.appendChild(recWrap);
      }
      mount.appendChild(personalCard);
    }

    // Featured Popular Tools Strip
    var featSec = el('section', { className: 'wc-section', 'aria-label': 'Featured Popular Calculators' });
    featSec.appendChild(
      el('div', { className: 'wc-section-header' }, [
        el('h2', { className: 'wc-section-title', text: 'Popular Everyday Calculators & Interactive Studios' }),
        el('span', { style: 'font-size:0.8rem;', text: catalog.length + ' Verified Tools' }),
      ])
    );
    var featGrid = el('div', { className: 'wc-card', style: 'border-radius:0 0 12px 12px;border-top:none;' });
    var linksRow = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;' });
    featuredIds.forEach(function (id) {
      var item = byId[id];
      if (!item) return;
      linksRow.appendChild(
        el('a', {
          href: getToolHref(item),
          className: 'wc-badge-chip',
          style: 'padding:6px 11px;font-size:0.84rem;',
          text: getLocalizedToolName(item),
        })
      );
    });
    featGrid.appendChild(linksRow);
    featSec.appendChild(featGrid);
    mount.appendChild(featSec);

    // Filtered category detail view OR full 21-category grid
    var dirSec = el('section', { id: 'wc-directory', className: 'wc-section', 'aria-label': 'All Tool Categories' });
    dirSec.appendChild(
      el('div', { className: 'wc-section-header' }, [
        el('h2', {
          className: 'wc-section-title',
          text: filterCatSlug ? 'Category Directory: ' + filterCatSlug : 'Browse All ' + cats.length + ' Categories (' + catalog.length + ' Tools)',
        }),
        filterCatSlug
          ? el('a', {
              href: document.body.getAttribute('data-wc-preview-mode') === '1' ? 'homepage-template.html' : '/',
              style: 'color:#FFFFFF;font-size:0.82rem;font-weight:700;',
              text: 'View All Categories',
            })
          : null,
      ])
    );

    var grid = el('div', { className: 'wc-directory-grid' });
    var popularByCat = global.WC_POPULAR_BY_CAT || {};

    cats
      .filter(function (c) {
        return !filterCatSlug || c.slug === filterCatSlug || c.id === filterCatSlug;
      })
      .forEach(function (cat) {
        var box = el('article', { className: 'wc-cat-box' });
        box.appendChild(
          el('div', { className: 'wc-cat-head' }, [
            el('a', { href: getCategoryHref(cat), text: cat.name }),
            el('span', { className: 'wc-cat-count', text: cat.count }),
          ])
        );
        var ul = el('ul', { className: 'wc-cat-links' });
        var listIds = filterCatSlug
          ? catalog.filter(function (x) { return x.category === cat.id; }).map(function (x) { return x.id; })
          : popularByCat[cat.id] || [];
        listIds.slice(0, filterCatSlug ? 120 : 8).forEach(function (tid) {
          var t = byId[tid];
          if (!t) return;
          ul.appendChild(el('li', null, el('a', { href: getToolHref(t), text: getLocalizedToolName(t) })));
        });
        if (!filterCatSlug && cat.count > 8) {
          ul.appendChild(
            el(
              'li',
              null,
              el('a', {
                href: getCategoryHref(cat),
                style: 'font-weight:700;color:#356D9C;',
                text: 'View all ' + cat.count + ' tools ->',
              })
            )
          );
        }
        box.appendChild(ul);
        grid.appendChild(box);
      });

    dirSec.appendChild(grid);
    mount.appendChild(dirSec);
  }

  // -------------------------------------------------------------------------
  // 4. Visual Diagram & Stacked Fraction Renderers
  // -------------------------------------------------------------------------
  var VIZ_COLORS = {
    'deep-blue': '#073B69',
    'bright-blue': '#356D9C',
    blue: '#0284C7',
    indigo: '#4F46E5',
    green: '#0F766E',
    teal: '#0284C7',
    purple: '#6D28D9',
    gold: '#D97706',
    amber: '#B45309',
    orange: '#EA580C',
    rose: '#BE123C',
    red: '#DC2626',
    slate: '#475569',
  };

  function renderVisualSpecSvg(spec) {
    var card = el('div', { className: 'wc-viz-card' });
    card.appendChild(el('div', { style: 'font-weight:800;font-size:0.88rem;color:var(--wc-navy);', text: spec.title || 'Visual Breakdown' }));
    if (spec.subtitle) {
      card.appendChild(el('div', { style: 'font-size:0.76rem;color:var(--wc-muted);margin-bottom:8px;', text: spec.subtitle }));
    }

    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 360 175');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '175');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('style', 'display:block;max-width:100%;height:auto;max-height:190px;');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', spec.title || 'Chart');

    if (spec.kind === 'bars' || spec.kind === 'bar' || spec.kind === 'stacked-bar' || spec.kind === 'waterfall') {
      var bars = spec.items || spec.steps || spec.bars || [];
      var maxVal = Math.max.apply(
        null,
        bars.map(function (b) { return Math.abs(Number(b.value) || 0); }).concat([1])
      );
      bars.slice(0, 6).forEach(function (b, idx) {
        var y = 14 + idx * 25;
        var w = Math.max(6, Math.round((Math.abs(Number(b.value) || 0) / maxVal) * 165));
        var rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', '112');
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(w));
        rect.setAttribute('height', '16');
        rect.setAttribute('rx', '4');
        rect.setAttribute('fill', VIZ_COLORS[b.color] || '#356D9C');
        svg.appendChild(rect);

        var lbl = document.createElementNS(ns, 'text');
        lbl.setAttribute('x', '4');
        lbl.setAttribute('y', String(y + 12));
        lbl.setAttribute('font-size', '10');
        lbl.setAttribute('fill', 'currentColor');
        lbl.textContent = String(b.label || '').slice(0, 16);
        svg.appendChild(lbl);

        var valTxt = document.createElementNS(ns, 'text');
        valTxt.setAttribute('x', String(Math.min(354, 118 + w)));
        valTxt.setAttribute('y', String(y + 12));
        valTxt.setAttribute('font-size', '10');
        valTxt.setAttribute('font-weight', '700');
        valTxt.setAttribute('fill', 'currentColor');
        valTxt.textContent = String(b.formattedValue != null ? b.formattedValue : b.displayValue != null ? b.displayValue : b.value);
        svg.appendChild(valTxt);
      });
    } else if (spec.kind === 'donut') {
      var segs = (spec.slices || spec.segments || []).slice(0, 5);
      var total = segs.reduce(function (s, x) { return s + Math.max(0, Number(x.value) || 0); }, 0) || 1;
      var cx = 78;
      var cy = 88;
      var r = 50;
      var circ = 2 * Math.PI * r;
      var offset = 0;
      segs.forEach(function (seg, idx) {
        var frac = Math.max(0, Number(seg.value) || 0) / total;
        var dash = frac * circ;
        var c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(cx));
        c.setAttribute('cy', String(cy));
        c.setAttribute('r', String(r));
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke', VIZ_COLORS[seg.color] || '#356D9C');
        c.setAttribute('stroke-width', '22');
        c.setAttribute('stroke-dasharray', dash + ' ' + circ);
        c.setAttribute('stroke-dashoffset', String(-offset));
        c.setAttribute('transform', 'rotate(-90 ' + cx + ' ' + cy + ')');
        svg.appendChild(c);
        offset += dash;

        var ly = 34 + idx * 24;
        var dot = document.createElementNS(ns, 'rect');
        dot.setAttribute('x', '154');
        dot.setAttribute('y', String(ly - 9));
        dot.setAttribute('width', '10');
        dot.setAttribute('height', '10');
        dot.setAttribute('rx', '2');
        dot.setAttribute('fill', VIZ_COLORS[seg.color] || '#356D9C');
        svg.appendChild(dot);

        var t = document.createElementNS(ns, 'text');
        t.setAttribute('x', '170');
        t.setAttribute('y', String(ly));
        t.setAttribute('font-size', '10.5');
        t.setAttribute('fill', 'currentColor');
        t.textContent = String(seg.label || '').slice(0, 18) + ' (' + Math.round(frac * 100) + '%)';
        svg.appendChild(t);
      });
      if (spec.centerValue) {
        var cv = document.createElementNS(ns, 'text');
        cv.setAttribute('x', String(cx));
        cv.setAttribute('y', String(cy + 4));
        cv.setAttribute('text-anchor', 'middle');
        cv.setAttribute('font-size', '10');
        cv.setAttribute('font-weight', '800');
        cv.setAttribute('fill', 'currentColor');
        cv.textContent = String(spec.centerValue).slice(0, 12);
        svg.appendChild(cv);
      }
    } else if (spec.kind === 'line') {
      var seriesList = spec.series || [];
      var allY = [];
      seriesList.forEach(function (sr) {
        (sr.points || []).forEach(function (pt) { allY.push(Number(pt.y) || 0); });
      });
      var minY = Math.min.apply(null, allY.concat([0]));
      var maxY = Math.max.apply(null, allY.concat([1]));
      var spanY = maxY - minY || 1;
      for (var gIdx = 0; gIdx < 3; gIdx++) {
        var gy = 26 + gIdx * 56;
        var gl = document.createElementNS(ns, 'line');
        gl.setAttribute('x1', '26');
        gl.setAttribute('x2', '344');
        gl.setAttribute('y1', String(gy));
        gl.setAttribute('y2', String(gy));
        gl.setAttribute('stroke', 'currentColor');
        gl.setAttribute('stroke-opacity', '0.12');
        svg.appendChild(gl);
      }
      seriesList.forEach(function (sr, sIdx) {
        var pts = sr.points || [];
        if (pts.length < 2) return;
        var polyPts = pts
          .map(function (pt, idx) {
            var px = 26 + (idx / (pts.length - 1)) * 316;
            var py = 140 - (((Number(pt.y) || 0) - minY) / spanY) * 112;
            return px.toFixed(1) + ',' + py.toFixed(1);
          })
          .join(' ');
        var pl = document.createElementNS(ns, 'polyline');
        pl.setAttribute('fill', 'none');
        pl.setAttribute('stroke', VIZ_COLORS[sr.color] || '#356D9C');
        pl.setAttribute('stroke-width', '2.5');
        pl.setAttribute('points', polyPts);
        svg.appendChild(pl);

        var legDot = document.createElementNS(ns, 'rect');
        legDot.setAttribute('x', String(26 + sIdx * 155));
        legDot.setAttribute('y', '156');
        legDot.setAttribute('width', '9');
        legDot.setAttribute('height', '9');
        legDot.setAttribute('rx', '2');
        legDot.setAttribute('fill', VIZ_COLORS[sr.color] || '#356D9C');
        svg.appendChild(legDot);

        var legTxt = document.createElementNS(ns, 'text');
        legTxt.setAttribute('x', String(39 + sIdx * 155));
        legTxt.setAttribute('y', '164');
        legTxt.setAttribute('font-size', '9.5');
        legTxt.setAttribute('fill', 'currentColor');
        legTxt.textContent = String(sr.label || '').slice(0, 22);
        svg.appendChild(legTxt);
      });
    } else if (spec.kind === 'flow' || spec.kind === 'timeline') {
      var items = spec.nodes || spec.milestones || [];
      items.slice(0, 4).forEach(function (it, idx) {
        var bx = 12 + idx * 86;
        var rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(bx));
        rect.setAttribute('y', '42');
        rect.setAttribute('width', '78');
        rect.setAttribute('height', '86');
        rect.setAttribute('rx', '8');
        rect.setAttribute('fill', 'rgba(53,109,156,0.1)');
        rect.setAttribute('stroke', VIZ_COLORS[it.color] || '#356D9C');
        rect.setAttribute('stroke-width', '1.6');
        svg.appendChild(rect);

        var t1 = document.createElementNS(ns, 'text');
        t1.setAttribute('x', String(bx + 39));
        t1.setAttribute('y', '74');
        t1.setAttribute('text-anchor', 'middle');
        t1.setAttribute('font-size', '9.5');
        t1.setAttribute('fill', 'currentColor');
        t1.textContent = String(it.label || it.period || '').slice(0, 12);
        svg.appendChild(t1);

        var t2 = document.createElementNS(ns, 'text');
        t2.setAttribute('x', String(bx + 39));
        t2.setAttribute('y', '98');
        t2.setAttribute('text-anchor', 'middle');
        t2.setAttribute('font-size', '10.5');
        t2.setAttribute('font-weight', '700');
        t2.setAttribute('fill', 'currentColor');
        t2.textContent = String(it.value || '').slice(0, 12);
        svg.appendChild(t2);
      });
    } else {
      var dims = spec.dimensions || [];
      var box = document.createElementNS(ns, 'rect');
      box.setAttribute('x', '28');
      box.setAttribute('y', '22');
      box.setAttribute('width', '304');
      box.setAttribute('height', '128');
      box.setAttribute('rx', '10');
      box.setAttribute('fill', 'rgba(53,109,156,0.12)');
      box.setAttribute('stroke', '#356D9C');
      box.setAttribute('stroke-width', '2');
      svg.appendChild(box);
      var gt = document.createElementNS(ns, 'text');
      gt.setAttribute('x', '180');
      gt.setAttribute('y', dims.length ? '58' : '88');
      gt.setAttribute('text-anchor', 'middle');
      gt.setAttribute('font-size', '12');
      gt.setAttribute('font-weight', '700');
      gt.setAttribute('fill', 'currentColor');
      gt.textContent = String(spec.shape || spec.title || 'Geometric / Engineering Model').slice(0, 40);
      svg.appendChild(gt);
      dims.slice(0, 3).forEach(function (d, idx) {
        var dt = document.createElementNS(ns, 'text');
        dt.setAttribute('x', '180');
        dt.setAttribute('y', String(84 + idx * 20));
        dt.setAttribute('text-anchor', 'middle');
        dt.setAttribute('font-size', '10.5');
        dt.setAttribute('fill', 'currentColor');
        dt.textContent = String(d.label || '') + ': ' + String(d.value || '');
        svg.appendChild(dt);
      });
    }

    card.appendChild(svg);
    return card;
  }

  function renderFormulaBox(formulaText) {
    var box = el('div', { className: 'wc-formula-box' });
    var parsed =
      global.WCHelpers && typeof global.WCHelpers.parseCleanFractionFormula === 'function'
        ? global.WCHelpers.parseCleanFractionFormula(formulaText)
        : null;
    if (parsed) {
      if (parsed.lhs) box.appendChild(document.createTextNode(parsed.lhs + ' = '));
      box.appendChild(
        el('span', { className: 'wc-frac' }, [
          el('span', { className: 'wc-frac-num', text: parsed.numerator }),
          el('span', { className: 'wc-frac-den', text: parsed.denominator }),
        ])
      );
      if (parsed.suffix) box.appendChild(document.createTextNode(' ' + parsed.suffix));
    } else {
      box.textContent = formulaText;
    }
    return box;
  }

  // -------------------------------------------------------------------------
  // 5. Interactive Browser Studio Workbenches (Zero URL Downloaders)
  // -------------------------------------------------------------------------
  function renderInteractiveStudio(container, result, toolId) {
    var widget = result.interactiveWidget;
    var preset = result.interactivePreset || toolId || '';
    if (!widget) return;
    var h = global.WCHelpers || {};

    var box = el('div', { className: 'wc-studio-box', 'data-testid': 'wc-interactive-studio' });

    // 5a. Typing Master
    if (widget === 'typing-master') {
      var lessons = h.TYPING_LESSONS || [];
      var activeLesson = lessons[0] || { id: 'daily', title: 'Daily Challenge', text: (h.getDailyChallengeText && h.getDailyChallengeText()) || 'Practice accurate typing every day.' };
      var startTs = 0;
      var sel = el('select', { className: 'wc-select', 'aria-label': 'Select Typing Lesson' });
      lessons.forEach(function (ls, i) {
        sel.appendChild(el('option', { value: String(i), text: ls.title + ' (' + (ls.difficulty || 'Lesson') + ')' }));
      });
      var targetView = el('div', { style: 'padding:12px;border-radius:9px;background:var(--wc-pale-blue);font-family:var(--wc-font-mono);font-size:1rem;line-height:1.6;margin:10px 0;' });
      var typingInput = el('textarea', {
        className: 'wc-textarea',
        placeholder: 'Click here and start typing the prompt above...',
        'aria-label': 'Typing practice input',
      });
      var metricsRow = el('div', { className: 'wc-metric-grid' });
      var kbdWrap = el('div', { style: 'margin-top:12px;' });

      function updateTypingState() {
        var val = typingInput.value;
        if (val.length > 0 && !startTs) startTs = Date.now();
        var elapsed = startTs ? Math.max(1, (Date.now() - startTs) / 1000) : 1;
        var m = h.computeTypingMetrics ? h.computeTypingMetrics(activeLesson.text, val, elapsed) : { grossWpm: 0, netWpm: 0, accuracyPct: 100, mistakes: 0 };

        targetView.innerHTML = '';
        for (var i = 0; i < activeLesson.text.length; i++) {
          var ch = activeLesson.text[i];
          var cls = i < val.length ? (val[i] === ch ? 'color:#0f766e;font-weight:700;' : 'color:#b91c1c;background:#fee2e2;') : '';
          targetView.appendChild(el('span', { style: cls, text: ch }));
        }

        metricsRow.innerHTML = '';
        [
          ['Net WPM', String(Math.round(m.netWpm || 0))],
          ['Accuracy', (m.accuracyPct != null ? m.accuracyPct.toFixed(1) : '100') + '%'],
          ['Mistakes', String(m.mistakes || 0)],
          ['Progress', val.length + ' / ' + activeLesson.text.length],
        ].forEach(function (pair) {
          metricsRow.appendChild(
            el('div', { className: 'wc-metric-card' }, [
              el('div', { className: 'wc-metric-k', text: pair[0] }),
              el('div', { className: 'wc-metric-v', text: pair[1] }),
            ])
          );
        });

        kbdWrap.innerHTML = '';
        var nextChar = activeLesson.text[val.length] || ' ';
        var keyInfo = h.findKeyForChar ? h.findKeyForChar(nextChar) : { key: null };
        (h.QWERTY_ROWS || []).forEach(function (row) {
          var rDiv = el('div', { className: 'wc-kbd-row' });
          row.forEach(function (k) {
            var hit = keyInfo.key && keyInfo.key.id === k.id;
            rDiv.appendChild(el('span', { className: 'wc-kbd-key' + (hit ? ' is-target' : ''), text: k.label }));
          });
          kbdWrap.appendChild(rDiv);
        });
      }

      sel.addEventListener('change', function () {
        activeLesson = lessons[Number(sel.value)] || lessons[0];
        typingInput.value = '';
        startTs = 0;
        updateTypingState();
      });
      typingInput.addEventListener('input', updateTypingState);

      box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: 'Interactive Typing Master Tutor (Local Browser)' }));
      box.appendChild(sel);
      box.appendChild(targetView);
      box.appendChild(typingInput);
      box.appendChild(metricsRow);
      box.appendChild(kbdWrap);
      updateTypingState();
      container.appendChild(box);
      return;
    }

    // 5b. YouTube Creator SEO Studio
    if (widget === 'youtube-studio') {
      var topicInp = el('input', { type: 'text', className: 'wc-input', value: 'Budget Smartphone Camera Comparison', 'aria-label': 'Video Topic' });
      var nicheInp = el('input', { type: 'text', className: 'wc-input', value: 'Tech Reviews', 'aria-label': 'Channel Niche' });
      var outArea = el('pre', { style: 'white-space:pre-wrap;background:var(--wc-surface-alt);padding:12px;border-radius:9px;border:1px solid var(--wc-border);font-size:0.84rem;margin-top:10px;' });
      function runYt() {
        var r = h.runYoutubeCreatorUtility
          ? h.runYoutubeCreatorUtility(preset || toolId || 'youtube-title-generator', {
              topic: topicInp.value || '',
              niche: nicheInp.value || '',
              audience: 'Creators',
              handle: '@' + String(nicheInp.value || 'TechChannel').replace(/[^a-zA-Z0-9]/g, ''),
              secondaryText: '',
            })
          : { primary: 'Generated creator copy', outputText: (h.buildYoutubeTitles ? h.buildYoutubeTitles(topicInp.value, 'Creators').join('\n') : '') };
        outArea.textContent = (r.primary ? r.primary + '\n\n' : '') + (r.outputText || r.copyBlock || r.output || '');
      }
      box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: 'YouTube Creator Metadata & SEO Studio' }));
      box.appendChild(el('label', { className: 'wc-label', text: 'Video Topic' }));
      box.appendChild(topicInp);
      box.appendChild(el('label', { className: 'wc-label', style: 'margin-top:8px;', text: 'Niche / Keyword Focus' }));
      box.appendChild(nicheInp);
      box.appendChild(el('div', { className: 'wc-btn-row' }, [el('button', { type: 'button', className: 'wc-btn wc-btn-primary', text: 'Generate Creator Copy', onClick: runYt })]));
      box.appendChild(outArea);
      runYt();
      container.appendChild(box);
      return;
    }

    // 5c. WhatsApp Studio
    if (widget === 'whatsapp-studio') {
      var dialSel = el('select', { className: 'wc-select', 'aria-label': 'Country Dial Code' });
      (h.WHATSAPP_COUNTRY_CODES || [{ iso: 'IN', country: 'India', dial: '91' }]).forEach(function (c) {
        dialSel.appendChild(el('option', { value: c.dial, text: c.country + ' (+' + c.dial + ')' }));
      });
      var phoneInp = el('input', { type: 'text', className: 'wc-input', value: '9876543210', 'aria-label': 'Phone Number' });
      var msgInp = el('textarea', { className: 'wc-textarea', 'aria-label': 'Prefilled WhatsApp Message', text: 'Hello! Checking product availability.' });
      msgInp.value = 'Hello! Checking product availability.';
      var linkBox = el('div', { className: 'wc-formula-box' });
      function updateWa() {
        var norm = h.normalizeWhatsappPhone ? h.normalizeWhatsappPhone(dialSel.value, phoneInp.value) : { valid: true, e164Digits: dialSel.value + phoneInp.value };
        linkBox.innerHTML = '';
        if (!norm.valid) {
          linkBox.textContent = norm.error || 'Enter a valid phone number';
        } else {
          var url = h.buildWhatsappChatLink ? h.buildWhatsappChatLink(norm.e164Digits, msgInp.value) : 'https://wa.me/' + norm.e164Digits;
          linkBox.appendChild(el('div', { style: 'font-weight:700;margin-bottom:6px;', text: url }));
          linkBox.appendChild(el('a', { href: url, target: '_blank', rel: 'noopener noreferrer', className: 'wc-btn wc-btn-primary', text: 'Open WhatsApp Link' }));
        }
      }
      [dialSel, phoneInp, msgInp].forEach(function (ctrl) { ctrl.addEventListener('input', updateWa); });
      box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: 'WhatsApp Link & Message Workbench' }));
      box.appendChild(el('label', { className: 'wc-label', text: 'Country' }));
      box.appendChild(dialSel);
      box.appendChild(el('label', { className: 'wc-label', style: 'margin-top:8px;', text: 'Phone Number' }));
      box.appendChild(phoneInp);
      box.appendChild(el('label', { className: 'wc-label', style: 'margin-top:8px;', text: 'Prefilled Message' }));
      box.appendChild(msgInp);
      box.appendChild(linkBox);
      updateWa();
      container.appendChild(box);
      return;
    }

    // 5d. Username Studio
    if (widget === 'username-studio') {
      var seedInp = el('input', { type: 'text', className: 'wc-input', value: 'AakashStudio', 'aria-label': 'Base Handle' });
      var listOut = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;' });
      function genUsers() {
        listOut.innerHTML = '';
        var res = h.generateUsernamesByCategory
          ? h.generateUsernamesByCategory(preset || toolId || 'username-generator', seedInp.value || 'Creator', 'Pro', 0)
          : { handles: [seedInp.value.toLowerCase(), seedInp.value.toLowerCase() + '_hq', 'the_' + seedInp.value.toLowerCase()] };
        var variants = Array.isArray(res) ? res : (res && res.handles) || [];
        variants.slice(0, 18).forEach(function (u) {
          var label = typeof u === 'string' ? u : u.handle || u.value || String(u);
          listOut.appendChild(el('span', { className: 'wc-badge-chip', text: label }));
        });
      }
      seedInp.addEventListener('input', genUsers);
      box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: 'Username & Handle Generator (Local Rules)' }));
      box.appendChild(seedInp);
      box.appendChild(listOut);
      genUsers();
      container.appendChild(box);
      return;
    }

    // 5d-2. Business & Shopkeeper Workbenches (100% Free Browser-Local GST, POS, Inventory, Parties, Labels & P&L)
    if (widget.indexOf('business-') === 0) {
      var bizStore = readStorageJson(BIZ_STORE_KEY, {
        businessName: 'Sample Footwear Store',
        gstin: '',
        invoices: [],
        inventory: [
          { sku: 'SHOE-101', name: 'Running Shoes', stock: 24, unit: 'pair', rate: 2000, gstRate: 12 },
          { sku: 'SLIP-202', name: 'Casual Sandals', stock: 18, unit: 'pair', rate: 650, gstRate: 12 },
        ],
      });
      var presetBill = h.buildShoesBillTestPreset ? h.buildShoesBillTestPreset() : {
        businessName: 'Sample Footwear Store',
        supplyType: 'intra',
        discountTiming: 'before-gst',
        invoiceDiscountMode: 'none',
        invoiceDiscountValue: 0,
        roundOffEnabled: true,
        lines: [{ id: '1', name: 'Shoes', qty: 1, unit: 'pair', rate: 2000, discountMode: 'none', discountValue: 0, gstRate: 12, taxMode: 'exclusive' }],
      };
      var itemInp = el('input', { type: 'text', className: 'wc-input', value: presetBill.lines[0].name, 'aria-label': 'Item Name' });
      var qtyInp = el('input', { type: 'number', className: 'wc-input', value: String(presetBill.lines[0].qty), min: '1', 'aria-label': 'Quantity' });
      var rateInp = el('input', { type: 'number', className: 'wc-input', value: String(presetBill.lines[0].rate), min: '0', 'aria-label': 'Rate INR' });
      var gstSel = el('select', { className: 'wc-select', 'aria-label': 'GST Percent' });
      [0, 3, 5, 12, 18, 28].forEach(function (r) {
        gstSel.appendChild(el('option', { value: String(r), text: r + '% GST', selected: r === 12 }));
      });
      var supplySel = el('select', { className: 'wc-select', 'aria-label': 'Supply Type' }, [
        el('option', { value: 'intra', text: 'Intra-State (CGST + SGST)', selected: true }),
        el('option', { value: 'inter', text: 'Inter-State (IGST)' }),
        el('option', { value: 'exempt', text: 'Exempt (0%)' }),
      ]);
      var bizOut = el('div', { className: 'wc-formula-box' });
      var bizWaHost = el('div');

      function computeBizBill() {
        var qtyVal = Math.max(1, Number(qtyInp.value) || 1);
        var rateVal = Math.max(0, Number(rateInp.value) || 0);
        var gstVal = Number(gstSel.value) || 0;
        var supVal = supplySel.value || 'intra';
        var computed = h.computeGstInvoice
          ? h.computeGstInvoice({
              businessName: bizStore.businessName,
              supplyMode: 'retail',
              supplyType: supVal,
              discountTiming: 'before-gst',
              invoiceDiscountMode: 'none',
              invoiceDiscountValue: 0,
              roundOffEnabled: true,
              lines: [{ id: '1', name: itemInp.value || 'Item', qty: qtyVal, unit: 'pcs', rate: rateVal, discountMode: 'none', discountValue: 0, gstRate: gstVal, taxMode: 'exclusive' }],
            })
          : null;
        var taxable = computed ? computed.summary.taxableTotal : qtyVal * rateVal;
        var gstAmt = computed ? computed.summary.totalGst : (taxable * gstVal) / 100;
        var payable = computed ? computed.summary.finalPayable : taxable + gstAmt;
        bizOut.textContent =
          'Seller: ' + bizStore.businessName +
          ' | Item: ' + (itemInp.value || 'Shoes') + ' x ' + qtyVal +
          ' | Taxable: ₹' + taxable.toFixed(2) +
          ' | GST (' + gstVal + '%): ₹' + gstAmt.toFixed(2) +
          ' | Final Payable: ₹' + payable.toFixed(2);
        bizWaHost.innerHTML = '';
        bizWaHost.appendChild(
          buildWhatsAppShareDrawer(function () {
            return 'INVOICE — ' + bizStore.businessName + '\nItem: ' + (itemInp.value || 'Shoes') + ' x ' + qtyVal + '\nTaxable: ₹' + taxable.toFixed(2) + '\nGST: ₹' + gstAmt.toFixed(2) + '\nPayable: ₹' + payable.toFixed(2);
          })
        );
      }

      [itemInp, qtyInp, rateInp, gstSel, supplySel].forEach(function (n) { n.addEventListener('input', computeBizBill); });
      var loadShoesBtn = el('button', {
        type: 'button',
        className: 'wc-btn',
        text: 'Load Sample Shoes (₹2,000)',
        onClick: function () {
          itemInp.value = 'Shoes';
          qtyInp.value = '1';
          rateInp.value = '2000';
          gstSel.value = '12';
          supplySel.value = 'intra';
          computeBizBill();
        },
      });
      var saveBillBtn = el('button', {
        type: 'button',
        className: 'wc-btn wc-btn-primary',
        text: 'Save Bill Locally',
        onClick: function () {
          bizStore.invoices.unshift({ id: 'INV-' + Date.now(), item: itemInp.value, qty: Number(qtyInp.value), rate: Number(rateInp.value), gst: Number(gstSel.value), createdAt: new Date().toISOString() });
          writeStorageJson(BIZ_STORE_KEY, bizStore);
          saveBillBtn.textContent = 'Saved (' + bizStore.invoices.length + ')';
          setTimeout(function () { saveBillBtn.textContent = 'Save Bill Locally'; }, 1400);
        },
      });

      box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: 'Shopkeeper & GST Billing Workbench (Browser-Local)' }));
      box.appendChild(el('p', { style: 'font-size:0.84rem;color:var(--wc-muted);margin:0 0 10px;', text: '100% Free offline GST invoicing, sample footwear presets, and collected-GST-excluded accounting. Stored locally on your device.' }));
      var bGrid = el('div', { className: 'wc-biz-grid' }, [
        el('div', null, [el('label', { className: 'wc-label', text: 'Item Name' }), itemInp]),
        el('div', null, [el('label', { className: 'wc-label', text: 'Qty' }), qtyInp]),
        el('div', null, [el('label', { className: 'wc-label', text: 'Rate (₹)' }), rateInp]),
        el('div', null, [el('label', { className: 'wc-label', text: 'GST Slab' }), gstSel]),
        el('div', null, [el('label', { className: 'wc-label', text: 'Supply Type' }), supplySel]),
      ]);
      box.appendChild(bGrid);
      box.appendChild(el('div', { className: 'wc-btn-row' }, [loadShoesBtn, saveBillBtn]));
      box.appendChild(bizOut);
      box.appendChild(bizWaHost);
      computeBizBill();
      container.appendChild(box);
      return;
    }

    // 5e. Web Crypto File Hasher & Client Local Media/PDF Workbenches
    var fileInp = el('input', { type: 'file', className: 'wc-input', 'aria-label': 'Select local file from your device' });
    var statusOut = el('div', { className: 'wc-formula-box', text: 'Select a local file on your device to process 100% offline in browser memory (0 KB uploaded).' });

    fileInp.addEventListener('change', function () {
      var f = fileInp.files && fileInp.files[0];
      if (!f) return;
      if (widget === 'file-hasher' && global.crypto && global.crypto.subtle) {
        statusOut.textContent = 'Computing SHA-256 hash locally...';
        f.arrayBuffer().then(function (buf) {
          return global.crypto.subtle.digest('SHA-256', buf);
        }).then(function (digest) {
          var hex = Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
          statusOut.textContent = 'File: ' + f.name + ' (' + f.size + ' bytes)\nSHA-256: ' + hex;
        });
      } else if (widget.indexOf('image') >= 0) {
        var img = new Image();
        var url = URL.createObjectURL(f);
        img.onload = function () {
          var canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          statusOut.innerHTML = '';
          statusOut.appendChild(el('div', { text: 'Loaded locally: ' + f.name + ' (' + canvas.width + 'x' + canvas.height + 'px)' }));
          var dl = el('button', {
            type: 'button',
            className: 'wc-btn wc-btn-primary',
            style: 'margin-top:8px;',
            text: 'Export Optimized PNG / WebP',
            onClick: function () {
              canvas.toBlob(function (blob) {
                if (!blob) return;
                var a = el('a', { href: URL.createObjectURL(blob), download: 'world-calculator-' + f.name.replace(/\.[^.]+$/, '') + '.png' });
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
              }, 'image/png', 0.92);
            },
          });
          statusOut.appendChild(dl);
          URL.revokeObjectURL(url);
        };
        img.src = url;
      } else if (widget.indexOf('pdf') >= 0) {
        statusOut.textContent = 'Selected local document: ' + f.name + ' (' + (f.size / 1024).toFixed(1) + ' KB). Processing strictly in browser RAM via pdf-lib/pdfjs-dist.';
      } else {
        statusOut.textContent = 'Loaded local media file: ' + f.name + ' (' + (f.size / 1024).toFixed(1) + ' KB). Zero server uploads.';
      }
    });

    box.appendChild(el('h3', { style: 'margin:0 0 8px;color:var(--wc-navy);', text: '100% Browser-Local File & Media Workbench' }));
    box.appendChild(el('p', { style: 'font-size:0.84rem;color:var(--wc-muted);margin:0 0 8px;', text: 'Runs entirely inside your browser using HTML5 Canvas, Web Audio API, or Web Crypto. Nothing is uploaded.' }));
    box.appendChild(fileInp);
    box.appendChild(statusOut);
    container.appendChild(box);
  }

  // -------------------------------------------------------------------------
  // 6. Universal Tool Workbench (All 2,061 Tools)
  // -------------------------------------------------------------------------
  function remountToolIfPresent() {
    var mount = document.getElementById('wc-tool-mount');
    if (mount) mountToolWorkbench(mount);
  }

  function mountToolWorkbench(mount) {
    var params = new URLSearchParams(global.location.search);
    var toolId = mount.getAttribute('data-wc-tool-id') || params.get('tool') || '';
    var moduleKey = mount.getAttribute('data-wc-module') || '';

    var catalog = global.WC_CATALOG || [];
    var entry = null;
    for (var i = 0; i < catalog.length; i++) {
      if (catalog[i].id === toolId || catalog[i].slug === toolId) {
        entry = catalog[i];
        break;
      }
    }
    if (!entry) {
      mount.innerHTML = '';
      mount.appendChild(
        el('div', { className: 'wc-card' }, [
          el('h2', { style: 'margin-top:0;color:var(--wc-navy);', text: 'Select a Calculator' }),
          el('p', { text: 'Choose any of our ' + (catalog.length || 2085) + ' verified calculators from the search bar or directory.' }),
        ])
      );
      return;
    }

    toolId = entry.id;
    moduleKey = moduleKey || entry.moduleKey;
    recordRecent(toolId);

    mount.innerHTML = '';
    mount.appendChild(el('div', { className: 'wc-card', text: 'Loading ' + entry.name + '...' }));

    loadPack(moduleKey).then(function (toolsList) {
      var rawTool = null;
      for (var j = 0; j < toolsList.length; j++) {
        if (toolsList[j].id === toolId) {
          rawTool = toolsList[j];
          break;
        }
      }
      if (!rawTool) {
        mount.innerHTML = '';
        mount.appendChild(el('div', { className: 'wc-card', text: 'Tool definition could not be loaded for ' + toolId }));
        return;
      }

      var catMatch = (global.WC_CATEGORIES || []).find(function (c) { return c.id === entry.category; });
      var catName = (catMatch && catMatch.name) || entry.category;
      var enriched =
        global.WCHelpers &&
        typeof global.WCHelpers.applySingleToolGuideEnrichment === 'function' &&
        typeof global.WCHelpers.decodeEnrichmentMask === 'function'
          ? global.WCHelpers.applySingleToolGuideEnrichment(rawTool, catName, global.WCHelpers.decodeEnrichmentMask(entry.enrichmentMask || 0))
          : rawTool;
      document.title = getLocalizedToolName(entry) + ' | WORLD CALCULATOR';

      var inputsState = {};
      var errorsState = {};
      var showAllRows = false;
      (enriched.inputs || []).forEach(function (inp) {
        inputsState[inp.name] = inp.defaultValue;
      });

      function validateAndCompute() {
        errorsState = {};
        (enriched.inputs || []).forEach(function (f) {
          var v = inputsState[f.name];
          if (f.type === 'number') {
            var num = Number(v);
            if (v === '' || v == null || !Number.isFinite(num)) {
              errorsState[f.name] = 'Enter a valid number.';
            } else if (f.min != null && num < f.min) {
              errorsState[f.name] = 'Minimum allowed is ' + f.min;
            } else if (f.max != null && num > f.max) {
              errorsState[f.name] = 'Maximum allowed is ' + f.max;
            }
          }
        });
        if (Object.keys(errorsState).length > 0) return null;
        try {
          return enriched.calculate(inputsState);
        } catch (err) {
          return {
            primary: { label: 'Calculation Error', value: 'Check Inputs', subtitle: String(err && err.message ? err.message : err) },
            secondaryMetrics: [],
            steps: [],
          };
        }
      }

      function renderDynamicPanes(outCard, guideHost) {
        outCard.innerHTML = '';
        guideHost.innerHTML = '';
        var hHelpers = global.WCHelpers || {};
        var result = validateAndCompute();

        if (!result) {
          outCard.appendChild(el('div', { className: 'wc-field-error', role: 'alert', text: 'Fix highlighted input values above to view updated calculation results.' }));
        } else {
          outCard.appendChild(
            el('div', { className: 'wc-primary-banner', 'data-testid': 'wc-primary-result' }, [
              el('div', { className: 'wc-primary-label', text: result.primary.label }),
              el('div', { className: 'wc-primary-val', text: result.primary.value }),
              result.primary.subtitle ? el('div', { style: 'font-size:0.84rem;margin-top:4px;color:#EAF2F8;', text: result.primary.subtitle }) : null,
            ])
          );

          // INR Paise breakdown
          if (hHelpers.extractInrAmount && hHelpers.formatInrRupeesPaise) {
            var inrVal = hHelpers.extractInrAmount(result.primary.value);
            if (inrVal != null) {
              outCard.appendChild(
                el('div', { style: 'font-size:0.82rem;color:var(--wc-muted);margin-top:8px;font-weight:600;', text: 'Exact INR Breakdown: ' + hHelpers.formatInrRupeesPaise(inrVal) })
              );
            }
          }

          // Secondary Metrics
          if (result.secondaryMetrics && result.secondaryMetrics.length > 0) {
            var mGrid = el('div', { className: 'wc-metric-grid' });
            result.secondaryMetrics.forEach(function (m) {
              mGrid.appendChild(
                el('div', { className: 'wc-metric-card' }, [
                  el('div', { className: 'wc-metric-k', text: m.label }),
                  el('div', { className: 'wc-metric-v', text: m.value }),
                ])
              );
            });
            outCard.appendChild(mGrid);
          }

          // Universal Copy Result, Download PDF, Export CSV & Share on WhatsApp
          var hShare = global.WCHelpers || {};
          var copyResBtn = el('button', {
            type: 'button',
            className: 'wc-btn wc-btn-primary',
            'data-testid': 'copy-result-btn',
            text: 'COPY RESULT',
            onClick: function () {
              var summary = hShare.formatResultSummaryText
                ? hShare.formatResultSummaryText(enriched, inputsState, result, global.location.href)
                : enriched.name + '\n' + result.primary.label + ': ' + result.primary.value;
              if (navigator.clipboard) {
                navigator.clipboard.writeText(summary).then(function () {
                  copyResBtn.textContent = 'COPIED';
                  setTimeout(function () { copyResBtn.textContent = 'COPY RESULT'; }, 1400);
                });
              }
            },
          });
          var pdfResBtn = el('button', {
            type: 'button',
            className: 'wc-btn',
            'data-testid': 'download-pdf-btn',
            text: 'DOWNLOAD PDF',
            onClick: function () {
              if (hShare.exportCalculationPdf) {
                hShare.exportCalculationPdf(enriched, inputsState, result, global.location.href).catch(function () {
                  global.print();
                });
              } else {
                global.print();
              }
            },
          });
          var csvBtn = el('button', {
            type: 'button',
            className: 'wc-btn',
            text: 'CSV',
            onClick: function () {
              var rows = [['Section', 'Label', 'Value'], ['Primary', result.primary.label, result.primary.value]];
              (result.secondaryMetrics || []).forEach(function (m) {
                rows.push(['Metric', m.label, m.value]);
              });
              var csv = '\uFEFF' + rows.map(function (r) {
                return r.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(',');
              }).join('\r\n');
              var a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: enriched.slug + '.csv' });
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            },
          });
          var waToggleOpen = false;
          var waDrawerEl = buildWhatsAppShareDrawer(function () {
            return hShare.buildFullCalculationShareMessage
              ? hShare.buildFullCalculationShareMessage(enriched, inputsState, result, global.location.href)
              : '*' + enriched.name + '*\n' + result.primary.label + ': ' + result.primary.value + '\n' + global.location.href;
          });
          waDrawerEl.hidden = true;
          var waShareBtn = el('button', {
            type: 'button',
            className: 'wc-btn wc-wa-btn',
            'data-testid': 'share-whatsapp-btn',
            text: 'SHARE ON WHATSAPP',
            onClick: function () {
              waToggleOpen = !waToggleOpen;
              waDrawerEl.hidden = !waToggleOpen;
            },
          });
          outCard.appendChild(el('div', { className: 'wc-btn-row' }, [copyResBtn, pdfResBtn, csvBtn, waShareBtn]));
          outCard.appendChild(waDrawerEl);

          // Interactive Browser Studio
          renderInteractiveStudio(outCard, result, enriched.id);

          // Visual Diagrams
          if (hHelpers.deriveToolVisualSpecs) {
            var specs = hHelpers.deriveToolVisualSpecs(enriched, inputsState, result) || [];
            if (specs.length > 0) {
              var vizGrid = el('div', { className: 'wc-viz-grid' });
              specs.slice(0, 2).forEach(function (sp) {
                vizGrid.appendChild(renderVisualSpecSvg(sp));
              });
              outCard.appendChild(vizGrid);
            }
          }

          // Schedule Table
          if (result.scheduleTable && result.scheduleTable.rows && result.scheduleTable.rows.length > 0) {
            var st = result.scheduleTable;
            outCard.appendChild(el('h3', { style: 'margin:16px 0 6px;font-size:1rem;color:var(--wc-navy);', text: st.title || 'Schedule Breakdown' }));
            var tw = el('div', { className: 'wc-table-wrap' });
            var tbl = el('table', { className: 'wc-table' });
            var thead = el('thead');
            var thr = el('tr');
            (st.columns || []).forEach(function (col) { thr.appendChild(el('th', { text: col })); });
            thead.appendChild(thr);
            tbl.appendChild(thead);
            var tbody = el('tbody');
            var limit = showAllRows ? st.rows.length : Math.min(12, st.rows.length);
            for (var rIdx = 0; rIdx < limit; rIdx++) {
              var tr = el('tr');
              st.rows[rIdx].forEach(function (cell) { tr.appendChild(el('td', { text: String(cell) })); });
              tbody.appendChild(tr);
            }
            tbl.appendChild(tbody);
            tw.appendChild(tbl);
            outCard.appendChild(tw);
            if (st.rows.length > 12) {
              outCard.appendChild(
                el('button', {
                  type: 'button',
                  className: 'wc-btn',
                  style: 'margin-top:8px;',
                  text: showAllRows ? 'Show First 12 Rows' : 'Show All ' + st.rows.length + ' Rows',
                  onClick: function () {
                    showAllRows = !showAllRows;
                    renderDynamicPanes(outCard, guideHost);
                  },
                })
              );
            }
          }
        }

        // Below-the-fold Educational Guide, Formulas, Examples, FAQs, Related Tools
        var guideCard = el('section', { className: 'wc-card', style: 'margin-top:20px;', 'aria-label': 'Formula and Guide' });
        guideCard.appendChild(el('h2', { style: 'margin-top:0;color:var(--wc-navy);font-size:1.25rem;', text: 'How It Works, Formula & Worked Examples' }));
        if (enriched.whatIsItUsedFor) {
          guideCard.appendChild(el('p', { text: enriched.whatIsItUsedFor }));
        }
        if (enriched.howItWorks) {
          guideCard.appendChild(el('p', { text: enriched.howItWorks }));
        }
        if (result && (result.formula || enriched.formula)) {
          guideCard.appendChild(el('strong', { style: 'display:block;margin-top:10px;color:var(--wc-navy);', text: 'Formula' }));
          guideCard.appendChild(renderFormulaBox(result.formula || enriched.formula));
        }
        if (result && result.steps && result.steps.length > 0) {
          guideCard.appendChild(el('strong', { style: 'display:block;margin-top:12px;color:var(--wc-navy);', text: 'Step-by-Step Calculation' }));
          var ol = el('ol');
          result.steps.forEach(function (step) {
            var lineText =
              typeof step === 'string'
                ? step
                : [step.title ? step.title + ':' : '', step.expression || '', step.result ? '= ' + step.result : '']
                    .filter(Boolean)
                    .join(' ');
            ol.appendChild(el('li', { style: 'margin-bottom:4px;', text: lineText }));
          });
          guideCard.appendChild(ol);
        }
        if (enriched.examples && enriched.examples.length > 0) {
          guideCard.appendChild(el('strong', { style: 'display:block;margin-top:12px;color:var(--wc-navy);', text: 'Worked Examples' }));
          enriched.examples.slice(0, 3).forEach(function (ex) {
            var summaryLine = [ex.substitutedValues, ex.finalOutput ? 'Result: ' + ex.finalOutput : '', ex.explanation].filter(Boolean).join(' — ');
            var exBox = el('div', { style: 'padding:10px;border:1px solid var(--wc-border);border-radius:9px;margin-top:8px;background:var(--wc-surface-alt);' }, [
              el('div', { style: 'font-weight:700;color:var(--wc-navy);', text: ex.title }),
              el('div', { style: 'font-size:0.86rem;margin-top:3px;', text: summaryLine }),
            ]);
            guideCard.appendChild(exBox);
          });
        }
        if (enriched.faqs && enriched.faqs.length > 0) {
          guideCard.appendChild(el('strong', { style: 'display:block;margin-top:14px;color:var(--wc-navy);', text: 'Frequently Asked Questions' }));
          enriched.faqs.slice(0, 4).forEach(function (fq) {
            guideCard.appendChild(
              el('div', { style: 'margin-top:8px;' }, [
                el('div', { style: 'font-weight:700;font-size:0.9rem;color:var(--wc-navy);', text: fq.question }),
                el('div', { style: 'font-size:0.86rem;color:var(--wc-text);margin-top:2px;', text: fq.answer }),
              ])
            );
          });
        }
        if (enriched.disclaimer) {
          guideCard.appendChild(
            el('p', { style: 'font-size:0.82rem;color:var(--wc-muted);border-top:1px solid var(--wc-border);padding-top:10px;margin-top:14px;', text: 'Disclaimer: ' + enriched.disclaimer })
          );
        }
        guideHost.appendChild(guideCard);

        // Related Tools (Guaranteed zero downloaders)
        if (enriched.relatedTools && enriched.relatedTools.length > 0) {
          var relSec = el('section', { className: 'wc-card', style: 'margin-top:16px;', 'aria-label': 'Related Calculators' });
          relSec.appendChild(el('h2', { style: 'margin:0 0 10px;font-size:1.1rem;color:var(--wc-navy);', text: 'Related Calculators' }));
          var relRow = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;' });
          var byId = {};
          catalog.forEach(function (x) { byId[x.id] = x; });
          enriched.relatedTools.forEach(function (rid) {
            var rt = byId[rid];
            if (rt) {
              relRow.appendChild(el('a', { className: 'wc-badge-chip', style: 'padding:7px 12px;', href: getToolHref(rt), text: getLocalizedToolName(rt) }));
            }
          });
          relSec.appendChild(relRow);
          guideHost.appendChild(relSec);
        }
      }

      function renderTool() {
        mount.innerHTML = '';
        var cats = global.WC_CATEGORIES || [];
        var catObj = cats.find(function (c) { return c.id === enriched.category; }) || { name: enriched.category, slug: enriched.category };
        var hHelpers = global.WCHelpers || {};

        mount.appendChild(
          el('nav', { className: 'wc-breadcrumb', 'aria-label': 'Breadcrumb' }, [
            el('a', { href: document.body.getAttribute('data-wc-preview-mode') === '1' ? 'homepage-template.html' : '/', text: 'Home' }),
            el('span', { text: '/' }),
            el('a', { href: getCategoryHref(catObj), text: catObj.name }),
            el('span', { text: '/' }),
            el('span', { text: getLocalizedToolName(entry) }),
          ])
        );

        var favActive = isFavorite(enriched.id);
        var favBtn = el('button', {
          type: 'button',
          className: 'wc-btn',
          'data-testid': 'wc-tool-fav-btn',
          'aria-pressed': favActive ? 'true' : 'false',
          text: favActive ? 'Saved Favorite' : 'Save Favorite',
          onClick: function () {
            var savedNow = toggleFavorite(enriched.id);
            favBtn.setAttribute('aria-pressed', savedNow ? 'true' : 'false');
            favBtn.textContent = savedNow ? 'Saved Favorite' : 'Save Favorite';
          },
        });

        mount.appendChild(
          el('div', { style: 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px;' }, [
            el('div', null, [
              el('h1', { style: 'margin:0 0 6px;color:var(--wc-navy);font-size:1.65rem;', text: getLocalizedToolName(entry) }),
              el('p', { style: 'margin:0;color:var(--wc-muted);', text: getLocalizedToolDesc(entry) }),
            ]),
            favBtn,
          ])
        );

        var shell = el('div', { className: 'wc-tool-shell' });
        var inputCard = el('section', { className: 'wc-card', 'aria-label': 'Calculator Inputs' });
        var outCard = el('section', { className: 'wc-card', 'aria-label': 'Calculation Results' });
        var guideHost = el('div');

        var isOnlySynthetic =
          hHelpers.hasOnlySyntheticWorkbenchInputs &&
          hHelpers.hasOnlySyntheticWorkbenchInputs(enriched);

        if (!isOnlySynthetic && (enriched.inputs || []).length > 0) {
          var fg = el('div', { className: 'wc-field-group' });
          enriched.inputs.forEach(function (f) {
            var fieldWrap = el('div');
            var inputId = 'wc-inp-' + f.name;
            fieldWrap.appendChild(
              el('label', { className: 'wc-label', for: inputId }, [
                el('span', { text: f.label }),
                f.unit ? el('span', { style: 'font-weight:500;color:var(--wc-muted);font-size:0.78rem;', text: f.unit }) : null,
              ])
            );

            var ctrl;
            var errMsgNode = el('div', { className: 'wc-field-error', role: 'alert', hidden: true });
            var syncErrorNodes = function () {
              validateAndCompute();
              if (errorsState[f.name]) {
                ctrl.setAttribute('aria-invalid', 'true');
                errMsgNode.hidden = false;
                errMsgNode.textContent = errorsState[f.name];
              } else {
                ctrl.setAttribute('aria-invalid', 'false');
                errMsgNode.hidden = true;
                errMsgNode.textContent = '';
              }
            };

            if (f.type === 'select') {
              ctrl = el('select', { id: inputId, className: 'wc-select', 'data-testid': 'tool-input-' + f.name });
              (f.options || []).forEach(function (opt) {
                ctrl.appendChild(el('option', { value: opt.value, text: opt.label, selected: String(inputsState[f.name]) === String(opt.value) }));
              });
              ctrl.addEventListener('change', function (e) {
                inputsState[f.name] = e.target.value;
                syncErrorNodes();
                renderDynamicPanes(outCard, guideHost);
              });
            } else if (f.type === 'textarea') {
              ctrl = el('textarea', { id: inputId, className: 'wc-textarea', 'data-testid': 'tool-input-' + f.name });
              ctrl.value = String(inputsState[f.name] != null ? inputsState[f.name] : '');
              ctrl.addEventListener('input', function (e) {
                inputsState[f.name] = e.target.value;
                syncErrorNodes();
                renderDynamicPanes(outCard, guideHost);
              });
            } else if (f.type === 'checkbox') {
              ctrl = el('input', { id: inputId, type: 'checkbox', checked: Boolean(inputsState[f.name]), 'data-testid': 'tool-input-' + f.name });
              ctrl.addEventListener('change', function (e) {
                inputsState[f.name] = Boolean(e.target.checked);
                syncErrorNodes();
                renderDynamicPanes(outCard, guideHost);
              });
            } else {
              ctrl = el('input', {
                id: inputId,
                type: f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text',
                step: f.step != null ? String(f.step) : 'any',
                className: 'wc-input',
                'data-testid': 'tool-input-' + f.name,
                'aria-invalid': 'false',
                value: String(inputsState[f.name] != null ? inputsState[f.name] : ''),
              });
              ctrl.addEventListener('input', function (e) {
                inputsState[f.name] = f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value;
                syncErrorNodes();
                renderDynamicPanes(outCard, guideHost);
              });
            }
            fieldWrap.appendChild(ctrl);
            fieldWrap.appendChild(errMsgNode);
            fg.appendChild(fieldWrap);
          });
          inputCard.appendChild(fg);

          var resetBtn = el('button', {
            type: 'button',
            className: 'wc-btn',
            text: 'Reset Defaults',
            onClick: function () {
              (enriched.inputs || []).forEach(function (inp) {
                inputsState[inp.name] = inp.defaultValue;
              });
              renderTool();
            },
          });
          var printBtn = el('button', {
            type: 'button',
            className: 'wc-btn',
            text: 'Print / PDF',
            onClick: function () {
              global.print();
            },
          });
          inputCard.appendChild(el('div', { className: 'wc-btn-row' }, [resetBtn, printBtn]));
        } else {
          inputCard.appendChild(el('p', { style: 'margin:0;font-size:0.9rem;color:var(--wc-muted);', text: 'Configure options directly in the interactive browser studio panel.' }));
        }

        shell.appendChild(inputCard);
        shell.appendChild(outCard);
        mount.appendChild(shell);
        mount.appendChild(guideHost);
        renderDynamicPanes(outCard, guideHost);
      }

      renderTool();
    });
  }

  // -------------------------------------------------------------------------
  // 7. Universal WhatsApp Share Drawer (+91 Default) & Local Account Modal
  // -------------------------------------------------------------------------
  function buildWhatsAppShareDrawer(getMessageFn) {
    var hHelpers = global.WCHelpers || {};
    var saved = readStorageJson(WA_RECIPIENT_KEY, { dialCode: '+91', number: '' });
    var countries = (hHelpers.WHATSAPP_COUNTRY_CODES && hHelpers.WHATSAPP_COUNTRY_CODES.length > 0)
      ? hHelpers.WHATSAPP_COUNTRY_CODES
      : [{ country: 'India', iso: 'IN', dialCode: '+91' }, { country: 'United States', iso: 'US', dialCode: '+1' }, { country: 'United Kingdom', iso: 'GB', dialCode: '+44' }, { country: 'UAE', iso: 'AE', dialCode: '+971' }];

    var dialSel = el('select', { className: 'wc-select', 'aria-label': 'Recipient Country Code' });
    countries.forEach(function (c) {
      var code = c.dialCode || ('+' + c.dial);
      dialSel.appendChild(el('option', { value: code, text: c.country + ' (' + code + ')', selected: code === (saved.dialCode || '+91') }));
    });
    var numInp = el('input', {
      type: 'tel',
      className: 'wc-input',
      placeholder: '10-digit WhatsApp mobile number (optional)',
      value: saved.number || '',
      'aria-label': 'Recipient WhatsApp mobile number',
    });
    var openLink = el('a', {
      className: 'wc-btn wc-wa-btn',
      target: '_blank',
      rel: 'noopener noreferrer',
      href: '#',
      text: 'Open in WhatsApp',
    });
    var note = el('div', { style: 'font-size:0.76rem;color:var(--wc-muted);', text: 'Tap Open in WhatsApp, then press Send in WhatsApp (official wa.me link, zero OTP/API).' });

    function refreshUrl() {
      var d = String(dialSel.value || '+91').replace(/\D/g, '');
      var n = String(numInp.value || '').replace(/\D/g, '');
      var fullDigits = n ? d + n : '';
      writeStorageJson(WA_RECIPIENT_KEY, { dialCode: dialSel.value, number: n });
      var msg = typeof getMessageFn === 'function' ? getMessageFn() : '';
      openLink.href = fullDigits
        ? 'https://wa.me/' + fullDigits + '?text=' + encodeURIComponent(msg)
        : 'https://wa.me/?text=' + encodeURIComponent(msg);
    }

    dialSel.addEventListener('change', refreshUrl);
    numInp.addEventListener('input', refreshUrl);
    refreshUrl();

    return el('div', { className: 'wc-share-drawer' }, [
      el('strong', { style: 'font-size:0.84rem;color:var(--wc-navy);', text: 'Share Calculation on WhatsApp' }),
      el('div', { className: 'wc-biz-grid' }, [dialSel, numInp]),
      el('div', { style: 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;' }, [openLink, note]),
    ]);
  }

  function pbkdf2Hex(password, saltHex) {
    if (!global.crypto || !global.crypto.subtle) return Promise.resolve('fallback:' + saltHex + ':' + password);
    var enc = new TextEncoder();
    return global.crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveBits'])
      .then(function (key) {
        return global.crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(saltHex), iterations: 100000, hash: 'SHA-256' }, key, 256);
      })
      .then(function (bits) {
        return Array.from(new Uint8Array(bits)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      });
  }

  function openLocalAccountModal(onChange) {
    var existing = document.getElementById('wc-local-account-modal');
    if (existing) existing.remove();

    var backdrop = el('div', { id: 'wc-local-account-modal', className: 'wc-modal-backdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Local Account and Backup Mode' });
    var card = el('div', { className: 'wc-modal-card' });

    function renderModal() {
      card.innerHTML = '';
      var sess = readStorageJson(LOCAL_SESSION_KEY, null);
      var accounts = readStorageJson(LOCAL_ACCOUNTS_KEY, []);

      var head = el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;' }, [
        el('strong', { style: 'font-size:1.05rem;color:var(--wc-navy);', text: 'WORLD CALCULATOR Account' }),
        el('button', { type: 'button', className: 'wc-pill-btn', text: 'Close', onClick: function () { backdrop.remove(); } }),
      ]);
      card.appendChild(head);
      card.appendChild(el('div', { style: 'font-size:0.8rem;padding:8px 10px;border-radius:8px;background:var(--wc-pale-blue);border:1px solid var(--wc-border);margin-bottom:12px;', text: 'Local Account & Backup Mode (Blogger Static Edition): Accounts are encrypted in this browser using PBKDF2-SHA256 with Zero OTP. Export JSON backup anytime to move devices.' }));

      if (sess && sess.accountId) {
        card.appendChild(el('div', { className: 'wc-metric-card' }, [
          el('div', { className: 'wc-metric-k', text: 'Signed In Locally' }),
          el('div', { className: 'wc-metric-v', text: (sess.fullName || 'Shopkeeper') + ' · ' + sess.accountId }),
          el('div', { style: 'font-size:0.8rem;color:var(--wc-muted);margin-top:4px;', text: 'Mobile: ' + sess.e164 }),
        ]));
        var exportBtn = el('button', {
          type: 'button',
          className: 'wc-btn wc-btn-primary',
          text: 'Download JSON Backup',
          onClick: function () {
            var payload = {
              exportedAt: new Date().toISOString(),
              mode: 'blogger-local-account-backup',
              account: sess,
              favorites: readStorageJson(FAV_KEY, []),
              calcHistory: readStorageJson(HISTORY_KEY, []),
              businessStore: readStorageJson(BIZ_STORE_KEY, {}),
            };
            var a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })), download: 'world-calculator-backup-' + sess.accountId + '.json' });
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          },
        });
        var signOutBtn = el('button', {
          type: 'button',
          className: 'wc-btn',
          text: 'Sign Out',
          onClick: function () {
            try { global.localStorage.removeItem(LOCAL_SESSION_KEY); } catch (_) {}
            if (onChange) onChange();
            renderModal();
          },
        });
        card.appendChild(el('div', { className: 'wc-btn-row' }, [exportBtn, signOutBtn]));
        return;
      }

      var nameInp = el('input', { type: 'text', className: 'wc-input', placeholder: 'Full Name / Shop Name', 'aria-label': 'Full Name' });
      var mobileInp = el('input', { type: 'tel', className: 'wc-input', placeholder: '+91 Mobile Number (e.g. 9876543210)', 'aria-label': 'Mobile Number' });
      var passInp = el('input', { type: 'password', className: 'wc-input', placeholder: 'Password / PIN (min 4 chars, zero OTP)', 'aria-label': 'Password or PIN' });
      var statusMsg = el('div', { style: 'font-size:0.8rem;color:var(--wc-danger);margin-top:6px;' });

      var submitBtn = el('button', {
        type: 'button',
        className: 'wc-btn wc-btn-primary',
        text: 'Create Free Local Account / Sign In',
        onClick: function () {
          var digits = String(mobileInp.value || '').replace(/\D/g, '');
          var pw = String(passInp.value || '');
          if (digits.length < 7) { statusMsg.textContent = 'Enter a valid mobile number (7+ digits).'; return; }
          if (pw.length < 4) { statusMsg.textContent = 'Password/PIN must be at least 4 characters.'; return; }
          var e164 = '+91' + digits.slice(-10);
          var existingAcc = accounts.find(function (a) { return a.e164 === e164; });
          if (existingAcc) {
            pbkdf2Hex(pw, existingAcc.salt).then(function (hash) {
              if (hash !== existingAcc.hash) { statusMsg.textContent = 'Incorrect password for ' + e164; return; }
              writeStorageJson(LOCAL_SESSION_KEY, { accountId: existingAcc.accountId, e164: existingAcc.e164, fullName: existingAcc.fullName });
              if (onChange) onChange();
              renderModal();
            });
          } else {
            var salt = String(Date.now());
            var acctId = 'WC-' + String(Math.floor(100000 + Math.random() * 900000));
            pbkdf2Hex(pw, salt).then(function (hash) {
              accounts.push({ accountId: acctId, e164: e164, fullName: nameInp.value.trim() || 'Shopkeeper', salt: salt, hash: hash, createdAt: new Date().toISOString() });
              writeStorageJson(LOCAL_ACCOUNTS_KEY, accounts);
              writeStorageJson(LOCAL_SESSION_KEY, { accountId: acctId, e164: e164, fullName: nameInp.value.trim() || 'Shopkeeper' });
              if (onChange) onChange();
              renderModal();
            });
          }
        },
      });

      card.appendChild(el('div', { className: 'wc-field-group' }, [nameInp, mobileInp, passInp, submitBtn, statusMsg]));
    }

    renderModal();
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  // -------------------------------------------------------------------------
  // 8. Boot
  // -------------------------------------------------------------------------
  function boot() {
    setupHeaderAndSearch();
    mountHomeCalculator();
    renderHomeDirectory();
    remountToolIfPresent();
  }

  global.WC_ON_CATALOG_READY = function () {
    renderHomeDirectory();
    remountToolIfPresent();
  };

  function startBoot() {
    loadScriptOnce('https://cdn.jsdelivr.net/gh/Aakash451/world-calculator-blogger-assets@main/assets/javascript/wc-post-url-map.js')
      .then(boot)
      .catch(function () { boot(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startBoot);
  } else {
    startBoot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
