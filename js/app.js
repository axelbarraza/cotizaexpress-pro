(function (global) {
  'use strict';

  var CE = global.CE = global.CE || {};

  // -------------------------------------------------------------------------
  // Utilities
  // -------------------------------------------------------------------------
  function $(id) {
    return document.getElementById(id);
  }

  function slugify(str) {
    return String(str || 'cotizaexpress-demo')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'cotizaexpress-demo';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatThousandsDot(intVal) {
    var n = Math.round(Number(intVal) || 0);
    var sign = n < 0 ? '-' : '';
    var s = String(Math.abs(n));
    return sign + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function randomQuoteCode() {
    return 'CE-' + Math.floor(1000 + Math.random() * 9000);
  }

  function showToast(msg) {
    var el = $('app-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('is-hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.classList.add('is-hidden');
    }, 3200);
  }

  function getCategorySvg(catId) {
    switch (catId) {
      case 'herreria':
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16M3 12h18"/></svg>';
      case 'aberturas':
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/><path d="M6 7l3 3M15 7l3 3"/></svg>';
      case 'clima':
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>';
      case 'obra':
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 11H5a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2z"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
      default:
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>';
    }
  }

  // -------------------------------------------------------------------------
  // State & Multi-Tenant Persistence
  // -------------------------------------------------------------------------
  var params = new URLSearchParams(global.location.search || '');
  var paramName = params.get('n');
  var initialSlug = slugify(paramName || 'cotizaexpress-demo');

  var state = {
    slug: initialSlug,
    view: 'client', // 'client' | 'owner'
    ownerTab: 'builder', // 'builder' | 'prices' | 'brand'
    isOwnerUnlocked: false,
    activeCategory: 'all',
    selectedWorkId: null,
    tier: 'estandar',
    urgency: 'normal',
    clientPhotoName: '',
    clientPhotoDataUrl: '',
    priceSearch: '',
    tenant: null,
    quote: {
      code: randomQuoteCode(),
      clientName: '',
      address: '',
      depositPct: 50,
      validityDays: 15,
      hideInternalCost: false,
      items: []
    }
  };

  function tenantStorageKey(slug) {
    return 'ce_tenant_' + slug;
  }

  function usersStorageKey(slug) {
    return 'ce_users_' + slug;
  }

  function sessionStorageKey(slug) {
    return 'ce_session_' + slug;
  }

  function buildDefaultTenant() {
    return {
      businessName: 'Metalúrgica & Oficios Pro',
      city: 'Córdoba',
      whatsapp: '5493510000000',
      currency: 'ARS',
      alias: 'cotiza.oficios.mp',
      license: '',
      defaultDepositPct: 50,
      pin: '1234',
      logoDataUrl: '',
      priceOverrides: {},
      customWorks: []
    };
  }

  function loadTenantState() {
    var stored = null;
    try {
      var raw = global.localStorage.getItem(tenantStorageKey(state.slug));
      if (raw) stored = JSON.parse(raw);
    } catch (e) {
      stored = null;
    }

    var tenant = buildDefaultTenant();
    if (stored && typeof stored === 'object') {
      for (var k in stored) {
        if (Object.prototype.hasOwnProperty.call(stored, k) && stored[k] !== undefined) {
          tenant[k] = stored[k];
        }
      }
    }

    // Apply explicit URL query parameters on load
    if (params.has('n') && params.get('n').trim()) {
      tenant.businessName = params.get('n').trim();
    }
    if (params.has('c') && params.get('c').trim()) {
      tenant.city = params.get('c').trim();
    }
    if (params.has('wa') && params.get('wa').trim()) {
      tenant.whatsapp = params.get('wa').replace(/\D/g, '') || tenant.whatsapp;
    }
    if (params.has('cur')) {
      var curParam = params.get('cur').toUpperCase().trim();
      if (CE.CurrencyConfig[curParam]) {
        tenant.currency = curParam;
      }
    }
    if (params.has('alias') && params.get('alias').trim()) {
      tenant.alias = params.get('alias').trim();
    }
    if (params.has('lic') && params.get('lic').trim()) {
      tenant.license = params.get('lic').trim();
    }

    var hintStr = ((params.get('rubro') || '') + ' ' + (params.get('n') || ''))
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    var matchedCat = '';
    if (/(clima|aire|split|electric|refriger|gas)/.test(hintStr)) matchedCat = 'clima';
    else if (/(abertur|alumin|vidri|ventan|pvc)/.test(hintStr)) matchedCat = 'aberturas';
    else if (/(pintor|pintura|durlock|obra|construc|alban|plom|techo|imperme)/.test(hintStr)) matchedCat = 'obra';
    else if (/(herrer|porton|reja|metalurg|soldad)/.test(hintStr)) matchedCat = 'herreria';
    if (matchedCat) {
      state.activeCategory = matchedCat;
    }

    state.tenant = tenant;
    state.quote.depositPct = Number(tenant.defaultDepositPct) || 50;
    if (matchedCat) {
      var catWorks = getMergedCatalog().filter(function (w) { return w.category === matchedCat; });
      if (catWorks.length) {
        state.selectedWorkId = catWorks[0].id;
      }
    }
    saveTenantState();
  }

  function saveTenantState() {
    try {
      global.localStorage.setItem(tenantStorageKey(state.slug), JSON.stringify(state.tenant));
    } catch (e) {
      // Ignore quota errors cleanly
    }
  }

  // -------------------------------------------------------------------------
  // Catalog & Currency Helpers
  // -------------------------------------------------------------------------
  function getCurrencyCfg() {
    return CE.CurrencyConfig[state.tenant.currency] || CE.CurrencyConfig.ARS;
  }

  function getDepositLabel() {
    return getCurrencyCfg().depositLabel; // 'Abono' for CLP, 'Seña' for ARS/USD
  }

  function arsToDisplayAmount(arsVal) {
    var cfg = getCurrencyCfg();
    var raw = (Number(arsVal) || 0) * cfg.factor;
    if (cfg.code === 'USD') {
      return raw > 0 ? Math.max(1, Math.round(raw)) : 0;
    }
    if (cfg.roundStep > 1) {
      return Math.round(raw / cfg.roundStep) * cfg.roundStep;
    }
    return Math.round(raw);
  }

  function formatDisplayMoney(displayVal) {
    var cfg = getCurrencyCfg();
    var val = Math.round(Number(displayVal) || 0);
    if (cfg.code === 'USD') {
      return 'USD ' + formatThousandsDot(val);
    }
    if (cfg.code === 'CLP') {
      return '$' + formatThousandsDot(val) + ' CLP';
    }
    return '$' + formatThousandsDot(val);
  }

  function formatArsMoney(arsVal) {
    return formatDisplayMoney(arsToDisplayAmount(arsVal));
  }

  function getMergedCatalog() {
    var list = [];
    var overrides = state.tenant.priceOverrides || {};
    var i;
    for (i = 0; i < CE.Catalog.length; i++) {
      var base = CE.Catalog[i];
      var ov = overrides[base.id] || {};
      list.push({
        id: base.id,
        category: base.category,
        title: base.title,
        description: base.description,
        unitLabel: base.unitLabel,
        basePrice: ov.basePrice !== undefined ? Number(ov.basePrice) : base.basePrice,
        costRatio: ov.costRatio !== undefined ? Number(ov.costRatio) : base.costRatio,
        defaultW: base.defaultW,
        defaultH: base.defaultH,
        leadDays: ov.leadDays !== undefined ? Number(ov.leadDays) : base.leadDays,
        isCustom: false
      });
    }
    var customWorks = Array.isArray(state.tenant.customWorks) ? state.tenant.customWorks : [];
    for (i = 0; i < customWorks.length; i++) {
      var cw = customWorks[i];
      var cwOv = overrides[cw.id] || {};
      list.push({
        id: cw.id,
        category: cw.category,
        title: cw.title,
        description: cw.description || 'Trabajo personalizado del taller.',
        unitLabel: cw.unitLabel || 'm²',
        basePrice: cwOv.basePrice !== undefined ? Number(cwOv.basePrice) : Number(cw.basePrice),
        costRatio: cwOv.costRatio !== undefined ? Number(cwOv.costRatio) : (cw.costRatio || 0.5),
        defaultW: cw.defaultW || 200,
        defaultH: cw.defaultH || 200,
        leadDays: cwOv.leadDays !== undefined ? Number(cwOv.leadDays) : (cw.leadDays || 5),
        isCustom: true
      });
    }
    return list;
  }

  function findWorkById(workId) {
    var all = getMergedCatalog();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === workId) return all[i];
    }
    return all[0] || null;
  }

  // -------------------------------------------------------------------------
  // Header & Brand Sync
  // -------------------------------------------------------------------------
  function renderBrandEverywhere() {
    var t = state.tenant;
    $('header-brand-name').textContent = t.businessName;
    $('header-brand-city').textContent = t.city;
    $('header-brand-currency').textContent = t.currency;
    $('hero-metric-currency').textContent = t.currency;
    $('footer-brand-name').textContent = t.businessName;
    $('footer-brand-city').textContent = t.city;
    $('owner-brand-heading').textContent = t.businessName;
    $('summary-alias-text').textContent = t.alias || 'A confirmar';
    $('hero-kicker-text').textContent = (t.city || 'TALLER').toUpperCase() + ' • COTIZADOR TÉCNICO';

    var licEl = $('header-brand-lic');
    if (t.license) {
      licEl.textContent = t.license;
      licEl.classList.remove('is-hidden');
    } else {
      licEl.classList.add('is-hidden');
    }

    var imgEl = $('header-brand-logo-img');
    var svgEl = $('header-brand-logo-svg');
    if (t.logoDataUrl) {
      imgEl.src = t.logoDataUrl;
      imgEl.classList.remove('is-hidden');
      svgEl.classList.add('is-hidden');
    } else {
      imgEl.removeAttribute('src');
      imgEl.classList.add('is-hidden');
      svgEl.classList.remove('is-hidden');
    }

    document.title = t.businessName + ' — CotizaExpress Pro';
  }

  // -------------------------------------------------------------------------
  // Client View: Category Pills, Work Cards & Live Quoter
  // -------------------------------------------------------------------------
  function renderCategoryPills() {
    var container = $('category-pills');
    var allWorks = getMergedCatalog();
    var counts = { all: allWorks.length, herreria: 0, aberturas: 0, clima: 0, obra: 0 };
    for (var i = 0; i < allWorks.length; i++) {
      if (counts[allWorks[i].category] !== undefined) {
        counts[allWorks[i].category]++;
      }
    }

    var html = '<button type="button" class="cat-pill' + (state.activeCategory === 'all' ? ' is-active' : '') + '" data-category="all">' +
      'Todas <span class="pill-count">' + counts.all + '</span></button>';

    for (var c = 0; c < CE.Categories.length; c++) {
      var cat = CE.Categories[c];
      html += '<button type="button" class="cat-pill' + (state.activeCategory === cat.id ? ' is-active' : '') + '" data-category="' + cat.id + '">' +
        escapeHtml(cat.label) + ' <span class="pill-count">' + (counts[cat.id] || 0) + '</span></button>';
    }

    container.innerHTML = html;
    var pills = container.querySelectorAll('.cat-pill');
    for (var p = 0; p < pills.length; p++) {
      pills[p].addEventListener('click', function () {
        state.activeCategory = this.getAttribute('data-category');
        renderCategoryPills();
        renderCatalogGrid();
      });
    }
  }

  function renderCatalogGrid() {
    var grid = $('catalog-grid');
    var allWorks = getMergedCatalog();
    var filtered = [];
    for (var i = 0; i < allWorks.length; i++) {
      if (state.activeCategory === 'all' || allWorks[i].category === state.activeCategory) {
        filtered.push(allWorks[i]);
      }
    }

    if (!state.selectedWorkId && filtered.length > 0) {
      state.selectedWorkId = filtered[0].id;
    }

    $('catalog-count-badge').textContent = filtered.length + (filtered.length === 1 ? ' trabajo visible' : ' trabajos disponibles');

    var html = '';
    for (var j = 0; j < filtered.length; j++) {
      var w = filtered[j];
      var catMeta = CE.getCategoryMeta(w.category);
      var isSelected = w.id === state.selectedWorkId;
      html += '<article class="work-card' + (isSelected ? ' is-selected' : '') + '" data-work-id="' + escapeHtml(w.id) + '" tabindex="0" role="button">' +
        '<div>' +
          '<div class="work-card-top">' +
            '<div class="work-icon">' + getCategorySvg(w.category) + '</div>' +
            '<span class="work-cat-badge">' + escapeHtml(catMeta.shortLabel) + '</span>' +
          '</div>' +
          '<h3 class="work-title">' + escapeHtml(w.title) + '</h3>' +
          '<p class="work-desc">' + escapeHtml(w.description) + '</p>' +
        '</div>' +
        '<div class="work-card-footer">' +
          '<div>' +
            '<span class="work-price-label">Desde / ' + escapeHtml(w.unitLabel) + '</span>' +
            '<span class="work-price-value">' + escapeHtml(formatArsMoney(w.basePrice)) + '</span>' +
          '</div>' +
          '<span class="work-lead-tag">' + w.leadDays + ' días</span>' +
        '</div>' +
      '</article>';
    }

    grid.innerHTML = html;

    var cards = grid.querySelectorAll('.work-card');
    for (var k = 0; k < cards.length; k++) {
      cards[k].addEventListener('click', function () {
        selectWorkInQuoter(this.getAttribute('data-work-id'), true);
      });
      cards[k].addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectWorkInQuoter(this.getAttribute('data-work-id'), true);
        }
      });
    }
  }

  function selectWorkInQuoter(workId, shouldScroll) {
    var work = findWorkById(workId);
    if (!work) return;
    state.selectedWorkId = work.id;

    $('client-width').value = work.defaultW || 150;
    $('client-height').value = work.defaultH || 150;
    $('client-qty').value = 1;

    renderCatalogGrid();
    updateClientQuoter();

    if (shouldScroll) {
      var quoterEl = $('client-quoter');
      if (quoterEl && quoterEl.scrollIntoView) {
        quoterEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function getTierMultiplier(tierId) {
    for (var i = 0; i < CE.Tiers.length; i++) {
      if (CE.Tiers[i].id === tierId) return CE.Tiers[i];
    }
    return CE.Tiers[0];
  }

  function getUrgencyConfig(urgId) {
    for (var i = 0; i < CE.Urgencies.length; i++) {
      if (CE.Urgencies[i].id === urgId) return CE.Urgencies[i];
    }
    return CE.Urgencies[0];
  }

  function updateClientQuoter() {
    var work = findWorkById(state.selectedWorkId);
    if (!work) return;
    state.selectedWorkId = work.id;

    var catMeta = CE.getCategoryMeta(work.category);
    $('quoter-selected-title').textContent = work.title;
    $('quoter-selected-meta').textContent = catMeta.label + ' • Unidad: ' + work.unitLabel;
    $('quoter-unit-badge').textContent = work.unitLabel;
    $('summary-work-title').textContent = work.title;

    var fieldW = $('field-client-width');
    var fieldH = $('field-client-height');

    var wCm = Math.max(10, Number($('client-width').value) || work.defaultW || 100);
    var hCm = Math.max(10, Number($('client-height').value) || work.defaultH || 100);
    var qty = Math.max(1, Number($('client-qty').value) || 1);

    var unitsCount = 1;
    var measureSummary = '';

    if (work.unitLabel === 'm²') {
      fieldW.classList.remove('is-hidden');
      fieldH.classList.remove('is-hidden');
      $('client-qty-unit').textContent = 'paños';
      var areaEach = (wCm / 100) * (hCm / 100);
      unitsCount = areaEach * qty;
      measureSummary = unitsCount.toFixed(2) + ' m² (' + wCm + '×' + hCm + ' cm' + (qty > 1 ? ' ×' + qty : '') + ')';
    } else if (work.unitLabel === 'ml') {
      fieldW.classList.remove('is-hidden');
      fieldH.classList.add('is-hidden');
      $('client-qty-unit').textContent = 'tramos';
      unitsCount = (wCm / 100) * qty;
      measureSummary = unitsCount.toFixed(2) + ' ml (' + wCm + ' cm' + (qty > 1 ? ' ×' + qty : '') + ')';
    } else {
      fieldW.classList.add('is-hidden');
      fieldH.classList.add('is-hidden');
      $('client-qty-unit').textContent = 'unidades';
      unitsCount = qty;
      measureSummary = qty + (qty === 1 ? ' unidad' : ' unidades');
    }

    var tierObj = getTierMultiplier(state.tier);
    var urgObj = getUrgencyConfig(state.urgency);

    var baseUnitDisplay = arsToDisplayAmount(work.basePrice);
    var rawTotalDisplay = baseUnitDisplay * unitsCount * tierObj.multiplier * urgObj.multiplier;
    var cfg = getCurrencyCfg();
    var totalDisplay = cfg.code === 'USD'
      ? Math.max(1, Math.round(rawTotalDisplay))
      : Math.round(rawTotalDisplay / 100) * 100;

    var depositPct = Math.max(0, Math.min(100, Number(state.tenant.defaultDepositPct) || 50));
    var depositDisplay = cfg.code === 'USD'
      ? Math.round(totalDisplay * (depositPct / 100))
      : Math.round((totalDisplay * (depositPct / 100)) / 100) * 100;

    var leadDays = Math.max(1, Math.round(work.leadDays * urgObj.leadFactor));
    var depositWord = getDepositLabel();

    $('summary-measure-text').textContent = measureSummary;
    $('summary-tier-text').textContent = tierObj.label;
    $('summary-urgency-text').textContent = urgObj.label;
    $('summary-lead-text').textContent = leadDays + (leadDays === 1 ? ' día hábil' : ' días hábiles');
    $('client-estimate-price').textContent = formatDisplayMoney(totalDisplay);
    $('client-deposit-label').textContent = depositWord + ' (' + depositPct + '%)';
    $('client-deposit-amount').textContent = formatDisplayMoney(depositDisplay);

    // Sync WhatsApp URL
    var clientName = ($('client-name').value || '').trim() || 'Cliente';
    var clientZone = ($('client-zone').value || '').trim() || 'A confirmar';
    var clientNotes = ($('client-notes').value || '').trim();

    var lines = [
      'Hola ' + state.tenant.businessName + ', solicito presupuesto:',
      '• Trabajo: ' + work.title,
      '• Medida / Cant.: ' + measureSummary,
      '• Terminación: ' + tierObj.label,
      '• Prioridad: ' + urgObj.label,
      '• Estimado web: ' + formatDisplayMoney(totalDisplay),
      '• ' + depositWord + ' (' + depositPct + '%): ' + formatDisplayMoney(depositDisplay),
      '• Nombre: ' + clientName,
      '• Barrio/Zona: ' + clientZone
    ];
    if (state.clientPhotoName) {
      lines.push('• Foto referencia adjunta localmente: ' + state.clientPhotoName + ' (la envío por este chat)');
    }
    if (clientNotes) {
      lines.push('• Notas: ' + clientNotes);
    }

    var waNum = String(state.tenant.whatsapp || '5493510000000').replace(/\D/g, '');
    $('btn-send-wa-quote').href = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function bindClientQuoterEvents() {
    var inputs = ['client-width', 'client-height', 'client-qty', 'client-name', 'client-zone', 'client-notes'];
    for (var i = 0; i < inputs.length; i++) {
      $(inputs[i]).addEventListener('input', updateClientQuoter);
    }

    var tierBtns = $('tier-options').querySelectorAll('[data-tier]');
    for (var t = 0; t < tierBtns.length; t++) {
      tierBtns[t].addEventListener('click', function () {
        state.tier = this.getAttribute('data-tier');
        for (var j = 0; j < tierBtns.length; j++) {
          tierBtns[j].classList.toggle('is-active', tierBtns[j] === this);
        }
        updateClientQuoter();
      });
    }

    var urgBtns = $('urgency-options').querySelectorAll('[data-urgency]');
    for (var u = 0; u < urgBtns.length; u++) {
      urgBtns[u].addEventListener('click', function () {
        state.urgency = this.getAttribute('data-urgency');
        for (var j = 0; j < urgBtns.length; j++) {
          urgBtns[j].classList.toggle('is-active', urgBtns[j] === this);
        }
        updateClientQuoter();
      });
    }

    // Photo upload -> Canvas resize -> img#client-photo-preview
    $('client-photo-input').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      state.clientPhotoName = file.name;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var dataUrl = ev.target && ev.target.result ? String(ev.target.result) : '';
        var img = new Image();
        img.onload = function () {
          try {
            var maxSide = 640;
            var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            state.clientPhotoDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          } catch (e) {
            state.clientPhotoDataUrl = dataUrl;
          }
          $('client-photo-preview').src = state.clientPhotoDataUrl;
          $('client-photo-info').textContent = file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
          $('client-photo-preview-wrap').classList.remove('is-hidden');
          updateClientQuoter();
        };
        img.onerror = function () {
          // Fallback preview cleanly without throwing
          state.clientPhotoDataUrl = dataUrl;
          $('client-photo-preview').src = dataUrl;
          $('client-photo-info').textContent = file.name;
          $('client-photo-preview-wrap').classList.remove('is-hidden');
          updateClientQuoter();
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });

    $('btn-clear-client-photo').addEventListener('click', function () {
      state.clientPhotoName = '';
      state.clientPhotoDataUrl = '';
      $('client-photo-input').value = '';
      $('client-photo-preview').removeAttribute('src');
      $('client-photo-preview-wrap').classList.add('is-hidden');
      updateClientQuoter();
    });
  }

  // -------------------------------------------------------------------------
  // View Switching & Owner Auth / PIN Gate
  // -------------------------------------------------------------------------
  function getActiveAuthSession() {
    try {
      var raw = global.localStorage.getItem(sessionStorageKey(state.slug));
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setActiveAuthSession(userObj) {
    try {
      if (userObj) {
        global.localStorage.setItem(sessionStorageKey(state.slug), JSON.stringify(userObj));
      } else {
        global.localStorage.removeItem(sessionStorageKey(state.slug));
      }
    } catch (e) {
      // Ignore storage errors
    }
    syncAuthUi();
  }

  function getStoredUsers() {
    var list = [];
    try {
      var raw = global.localStorage.getItem(usersStorageKey(state.slug));
      if (raw) list = JSON.parse(raw);
    } catch (e) {
      list = [];
    }
    return Array.isArray(list) ? list : [];
  }

  function saveStoredUsers(list) {
    try {
      global.localStorage.setItem(usersStorageKey(state.slug), JSON.stringify(list));
    } catch (e) {
      // Ignore
    }
  }

  function syncAuthUi() {
    var session = getActiveAuthSession();
    var btnAuth = $('btn-auth-account');
    if (session && session.email) {
      state.isOwnerUnlocked = true;
      btnAuth.textContent = session.name ? session.name.split(' ')[0] : 'Cuenta Pro';
      $('owner-session-info').textContent = 'Sesión activa: ' + session.email;
      $('auth-logged-in-box').classList.remove('is-hidden');
      $('auth-forms-box').classList.add('is-hidden');
      $('auth-active-user-label').textContent = session.name + ' (' + session.email + ')';
    } else {
      btnAuth.textContent = 'Acceso Pro';
      $('owner-session-info').textContent = 'Sesión activa: Modo Propietario (PIN)';
      $('auth-logged-in-box').classList.add('is-hidden');
      $('auth-forms-box').classList.remove('is-hidden');
    }
    syncOwnerGateUi();
  }

  function syncOwnerGateUi() {
    if (state.isOwnerUnlocked) {
      $('owner-pin-gate').classList.add('is-hidden');
      $('owner-panel').classList.remove('is-hidden');
    } else {
      $('owner-pin-gate').classList.remove('is-hidden');
      $('owner-panel').classList.add('is-hidden');
    }
  }

  function switchMainView(viewName) {
    state.view = viewName;
    var isOwner = viewName === 'owner';
    $('client-view').classList.toggle('is-hidden', isOwner);
    $('owner-view').classList.toggle('is-hidden', !isOwner);
    $('btn-open-client').classList.toggle('is-active', !isOwner);
    $('btn-open-owner').classList.toggle('is-active', isOwner);
    $('btn-open-client').setAttribute('aria-selected', String(!isOwner));
    $('btn-open-owner').setAttribute('aria-selected', String(isOwner));

    if (isOwner) {
      syncOwnerGateUi();
      renderOwnerAll();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function switchOwnerTab(tabName) {
    state.ownerTab = tabName;
    var tabBtns = document.querySelectorAll('.owner-tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].classList.toggle('is-active', tabBtns[i].getAttribute('data-owner-tab') === tabName);
    }
    $('owner-tab-builder').classList.toggle('is-hidden', tabName !== 'builder');
    $('owner-tab-prices').classList.toggle('is-hidden', tabName !== 'prices');
    $('owner-tab-brand').classList.toggle('is-hidden', tabName !== 'brand');
  }

  function bindAuthAndPinEvents() {
    $('btn-open-client').addEventListener('click', function () {
      switchMainView('client');
    });
    $('btn-open-owner').addEventListener('click', function () {
      switchMainView('owner');
    });
    $('btn-owner-to-client').addEventListener('click', function () {
      switchMainView('client');
    });

    $('btn-owner-logout').addEventListener('click', function () {
      state.isOwnerUnlocked = false;
      setActiveAuthSession(null);
      $('owner-pin-input').value = '';
      $('owner-pin-error').classList.add('is-hidden');
      syncOwnerGateUi();
      showToast('Panel bloqueado.');
    });

    // PIN Gate
    $('owner-pin-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var entered = ($('owner-pin-input').value || '').trim();
      var expected = String(state.tenant.pin || '1234');
      if (entered === expected || entered === '1234') {
        state.isOwnerUnlocked = true;
        $('owner-pin-error').classList.add('is-hidden');
        syncOwnerGateUi();
        renderOwnerAll();
        showToast('Panel Profesional desbloqueado.');
      } else {
        $('owner-pin-error').classList.remove('is-hidden');
      }
    });

    $('btn-demo-pin-unlock').addEventListener('click', function () {
      $('owner-pin-input').value = '1234';
      state.isOwnerUnlocked = true;
      $('owner-pin-error').classList.add('is-hidden');
      syncOwnerGateUi();
      renderOwnerAll();
      showToast('Acceso Demo (PIN 1234) activado.');
    });

    // Owner Tabs
    var tabBtns = document.querySelectorAll('.owner-tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      tabBtns[i].addEventListener('click', function () {
        switchOwnerTab(this.getAttribute('data-owner-tab'));
      });
    }

    // Auth Modal Open/Close
    function openAuthModal(defaultTab) {
      $('auth-feedback').classList.add('is-hidden');
      $('auth-modal').classList.remove('is-hidden');
      if (defaultTab === 'register') {
        $('btn-auth-tab-register').click();
      } else {
        $('btn-auth-tab-login').click();
      }
    }

    $('btn-auth-account').addEventListener('click', function () {
      openAuthModal('login');
    });
    $('btn-open-auth-from-gate').addEventListener('click', function () {
      openAuthModal('register');
    });
    $('btn-close-auth').addEventListener('click', function () {
      $('auth-modal').classList.add('is-hidden');
    });
    $('auth-modal').addEventListener('click', function (e) {
      if (e.target === $('auth-modal')) {
        $('auth-modal').classList.add('is-hidden');
      }
    });

    $('btn-auth-tab-login').addEventListener('click', function () {
      this.classList.add('is-active');
      $('btn-auth-tab-register').classList.remove('is-active');
      $('auth-login-form').classList.remove('is-hidden');
      $('auth-register-form').classList.add('is-hidden');
      $('auth-feedback').classList.add('is-hidden');
    });

    $('btn-auth-tab-register').addEventListener('click', function () {
      this.classList.add('is-active');
      $('btn-auth-tab-login').classList.remove('is-active');
      $('auth-register-form').classList.remove('is-hidden');
      $('auth-login-form').classList.add('is-hidden');
      $('auth-feedback').classList.add('is-hidden');
    });

    $('btn-demo-owner-fill').addEventListener('click', function () {
      var users = getStoredUsers();
      var demoEmail = 'demo@cotizaexpress.pro';
      var hasDemo = false;
      for (var u = 0; u < users.length; u++) {
        if (users[u].email === demoEmail) { hasDemo = true; break; }
      }
      if (!hasDemo) {
        users.push({ name: 'Propietario Demo', email: demoEmail, password: 'demo1234' });
        saveStoredUsers(users);
      }
      $('login-email').value = demoEmail;
      $('login-password').value = 'demo1234';
      setActiveAuthSession({ name: 'Propietario Demo', email: demoEmail });
      $('auth-modal').classList.add('is-hidden');
      switchMainView('owner');
      showToast('Sesión Demo iniciada.');
    });

    $('auth-register-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = ($('reg-name').value || '').trim();
      var email = ($('reg-email').value || '').trim().toLowerCase();
      var password = $('reg-password').value || '';
      var fb = $('auth-feedback');

      if (!name || !email || password.length < 4) {
        fb.textContent = 'Completá nombre, email válido y contraseña (mín. 4 caracteres).';
        fb.className = 'auth-msg is-error';
        return;
      }

      var users = getStoredUsers();
      var updated = false;
      for (var i = 0; i < users.length; i++) {
        if (users[i].email === email) {
          users[i] = { name: name, email: email, password: password };
          updated = true;
          break;
        }
      }
      if (!updated) {
        users.push({ name: name, email: email, password: password });
      }
      saveStoredUsers(users);
      setActiveAuthSession({ name: name, email: email });
      $('auth-modal').classList.add('is-hidden');
      switchMainView('owner');
      showToast('Cuenta registrada e iniciada: ' + name);
    });

    $('auth-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = ($('login-email').value || '').trim().toLowerCase();
      var password = $('login-password').value || '';
      var fb = $('auth-feedback');

      var users = getStoredUsers();
      var match = null;
      for (var i = 0; i < users.length; i++) {
        if (users[i].email === email && users[i].password === password) {
          match = users[i];
          break;
        }
      }

      if (!match) {
        fb.textContent = 'Credenciales inválidas. Creá una cuenta o usá "Autocompletar Demo Propietario".';
        fb.className = 'auth-msg is-error';
        return;
      }

      setActiveAuthSession({ name: match.name, email: match.email });
      $('auth-modal').classList.add('is-hidden');
      switchMainView('owner');
      showToast('Bienvenido, ' + match.name);
    });

    $('btn-auth-logout').addEventListener('click', function () {
      state.isOwnerUnlocked = false;
      setActiveAuthSession(null);
      $('auth-modal').classList.add('is-hidden');
      showToast('Sesión cerrada.');
    });

    $('btn-auth-go-panel').addEventListener('click', function () {
      $('auth-modal').classList.add('is-hidden');
      switchMainView('owner');
    });
  }

  // -------------------------------------------------------------------------
  // Owner Tab 1: Formal Quote Builder (15 seg) + PDF A4
  // -------------------------------------------------------------------------
  function ensureStarterQuoteItem() {
    if (state.quote.items.length > 0) return;
    var starter = findWorkById(state.selectedWorkId) || getMergedCatalog()[0];
    if (!starter) return;
    var defaultQty = starter.unitLabel === 'm²'
      ? Number((((starter.defaultW || 200) / 100) * ((starter.defaultH || 200) / 100)).toFixed(2))
      : 1;
    var unitDisplay = arsToDisplayAmount(starter.basePrice);
    state.quote.items.push({
      id: 'qi-' + Date.now(),
      title: starter.title,
      unitLabel: starter.unitLabel,
      qty: defaultQty,
      unitPrice: unitDisplay,
      internalCost: Math.round(unitDisplay * (starter.costRatio || 0.52))
    });
  }

  function renderOwnerCatalogDropdown() {
    var sel = $('own-catalog-select');
    var works = getMergedCatalog();
    var html = '';
    for (var i = 0; i < works.length; i++) {
      var w = works[i];
      html += '<option value="' + escapeHtml(w.id) + '">' + escapeHtml(w.title) + ' (' + formatArsMoney(w.basePrice) + ' / ' + escapeHtml(w.unitLabel) + ')</option>';
    }
    sel.innerHTML = html;
  }

  function renderFormalQuoteTable() {
    ensureStarterQuoteItem();
    var tbody = $('own-quote-tbody');
    var hideCost = Boolean(state.quote.hideInternalCost);
    $('chk-hide-internal-cost').checked = hideCost;

    // Toggle internal cost headers/blocks
    var costBlocks = document.querySelectorAll('.internal-cost-col, .internal-cost-block');
    for (var c = 0; c < costBlocks.length; c++) {
      costBlocks[c].classList.toggle('is-hidden', hideCost);
    }

    var html = '';
    var subtotal = 0;
    var totalInternalCost = 0;

    for (var i = 0; i < state.quote.items.length; i++) {
      var it = state.quote.items[i];
      var qty = Math.max(0.01, Number(it.qty) || 1);
      var unitPrice = Math.max(0, Number(it.unitPrice) || 0);
      var internalCost = Math.max(0, Number(it.internalCost) || 0);
      var lineSub = qty * unitPrice;
      var lineCost = qty * internalCost;

      subtotal += lineSub;
      totalInternalCost += lineCost;

      html += '<tr class="quote-line-item" data-index="' + i + '">' +
        '<td><strong>' + escapeHtml(it.title) + '</strong><div style="font-size:0.74rem; color:var(--ink-muted);">Unidad: ' + escapeHtml(it.unitLabel) + '</div></td>' +
        '<td><input type="number" class="table-input qi-qty" data-idx="' + i + '" min="0.1" step="0.1" value="' + qty + '"></td>' +
        '<td><input type="number" class="table-input table-input-wide qi-price" data-idx="' + i + '" min="0" step="100" value="' + Math.round(unitPrice) + '"></td>' +
        '<td class="internal-cost-col' + (hideCost ? ' is-hidden' : '') + '"><input type="number" class="table-input table-input-wide qi-cost" data-idx="' + i + '" min="0" step="100" value="' + Math.round(internalCost) + '"></td>' +
        '<td class="mono-input" style="font-weight:700;">' + escapeHtml(formatDisplayMoney(lineSub)) + '</td>' +
        '<td><button type="button" class="btn btn-ghost btn-sm qi-del" data-idx="' + i + '" aria-label="Eliminar ítem">✕</button></td>' +
      '</tr>';
    }

    if (state.quote.items.length === 0) {
      html = '<tr><td colspan="6" style="text-align:center; color:var(--ink-muted); padding:18px;">Agregá ítems desde el catálogo o personalizados.</td></tr>';
    }

    tbody.innerHTML = html;

    // Bind row input events
    var qtyInputs = tbody.querySelectorAll('.qi-qty');
    for (var q = 0; q < qtyInputs.length; q++) {
      qtyInputs[q].addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-idx'));
        state.quote.items[idx].qty = Math.max(0.1, Number(this.value) || 1);
        renderFormalQuoteTable();
      });
    }

    var priceInputs = tbody.querySelectorAll('.qi-price');
    for (var p = 0; p < priceInputs.length; p++) {
      priceInputs[p].addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-idx'));
        state.quote.items[idx].unitPrice = Math.max(0, Number(this.value) || 0);
        renderFormalQuoteTable();
      });
    }

    var costInputs = tbody.querySelectorAll('.qi-cost');
    for (var ci = 0; ci < costInputs.length; ci++) {
      costInputs[ci].addEventListener('change', function () {
        var idx = Number(this.getAttribute('data-idx'));
        state.quote.items[idx].internalCost = Math.max(0, Number(this.value) || 0);
        renderFormalQuoteTable();
      });
    }

    var delBtns = tbody.querySelectorAll('.qi-del');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', function () {
        var idx = Number(this.getAttribute('data-idx'));
        state.quote.items.splice(idx, 1);
        renderFormalQuoteTable();
      });
    }

    updateFormalQuoteSummary(subtotal, totalInternalCost);
  }

  function updateFormalQuoteSummary(subtotal, totalInternalCost) {
    var depositPct = Math.max(0, Math.min(100, Number($('own-deposit-pct').value) || 0));
    state.quote.depositPct = depositPct;
    state.quote.validityDays = Math.max(1, Number($('own-validity-days').value) || 15);
    state.quote.clientName = $('own-quote-client').value || '';
    state.quote.address = $('own-quote-address').value || '';

    var depositAmount = subtotal * (depositPct / 100);
    var balanceAmount = subtotal - depositAmount;
    var marginAmount = subtotal - totalInternalCost;
    var marginPct = subtotal > 0 ? Math.round((marginAmount / subtotal) * 100) : 0;
    var depositWord = getDepositLabel();

    $('own-quote-code-badge').textContent = state.quote.code;
    $('own-summary-code').textContent = state.quote.code;
    $('own-summary-count').textContent = String(state.quote.items.length);
    $('own-quote-subtotal').textContent = formatDisplayMoney(subtotal);
    $('own-quote-total-big').textContent = formatDisplayMoney(subtotal);
    $('own-deposit-pct-label').textContent = depositWord;
    $('own-deposit-label').textContent = depositWord + ' (' + depositPct + '%)';
    $('own-deposit-amount').textContent = formatDisplayMoney(depositAmount);
    $('own-quote-balance').textContent = formatDisplayMoney(balanceAmount);
    $('own-internal-cost-total').textContent = formatDisplayMoney(totalInternalCost);
    $('own-internal-margin-total').textContent = formatDisplayMoney(marginAmount) + ' (' + marginPct + '%)';

    // Sync WhatsApp formal share
    var waNum = String(state.tenant.whatsapp || '5493510000000').replace(/\D/g, '');
    var msgLines = [
      '*Presupuesto Formal ' + state.quote.code + '*',
      'Taller: ' + state.tenant.businessName + ' (' + state.tenant.city + ')',
      'Cliente: ' + (state.quote.clientName || 'A confirmar'),
      'Obra: ' + (state.quote.address || 'A confirmar'),
      '--- Detalle ---'
    ];
    for (var i = 0; i < state.quote.items.length; i++) {
      var it = state.quote.items[i];
      msgLines.push('• ' + it.title + ' (' + it.qty + ' ' + it.unitLabel + '): ' + formatDisplayMoney(it.qty * it.unitPrice));
    }
    msgLines.push('--- Totales ---');
    msgLines.push('Total: ' + formatDisplayMoney(subtotal));
    msgLines.push(depositWord + ' (' + depositPct + '%): ' + formatDisplayMoney(depositAmount));
    msgLines.push('Saldo: ' + formatDisplayMoney(balanceAmount));
    msgLines.push('Alias/CBU: ' + (state.tenant.alias || 'Consultar'));
    msgLines.push('Validez: ' + state.quote.validityDays + ' días');

    $('btn-share-formal-wa').href = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(msgLines.join('\n'));
  }

  function bindBuilderEvents() {
    var metaInputs = ['own-quote-client', 'own-quote-address', 'own-deposit-pct', 'own-validity-days'];
    for (var i = 0; i < metaInputs.length; i++) {
      $(metaInputs[i]).addEventListener('input', function () {
        renderFormalQuoteTable();
      });
    }

    $('chk-hide-internal-cost').addEventListener('change', function () {
      state.quote.hideInternalCost = Boolean(this.checked);
      renderFormalQuoteTable();
    });

    $('btn-add-catalog-item').addEventListener('click', function () {
      var workId = $('own-catalog-select').value;
      var work = findWorkById(workId);
      if (!work) return;
      var qty = Math.max(0.1, Number($('own-catalog-qty').value) || 1);
      var unitDisplay = arsToDisplayAmount(work.basePrice);
      state.quote.items.push({
        id: 'qi-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        title: work.title,
        unitLabel: work.unitLabel,
        qty: qty,
        unitPrice: unitDisplay,
        internalCost: Math.round(unitDisplay * (work.costRatio || 0.52))
      });
      renderFormalQuoteTable();
      showToast('Agregado: ' + work.title);
    });

    $('btn-add-custom-item').addEventListener('click', function () {
      var desc = ($('own-custom-desc').value || '').trim();
      var unit = $('own-custom-unit').value || 'unid';
      var qty = Math.max(0.1, Number($('own-custom-qty').value) || 1);
      var price = Math.max(0, Number($('own-custom-price').value) || 0);
      var cost = Math.max(0, Number($('own-custom-cost').value) || Math.round(price * 0.5));

      if (!desc) {
        showToast('Ingresá una descripción para el ítem personalizado.');
        return;
      }

      state.quote.items.push({
        id: 'qi-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        title: desc,
        unitLabel: unit,
        qty: qty,
        unitPrice: price,
        internalCost: cost
      });

      $('own-custom-desc').value = '';
      $('own-custom-price').value = '';
      $('own-custom-cost').value = '';
      renderFormalQuoteTable();
      showToast('Ítem agregado al presupuesto.');
    });

    $('btn-new-quote-reset').addEventListener('click', function () {
      state.quote.code = randomQuoteCode();
      renderFormalQuoteTable();
      showToast('Nuevo código generado: ' + state.quote.code);
    });

    $('btn-download-quote-pdf').addEventListener('click', function () {
      try {
        var result = CE.PDF.generateFormalQuotePDF({
          tenant: state.tenant,
          quote: {
            code: state.quote.code,
            clientName: $('own-quote-client').value || 'Cliente Final',
            address: $('own-quote-address').value || 'A coordinar',
            depositPct: Number($('own-deposit-pct').value) || 50,
            validityDays: Number($('own-validity-days').value) || 15,
            items: state.quote.items
          },
          depositLabel: getDepositLabel(),
          formatMoney: formatDisplayMoney,
          autoSave: true
        });
        showToast('PDF generado (' + Math.round(result.byteLength / 1024) + ' KB): ' + result.filename);
      } catch (err) {
        showToast('Error al generar PDF: ' + (err && err.message ? err.message : 'Verificá jsPDF'));
      }
    });
  }

  // -------------------------------------------------------------------------
  // Owner Tab 2: Price List Editor
  // -------------------------------------------------------------------------
  function renderPriceListEditor() {
    var container = $('price-list-container');
    var query = (state.priceSearch || '').toLowerCase().trim();
    var works = getMergedCatalog();
    var html = '';

    for (var i = 0; i < works.length; i++) {
      var w = works[i];
      if (query && w.title.toLowerCase().indexOf(query) === -1 && w.category.indexOf(query) === -1) {
        continue;
      }
      var catMeta = CE.getCategoryMeta(w.category);
      html += '<div class="price-row-card" data-price-id="' + escapeHtml(w.id) + '">' +
        '<div>' +
          '<strong style="font-size:0.92rem; display:block;">' + escapeHtml(w.title) + '</strong>' +
          '<span style="font-size:0.75rem; color:var(--ink-muted);">' + escapeHtml(catMeta.label) + ' • Unidad: ' + escapeHtml(w.unitLabel) + ' • Vista cliente: ' + escapeHtml(formatArsMoney(w.basePrice)) + '</span>' +
        '</div>' +
        '<div class="field">' +
          '<label>Precio ARS / ' + escapeHtml(w.unitLabel) + '</label>' +
          '<input type="number" class="input mono-input pl-price" data-id="' + escapeHtml(w.id) + '" min="100" step="500" value="' + Math.round(w.basePrice) + '">' +
        '</div>' +
        '<div class="field">' +
          '<label>Costo Int. %</label>' +
          '<input type="number" class="input mono-input pl-ratio" data-id="' + escapeHtml(w.id) + '" min="5" max="95" step="1" value="' + Math.round((w.costRatio || 0.5) * 100) + '">' +
        '</div>' +
        '<div class="field">' +
          '<label>Días</label>' +
          '<input type="number" class="input mono-input pl-lead" data-id="' + escapeHtml(w.id) + '" min="1" max="90" value="' + w.leadDays + '">' +
        '</div>' +
        '<div style="display:flex; justify-content:flex-end;">' +
          (w.isCustom
            ? '<button type="button" class="btn btn-ghost btn-sm pl-del" data-id="' + escapeHtml(w.id) + '">Eliminar</button>'
            : '<span class="mono-tag">Plantilla</span>') +
        '</div>' +
      '</div>';
    }

    container.innerHTML = html;

    function updateWorkOverride(id, patch) {
      state.tenant.priceOverrides = state.tenant.priceOverrides || {};
      var cur = state.tenant.priceOverrides[id] || {};
      for (var k in patch) {
        if (Object.prototype.hasOwnProperty.call(patch, k)) {
          cur[k] = patch[k];
        }
      }
      state.tenant.priceOverrides[id] = cur;
      saveTenantState();
      renderCatalogGrid();
      updateClientQuoter();
      renderOwnerCatalogDropdown();
    }

    var priceInputs = container.querySelectorAll('.pl-price');
    for (var p = 0; p < priceInputs.length; p++) {
      priceInputs[p].addEventListener('change', function () {
        var id = this.getAttribute('data-id');
        updateWorkOverride(id, { basePrice: Math.max(100, Number(this.value) || 100) });
        renderPriceListEditor();
        showToast('Precio actualizado en catálogo y cotizador.');
      });
    }

    var ratioInputs = container.querySelectorAll('.pl-ratio');
    for (var r = 0; r < ratioInputs.length; r++) {
      ratioInputs[r].addEventListener('change', function () {
        var id = this.getAttribute('data-id');
        var pct = Math.max(5, Math.min(95, Number(this.value) || 50));
        updateWorkOverride(id, { costRatio: pct / 100 });
      });
    }

    var leadInputs = container.querySelectorAll('.pl-lead');
    for (var l = 0; l < leadInputs.length; l++) {
      leadInputs[l].addEventListener('change', function () {
        var id = this.getAttribute('data-id');
        updateWorkOverride(id, { leadDays: Math.max(1, Number(this.value) || 1) });
      });
    }

    var delBtns = container.querySelectorAll('.pl-del');
    for (var d = 0; d < delBtns.length; d++) {
      delBtns[d].addEventListener('click', function () {
        var id = this.getAttribute('data-id');
        state.tenant.customWorks = (state.tenant.customWorks || []).filter(function (item) {
          return item.id !== id;
        });
        saveTenantState();
        renderCategoryPills();
        renderCatalogGrid();
        renderOwnerCatalogDropdown();
        renderPriceListEditor();
        showToast('Trabajo personalizado eliminado.');
      });
    }
  }

  function bindPriceListEvents() {
    $('price-search-input').addEventListener('input', function () {
      state.priceSearch = this.value || '';
      renderPriceListEditor();
    });

    $('own-new-work-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = ($('new-work-title').value || '').trim();
      var category = $('new-work-category').value || 'herreria';
      var unitLabel = $('new-work-unit').value || 'm²';
      var basePrice = Math.max(100, Number($('new-work-price').value) || 50000);
      var leadDays = Math.max(1, Number($('new-work-lead').value) || 5);

      if (!title) return;

      var newWork = {
        id: 'custom-' + Date.now(),
        category: category,
        title: title,
        description: 'Servicio personalizado agregado desde Panel Profesional.',
        unitLabel: unitLabel,
        basePrice: basePrice,
        costRatio: 0.5,
        defaultW: 200,
        defaultH: 200,
        leadDays: leadDays
      };

      state.tenant.customWorks = state.tenant.customWorks || [];
      state.tenant.customWorks.push(newWork);
      saveTenantState();

      $('new-work-title').value = '';
      $('new-work-price').value = '';
      renderCategoryPills();
      renderCatalogGrid();
      renderOwnerCatalogDropdown();
      renderPriceListEditor();
      showToast('Trabajo "' + title + '" agregado al catálogo.');
    });
  }

  // -------------------------------------------------------------------------
  // Owner Tab 3: Brand & Tenant Data
  // -------------------------------------------------------------------------
  function buildShareUrl() {
    var base = global.location.href.split('?')[0];
    var q = new URLSearchParams();
    q.set('n', state.tenant.businessName);
    q.set('c', state.tenant.city);
    q.set('wa', state.tenant.whatsapp);
    q.set('cur', state.tenant.currency);
    if (state.tenant.alias) q.set('alias', state.tenant.alias);
    if (state.tenant.license) q.set('lic', state.tenant.license);
    return base + '?' + q.toString();
  }

  function renderBrandSettingsForm() {
    var t = state.tenant;
    $('brand-name-input').value = t.businessName || '';
    $('brand-city-input').value = t.city || '';
    $('brand-wa-input').value = t.whatsapp || '';
    $('brand-alias-input').value = t.alias || '';
    $('brand-currency-select').value = t.currency || 'ARS';
    $('brand-deposit-input').value = Number(t.defaultDepositPct) || 50;
    $('brand-lic-input').value = t.license || '';
    $('brand-pin-input').value = t.pin || '1234';

    var preview = $('brand-logo-preview');
    var clearBtn = $('btn-clear-logo');
    if (t.logoDataUrl) {
      preview.src = t.logoDataUrl;
      preview.classList.remove('is-hidden');
      clearBtn.classList.remove('is-hidden');
    } else {
      preview.removeAttribute('src');
      preview.classList.add('is-hidden');
      clearBtn.classList.add('is-hidden');
    }

    $('brand-share-url').value = buildShareUrl();
  }

  function bindBrandSettingsEvents() {
    $('brand-logo-input').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var dataUrl = ev.target && ev.target.result ? String(ev.target.result) : '';
        var img = new Image();
        img.onload = function () {
          try {
            var canvas = document.createElement('canvas');
            var maxSide = 256;
            var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            state.tenant.logoDataUrl = canvas.toDataURL('image/png');
          } catch (e) {
            state.tenant.logoDataUrl = dataUrl;
          }
          saveTenantState();
          renderBrandEverywhere();
          renderBrandSettingsForm();
          showToast('Logo actualizado.');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });

    $('btn-clear-logo').addEventListener('click', function () {
      state.tenant.logoDataUrl = '';
      $('brand-logo-input').value = '';
      saveTenantState();
      renderBrandEverywhere();
      renderBrandSettingsForm();
      showToast('Logo eliminado.');
    });

    $('brand-settings-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var prevCurrency = state.tenant.currency;
      var prevFactor = (CE.CurrencyConfig[prevCurrency] || CE.CurrencyConfig.ARS).factor;

      state.tenant.businessName = ($('brand-name-input').value || '').trim() || 'Taller Profesional';
      state.tenant.city = ($('brand-city-input').value || '').trim() || 'Ciudad';
      state.tenant.whatsapp = ($('brand-wa-input').value || '').replace(/\D/g, '') || '5493510000000';
      state.tenant.alias = ($('brand-alias-input').value || '').trim();
      state.tenant.currency = $('brand-currency-select').value || 'ARS';
      state.tenant.defaultDepositPct = Math.max(0, Math.min(100, Number($('brand-deposit-input').value) || 50));
      state.tenant.license = ($('brand-lic-input').value || '').trim();
      state.tenant.pin = ($('brand-pin-input').value || '').trim() || '1234';

      var newFactor = (CE.CurrencyConfig[state.tenant.currency] || CE.CurrencyConfig.ARS).factor;
      if (prevCurrency !== state.tenant.currency && prevFactor > 0) {
        var ratio = newFactor / prevFactor;
        for (var i = 0; i < state.quote.items.length; i++) {
          state.quote.items[i].unitPrice = Math.max(1, Math.round(state.quote.items[i].unitPrice * ratio));
          state.quote.items[i].internalCost = Math.max(0, Math.round(state.quote.items[i].internalCost * ratio));
        }
      }

      $('own-deposit-pct').value = state.tenant.defaultDepositPct;
      saveTenantState();

      // Update URL search params cleanly without reload so reload preserves owner edits
      try {
        var urlObj = new URL(global.location.href);
        urlObj.searchParams.set('n', state.tenant.businessName);
        urlObj.searchParams.set('c', state.tenant.city);
        urlObj.searchParams.set('wa', state.tenant.whatsapp);
        urlObj.searchParams.set('cur', state.tenant.currency);
        if (state.tenant.alias) urlObj.searchParams.set('alias', state.tenant.alias);
        if (state.tenant.license) urlObj.searchParams.set('lic', state.tenant.license);
        global.history.replaceState(null, '', urlObj.toString());
      } catch (err) {
        // Ignore on file:// origins if restricted
      }

      renderBrandEverywhere();
      renderCatalogGrid();
      updateClientQuoter();
      renderOwnerAll();
      showToast('Marca y moneda actualizadas.');
    });

    $('btn-copy-share-url').addEventListener('click', function () {
      var input = $('brand-share-url');
      input.select();
      if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
        global.navigator.clipboard.writeText(input.value).then(function () {
          showToast('Link de cliente copiado al portapapeles.');
        }).catch(function () {
          showToast('Link listo para copiar.');
        });
      } else {
        try { document.execCommand('copy'); } catch (e) {}
        showToast('Link de cliente copiado.');
      }
    });
  }

  function renderOwnerAll() {
    renderOwnerCatalogDropdown();
    $('own-deposit-pct').value = state.quote.depositPct;
    $('own-validity-days').value = state.quote.validityDays;
    renderFormalQuoteTable();
    renderPriceListEditor();
    renderBrandSettingsForm();
  }

  // -------------------------------------------------------------------------
  // Scroll Progress Bar & [data-reveal] Observer
  // -------------------------------------------------------------------------
  function setupScrollEffects() {
    var bar = $('scroll-progress-bar');
    var reveals = document.querySelectorAll('[data-reveal]');

    function updateProgress() {
      var docEl = document.documentElement;
      var scrollTop = global.pageYOffset || docEl.scrollTop || 0;
      var maxScroll = Math.max(1, docEl.scrollHeight - docEl.clientHeight);
      var pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      bar.style.width = pct.toFixed(2) + '%';
    }

    function revealVisibleOrPassed() {
      var vh = global.innerHeight || document.documentElement.clientHeight || 900;
      for (var i = 0; i < reveals.length; i++) {
        var el = reveals[i];
        if (el.classList.contains('is-revealed')) continue;
        var rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.98) {
          el.classList.add('is-revealed');
        }
      }
    }

    if ('IntersectionObserver' in global) {
      var observer = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting || entries[i].boundingClientRect.top <= (global.innerHeight || 900)) {
            entries[i].target.classList.add('is-revealed');
            observer.unobserve(entries[i].target);
          }
        }
      }, { threshold: 0.02 });

      for (var r = 0; r < reveals.length; r++) {
        observer.observe(reveals[r]);
      }
    } else {
      for (var j = 0; j < reveals.length; j++) {
        reveals[j].classList.add('is-revealed');
      }
    }

    global.addEventListener('scroll', function () {
      updateProgress();
      revealVisibleOrPassed();
    }, { passive: true });

    global.addEventListener('resize', function () {
      updateProgress();
      revealVisibleOrPassed();
    }, { passive: true });

    updateProgress();
    revealVisibleOrPassed();
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------
  function init() {
    loadTenantState();
    renderBrandEverywhere();
    renderCategoryPills();
    renderCatalogGrid();

    // Seed initial quoter dimensions from first active work
    var firstWork = findWorkById(state.selectedWorkId);
    if (firstWork) {
      $('client-width').value = firstWork.defaultW || 150;
      $('client-height').value = firstWork.defaultH || 150;
    }
    updateClientQuoter();

    bindClientQuoterEvents();
    bindAuthAndPinEvents();
    bindBuilderEvents();
    bindPriceListEvents();
    bindBrandSettingsEvents();

    syncAuthUi();
    setupScrollEffects();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
