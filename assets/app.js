/* Dashboard "Diangkut, Bukan Dikelola" — Tim Tree Frog, Politeknik Siber dan Sandi Negara.
 * Semua angka dihitung dari window.DASH (assets/data.js), yang dibangkitkan oleh scripts/build_data.py
 * dari keluaran notebook analisis. Tidak ada angka data yang diketik manual di berkas ini.
 */
(function () {
  'use strict';
  const D = window.DASH;
  const M = D.meta;
  const LAMSEL = M.daerah_anomali;
  const Y0 = M.tahun_banding, Y1 = M.tahun_dasar, YT = M.target_tahun, TARGET = M.target_pct;
  const EXPORT = /[?&]export=1/.test(location.search);
  const TLMODE = /[?&]timelapse=1/.test(location.search);
  const $ = (s) => document.querySelector(s);

  // ---------------------------------------------------------------- palet & gaya (tema terang editorial + neon)
  const P = {
    ink: '#0b1a2c', ink2: '#39495e', ink3: '#64748a', line: '#c6cfdb', grid: '#e9edf3', panel: '#ffffff', bg: '#ffffff',
    orange: '#ff4f2b', orangeInk: '#c2331a', teal: '#d4ff00', voltLine: '#b5dc00', blue: '#2f5bff', blueInk: '#1f45e0', slate: '#c5ccd6', slate2: '#aeb7c3',
  };
  const KL = {
    K1: { color: '#2f5bff', tint: '#d3ddff', symbol: 'circle', short: 'Kota padat' },
    K2: { color: '#f0a500', tint: '#ffe6ad', symbol: 'rect', short: 'Berlabel controlled landfill' },
    K3: { color: '#00a37a', tint: '#c4eedf', symbol: 'triangle', short: 'Kabupaten open dumping' },
    K4: { color: '#d6338c', tint: '#f6cfe4', symbol: 'diamond', short: 'Anomali data' },
  };
  const klKey = (s) => String(s || '').slice(0, 2);
  const klName = (s) => String(s || '').slice(3);

  // ---------------------------------------------------------------- format angka (id-ID)
  const NF = {};
  const nf = (d) => NF[d] || (NF[d] = new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const f = (x, d = 1) => (x == null || Number.isNaN(x) ? '–' : nf(d).format(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).replace('-', '−'));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const joinID = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1]);

  // ---------------------------------------------------------------- perhitungan
  const sum = (rows, k) => rows.reduce((s, r) => s + (r[k] == null ? 0 : r[k]), 0);
  const wavg = (rows, k, w) => {
    let s = 0, sw = 0;
    rows.forEach((r) => { if (r[k] != null && r[w] != null) { s += r[k] * r[w]; sw += r[w]; } });
    return sw ? s / sw : NaN;
  };
  const median = (a) => { const b = [...a].sort((x, y) => x - y); const n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const isODlabel = (r) => r.tpa_sipsn26 === 'Open Dumping';
  const isODactual = (r) => /^open dumping/i.test(r.tpa_aktual_dlh24 || '');
  const ripsSah = (r) => /disahkan|ditetapkan/i.test(r.status_rips || '') && !/belum/i.test(r.status_rips || '');
  const ripsDoc = (r) => /^Ada/.test(r.status_rips || '');
  const TOP3 = D.kab.filter((r) => r.prioritas_top3).sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd).map((r) => r.kab);
  const byKab = Object.fromEntries(D.kab.map((r) => [r.kab, r]));
  const ORDER = [...D.kab].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd).map((r) => r.kab);

  const S = { inclLamsel: true, klaster: new Set(Object.keys(KL)), selected: null, baseMode: 'tpa', sim: { top3: 0, od: 0, all: 0 }, preset: 'S0', rotate: { ch3d: !EXPORT, ch3dSim: false, ch3dCluster: !EXPORT, ch3dSurface: false }, year3d: Y1, tlYear: YT, views: {} };

  const calc = {
    provRows: (incl = S.inclLamsel) => D.kab.filter((r) => incl || r.kab !== LAMSEL),
    viewRows: () => calc.provRows().filter((r) => S.klaster.has(klKey(r.klaster))),
    pct26: (rows) => wavg(rows, 'terkelola26_pct', 'timbulan26_tpd'),
    pct23: (rows) => wavg(rows, 'terkelola23_klh_pct', 'timbulan23_tpd'),
    timbulan: (rows) => sum(rows, 'timbulan26_tpd'),
    tak: (rows) => sum(rows, 'tak_terkelola26_tpd'),
    nasional: () => (sum(D.provinsi, 'terkelola') / sum(D.provinsi, 'timbulan')) * 100,
    rank: (lampungPct) => 1 + D.provinsi.filter((p) => p.provinsi !== 'Lampung' && p.pct_terkelola > lampungPct).length,
    medianProv: () => median(D.provinsi.map((p) => p.pct_terkelola)),
    topShare: (rows, n) => { const s = [...rows].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd); return (sum(s.slice(0, n), 'tak_terkelola26_tpd') / calc.tak(rows)) * 100; },
    top3Share: (rows) => (sum(rows.filter((r) => TOP3.includes(r.kab)), 'tak_terkelola26_tpd') / calc.tak(rows)) * 100,
    need: (rows) => (TARGET - calc.pct26(rows)) / (YT - Y1),
    hist: (rows) => (calc.pct26(rows) - calc.pct23(rows)) / (Y1 - Y0),
    clMean: () => { const a = D.kab.filter((r) => !isODlabel(r) && r.kab !== LAMSEL).map((r) => r.terkelola26_pct); return a.reduce((s, x) => s + x, 0) / a.length; },
    simRow: (r, t) => Math.max(r.terkelola26_pct, t.all || 0, TOP3.includes(r.kab) ? t.top3 || 0 : 0, isODlabel(r) ? t.od || 0 : 0),
    simProv: (rows, t) => wavg(rows.map((r) => ({ ...r, sim: calc.simRow(r, t) })), 'sim', 'timbulan26_tpd'),
    simExtraTon: (rows, t) => rows.reduce((s, r) => s + (r.timbulan26_tpd * (calc.simRow(r, t) - r.terkelola26_pct)) / 100, 0),
  };

  // ---------------------------------------------------------------- nilai naratif (selalu 15 daerah resmi)
  const ALL = calc.provRows(true), EXL = calc.provRows(false);
  const kor = (v, s) => D.korelasi.find((k) => k.variabel === v && k.sampel.startsWith(s));
  const OD_VAR = 'TPA open dumping (SIPSN)';
  const kOD = kor(OD_VAR, 'semua'), kODx = kor(OD_VAR, 'tanpa');
  const ujiA = D.uji_klaster.find((u) => u.k === 4 && /^A/.test(u.set_variabel));
  const ujiAlt = D.uji_klaster.filter((u) => u.ARI_vs_set_A != null);
  const faktor = ALL.filter((r) => r.timbulan_faktor_standar);
  const mism = ALL.filter((r) => r.beda_label_sipsn26_vs_aktual_dlh24).map((r) => r.kab);
  const bdl = byKab['Bandar Lampung'];
  const PRESETS = [
    { id: 'S0', label: 'Kondisi saat ini', short: 'Saat ini', t: { top3: 0, od: 0, all: 0 } },
    { id: 'S1', label: 'S1 · Open dumping → rata-rata CL', short: 'S1', t: { top3: 0, od: calc.clMean(), all: 0 } },
    { id: 'S2a', label: 'S2 · 3 prioritas → 30%', short: 'S2·30', t: { top3: 30, od: 0, all: 0 } },
    { id: 'S2b', label: 'S2 · 3 prioritas → 50%', short: 'S2·50', t: { top3: 50, od: 0, all: 0 } },
    { id: 'S2c', label: 'S2 · 3 prioritas → 70%', short: 'S2·70', t: { top3: 70, od: 0, all: 0 } },
    { id: 'S3a', label: 'S3 · Semua ≥ 30%', short: 'S3·30', t: { top3: 0, od: 0, all: 30 } },
    { id: 'S3b', label: 'S3 · Semua ≥ 50%', short: 'S3·50', t: { top3: 0, od: 0, all: 50 } },
  ];
  const DLH23 = D.tren.dlh.find((t) => t.tahun === Y0);
  const nTPA = D.kab.reduce((s, r) => s + (r.tpa_daftar || []).length, 0);
  const nKabNas = sum(D.provinsi, 'n');

  const V = {
    n_kab: ALL.length, nprov: D.provinsi.length, n_kamus: D.kamus.length, n_kab_nas: nKabNas,
    tak_pct: f((calc.tak(ALL) / calc.timbulan(ALL)) * 100), tak_ton: f(calc.tak(ALL)), timbulan: f(calc.timbulan(ALL)),
    tak_tahun: f((calc.tak(ALL) * 365) / 1e6, 2),
    pct26: f(calc.pct26(ALL)), pct26_x: f(calc.pct26(EXL)), pct23: f(calc.pct23(ALL)), pct23_x: f(calc.pct23(EXL)),
    nas: f(calc.nasional()), rank: calc.rank(calc.pct26(ALL)), rank_x: calc.rank(calc.pct26(EXL)), median_prov: f(calc.medianProv()),
    top3_share: f(calc.top3Share(ALL)), top8_share: f(calc.topShare(ALL, 8)), top3_list: joinID(TOP3),
    need: f(calc.need(ALL)), hist: f(calc.hist(ALL)), hist_x: f(calc.hist(EXL)), ratio: f(calc.need(ALL) / calc.hist(ALL), 0),
    rips_sah: ALL.filter(ripsSah).length, rips_doc: ALL.filter(ripsDoc).length,
    od_aktual: ALL.filter(isODactual).length, od_label: ALL.filter(isODlabel).length,
    lamsel_pct: f(byKab[LAMSEL].terkelola26_pct),
    selisih20: ALL.filter((r) => Math.abs(r.selisih_dlh_vs_klh23_pp) > 20).length,
    max_selisih: f(Math.max(...ALL.map((r) => Math.abs(r.selisih_dlh_vs_klh23_pp)))),
    bdl_dlh: f(bdl.terkelola23_dlh_pct), bdl_klh: f(bdl.terkelola23_klh_pct),
    label_mismatch: joinID(mism), label_mismatch_n: mism.length,
    dok_beda: ALL.filter((r) => r.tpa_beda_dokumen_vs_aktual).length,
    faktor_n: faktor.length,
    faktor_lo: f(Math.min(...faktor.map((r) => r.timbulan_kg_kapita_hari)), 2),
    faktor_hi: f(Math.max(...faktor.map((r) => r.timbulan_kg_kapita_hari)), 2),
    rho_od: f(kOD.rho_spearman, 2), p_od: f(kOD.p, 3), ci_od: `${f(kOD.CI95_lo, 2)} s.d. ${f(kOD.CI95_hi, 2)}`,
    rho_od_x: f(kODx.rho_spearman, 2), p_od_x: f(kODx.p, 3), ci_od_x: `${f(kODx.CI95_lo, 2)} s.d. ${f(kODx.CI95_hi, 2)}`,
    sim_top3_30: f(calc.simProv(ALL, PRESETS[2].t)), sim_top3_50: f(calc.simProv(ALL, PRESETS[3].t)), sim_top3_70: f(calc.simProv(ALL, PRESETS[4].t)),
    sim_all_30: f(calc.simProv(ALL, PRESETS[5].t)), sim_all_50: f(calc.simProv(ALL, PRESETS[6].t)),
    sim_s1: f(calc.simProv(ALL, PRESETS[1].t)), cl_mean: f(calc.clMean()),
    sim_top3_100: f(calc.simProv(ALL, { top3: 100, od: 0, all: 0 })), n_other: ALL.length - TOP3.length, n_below30: ALL.filter((r) => r.terkelola26_pct < 30).length,
    sil: f(ujiA.silhouette, 3), loo_mean: f(ujiA.LOO_ARI_mean, 2), loo_min: f(ujiA.LOO_ARI_min, 2),
    ari_lo: f(Math.min(...ujiAlt.map((u) => u.ARI_vs_set_A)), 2), ari_hi: f(Math.max(...ujiAlt.map((u) => u.ARI_vs_set_A)), 2),
    dlh_lo: f(Math.min(...D.tren.dlh.map((t) => t.terkelola_pct))), dlh_hi: f(Math.max(...D.tren.dlh.map((t) => t.terkelola_pct))),
    dlh23: f(DLH23.terkelola_pct), dlh23_alt: f(D.tren.dlh2023_alt.terkelola_pct), gap23: f(DLH23.terkelola_pct - calc.pct23(ALL)),
  };

  // ---------------------------------------------------------------- infrastruktur grafik
  const charts = {};
  const AFTER_RESIZE = {};
  const FONT = '"IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
  const narrow = (id) => (document.getElementById(id).clientWidth || 999) < 520;
  function chart(id) {
    if (!charts[id]) {
      const el = document.getElementById(id);
      charts[id] = echarts.init(el, null, { renderer: 'svg' });
      let rq;
      if (window.ResizeObserver) new ResizeObserver(() => { charts[id].resize(); if (AFTER_RESIZE[id]) { cancelAnimationFrame(rq); rq = requestAnimationFrame(AFTER_RESIZE[id]); } }).observe(el);
    }
    return charts[id];
  }
  const TIP = { trigger: 'item', confine: true, backgroundColor: P.panel, borderColor: P.line, borderWidth: 1, padding: [8, 11], textStyle: { color: P.ink, fontSize: 12.5, fontFamily: FONT }, extraCssText: 'border-radius:10px;box-shadow:0 10px 28px rgba(13,17,23,.14);' };
  const base = (o) => Object.assign({ animation: !EXPORT && !TLMODE, backgroundColor: 'transparent', textStyle: { fontFamily: FONT, color: P.ink2 }, tooltip: TIP }, o);
  const ax = (o) => Object.assign({ axisLine: { lineStyle: { color: P.line } }, axisTick: { show: false }, axisLabel: { color: P.ink2, fontSize: 11.5 }, splitLine: { lineStyle: { color: P.grid } }, nameTextStyle: { color: P.ink3, fontSize: 11.5 } }, o);
  const cat = (data, o) => Object.assign({ type: 'category', inverse: true, data, axisTick: { show: false }, axisLine: { show: false }, axisLabel: { color: P.ink2, fontSize: 12 } }, o);
  const onClick = (ch, getName) => { ch.off('click'); ch.on('click', (p) => { const n = getName(p); if (n && byKab[n]) openProfile(n); }); };

  // ---------------------------------------------------------------- objek 3D (ECharts GL)
  const HAS_GL = (() => { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })();
  const gl = {};
  const GLKIND = { ch3d: 'geo3D', ch3dSim: 'geo3D', ch3dCluster: 'grid3D', ch3dSurface: 'grid3D' };
  const geoNamed = JSON.parse(JSON.stringify(D.geo));
  geoNamed.features.forEach((ft) => { ft.properties.name = ft.properties.kab; });
  echarts.registerMap('lampung3d', geoNamed);
  echarts.registerMap('lampung', D.geo);
  const CAMS = {
    geo3D: { alpha: 42, beta: 6, orthographicSize: 92, center: [0, 3, 0] },
    grid3D: { alpha: 18, beta: 38, distance: 208 },
  };
  const GLLABEL = { color: P.ink, fontSize: 12, fontFamily: FONT, fontWeight: 600, backgroundColor: 'rgba(255,255,255,.96)', padding: [5, 8], borderRadius: 5, borderColor: '#cdd3dc', borderWidth: 1, lineHeight: 16 };
  const BASE_MODES = {
    tpa: { label: 'Operasi TPA', title: 'Wilayah, operasi TPA aktual (DLH 2024)', color: (r) => (isODactual(r) ? '#ffc2b3' : '#c3d1ff'), cats: [['#ffc2b3', 'Masih open dumping'], ['#c3d1ff', 'Controlled landfill']] },
    klaster: { label: 'Klaster', title: 'Wilayah, klaster daerah', color: (r) => KL[klKey(r.klaster)].tint, cats: Object.keys(KL).map((k) => [KL[k].tint, `${k} ${KL[k].short}`]) },
    rips: { label: 'Status RIPS', title: 'Wilayah, status RIPS (SIPSN 2026)', color: (r) => (ripsDoc(r) ? '#d3ddff' : /tidak ada/i.test(r.status_rips) ? '#ffd3c8' : '#e6e9ee'), cats: [['#d3ddff', 'Ada dokumen, belum disahkan'], ['#ffd3c8', 'Tidak ada'], ['#e6e9ee', 'Perencanaan / belum ada info']] },
  };

  function initGL(id) {
    if (gl[id]) return gl[id];
    const el = document.getElementById(id);
    const ch = echarts.init(el, null, { renderer: 'canvas', devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
    gl[id] = ch;
    if (window.ResizeObserver) new ResizeObserver(() => ch.resize()).observe(el);
    ch.on('click', (p) => { const n = p.name || (p.data && p.data.name); if (n && byKab[n]) openProfile(n); });
    return ch;
  }
  function viewControl(id) {
    const kind = GLKIND[id];
    const base = { autoRotate: S.rotate[id], autoRotateSpeed: 6, autoRotateAfterStill: 8, damping: 0.85, rotateSensitivity: 1.4, zoomSensitivity: 1, animationDurationUpdate: 900, minBeta: -1e7, maxBeta: 1e7 };
    if (kind === 'geo3D') {
      const el = document.getElementById(id); const w = el.clientWidth || 800, h = el.clientHeight || 520;
      return { ...base, projection: 'orthographic', ...CAMS.geo3D, orthographicSize: Math.max(CAMS.geo3D.orthographicSize, Math.round(CAMS.geo3D.orthographicSize * 1.25 * h / w)), minAlpha: 5, maxAlpha: 90, minOrthographicSize: 45, maxOrthographicSize: 190 };
    }
    return { ...base, projection: 'perspective', ...CAMS.grid3D, minAlpha: -90, maxAlpha: 90, minDistance: 110, maxDistance: 420 };
  }
  function setCam(id, mode) {
    const ch = gl[id]; if (!ch) return;
    const kind = GLKIND[id];
    if (mode === 'rotate') S.rotate[id] = !S.rotate[id];
    if (mode === 'top' || mode === 'side') S.rotate[id] = false;
    const vc = mode === 'top' ? { alpha: 90, beta: 0, autoRotate: false }
      : mode === 'side' ? { alpha: kind === 'geo3D' ? 6 : 0, beta: 0, autoRotate: false }
        : mode === 'reset' ? { ...CAMS[kind], autoRotate: S.rotate[id] }
          : { autoRotate: S.rotate[id] };
    ch.setOption({ [kind]: { viewControl: vc } });
    document.querySelectorAll(`[data-target="${id}"][data-cam="rotate"]`).forEach((b) => { b.textContent = S.rotate[id] ? 'Jeda' : 'Putar'; });
  }
  const glFirst = (id) => !gl[id] || !gl[id].getOption();

  // ---- peta menara (hero & simulasi)
  // Akses data per tahun untuk peta menara: 2023 = Kepgub Tabel 2.1 (versi KLH), 2026 = SIPSN KLH
  const YEAR = {
    [Y0]: { h: (r) => r.timbulan23_tpd, p: (r) => r.terkelola23_klh_pct, src: 'Kepgub Lampung Tabel 2.1 (versi KLH)' },
    [Y1]: { h: (r) => r.timbulan26_tpd, p: (r) => r.terkelola26_pct, src: 'SIPSN KLH update 2026' },
  };
  function towerOption(rows, pctOf, regionColor, labelSet, hOf, yr) {
    const shown = new Set(rows.map((r) => r.kab));
    // geo3D tidak mendukung bar bertumpuk (stack), jadi menara dibangun dari dua batang yang sama-sama berdiri di tanah:
    // batang merah setinggi timbulan total, lalu batang neon (sedikit lebih lebar) setinggi bagian terkelola menutupi
    // bagian bawahnya. Hasil visual: neon = terkelola (bawah), merah = tak terkelola (atas), tinggi total = timbulan.
    const mk = (part) => D.kab.map((r) => {
      const on = shown.has(r.kab);
      const managed = (hOf(r) * pctOf(r)) / 100;
      const v = part === 'm' ? managed : hOf(r);
      const showLab = part === 'u' && on && labelSet.has(r.kab);
      return {
        name: r.kab, value: [r.pusat[0], r.pusat[1], v],
        itemStyle: { color: part === 'm' ? P.teal : P.orange, opacity: on ? 1 : 0.12 },
        label: showLab ? { show: true, distance: 1.5, formatter: `${r.kab}\n${f(hOf(r) - managed)} t/hari tak terkelola`, textStyle: GLLABEL } : { show: false },
      };
    });
    const bar = (name, part) => ({
      name, type: 'bar3D', coordinateSystem: 'geo3D', barSize: part === 'm' ? 2.46 : 2.3, bevelSize: part === 'm' ? 0.18 : 0.25, bevelSmoothness: 2, shading: 'lambert', minHeight: part === 'm' ? 0 : 0.15,
      data: mk(part), emphasis: { label: { show: false }, itemStyle: { color: part === 'm' ? '#eaff7a' : '#ff8a6f' } }, animationDurationUpdate: EXPORT || TLMODE ? 0 : 900,
    });
    return {
      backgroundColor: 'transparent',
      tooltip: Object.assign({}, TIP, { formatter: (p) => {
        const r = byKab[p.name]; if (!r) return '';
        const pc = pctOf(r), h = hOf(r);
        return `<b>${esc(r.kab)}</b> · ${yr}<br>Timbulan: ${f(h)} t/hari<br><span style="color:#9cc400">■</span> Terkelola: ${f((h * pc) / 100)} t/hari (${f(pc)}%)<br><span style="color:${P.orange}">■</span> Tak terkelola: ${f((h * (100 - pc)) / 100)} t/hari<br>TPA aktual (DLH 2024): ${isODactual(r) ? 'open dumping' : 'controlled landfill'}<br><i style="color:${P.ink3}">Klik untuk profil daerah</i>`;
      } }),
      geo3D: {
        map: 'lampung3d', regionHeight: 0.8, boxWidth: 100, boxHeight: 30, shading: 'lambert',
        itemStyle: { color: '#e9ecf1', borderColor: '#8c97a8', borderWidth: 0.8 },
        emphasis: { itemStyle: { color: '#f6ffcc' }, label: { show: true, textStyle: GLLABEL } },
        regions: D.kab.map((r) => ({ name: r.kab, itemStyle: { color: shown.has(r.kab) ? regionColor(r) : '#f4f5f7', opacity: 1 } })),
        light: { main: { intensity: 0.85, alpha: 62, beta: 35, shadow: true, shadowQuality: 'high' }, ambient: { intensity: 0.42 } },
        postEffect: { enable: false },
        temporalSuperSampling: { enable: true },
        groundPlane: { show: false },
      },
      series: [bar('Terkelola', 'm'), bar('Tak terkelola', 'u')],
    };
  }
  function renderTower(id, rows, pctOf, regionColor, labelSet, hOf = YEAR[Y1].h, yr = Y1) {
    if (!HAS_GL) { fallback2D(id, rows, pctOf, hOf); return; }
    const first = glFirst(id); const ch = initGL(id);
    const opt = towerOption(rows, pctOf, regionColor, labelSet, hOf, yr);
    if (first) opt.geo3D.viewControl = viewControl(id);
    ch.setOption(opt);
  }
  function fallback2D(id, rows, pctOf, hOf = YEAR[Y1].h) {
    const el = document.getElementById(id);
    if (!el.dataset.fb) { el.dataset.fb = '1'; el.insertAdjacentHTML('beforebegin', '<p class="muted" style="font-size:12.5px;padding:8px 12px">Peramban ini tidak mendukung WebGL, jadi objek 3D diganti grafik 2D.</p>'); }
    const srt = [...rows].sort((a, b) => hOf(b) - hOf(a));
    chart(id).setOption(base({
      grid: { left: 8, right: 20, top: 10, bottom: 26, containLabel: true },
      xAxis: ax({ type: 'value', axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }), yAxis: cat(srt.map((r) => r.kab)),
      series: [
        { name: 'Terkelola', type: 'bar', stack: 's', itemStyle: { color: P.teal, borderColor: P.ink, borderWidth: 0.5 }, data: srt.map((r) => (hOf(r) * pctOf(r)) / 100) },
        { name: 'Tak terkelola', type: 'bar', stack: 's', itemStyle: { color: P.orange }, data: srt.map((r) => hOf(r) * (1 - pctOf(r) / 100)) },
      ],
    }), true);
  }
  function legendTower(el, modeTitle, cats, hOf = YEAR[Y1].h) {
    const maxR = [...D.kab].sort((a, b) => hOf(b) - hOf(a))[0];
    el.innerHTML = `<span class="row"><i style="background:${P.teal}"></i>Terkelola</span><span class="row"><i style="background:${P.orange}"></i>Tak terkelola</span>` +
      `<span class="grp">Tinggi = timbulan (tertinggi ${esc(maxR.kab)}, ${f(hOf(maxR))} t/hari)</span>` +
      `<span class="grp">${esc(modeTitle)}:</span>` + cats.map(([c, t]) => `<span class="row"><i style="background:${c}"></i>${esc(t)}</span>`).join('');
  }
  function renderHero3D() {
    const m = BASE_MODES[S.baseMode]; const Y = YEAR[S.year3d];
    const rows = calc.viewRows();
    renderTower('ch3d', rows, S.tlTarget ? () => TARGET : Y.p, m.color, narrow('ch3d') || TLMODE ? new Set() : new Set(TOP3), Y.h, S.year3d);
    legendTower($('#leg3d'), m.title, m.cats, Y.h);
    const tot = rows.reduce((s, r) => s + Y.h(r), 0), man = rows.reduce((s, r) => s + (Y.h(r) * Y.p(r)) / 100, 0);
    $('#note3d').textContent = `Label: tiga daerah prioritas 2026. Menara neon tertinggi pada 2026 = ${LAMSEL} (angkanya belum terverifikasi). Menara pudar = di luar filter.`;
    $('#yr3dLabel').textContent = String(S.year3d);
    $('#yr3dWater').textContent = String(S.year3d);
    $('#msg3d').innerHTML = `<b>${S.year3d}</b> · ${esc(Y.src)} · ${rows.length} daerah: timbulan ${f(tot)} t/hari, terkelola ${f((man / tot) * 100)}%.` + (S.year3d === Y0 ? ' Data per daerah 2024–2025 tidak tersedia untuk publik.' : '');
    document.querySelectorAll('#yr3d button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.y === S.year3d)));
    document.querySelectorAll('#baseMode button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.baseMode)));
  }
  function renderSim3D() {
    const t = S.sim;
    const changed = (r) => calc.simRow(r, t) > r.terkelola26_pct + 1e-9;
    const labels = narrow('ch3dSim') ? new Set() : new Set(calc.provRows().filter(changed).sort((a, b) => b.timbulan26_tpd - a.timbulan26_tpd).slice(0, 4).map((r) => r.kab));
    renderTower('ch3dSim', calc.provRows(), (r) => calc.simRow(r, t), (r) => (changed(r) ? '#b9c9ff' : '#e9ecf1'), labels);
    const n = calc.provRows().filter(changed).length;
    legendTower($('#leg3dSim'), 'Wilayah', [['#b9c9ff', `Berubah dalam skenario (${n} daerah)`], ['#e9ecf1', 'Tidak berubah']]);
  }
  // ---- sumbu bersama objek grid 3D
  const axis3D = (name, o) => Object.assign({ type: 'value', name, nameGap: 22, nameTextStyle: { color: P.ink2, fontSize: 12, fontFamily: FONT, fontWeight: 600 },
    axisLine: { lineStyle: { color: '#8c97a8', width: 1.5 } }, axisTick: { show: false }, axisLabel: { textStyle: { color: P.ink2, fontSize: 11, fontFamily: FONT } },
    splitLine: { lineStyle: { color: '#d9dee6' } }, splitArea: { show: false }, axisPointer: { lineStyle: { color: P.blue, width: 1.5 }, label: { textStyle: { color: '#fff', backgroundColor: P.blue, fontFamily: FONT } } } }, o);
  const grid3D = (o) => Object.assign({ boxWidth: 100, boxDepth: 100, boxHeight: 78, environment: 'none',
    light: { main: { intensity: 1.15, alpha: 40, beta: 30, shadow: true }, ambient: { intensity: 0.55 } },
    postEffect: { enable: false }, temporalSuperSampling: { enable: true } }, o);

  // ---- ruang tipe daerah 3D (klaster)
  const lg = (v) => Math.log10(Math.max(v, 0.1));
  const pow10 = (v) => { const x = Math.pow(10, v); return f(x, x < 1 ? 1 : 0); };
  function renderCluster3D() {
    const id = 'ch3dCluster';
    if (!HAS_GL) { document.getElementById(id).closest('.panel').style.display = 'none'; return; }
    const first = glFirst(id); const ch = initGL(id);
    const rows = calc.viewRows();
    const zMax = Math.ceil(Math.max(...D.kab.map((r) => r.tak_terkelola26_tpd)) / 100) * 100;
    const pt = (r) => [lg(r.kepadatan25_jiwa_km2), lg(r.terkelola26_pct), r.tak_terkelola26_tpd];
    const series = Object.keys(KL).map((k) => ({
      name: `${k} ${KL[k].short}`, type: 'scatter3D', symbol: KL[k].symbol,
      data: rows.filter((r) => klKey(r.klaster) === k).map((r) => ({
        name: r.kab, value: pt(r), symbolSize: 12 + Math.sqrt(r.tak_terkelola26_tpd) * 0.95,
        itemStyle: { color: KL[k].color, opacity: 1, borderWidth: S.selected === r.kab ? 2.5 : 1, borderColor: S.selected === r.kab ? P.ink : '#ffffff' },
        label: { show: TOP3.includes(r.kab) || r.kab === LAMSEL || S.selected === r.kab, formatter: r.kab, distance: 8, textStyle: GLLABEL },
      })),
      emphasis: { label: { show: true, formatter: (p) => p.name, textStyle: GLLABEL } },
    }));
    rows.forEach((r) => {
      const [x, y, z] = pt(r);
      series.push({ type: 'line3D', silent: true, data: [[x, y, 0], [x, y, z]], lineStyle: { color: KL[klKey(r.klaster)].color, width: 2.5, opacity: 0.55 } });
    });
    const opt = {
      backgroundColor: 'transparent',
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[p.name]; if (!r) return ''; return `<b>${esc(r.kab)}</b> · ${esc(r.klaster)}<br>Kepadatan: ${f(r.kepadatan25_jiwa_km2, 0)} jiwa/km²<br>% terkelola: ${f(r.terkelola26_pct)}%<br>Tak terkelola: ${f(r.tak_terkelola26_tpd)} t/hari<br><i style="color:${P.ink3}">Klik untuk profil daerah</i>`; } }),
      grid3D: grid3D({}),
      xAxis3D: axis3D('Kepadatan (jiwa/km², log)', { min: 1, max: 4, interval: 1, axisLabel: { formatter: pow10, textStyle: { color: P.ink2, fontSize: 11, fontFamily: FONT } } }),
      yAxis3D: axis3D('% terkelola (log)', { min: -1, max: 2, interval: 1, axisLabel: { formatter: (v) => `${pow10(v)}%`, textStyle: { color: P.ink2, fontSize: 11, fontFamily: FONT } } }),
      zAxis3D: axis3D('Tak terkelola (t/hari)', { min: 0, max: zMax, axisLabel: { formatter: (v) => f(v, 0), textStyle: { color: P.ink2, fontSize: 11, fontFamily: FONT } } }),
      series,
    };
    if (first) opt.grid3D.viewControl = viewControl(id);
    ch.setOption(opt, { replaceMerge: ['series'] });
    $('#legCluster').innerHTML = Object.keys(KL).map((k) => `<span class="row"><i style="background:${KL[k].color};border-radius:${KL[k].symbol === 'circle' ? '50%' : '3px'}"></i>${k} ${esc(KL[k].short)}</span>`).join('') +
      '<span class="grp">Ukuran titik = sampah tak terkelola. Label: tiga daerah prioritas dan Lampung Selatan.</span>';
  }

  // ---- lanskap kebijakan 3D
  const STEP = 5;
  function surfaceData(rows, od) {
    const data = [];
    for (let a = 0; a <= 100; a += STEP) for (let b = 0; b <= 100; b += STEP) data.push([a, b, calc.simProv(rows, { top3: a, all: b, od })]);
    return data;
  }
  function renderSurface3D() {
    const id = 'ch3dSurface';
    if (!HAS_GL) { document.getElementById(id).closest('.panel').style.display = 'none'; return; }
    const first = glFirst(id); const ch = initGL(id);
    const rows = calc.provRows(); const t = S.sim;
    const cur = calc.simProv(rows, t);
    const sdata = surfaceData(rows, t.od || 0);
    const zMin = Math.min(...sdata.map((d) => d[2]));
    const opt = {
      backgroundColor: 'transparent',
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const v = p.value; return p.seriesType === 'scatter3D' ? `<b>Pengaturan Anda</b><br>3 prioritas: ${f(t.top3, 0)}% · semua daerah: ${f(t.all, 0)}%<br>Capaian provinsi: <b>${f(cur)}%</b>` : `3 prioritas: ${f(v[0], 0)}% · minimal semua daerah: ${f(v[1], 0)}%<br>Capaian provinsi: <b>${f(v[2])}%</b>`; } }),
      visualMap: { show: false, seriesIndex: 0, dimension: 2, min: zMin, max: 100, inRange: { color: ['#ff4f2b', '#ff8a1f', '#ffc61a', '#f4ef1a', '#d4ff00'] } },
      grid3D: grid3D({ boxHeight: 60 }),
      xAxis3D: axis3D('Target 3 prioritas (%)', { min: 0, max: 100, interval: 25 }),
      yAxis3D: axis3D('Minimal semua daerah (%)', { min: 0, max: 100, interval: 25 }),
      zAxis3D: axis3D('Capaian provinsi (%)', { min: 0, max: 100, interval: 25 }),
      series: [
        { type: 'surface', name: 'Capaian provinsi', data: sdata, shading: 'color', wireframe: { show: true, lineStyle: { color: 'rgba(13,17,23,.32)', width: 0.8 } }, itemStyle: { opacity: 0.97 } },
        { type: 'scatter3D', name: 'Pengaturan Anda', data: [[t.top3, t.all, cur]], symbolSize: 18, itemStyle: { color: P.blue, borderColor: '#fff', borderWidth: 2 },
          label: { show: true, formatter: `Anda: ${f(cur)}%`, distance: 10, textStyle: Object.assign({}, GLLABEL, { color: '#fff', backgroundColor: P.blue, borderColor: P.blue }) } },
      ],
    };
    if (first) opt.grid3D.viewControl = viewControl(id);
    ch.setOption(opt);
    $('#legSurface').innerHTML = `<span class="row"><span class="grad" style="background:linear-gradient(90deg,#ff4f2b,#ff8a1f,#ffc61a,#f4ef1a,#d4ff00)"></span></span><span class="grp">${f(zMin)}% (merah, kondisi saat ini) → 100% (neon) capaian provinsi</span><span class="row"><i style="background:${P.blue};border-radius:50%"></i>Pengaturan Anda: ${f(cur)}%</span>`;
  }

  // ---------------------------------------------------------------- peta kecil 2D
  const MINI = {
    pct: { el: 'mPct', leg: 'lPct', val: (r) => r.terkelola26_pct, fmt: (v) => `${f(v)}%`, bins: [[0, 5, '< 5%'], [5, 10, '5–10%'], [10, 20, '10–20%'], [20, 50, '20–50%'], [50, Infinity, '≥ 50%']], colors: ['#e6ecff', '#bccbff', '#869fff', '#4d6fff', '#1f3fd1'] },
    tpa: { el: 'mTpa', leg: 'lTpa', cat: (r) => (isODactual(r) ? 'od' : 'cl'), cats: [['od', '#ff6a4d', 'Masih open dumping'], ['cl', '#869fff', 'Controlled landfill']] },
    rips: { el: 'mRips', leg: 'lRips', cat: (r) => (ripsSah(r) ? 'sah' : ripsDoc(r) ? 'doc' : /rencana/i.test(r.status_rips) ? 'plan' : /tidak ada/i.test(r.status_rips) ? 'none' : 'na'), cats: [['sah', '#d4ff00', 'Disahkan'], ['doc', '#869fff', 'Ada dokumen, belum sah'], ['plan', '#bccbff', 'Dalam perencanaan'], ['none', '#ff6a4d', 'Tidak ada'], ['na', '#c5ccd6', 'Belum ada informasi']] },
    bsu: { el: 'mBsu', leg: 'lBsu', val: (r) => r.bsu_aktif_per100rb, fmt: (v) => `${f(v, 2)} unit/100 ribu`, bins: [[0, 1e-9, '0'], [1e-9, 1, '> 0–1'], [1, 2, '1–2'], [2, Infinity, '≥ 2']], colors: ['#ff6a4d', '#bccbff', '#869fff', '#1f3fd1'] },
  };
  const miniColor = (m, r) => {
    if (m.cat) { const c = m.cats.find((x) => x[0] === m.cat(r)); return c ? c[1] : '#333'; }
    const v = m.val(r); const i = m.bins.findIndex((b) => v >= b[0] && v < b[1]); return m.colors[Math.max(0, i)];
  };
  function renderMinis() {
    const shown = new Set(calc.viewRows().map((r) => r.kab));
    Object.values(MINI).forEach((m) => {
      const ch = chart(m.el);
      ch.setOption(base({
        tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[p.name]; if (!r) return ''; const v = m.val ? m.fmt(m.val(r)) : (m.cats.find((x) => x[0] === m.cat(r)) || [])[2]; return `<b>${esc(r.kab)}</b><br>${esc(v)}`; } }),
        series: [{
          type: 'map', map: 'lampung', nameProperty: 'kab', roam: false, selectedMode: false, aspectScale: ASPECT, layoutCenter: ['50%', '50%'], layoutSize: '98%', label: { show: false },
          data: D.kab.map((r) => {
            const on = shown.has(r.kab); const c = on ? miniColor(m, r) : '#f7f8fa'; const sel = S.selected === r.kab;
            return { name: r.kab, itemStyle: { areaColor: c, borderColor: sel ? P.ink : on ? '#ffffff' : '#9aa3b0', borderWidth: sel ? 2 : 0.9, borderType: on ? 'solid' : 'dashed' }, emphasis: { itemStyle: { areaColor: c, borderColor: P.ink, borderWidth: 1.5 }, label: { show: false } } };
          }),
        }],
      }), true);
      onClick(ch, (p) => p.name);
      const items = m.cat ? m.cats.filter((c) => D.kab.some((r) => m.cat(r) === c[0])).map((c) => [c[1], c[2]])
        : m.bins.map((b, i) => [m.colors[i], b[2], b]).filter((x) => D.kab.some((r) => m.val(r) >= x[2][0] && m.val(r) < x[2][1])).map((x) => [x[0], x[1]]);
      $('#' + m.leg).innerHTML = items.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('') + (shown.size < D.kab.length ? '<span><i class="out"></i>di luar filter</span>' : '');
    });
  }
  const ASPECT = (() => {
    const ys = []; D.geo.features.forEach((ft) => JSON.stringify(ft.geometry.coordinates).replace(/\[(-?\d+\.?\d*),(-?\d+\.?\d*)\]/g, (_, x, y) => { ys.push(+y); return ''; }));
    return Math.cos(((Math.min(...ys) + Math.max(...ys)) / 2) * Math.PI / 180);
  })();

  // ---------------------------------------------------------------- Pareto + kumulatif
  function renderPareto() {
    const prov = calc.provRows(); const tot = calc.tak(prov);
    const rows = [...calc.viewRows()].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd);
    let cum = 0;
    const cumv = rows.map((r) => { cum += r.tak_terkelola26_tpd; return (cum / tot) * 100; });
    const nw = narrow('chPareto');
    const markIdx = new Set([2, 7].filter((i) => i < rows.length));
    chart('chPareto').setOption(base({
      grid: { left: 8, right: nw ? 40 : 128, top: 34, bottom: 30, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const i = p.dataIndex; const r = rows[i]; if (!r) return ''; return `<b>${esc(r.kab)}</b><br>${f(r.tak_terkelola26_tpd)} t/hari tak terkelola<br>${f((r.tak_terkelola26_tpd / tot) * 100)}% dari provinsi · kumulatif ${f(cumv[i])}%<br>% terkelola: ${f(r.terkelola26_pct)}%`; } }),
      xAxis: [
        ax({ type: 'value', name: 'ton/hari', nameLocation: 'middle', nameGap: 26, splitNumber: nw ? 2 : 5, axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }),
        ax({ type: 'value', min: 0, max: 104, interval: 20, position: 'top', splitLine: { show: false }, axisLabel: { color: P.ink2, formatter: (v) => (v > 100 ? '' : `${f(v, 0)}%`) }, name: 'kumulatif', nameTextStyle: { color: P.ink2, fontSize: 11.5 } }),
      ],
      yAxis: cat(rows.map((r) => r.kab)),
      series: [
        { type: 'bar', barWidth: '62%', data: rows.map((r) => ({ value: r.tak_terkelola26_tpd, name: r.kab, itemStyle: { color: TOP3.includes(r.kab) ? P.orange : P.slate, borderRadius: [0, 3, 3, 0], borderColor: S.selected === r.kab ? P.ink : 'transparent', borderWidth: 1.5 } })),
          label: { show: true, position: 'right', fontSize: 11.5, color: P.ink2, formatter: (p) => f(p.value, nw ? 0 : 1) } },
        { type: 'line', xAxisIndex: 1, data: cumv, symbol: 'circle', symbolSize: 6, lineStyle: { color: P.ink, width: 1.6 }, itemStyle: { color: P.ink }, z: 5,
          // Penanda kumulatif ditarik ke tepi kanan agar tidak menutup angka batang
          markLine: { silent: true, symbol: ['circle', 'none'], symbolSize: 7, lineStyle: { color: P.ink, type: 'dotted', width: 1.2 },
            label: { show: true, position: 'end', distance: 6, color: P.ink, fontWeight: 700, fontSize: 12, backgroundColor: P.teal, borderColor: P.ink, borderWidth: 1, borderRadius: 3, padding: [3, 6], formatter: (q) => `${f(q.data.cum)}% kumulatif` },
            data: [...markIdx].map((i) => [{ coord: [cumv[i], i], cum: cumv[i] }, { coord: [104, i], cum: cumv[i] }]) } },
      ],
    }), true);
    onClick(chart('chPareto'), (p) => rows[p.dataIndex] && rows[p.dataIndex].kab);
  }

  // ---------------------------------------------------------------- tren tahunan (timelapse) & jalur target
  // Titik hanya pada tahun yang punya angka resmi: DLH 2020–2023 (total provinsi), KLH 2023, SIPSN 2026.
  // Tahun 2024–2025 sengaja kosong; jalur 2027–2029 adalah aritmetika target/laju, bukan data.
  const TL_MIN = Math.min(...D.tren.dlh.map((t) => t.tahun));
  const DATA_YEARS = new Set([...D.tren.dlh.map((t) => t.tahun), Y0, Y1]);
  const TL_YEARS = Array.from({ length: YT - Math.min(...D.tren.dlh.map((t) => t.tahun)) + 1 }, (_, i) => Math.min(...D.tren.dlh.map((t) => t.tahun)) + i);
  const yrKind = (y) => (DATA_YEARS.has(y) ? 'd' : y > Y1 ? 't' : 'n');
  function trendData() {
    const ctx = calc.provRows();
    return {
      dlh: D.tren.dlh.map((t) => [t.tahun, t.terkelola_pct]),
      all: [[Y0, calc.pct23(ALL)], [Y1, calc.pct26(ALL)]],
      exl: [[Y0, calc.pct23(EXL)], [Y1, calc.pct26(EXL)]],
      p26: calc.pct26(ctx), h: calc.hist(ctx), need: calc.need(ctx),
    };
  }
  function renderTrend() {
    const yr = S.tlYear; const d = trendData();
    const upto = (arr) => arr.filter((q) => q[0] <= yr);
    const strongAll = S.inclLamsel; const nw = narrow('chTrend');
    const span = Math.min(yr, YT);
    const target = yr > Y1 ? [[Y1, d.p26], [span, d.p26 + d.need * (span - Y1)]] : [];
    const pace = yr > Y1 ? [[Y1, d.p26], [span, d.p26 + d.h * (span - Y1)]] : [];
    const endL = (fmt, color) => ({ show: !nw, formatter: fmt, color, fontWeight: 600, fontSize: 12.5, distance: 8, fontFamily: FONT });
    const klh = (name, data, on, pos) => ({
      name, type: 'line', data: upto(data), symbolSize: on ? 10 : 8, symbol: 'circle', z: on ? 5 : 4,
      lineStyle: { width: on ? 3.2 : 1.8, color: on ? P.blue : P.ink3, type: on ? 'solid' : 'dashed' }, itemStyle: { color: on ? P.blue : P.ink3, borderColor: '#fff', borderWidth: 1.5 },
      label: { show: true, position: pos, formatter: (q) => `${f(q.value[1])}%`, color: on ? P.blueInk : P.ink3, fontSize: 12.5, fontWeight: 700 },
      endLabel: Object.assign(endL(() => name, on ? P.blueInk : P.ink3), { show: !nw && yr >= Y1 }),
    });
    const dlhPts = upto(d.dlh); const has23 = yr >= Y0;
    const gapMid = has23 ? [[Y0, (DLH23.terkelola_pct + d.all[0][1]) / 2]] : [];
    chart('chTrend').setOption(base({
      grid: { left: 46, right: nw ? 22 : 190, top: 40, bottom: 34 },
      tooltip: Object.assign({}, TIP, { formatter: (q) => (q.seriesName === 'gap' ? `Selisih dua versi 2023: <b>${f(DLH23.terkelola_pct - d.all[0][1])} poin</b>` : `${esc(q.seriesName)}<br>${q.value[0]}: <b>${f(q.value[1])}%</b>`) }),
      graphic: [{ type: 'text', left: 60, top: 44, z: 0, silent: true, style: { text: String(yr), font: `800 ${nw ? 40 : 66}px Archivo, sans-serif`, fill: 'rgba(11,26,44,.075)' } }],
      xAxis: ax({ type: 'value', min: TL_MIN - 0.4, max: YT + 0.4, splitLine: { show: false },
        axisTick: { show: true, customValues: TL_YEARS, lineStyle: { color: P.line } },
        axisLabel: { customValues: TL_YEARS, color: (v) => (yrKind(v) === 'd' ? P.ink : yrKind(v) === 't' ? P.orangeInk : P.ink3), fontSize: nw ? 10 : 12.5, formatter: (v) => (nw ? `'${String(v).slice(2)}` : String(v)) } }),
      yAxis: ax({ type: 'value', min: 0, max: 100, interval: 20, axisLine: { show: false }, splitLine: { lineStyle: { color: P.grid, type: 'dashed' } }, axisLabel: { color: P.ink3, formatter: (v) => `${f(v, 0)}%` } }),
      series: [
        { name: 'Versi DLH (diangkut ke TPA ikut dihitung)', type: 'line', data: dlhPts, symbol: 'circle', symbolSize: 9, z: 3,
          lineStyle: { width: 2.4, color: '#8a97ab' }, itemStyle: { color: '#fff', borderColor: '#6f7d92', borderWidth: 2 },
          label: { show: true, position: 'top', formatter: (q) => (nw && q.dataIndex < dlhPts.length - 1 ? '' : `${f(q.value[1])}%`), color: P.ink2, fontSize: 12, fontWeight: 600 },
          endLabel: endL(() => 'Versi DLH', P.ink2),
          markArea: yr >= Y0 + 1 ? { silent: true, itemStyle: { color: 'rgba(100,116,138,.07)' }, label: { show: true, position: 'insideTop', color: P.ink3, fontSize: 11.5, formatter: nw ? 'tanpa data' : 'Tidak ada angka\nresmi terbuka', lineHeight: 15 }, data: [[{ xAxis: Y0 + 0.5 }, { xAxis: Math.min(yr, Y1) - 0.5 }]] } : undefined },
        klh('Versi KLH, 15 daerah', d.all, strongAll, 'bottom'),
        klh('Versi KLH, tanpa Lampung Selatan', d.exl, !strongAll, 'bottom'),
        { name: `Jalur ke target ${TARGET}% (RPJMN)`, type: 'line', data: target, symbol: 'none', z: 2, lineStyle: { type: 'dashed', width: 2.4, color: P.orange }, itemStyle: { color: P.orange },
          endLabel: endL((q) => (span === YT ? `Target ${TARGET}% (${YT})` : `${f(q.value[1])}%`), P.orangeInk) },
        { name: `Jika laju ${Y0}–${Y1} berlanjut`, type: 'line', data: pace, symbol: 'none', z: 2, lineStyle: { type: 'dotted', width: 2.4, color: P.ink3 }, itemStyle: { color: P.ink3 },
          endLabel: endL((q) => `Laju ${Y0}–${Y1}: ${f(q.value[1])}%`, P.ink2) },
        { name: 'gap', type: 'scatter', data: gapMid, symbolSize: 1, z: 6, itemStyle: { color: 'transparent' },
          label: { show: has23, position: 'right', distance: 10, formatter: `selisih ${f(DLH23.terkelola_pct - d.all[0][1])} poin`, color: P.orangeInk, fontWeight: 700, fontSize: 12.5, backgroundColor: '#fff', padding: [2, 4] },
          markLine: has23 ? { silent: true, symbol: 'none', lineStyle: { color: P.orange, width: 2, type: 'solid' }, label: { show: false }, data: [[{ coord: [Y0, d.all[0][1]] }, { coord: [Y0, DLH23.terkelola_pct] }]] } : undefined },
      ],
    }), true);
    $('#trendTime').textContent = yr === YT ? `${TL_MIN}–${YT}` : `${TL_MIN}–${yr}`;
    $('#rngTrend').value = yr;
    const k = yrKind(yr);
    $('#yrTrend').innerHTML = `${yr}<small>${k === 'd' ? 'angka resmi' : k === 't' ? 'jalur target' : 'tanpa angka resmi'}</small>`;
  }

  // ---------------------------------------------------------------- grafik lereng 2023 vs 2026 per daerah
  function renderSlope() {
    const rows = calc.viewRows(); const nw = narrow('chSlope');
    const ch = chart('chSlope');
    const dv = (r) => r.terkelola26_pct - r.terkelola23_klh_pct;
    const col = (r) => (Math.abs(dv(r)) < 0.05 ? P.slate2 : dv(r) > 0 ? P.blue : P.orange);
    const ink = (r) => (Math.abs(dv(r)) < 0.05 ? P.ink3 : dv(r) > 0 ? P.blueInk : P.orangeInk);
    const L = nw ? 48 : 178, R = nw ? 150 : 178;
    ch.setOption(base({
      grid: { left: L, right: R, top: 36, bottom: 16 },
      tooltip: Object.assign({}, TIP, { formatter: (q) => { const r = byKab[q.seriesName]; if (!r) return ''; return `<b>${esc(r.kab)}</b><br>${Y0} (KLH): ${f(r.terkelola23_klh_pct)}%<br>${Y1} (SIPSN): ${f(r.terkelola26_pct)}%<br>Perubahan: ${dv(r) > 0 ? '+' : ''}${f(dv(r))} poin`; } }),
      xAxis: { type: 'value', min: 0, max: 1, show: false },
      yAxis: { type: 'value', min: 0, max: 100, show: false },
      series: rows.map((r) => {
        const hi = S.selected === r.kab || TOP3.includes(r.kab) || r.kab === LAMSEL;
        return { name: r.kab, type: 'line', data: [[0, r.terkelola23_klh_pct], [1, r.terkelola26_pct]], symbol: 'circle', symbolSize: hi ? 8 : 6, z: hi ? 4 : 3,
          lineStyle: { color: col(r), width: S.selected === r.kab ? 3.6 : hi ? 2.6 : 1.6, opacity: S.selected && S.selected !== r.kab ? 0.35 : 1 }, itemStyle: { color: col(r) }, emphasis: { focus: 'series', lineStyle: { width: 3.6 } }, animationDuration: 500 };
      }),
    }), true);
    // Label langsung di kedua ujung, dirapikan agar tidak bertumpuk (garis penunjuk bila bergeser)
    const px = (x, v) => ch.convertToPixel({ gridIndex: 0 }, [x, v]);
    const top = px(0, 100)[1], bot = px(0, 0)[1], gap = nw ? 13 : 15;
    const g = [];
    [0, 1].forEach((side) => {
      const items = rows.map((r) => { const v = side ? r.terkelola26_pct : r.terkelola23_klh_pct; const p0 = px(side, v); return { r, v, x: p0[0], y0: p0[1], y: p0[1] }; }).sort((a, b) => a.y0 - b.y0);
      for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + gap);
      const over = items.length ? items[items.length - 1].y - (bot + 6) : 0;
      if (over > 0) { items[items.length - 1].y -= over; for (let i = items.length - 2; i >= 0; i--) items[i].y = Math.min(items[i].y, items[i + 1].y - gap); }
      items.forEach((it) => {
        const dx = side ? 1 : -1; const tx = it.x + dx * 16;
        if (Math.abs(it.y - it.y0) > 1.5) g.push({ type: 'polyline', silent: true, shape: { points: [[it.x + dx * 5, it.y0], [tx - dx * 3, it.y]] }, style: { stroke: P.line, lineWidth: 1 } });
        const nm = nw && it.r.kab.length > 15 ? it.r.kab.slice(0, 14) + '…' : it.r.kab;
        g.push({ type: 'text', x: tx, y: it.y, silent: false, onclick: () => openProfile(it.r.kab), cursor: 'pointer',
          style: { text: side ? `${nm} ${f(it.v)}%` : nw ? `${f(it.v)}%` : `${f(it.v)}% ${nm}`, align: side ? 'left' : 'right', verticalAlign: 'middle', fill: ink(it.r), font: `${S.selected === it.r.kab || TOP3.includes(it.r.kab) ? 650 : 500} ${nw ? 11 : 12.5}px ${FONT}` } });
      });
    });
    const x0 = px(0, 0)[0], x1 = px(1, 0)[0];
    [0, 25, 50, 75, 100].forEach((v) => { const y = px(0, v)[1]; g.push({ type: 'line', silent: true, z: -1, shape: { x1: x0, y1: y, x2: x1, y2: y }, style: { stroke: P.grid, lineWidth: 1, lineDash: [4, 4] } }, { type: 'text', silent: true, x: (x0 + x1) / 2, y: y - 2, style: { text: `${v}%`, align: 'center', verticalAlign: 'bottom', fill: '#9aa6b6', font: `11px ${FONT}` } }); });
    [[x0, Y0], [x1, Y1]].forEach(([x, y]) => { g.push({ type: 'line', silent: true, shape: { x1: x, y1: top, x2: x, y2: bot }, style: { stroke: P.line, lineWidth: 1.2 } }, { type: 'text', silent: true, x, y: top - 12, style: { text: String(y), align: 'center', verticalAlign: 'bottom', fill: P.ink, font: `700 14px Archivo, ${FONT}` } }); });
    ch.setOption({ graphic: g }, { replaceMerge: ['graphic'] });
    onClick(ch, (q) => q.seriesName);
  }

  // ---------------------------------------------------------------- peringkat nasional
  function renderRank() {
    const lp = calc.pct26(calc.provRows());
    const rows = D.provinsi.map((p) => ({ name: p.provinsi, v: p.provinsi === 'Lampung' ? lp : p.pct_terkelola })).sort((a, b) => b.v - a.v);
    const nas = calc.nasional(); const rk = calc.rank(lp);
    chart('chRank').setOption(base({
      grid: { left: 8, right: 76, top: 6, bottom: 24, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => `<b>${esc(p.name)}</b><br>${f(p.value)}% terkelola` }),
      xAxis: ax({ type: 'value', max: 60, axisLabel: { color: P.ink2, formatter: (v) => `${f(v, 0)}%` } }),
      yAxis: cat(rows.map((r) => r.name), { axisLabel: { interval: 0, fontSize: 10.5, color: (v) => (v === 'Lampung' ? P.blue : P.ink3), fontWeight: (v) => (v === 'Lampung' ? 700 : 400) } }),
      series: [{
        type: 'bar', barWidth: '64%',
        data: rows.map((r) => ({ value: r.v, name: r.name, itemStyle: { color: r.name === 'Lampung' ? P.blue : P.slate, borderRadius: [0, 2, 2, 0] },
          label: r.name === 'Lampung' ? { show: true, position: 'right', formatter: `ke-${rk} · ${f(r.v)}%`, color: P.blue, fontWeight: 700, fontSize: 12 } : { show: false } })),
        markLine: { symbol: 'none', silent: true, lineStyle: { type: 'dashed', color: P.orange }, label: { formatter: `Nasional ${f(nas)}%`, color: P.orange, fontSize: 11, position: 'insideEndTop' }, data: [{ xAxis: nas }] },
      }],
    }), true);
  }

  // ---------------------------------------------------------------- dumbbell DLH vs KLH
  function renderDumbbell() {
    const rows = [...calc.viewRows()].sort((a, b) => b.selisih_dlh_vs_klh23_pp - a.selisih_dlh_vs_klh23_pp);
    const names = rows.map((r) => r.kab);
    const ch = chart('chDumbbell');
    ch.setOption(base({
      grid: { left: 8, right: 26, top: 8, bottom: 32, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[p.name] || byKab[names[p.value && p.value[1]]]; if (!r) return ''; return `<b>${esc(r.kab)}</b><br>Versi DLH: ${f(r.terkelola23_dlh_pct)}%<br>Versi KLH: ${f(r.terkelola23_klh_pct)}%<br>Selisih: ${f(r.selisih_dlh_vs_klh23_pp)} poin`; } }),
      xAxis: ax({ type: 'value', min: 0, max: 100, name: '% terkelola 2023', nameLocation: 'middle', nameGap: 24, axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }),
      yAxis: cat(names, { axisLabel: { color: P.ink2, fontSize: 12, fontWeight: (v) => (v === S.selected ? 700 : 400) } }),
      series: [
        { type: 'custom', silent: true, renderItem: (params, api) => { const y = api.value(0); const a = api.coord([api.value(1), y]); const b = api.coord([api.value(2), y]); const big = Math.abs(api.value(2) - api.value(1)) > 20; return { type: 'line', shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: big ? 'rgba(255,79,43,.55)' : P.slate, lineWidth: 4, lineCap: 'round' } }; }, encode: { x: [1, 2], y: 0 }, data: rows.map((r, i) => [i, r.terkelola23_klh_pct, r.terkelola23_dlh_pct]), z: 1 },
        { name: 'Versi DLH', type: 'scatter', symbol: 'circle', symbolSize: 11, itemStyle: { color: P.bg, borderColor: P.ink2, borderWidth: 2 }, data: rows.map((r, i) => ({ value: [r.terkelola23_dlh_pct, i], name: r.kab })), z: 2 },
        { name: 'Versi KLH', type: 'scatter', symbol: 'rect', symbolSize: 10, itemStyle: { color: P.blue }, data: rows.map((r, i) => ({ value: [r.terkelola23_klh_pct, i], name: r.kab })), z: 3 },
      ],
    }), true);
    onClick(ch, (p) => p.name || names[p.value && p.value[1]]);
  }

  // ---------------------------------------------------------------- tabel label vs lapangan
  function renderLabelTable() {
    const rows = [...calc.viewRows()].sort((a, b) => (b.beda_label_sipsn26_vs_aktual_dlh24 - a.beda_label_sipsn26_vs_aktual_dlh24) || (Math.abs(b.selisih_dlh_vs_klh23_pp) - Math.abs(a.selisih_dlh_vs_klh23_pp)));
    const head = '<thead><tr><th>Daerah</th><th>Label SIPSN 2026</th><th>Operasi aktual (DLH 2024)</th><th>Nama TPA</th><th>Verifikasi DLH 2023</th><th class="n">Selisih DLH−KLH 2023</th></tr></thead>';
    const body = rows.map((r) => {
      const od = isODactual(r);
      const lab = r.beda_label_sipsn26_vs_aktual_dlh24 ? ' <span class="tag t-o">≠ lapangan</span>' : '';
      const many = (r.tpa_daftar || []).length > 1;
      const tp = (r.tpa_daftar || []).map((t) => esc(t.nama.replace(/^TPA /, '')) + (many ? ` <span class="muted">(${/open/i.test(t.operasi_aktual) ? 'OD' : 'CL'})</span>` : '')).join(', ');
      const ver = /^ACC/.test(r.status_verifikasi_dlh) ? `<span class="tag t-t">${esc(r.status_verifikasi_dlh)}</span>` : `<span class="tag t-o">${esc(r.status_verifikasi_dlh)}</span>`;
      const sel = r.selisih_dlh_vs_klh23_pp;
      return `<tr class="clk${S.selected === r.kab ? ' sel' : ''}" data-kab="${esc(r.kab)}"><td><b>${esc(r.kab)}</b></td><td>${esc(r.tpa_sipsn26)}${lab}</td><td><span class="tag ${od ? 't-o' : 't-t'}">${od ? 'Open dumping' : 'Controlled landfill'}</span></td><td>${tp}</td><td>${ver}</td><td class="n"${Math.abs(sel) > 20 ? ` style="color:${P.orangeInk};font-weight:700"` : ''}>${sel > 0.05 ? '+' : ''}${f(sel)}</td></tr>`;
    }).join('');
    $('#tblLabel').innerHTML = head + '<tbody>' + body + '</tbody>';
  }

  // ---------------------------------------------------------------- timbulan per kapita
  function renderKapita() {
    const rows = [...calc.viewRows()].sort((a, b) => b.timbulan_kg_kapita_hari - a.timbulan_kg_kapita_hari);
    const lo = Math.min(...faktor.map((r) => r.timbulan_kg_kapita_hari)), hi = Math.max(...faktor.map((r) => r.timbulan_kg_kapita_hari));
    const ch = chart('chKapita');
    ch.setOption(base({
      grid: { left: 8, right: 50, top: 8, bottom: 32, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[p.name]; return `<b>${esc(r.kab)}</b><br>${f(r.timbulan_kg_kapita_hari, 3)} kg/orang/hari${r.timbulan_faktor_standar ? '<br>dalam kisaran faktor seragam' : ''}`; } }),
      xAxis: ax({ type: 'value', min: 0, name: 'kg/orang/hari', nameLocation: 'middle', nameGap: 24, axisLabel: { color: P.ink2, formatter: (v) => f(v, 1) } }),
      yAxis: cat(rows.map((r) => r.kab)),
      series: [{
        type: 'bar', barWidth: '60%',
        data: rows.map((r) => ({ value: r.timbulan_kg_kapita_hari, name: r.kab, itemStyle: { color: r.timbulan_faktor_standar ? P.orange : P.blue, opacity: r.timbulan_faktor_standar ? 0.85 : 1, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: 'right', fontSize: 11.5, color: P.ink2, formatter: (p) => f(p.value, 2) },
        markArea: { silent: true, itemStyle: { color: 'rgba(255,79,43,.10)' }, label: { show: false }, data: [[{ xAxis: lo }, { xAxis: hi }]] },
      }],
    }), true);
    onClick(ch, (p) => p.name);
  }

  // ---------------------------------------------------------------- forest plot korelasi
  function renderForest() {
    const vars = [...new Set(D.korelasi.map((k) => k.variabel))];
    vars.sort((a, b) => Math.abs(kor(b, 'semua').rho_spearman) - Math.abs(kor(a, 'semua').rho_spearman));
    const nw = narrow('chForest');
    const mk = (s, off) => vars.map((v, i) => { const k = kor(v, s); return [i, k.rho_spearman, k.CI95_lo, k.CI95_hi, off, k.p, v, k.sampel]; });
    const ser = (name, s, off, sym) => ({
      name, type: 'custom', data: mk(s, off), encode: { x: [1, 2, 3], y: 0 }, z: 3,
      renderItem: (params, api) => {
        const y = api.value(0), o = api.value(4);
        const p0 = api.coord([api.value(2), y]), p1 = api.coord([api.value(3), y]), pc = api.coord([api.value(1), y]);
        const color = api.value(5) < 0.05 ? P.orange : P.blue;
        const marker = sym === 'circle' ? { type: 'circle', shape: { cx: pc[0], cy: pc[1] + o, r: 5.5 }, style: { fill: color } }
          : { type: 'polygon', shape: { points: [[pc[0], pc[1] + o - 6], [pc[0] + 6, pc[1] + o], [pc[0], pc[1] + o + 6], [pc[0] - 6, pc[1] + o]] }, style: { fill: P.bg, stroke: color, lineWidth: 2 } };
        return { type: 'group', children: [{ type: 'line', shape: { x1: p0[0], y1: p0[1] + o, x2: p1[0], y2: p1[1] + o }, style: { stroke: color, lineWidth: 2, opacity: 0.8 } }, marker] };
      },
    });
    chart('chForest').setOption(base({
      grid: { left: 8, right: 24, top: 10, bottom: 44, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const v = p.value; return `<b>${esc(v[6])}</b> · ${esc(v[7])}<br>ρ = ${f(v[1], 2)} (IK 95% ${f(v[2], 2)} s.d. ${f(v[3], 2)})<br>p = ${f(v[5], 3)}${v[5] < 0.05 ? ' · signifikan pada 5%' : ''}`; } }),
      xAxis: ax({ type: 'value', min: -1, max: 1, interval: 0.5, name: 'ρ Spearman dengan % terkelola 2026', nameLocation: 'middle', nameGap: 28, axisLabel: { color: P.ink2, formatter: (v) => f(v, 1) } }),
      yAxis: cat(vars, { axisLabel: { color: P.ink2, fontSize: nw ? 10.5 : 12, width: nw ? 96 : 170, overflow: 'break' } }),
      series: [ser('15 daerah', 'semua', -7, 'circle'), ser('Tanpa Lampung Selatan', 'tanpa', 7, 'diamond'),
        { type: 'line', data: [], markLine: { symbol: 'none', silent: true, lineStyle: { color: P.ink3, type: 'solid' }, label: { show: false }, data: [{ xAxis: 0 }] } }],
    }), true);
  }

  // ---------------------------------------------------------------- sebaran klaster
  function renderScatter() {
    const rows = calc.viewRows(); const nw = narrow('chScatter');
    const series = Object.keys(KL).map((k) => ({
      name: `${k} ${KL[k].short}`, type: 'scatter', symbol: KL[k].symbol,
      itemStyle: { color: KL[k].color, opacity: 0.92, borderColor: P.bg, borderWidth: 1 },
      data: rows.filter((r) => klKey(r.klaster) === k).map((r) => ({
        value: [r.kepadatan25_jiwa_km2, r.terkelola26_pct], name: r.kab, symbolSize: 7 + Math.sqrt(r.tak_terkelola26_tpd) * 1.15,
        itemStyle: S.selected === r.kab ? { borderColor: P.ink, borderWidth: 2.5 } : undefined,
        label: { show: (!nw && TOP3.includes(r.kab)) || r.terkelola26_pct < 2 || r.terkelola26_pct > 20 || (!nw && r.kepadatan25_jiwa_km2 > 1000) || S.selected === r.kab, position: r.kepadatan25_jiwa_km2 > 5000 ? 'left' : r.kepadatan25_jiwa_km2 > 1000 ? 'top' : 'right' },
      })),
      label: { show: true, position: 'right', fontSize: 11, color: P.ink2, formatter: (p) => p.name },
      labelLayout: { hideOverlap: true },
    }));
    const ch = chart('chScatter');
    ch.setOption(base({
      grid: { left: 54, right: 26, top: nw ? 16 : 64, bottom: 48 },
      legend: { show: !nw, top: 0, left: 0, itemWidth: 12, textStyle: { color: P.ink2, fontSize: 11.5 } },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[p.name]; return `<b>${esc(r.kab)}</b> · ${esc(r.klaster)}<br>Kepadatan: ${f(r.kepadatan25_jiwa_km2, 0)} jiwa/km²<br>% terkelola: ${f(r.terkelola26_pct)}%<br>Tak terkelola: ${f(r.tak_terkelola26_tpd)} t/hari<br>TPA aktual: ${isODactual(r) ? 'open dumping' : 'controlled landfill'}`; } }),
      xAxis: ax({ type: 'log', min: 10, max: 10000, name: 'Kepadatan (jiwa/km², log)', nameLocation: 'middle', nameGap: 28, axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }),
      yAxis: ax({ type: 'log', min: 0.1, max: 100, name: '% terkelola (log)', nameLocation: 'middle', nameGap: 38, axisLabel: { color: P.ink2, formatter: (v) => f(v, v < 1 ? 1 : 0) } }),
      series,
    }), true);
    onClick(ch, (p) => p.name);
  }

  function renderKlasterTable() {
    const prov = calc.provRows(); const tot = calc.tak(prov);
    const rows = Object.keys(KL).map((k) => {
      const rs = prov.filter((r) => klKey(r.klaster) === k);
      return { k, name: rs.length ? klName(rs[0].klaster) : '', n: rs.length, members: rs.map((r) => r.kab), med: rs.length ? median(rs.map((r) => r.terkelola26_pct)) : NaN, share: (calc.tak(rs) / tot) * 100 };
    }).filter((x) => x.n);
    $('#tblKlaster').innerHTML = '<thead><tr><th>Klaster</th><th>Anggota</th><th class="n">Median % terkelola</th><th class="n">Porsi tak terkelola</th></tr></thead><tbody>' +
      rows.map((x) => `<tr><td><span class="tag" style="background:${KL[x.k].color}22;box-shadow:inset 0 0 0 1px ${KL[x.k].color};color:${P.ink}">${x.k}</span> <span style="white-space:normal">${esc(x.name)}</span></td><td style="white-space:normal">${x.members.map((m) => `<a href="#" data-kab="${esc(m)}">${esc(m)}</a>`).join(', ')}</td><td class="n">${f(x.med)}%</td><td class="n">${f(x.share)}%</td></tr>`).join('') + '</tbody>';
  }

  // ---------------------------------------------------------------- simulasi
  function renderSim() {
    const rows = calc.provRows(); const t = S.sim;
    const p0 = calc.pct26(rows), p1 = calc.simProv(rows, t), extra = calc.simExtraTon(rows, t);
    const remain = calc.tak(rows) - extra;
    $('#oTop3').textContent = `${f(t.top3, 0)}%`; $('#oOd').textContent = `${f(t.od)}%`; $('#oAll').textContent = `${f(t.all, 0)}%`;
    $('#rTop3').value = t.top3; $('#rOd').value = t.od; $('#rAll').value = t.all;
    $('#simOut').innerHTML =
      `<div class="kpi"><div class="kpi-l">Capaian provinsi</div><div class="kpi-v t"><span>${f(p1)}%</span></div><div class="kpi-c">+${f(p1 - p0)} poin dari ${f(p0)}%</div></div>` +
      `<div class="kpi"><div class="kpi-l">Tambahan terkelola</div><div class="kpi-v t"><span>+${f(extra)}</span></div><div class="kpi-c">ton/hari</div></div>` +
      `<div class="kpi"><div class="kpi-l">Masih tak terkelola</div><div class="kpi-v o">${f(remain)}</div><div class="kpi-c">ton/hari · kurang ${f(TARGET - p1)} poin ke ${TARGET}%</div></div>`;
    document.querySelectorAll('#presets button').forEach((b) => b.classList.toggle('on', b.dataset.id === S.preset));

    const srt = [...rows].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd);
    const names = srt.map((r) => r.kab);
    const ch = chart('chSim');
    ch.setOption(base({
      grid: { left: 8, right: 30, top: 8, bottom: 32, containLabel: true },
      tooltip: Object.assign({}, TIP, { formatter: (p) => { const r = byKab[names[p.value[1]]]; if (!r) return ''; return `<b>${esc(r.kab)}</b><br>2026: ${f(r.terkelola26_pct)}%<br>Simulasi: ${f(calc.simRow(r, t))}%`; } }),
      xAxis: ax({ type: 'value', min: 0, max: 100, name: '% terkelola', nameLocation: 'middle', nameGap: 24, axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }),
      yAxis: cat(names, { axisLabel: { fontSize: 12, color: (v) => (TOP3.includes(v) ? P.orangeInk : P.ink2), fontWeight: (v) => (TOP3.includes(v) ? 700 : 400) } }),
      series: [
        { type: 'custom', silent: true, renderItem: (params, api) => { const y = api.value(0); const a = api.coord([api.value(1), y]); const b = api.coord([api.value(2), y]); return { type: 'line', shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style: { stroke: P.voltLine, lineWidth: 4, lineCap: 'round' } }; }, encode: { x: [1, 2], y: 0 }, data: srt.map((r, i) => [i, r.terkelola26_pct, calc.simRow(r, t)]), z: 1 },
        { name: '2026', type: 'scatter', symbolSize: 10, itemStyle: { color: P.bg, borderColor: P.ink2, borderWidth: 2 }, data: srt.map((r, i) => [r.terkelola26_pct, i]), z: 2 },
        { name: 'Simulasi', type: 'scatter', symbolSize: 12, itemStyle: { color: P.teal, borderColor: P.ink, borderWidth: 1.5 }, data: srt.map((r, i) => [calc.simRow(r, t), i]), z: 3 },
      ],
    }), true);
    onClick(ch, (p) => names[p.value && p.value[1]]);

    const cats = PRESETS.map((p) => p.short).concat(['Anda']);
    const vals = PRESETS.map((p) => calc.simProv(rows, p.t)).concat([p1]);
    const nw = narrow('chScen');
    chart('chScen').setOption(base({
      grid: { left: 40, right: 14, top: 24, bottom: nw ? 64 : 36 },
      tooltip: Object.assign({}, TIP, { formatter: (p) => `${esc(p.dataIndex < PRESETS.length ? PRESETS[p.dataIndex].label : 'Pengaturan Anda')}<br><b>${f(p.value)}%</b>` }),
      xAxis: ax({ type: 'category', data: cats, axisLabel: { color: P.ink2, fontSize: 11, interval: 0, rotate: nw ? 40 : 0 }, splitLine: { show: false } }),
      yAxis: ax({ type: 'value', min: 0, max: 100, axisLabel: { color: P.ink2, formatter: (v) => f(v, 0) } }),
      series: [{ type: 'bar', barWidth: '56%', data: vals.map((v, i) => ({ value: v, itemStyle: { color: i === vals.length - 1 ? P.teal : P.slate, borderColor: i === vals.length - 1 ? P.ink : 'transparent', borderWidth: 1.5, borderRadius: [3, 3, 0, 0] } })), label: { show: true, position: 'top', fontSize: 11, color: P.ink, fontWeight: 600, formatter: (p) => f(p.value) },
        markLine: { symbol: 'none', silent: true, lineStyle: { type: 'dashed', color: P.orange }, label: { formatter: `Target ${TARGET}%`, color: P.orange, fontSize: 11, position: 'insideEndTop' }, data: [{ yAxis: TARGET }] } }],
    }), true);
    renderSim3D();
    renderSurface3D();
    refreshTables();
  }

  // ---------------------------------------------------------------- KPI, cerita, teks
  const dots = (arr) => `<div class="dots">${arr.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`;
  function renderKPIs() {
    const rows = calc.provRows(), n = rows.length;
    const pct = calc.pct26(rows), tak = calc.tak(rows), tim = calc.timbulan(rows), rk = calc.rank(pct);
    const hist = calc.hist(rows), need = calc.need(rows), nas = calc.nasional();
    const other = S.inclLamsel ? `tanpa Lampung Selatan ke-${V.rank_x}` : `dengan Lampung Selatan ke-${V.rank}`;
    const takP = (tak / tim) * 100;
    const t3 = calc.top3Share(rows);
    const rankStrip = `<div class="rank-strip">${Array.from({ length: V.nprov }, (_, i) => `<i class="${i + 1 === rk ? 'on' : ''}"></i>`).join('')}</div>`;
    const ordered = [...rows].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd);
    const k = [
      ['Sampah tak terkelola', `${f(takP)}%`, 'o', `${f(tak)} dari ${f(tim)} ton/hari`, `<div class="split"><span style="width:${100 - takP}%;background:${P.teal}"></span><span style="width:${takP}%;background:${P.orange}"></span></div>`],
      ['Sampah terkelola 2026', `${f(pct)}%`, 't', `rata-rata nasional ${f(nas)}%`, `<div class="split" style="position:relative"><span style="width:${pct}%;background:${P.teal}"></span><b style="position:absolute;left:${nas}%;top:-3px;width:2px;height:13px;background:${P.ink}"></b></div>`],
      ['Peringkat nasional', `ke-${rk}`, 'b', `dari ${V.nprov} provinsi · ${other}`, rankStrip],
      [`Capaian ${Y0} → ${Y1}`, `${f(calc.pct23(rows))} → ${f(pct)}%`, '', hist > 0 ? `naik ${f(hist)} poin per tahun` : `${f(hist)} poin per tahun (stagnan)`, ''],
      ['Tiga daerah prioritas', `${f(t3)}%`, 'o', `porsi sampah tak terkelola: ${esc(joinID(TOP3))}`, `<div class="split"><span style="width:${t3}%;background:${P.orange}"></span></div>`],
      ['TPA masih open dumping', `${rows.filter(isODactual).length} dari ${n}`, 'o', `daerah (DLH 2024); ${rows.filter(isODlabel).length} berlabel open dumping di SIPSN`, dots(ordered.map((r) => (isODactual(r) ? P.orange : P.teal)))],
      ['RIPS yang disahkan', `${rows.filter(ripsSah).length} dari ${n}`, 'o', `daerah; ${rows.filter(ripsDoc).length} punya dokumen/draf belum disahkan`, dots(ordered.map((r) => (ripsSah(r) ? P.teal : ripsDoc(r) ? P.blue : '#d5dae1')))],
      [`Laju dibutuhkan ke ${YT}`, `+${f(need)}`, 'o', hist > 0 ? `poin per tahun; ${f(need / hist, 0)}× laju ${Y0}–${Y1}` : `poin per tahun; laju ${Y0}–${Y1}: ${f(hist)}`,
        `<div style="display:grid;gap:3px"><div class="split"><span style="width:100%;background:${P.orange}"></span></div><div class="split"><span style="width:${Math.max(0, (hist / need) * 100)}%;background:${P.ink3}"></span></div></div>`],
    ];
    $('#kpis').innerHTML = k.map(([l, v, c, ctx, mv]) => `<div class="kpi"><div class="kpi-l">${esc(l)}</div><div class="kpi-v ${c}"><span>${v}</span></div>${mv ? `<div class="mv">${mv}</div>` : ''}<div class="kpi-c">${ctx}</div></div>`).join('');
    const view = calc.viewRows();
    const all = S.klaster.size === Object.keys(KL).length;
    $('#selStrip').innerHTML = all
      ? `Menampilkan ${n} daerah${S.inclLamsel ? '' : ' (Lampung Selatan dikecualikan)'}. Gunakan filter klaster di panel kiri untuk menyaring grafik, atau klik daerah mana pun untuk membuka profilnya.`
      : `<b style="color:${P.ink}">Pilihan Anda:</b> ${view.length} daerah (${esc([...S.klaster].sort().join(', '))}) · tak terkelola ${f(calc.tak(view))} ton/hari = ${f((calc.tak(view) / tak) * 100)}% dari provinsi · capaian ${f(calc.pct26(view))}%.`;
  }

  function renderStory() {
    const tpaOD = D.kab.reduce((s, r) => s + (r.tpa_daftar || []).filter((t) => /open/i.test(t.operasi_aktual)).length, 0);
    $('#story').innerHTML =
      `<div><h4><b>Data</b><span class="arrow">→</span></h4><ul>
        <li><b>SIPSN KLH 2026</b>: 15 kab/kota Lampung dan ${nKabNas} entri kab/kota di ${V.nprov} provinsi</li>
        <li><b>Kepgub Lampung 2025</b>: dua versi capaian 2023, kondisi ${nTPA} TPA, rencana fasilitas</li>
        <li><b>BPS Lampung</b>: penduduk, kemiskinan, PDRB 2025</li>
        <li><b>geoBoundaries</b>: batas 15 kab/kota</li></ul></div>` +
      `<div><h4><b>Insight</b><span class="arrow">→</span></h4><ol>
        <li><a href="#peta"><b>${V.tak_pct}%</b> sampah tak terkelola</a>; ${V.rips_sah} dari ${V.n_kab} RIPS sah</li>
        <li><a href="#peta"><b>3 daerah</b> = ${V.top3_share}%</a> sampah tak terkelola</li>
        <li><a href="#kemajuan">Tanpa Lampung Selatan: <b>${V.pct26_x}%</b>, ke-${V.rank_x}</a> dari ${V.nprov} provinsi</li>
        <li><a href="#akar">Hanya <b>TPA open dumping</b> berasosiasi</a> (ρ = ${V.rho_od})</li>
        <li><a href="#diangkut">Dua angka resmi berselisih > 20 poin di <b>${V.selisih20} daerah</b></a></li></ol></div>` +
      `<div><h4><b>Solusi</b></h4><ul>
        <li><a href="#rekomendasi"><b>R1</b> Fokus 3 daerah</a>: bila naik ke 50%, provinsi <b>${V.sim_top3_50}%</b> (kini ${V.pct26}%)</li>
        <li><a href="#rekomendasi"><b>R2</b> Naik kelas ${tpaOD} TPA open dumping</a> di ${V.od_aktual} daerah</li>
        <li><a href="#rekomendasi"><b>R3</b> Satu definisi, satu angka</a>: verifikasi data dan label TPA</li>
        <li><a href="#rekomendasi"><b>R4</b> RIPS sah di ${V.n_kab} dari ${V.n_kab} daerah</a> sebelum ${YT}</li></ul></div>`;
  }

  function fillText() {
    document.querySelectorAll('[data-v]').forEach((el) => {
      const k = el.getAttribute('data-v');
      if (!(k in V)) { console.error('Nilai tidak dikenal:', k); el.textContent = '?'; return; }
      el.textContent = V[k];
    });
    $('#lamselNote').textContent = `Melaporkan ${V.lamsel_pct}% terkelola; angkanya belum terverifikasi.`;
    $('#lamselNote').style.cssText = 'display:block;font-size:12px;color:#667082;margin-top:2px';
    $('#top3Names').textContent = joinID(TOP3);
    $('#odNames').textContent = `${V.od_label} daerah: ${joinID(D.kab.filter(isODlabel).map((r) => r.kab))}.`;
    $('#topPill').textContent = `Data resmi: SIPSN KLH 2026 · Kepgub Lampung 2025 · DLH Provinsi · BPS · diakses ${M.tanggal_akses_data}`;
    $('#sideDate').textContent = `Data diakses ${M.tanggal_akses_data}`;
    $('#aboutTeam').textContent = `Dashboard ini dibuat oleh Tim ${M.tim} (${M.kampus}) untuk ${M.lomba}. Data diakses ${M.tanggal_akses_data}; dashboard dibangun ${M.dibangun}.`;
  }

  // ---------------------------------------------------------------- rekomendasi
  function renderRecs() {
    const od = D.kab.filter(isODactual);
    const docs = D.kab.filter(ripsDoc).map((r) => r.kab);
    const zeroBsu = D.kab.filter((r) => r.bsu_aktif === 0).map((r) => r.kab);
    const recs = [
      { id: 'R1', t: 'Tiga daerah dulu: fokuskan dukungan provinsi ke ' + joinID(TOP3), fig: `${V.sim_top3_50}%`, figc: 'v', cap: `capaian provinsi bila ketiganya naik ke 50% (kini ${V.pct26}%)`,
        basis: `Ketiganya menanggung ${V.top3_share}% sampah tak terkelola (Insight 2). Bila naik ke 30% / 50% / 70%, provinsi menjadi ${V.sim_top3_30}% / ${V.sim_top3_50}% / ${V.sim_top3_70}%; menaikkan semua daerah open dumping ke rata-rata daerah controlled landfill hanya ${V.sim_s1}%.`,
        who: 'Pemkot/Pemkab terkait; DLH Provinsi sebagai koordinator.', kpi: '% terkelola ketiga daerah per semester; target antara 50% pada 2027.' },
      { id: 'R2', t: 'Naik kelas semua TPA open dumping menjadi controlled atau sanitary landfill', fig: `${od.length} dari ${V.n_kab}`, figc: 'o', cap: 'daerah masih mengoperasikan TPA open dumping (DLH 2024)',
        basis: `Satu-satunya faktor yang berasosiasi dengan capaian (ρ = ${V.rho_od}; Insight 4). <a href="https://peraturan.go.id/files/UU%2018%20Tahun%202008.pdf" target="_blank" rel="noopener">UU 18/2008 Pasal 44</a> mewajibkan penutupan TPA open dumping paling lama 5 tahun sejak UU berlaku. KLH <a href="https://www.metrotvnews.com/read/kewCMQM8-menteri-lingkungan-hidup-tutup-343-tpa-open-dumping" target="_blank" rel="noopener">menutup 343 TPA open dumping (2025)</a> dan <a href="https://lestari.kompas.com/read/2026/02/25/161700486/klh-selidiki-44-tpa-yang-masih-open-dumping-pemda-terancam-dipidana" target="_blank" rel="noopener">menyelidiki 44 TPA dengan ancaman pidana (2026)</a>.`,
        who: 'Pemkab/Pemkot; DLH Provinsi; KLH.', kpi: 'Jumlah TPA yang beroperasi open dumping (DLH), dilaporkan tiap tahun. Urutan: K1 (TPA Bakung, Karang Rejo), lalu K3, lalu daerah K2 yang labelnya tidak sesuai lapangan.' },
      { id: 'R3', t: 'Satu definisi, satu angka: benahi data sebelum menilai kinerja', fig: `${V.selisih20} daerah`, figc: 'o', cap: 'dua angka resmi capaian 2023 berselisih lebih dari 20 poin',
        basis: `${V.label_mismatch_n} label TPA tidak sesuai lapangan; timbulan ${V.faktor_n} kabupaten tampak memakai faktor seragam (Insight 5). DLH memakai definisi KLH (open dumping bukan penanganan); verifikasi lapangan ${esc(joinID([LAMSEL, ...mism.filter((x) => x !== LAMSEL)]))}; ukur timbulan dengan <a href="https://lmsspada.kemdikbud.go.id/mod/resource/view.php?id=58425" target="_blank" rel="noopener">SNI 19-3964-1994</a> (contoh 8 hari berturut-turut), misalnya lewat KKN tematik.`,
        who: 'DLH Provinsi, KLH (SIPSN), kampus.', kpi: 'Selisih DLH−KLH per daerah; jumlah daerah dengan timbulan hasil penimbangan.' },
      { id: 'R4', t: `RIPS sah di ${V.n_kab} dari ${V.n_kab} daerah sebelum ${YT}`, fig: `${V.rips_sah} dari ${V.n_kab}`, figc: 'o', cap: 'daerah punya RIPS yang disahkan saat ini',
        basis: `Jalur cepat untuk ${docs.length} daerah yang dokumennya sudah ada: ${esc(joinID(docs))}. ${V.n_kab - docs.length - V.rips_sah} daerah lainnya menyusun RIPS dengan dukungan teknis provinsi (Insight 1).`,
        who: 'Kepala daerah dan DPRD kab/kota; DLH Provinsi.', kpi: 'Jumlah RIPS yang disahkan (SIPSN), dipantau tiap semester.' },
    ];
    $('#recCards').innerHTML = recs.map((r) => `<article class="rec s6"><div class="rec-top"><div><div class="rec-id">${r.id}</div><h3>${r.t}</h3></div><div class="rec-fig"><b class="${r.figc}">${r.fig}</b><span>${r.cap}</span></div></div><dl><dt>Dasar</dt><dd>${r.basis}</dd><dt>Pelaku</dt><dd>${r.who}</dd><dt>Indikator</dt><dd>${r.kpi}</dd></dl></article>`).join('');

    $('#tblR1').innerHTML = '<thead><tr><th>Daerah</th><th class="n">Tak terkelola</th><th>TPA (DLH 2024)</th><th>Rencana L.3 2025–2029</th><th>PSEL / RDF</th></tr></thead><tbody>' +
      TOP3.map((k) => { const r = byKab[k]; return `<tr class="clk" data-kab="${esc(k)}"><td><b>${esc(k)}</b></td><td class="n">${f(r.tak_terkelola26_tpd)} t/hari<br><span class="muted">${f(r.porsi_tak_terkelola_prov_pct)}% provinsi</span></td><td style="white-space:normal">${(r.tpa_daftar || []).map((t) => `${esc(t.nama)} (${f(t.luas_ha)} ha): ${esc(t.operasi_aktual)}`).join('<br>')}${r.beda_label_sipsn26_vs_aktual_dlh24 ? `<br><span class="tag t-o">SIPSN: ${esc(r.tpa_sipsn26)}</span>` : ''}</td><td>${f(r.rencana_tps3r_baru, 0)} TPS3R + ${f(r.rencana_tpst, 0)} TPST</td><td style="white-space:normal">PSEL: ${esc(r.status_psel_wte)}<br>RDF: ${esc(r.status_rdf === '-' ? 'tidak ada data' : r.status_rdf)}</td></tr>`; }).join('') + '</tbody>';

    const actors = [
      ['Pemkot Bandar Lampung', 'R1, R2 (TPA Bakung), R4'],
      ['Pemkab Lampung Tengah dan Lampung Timur', 'R1, R2, R4'],
      ['Pemkab lain di K3 (open dumping)', 'R2, R4'],
      ['Pemkab K2 (berlabel controlled landfill)', 'R2: sesuaikan operasi dengan label; R4'],
      ['DLH Provinsi Lampung', 'R3; koordinasi R1; pakai dashboard ini sebagai alat pantau'],
      ['KLH (SIPSN)', `R3: validasi label TPA dan angka ${LAMSEL}`],
      ['Kampus dan masyarakat', `R3: sampling timbulan; bank sampah di daerah dengan 0 unit aktif (${joinID(zeroBsu)})`],
    ];
    $('#tblActors').innerHTML = '<thead><tr><th>Pemangku kepentingan</th><th>Rekomendasi utama</th></tr></thead><tbody>' + actors.map((a) => `<tr><td style="white-space:normal"><b>${esc(a[0])}</b></td><td style="white-space:normal">${esc(a[1])}</td></tr>`).join('') + '</tbody>';
  }

  // ---------------------------------------------------------------- data & metode
  function renderData() {
    const src = [
      ['SIPSN — Kementerian Lingkungan Hidup/BPLH, data terverifikasi update 2026', 'https://sampahnasional.kemenlh.go.id/', `Timbulan, % terkelola, jenis TPA, RIPS, bank sampah, MRF, PSEL/RDF; ${nKabNas} entri kab/kota di ${D.provinsi.length} provinsi untuk peringkat nasional.`],
      ['Keputusan Gubernur Lampung No. G/146/V.10/HK/2025 (Peta Jalan Penuntasan Pengelolaan Sampah)', 'https://jdih.lampungprov.go.id/product-hukum/provinsi/11349/pdf/peta-jalan-%28roadmap%29-rencana-aksi-kolaborasi-akselerasi-penuntasan-pengelolaan-sampah-provinsi-lampung-tahun-2025-2026', 'Tabel 2.1 (KLH 2023), 2.2 (DLH 2023), 2.3 (kondisi TPA 2024), Lampiran L.3 (rencana fasilitas).'],
      ['BPS Provinsi Lampung — tabel resmi', 'https://lampung.bps.go.id/', 'Penduduk dan kepadatan 2025, % penduduk miskin 2025, PDRB per kapita ADHB 2025 (angka sangat sementara).'],
      ['DLH Provinsi Lampung — laman Grafik Timbulan, Pengurangan, dan Penanganan Sampah', 'https://dlh.lampungprov.go.id/pages/grafik-penanganan-sampah', 'Total provinsi 2020–2022 (ton/tahun dan %). Laman kini hanya dapat dibuka dari jaringan intra Pemprov; angka dibaca dari salinan indeks mesin pencari dan diuji aritmetika (9/9 cocok).'],
    ['Peraturan Presiden No. 12 Tahun 2025 tentang RPJMN 2025–2029 (target 100% sampah terkelola 2029), via siaran pers KLH/BPLH', 'https://kemenlh.go.id/news/detail/indonesia-bersih-2029-klhbplh-pacu-pengelolaan-sampah-100', 'Dasar target 100% terkelola pada 2029.'],
    ['geoBoundaries IDN ADM2 (sumber: BPS, WFP, OCHA ROAP; CC BY 3.0 IGO)', 'https://www.geoboundaries.org/', 'Batas kabupaten/kota untuk peta 2D dan 3D (2020), indikatif.'],
      ['UU No. 18 Tahun 2008 tentang Pengelolaan Sampah', 'https://peraturan.go.id/files/UU%2018%20Tahun%202008.pdf', 'Dasar hukum penutupan TPA open dumping (Pasal 44).'],
      ['SNI 19-3964-1994: Metode pengambilan dan pengukuran contoh timbulan dan komposisi sampah perkotaan', 'https://lmsspada.kemdikbud.go.id/mod/resource/view.php?id=58425', 'Dasar rekomendasi pengukuran timbulan.'],
    ];
    $('#srcList').innerHTML = src.map(([t, u, d]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a><br><span class="muted">${esc(d)}</span></li>`).join('');
    $('#srcNote').innerHTML = `Semua sumber diakses ${esc(M.tanggal_akses_data)}. Rincian cara pengambilan dan uji tiap tabel ada di <a href="analisis/SUMBER_DATA.md">SUMBER_DATA.md</a>.`;
    const dl = [
      ['data/dashboard_kabkota.csv', 'Tabel utama 15 kab/kota'], ['data/dashboard_keandalan_data.csv', 'Keandalan data'], ['data/dashboard_pareto.csv', 'Pareto'],
      ['data/dashboard_simulasi_skenario.csv', 'Skenario'], ['data/analisis_korelasi_spearman.csv', 'Korelasi'], ['data/peringkat_provinsi_sipsn2026.csv', 'Peringkat 38 provinsi'],
      ['data/tren_capaian_provinsi.csv', 'Tren capaian 2020–2026'], ['data/kamus_data.csv', 'Kamus data'], ['data/lampung_kabkota_geoboundaries2020.geojson', 'Batas wilayah (GeoJSON)'],
      ['analisis/analisis_sampah_lampung.ipynb', 'Notebook analisis'], ['analisis/REPORT.md', 'Laporan analisis'], ['media/timelapse_sampah_lampung_2020_2029.mp4', 'Video timelapse (MP4)'],
    ];
    $('#dlList').innerHTML = dl.map(([h, t]) => `<a href="${h}" download>${esc(t)}</a>`).join('');
    $('#tblKamus').innerHTML = '<thead><tr><th>Kolom</th><th>Label</th><th>Definisi</th><th>Satuan</th><th>Tahun</th><th>Sumber</th></tr></thead><tbody>' +
      D.kamus.map((k) => `<tr><td><code>${esc(k.kolom)}</code></td><td>${esc(k.label_dashboard)}</td><td style="white-space:normal">${esc(k.definisi)}</td><td>${esc(k.satuan)}</td><td>${esc(k.tahun)}</td><td style="white-space:normal">${esc(k.sumber)}</td></tr>`).join('') + '</tbody>';
    $('#tblUji').innerHTML = '<thead><tr><th>Set variabel</th><th class="n">k</th><th class="n">Silhouette</th><th class="n">ARI Ward vs K-Means</th><th class="n">LOO ARI rata-rata</th><th class="n">ARI vs set A</th></tr></thead><tbody>' +
      D.uji_klaster.map((u) => `<tr><td>${esc(u.set_variabel)}</td><td class="n">${u.k}</td><td class="n">${f(u.silhouette, 3)}</td><td class="n">${f(u.ARI_ward_kmeans, 2)}</td><td class="n">${f(u.LOO_ARI_mean, 2)}</td><td class="n">${f(u.ARI_vs_set_A, 2)}</td></tr>`).join('') + '</tbody>';
  }

  // ---------------------------------------------------------------- profil daerah
  function profileHTML(k) {
    const r = byKab[k];
    const tot = calc.tak(ALL);
    const rankTak = ORDER.indexOf(k) + 1;
    const stat = (l, v, n) => `<div class="stat"><div class="stat-l">${l}</div><div class="stat-v">${v}</div>${n ? `<div class="stat-n">${n}</div>` : ''}</div>`;
    const stats = [
      stat('Timbulan 2026', `${f(r.timbulan26_tpd)} t/hari`, `${f(r.timbulan_kg_kapita_hari, 2)} kg/orang/hari`),
      stat('Sampah terkelola 2026', `<span style="background:${P.teal};padding:0 4px;border-radius:4px">${f(r.terkelola26_pct)}%</span>`, `rata-rata provinsi ${V.pct26}%`),
      stat('Sampah tak terkelola', `<span style="color:${P.orange}">${f(r.tak_terkelola26_tpd)} t/hari</span>`, `${f((r.tak_terkelola26_tpd / tot) * 100)}% provinsi · urutan ${rankTak} dari ${V.n_kab}`),
      stat('Capaian 2023: KLH vs DLH', `${f(r.terkelola23_klh_pct)}% vs ${f(r.terkelola23_dlh_pct)}%`, `selisih ${f(r.selisih_dlh_vs_klh23_pp)} poin · ${esc(r.status_verifikasi_dlh)}`),
      stat('Penduduk 2025', `${f(r.penduduk25_ribu)} ribu`, `${f(r.kepadatan25_jiwa_km2, 0)} jiwa/km²`),
      stat('% penduduk miskin 2025', `${f(r.miskin25_pct, 2)}%`, `PDRB per kapita Rp${f(r.pdrb_kapita25_juta, 1)} juta`),
      stat('Bank sampah unit aktif', `${f(r.bsu_aktif, 0)} unit`, `${f(r.bsu_aktif_per100rb, 2)} per 100 ribu penduduk · MRF aktif: ${r.mrf_aktif == null ? 'tidak dilaporkan' : f(r.mrf_aktif, 0)}`),
      stat('Status RIPS', esc(r.status_rips), `PSEL: ${esc(r.status_psel_wte)} · RDF: ${esc(r.status_rdf === '-' ? 'tidak ada data' : r.status_rdf)}`),
    ].join('');
    const tpa = (r.tpa_daftar || []).map((t) => `<tr><td>${esc(t.nama)}</td><td class="n">${f(t.luas_ha)} ha</td><td>${esc(t.jenis_dokumen)}</td><td><span class="tag ${/open/i.test(t.operasi_aktual) ? 't-o' : 't-t'}">${esc(t.operasi_aktual)}</span></td></tr>`).join('');
    const acts = [];
    if (TOP3.includes(k)) acts.push(`<b>R1 · Daerah prioritas.</b> Menanggung ${f((r.tak_terkelola26_tpd / tot) * 100)}% sampah tak terkelola provinsi.`);
    const odT = (r.tpa_daftar || []).filter((t) => /open/i.test(t.operasi_aktual)).map((t) => t.nama);
    if (odT.length) acts.push(`<b>R2 · Naik kelas TPA.</b> ${esc(joinID(odT))} masih beroperasi open dumping (DLH 2024).`);
    else acts.push('<b>R2 · Jaga standar TPA.</b> TPA tercatat beroperasi sebagai controlled landfill (DLH 2024).');
    if (r.beda_label_sipsn26_vs_aktual_dlh24) acts.push(`<b>R3 · Koreksi label.</b> SIPSN 2026 mencatat ${esc(r.tpa_sipsn26)}, sedangkan DLH 2024 mencatat operasi open dumping.`);
    else if (r.tpa_beda_dokumen_vs_aktual) acts.push('<b>R3 · Dokumen vs lapangan.</b> Jenis TPA di dokumen berbeda dari metode operasional aktual (DLH 2024).');
    if (r.timbulan_faktor_standar) acts.push(`<b>R3 · Ukur timbulan.</b> ${f(r.timbulan_kg_kapita_hari, 2)} kg/orang/hari berada di kisaran faktor seragam; lakukan sampling SNI 19-3964-1994.`);
    if (r.flag_anomali_data) acts.push('<b>R3 · Verifikasi angka.</b> Capaian berbeda lebih dari 30 poin antarsumber atau antartahun; tafsirkan dengan hati-hati.');
    if (ripsSah(r)) acts.push('<b>R4 · RIPS sudah disahkan.</b> Pastikan dijalankan.');
    else if (ripsDoc(r)) acts.push(`<b>R4 · Sahkan RIPS.</b> Status: ${esc(r.status_rips)}; masuk jalur cepat pengesahan.`);
    else acts.push(`<b>R4 · Susun RIPS.</b> Status: ${esc(r.status_rips)}.`);
    if (r.bsu_aktif === 0) acts.push('Belum ada bank sampah unit aktif yang tercatat di SIPSN.');
    acts.push(`Rencana Kepgub (Lampiran L.3, 2025–2029): ${f(r.rencana_tps3r_baru, 0)} TPS3R baru dan ${f(r.rencana_tpst, 0)} TPST.`);
    return `<div class="stats">${stats}</div><h4>TPA (kondisi 2024, DLH Provinsi)</h4><div class="tw"><table><thead><tr><th>TPA</th><th class="n">Luas</th><th>Dokumen</th><th>Operasi aktual</th></tr></thead><tbody>${tpa}</tbody></table></div>
      <h4>Langkah yang disarankan</h4><ul class="acts">${acts.map((a) => `<li>${a}</li>`).join('')}</ul>
      <p class="muted" style="font-size:12px;margin-top:14px">Sumber: SIPSN KLH 2026; Kepgub Lampung G/146/V.10/HK/2025; BPS Lampung 2025.</p>`;
  }
  function badgesHTML(k) {
    const r = byKab[k]; const kk = klKey(r.klaster);
    return `<span class="tag t-m">${esc(r.tipe)}</span><span class="tag" style="background:${KL[kk].color}22;box-shadow:inset 0 0 0 1px ${KL[kk].color};color:${P.ink}">${esc(r.klaster)}</span>` +
      (TOP3.includes(k) ? '<span class="tag t-b">Prioritas R1</span>' : '') + (r.flag_anomali_data ? '<span class="tag t-o">Perlu verifikasi data</span>' : '');
  }
  function openProfile(k) {
    S.selected = k;
    $('#dTitle').textContent = byKab[k].kab;
    $('#dBadges').innerHTML = badgesHTML(k);
    $('#dBody').innerHTML = profileHTML(k);
    $('#drawer').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('open');
    $('#selKab').value = k;
    renderHighlights();
    $('#dClose').focus({ preventScroll: true });
  }
  function closeProfile() {
    $('#drawer').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('open');
    S.selected = null; $('#selKab').value = ''; renderHighlights();
  }
  function step(d) { const i = ORDER.indexOf(S.selected); if (i >= 0) openProfile(ORDER[(i + d + ORDER.length) % ORDER.length]); }

  // ---------------------------------------------------------------- kartu grafik: tab Grafik/Tabel, unduh, bagikan, layar penuh
  const ICON = {
    chart: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 13.5h11M4 11V7M7 11V4M10 11V8M13 11V5.5"/></svg>',
    cube: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M8 1.8 13.5 5v6L8 14.2 2.5 11V5zM8 8.2 13.5 5M8 8.2 2.5 5M8 8.2v6"/></svg>',
    map: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1.8 4 6 2.3l4 1.7 4.2-1.7v9.7L10 13.7 6 12l-4.2 1.7zM6 2.3V12M10 4v9.7"/></svg>',
    table: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1"/><path d="M2 6.5h12M2 9.8h12M6.5 6.5V13"/></svg>',
    down: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M8 2v8m-3.5-3.5L8 10l3.5-3.5M2.5 13.5h11"/></svg>',
    image: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1"/><circle cx="6" cy="6.6" r="1.2"/><path d="m2.5 12 3.8-3.6 2.6 2.4 2-1.8L13.5 12"/></svg>',
    share: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="3.8" r="1.8"/><circle cx="4" cy="8" r="1.8"/><circle cx="12" cy="12.2" r="1.8"/><path d="m5.6 7.1 4.8-2.4M5.6 8.9l4.8 2.4"/></svg>',
    full: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>',
    play: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx=".6"/><rect x="9.3" y="2.5" width="3.2" height="11" rx=".6"/></svg>',
  };
  const n4 = (x) => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x);
  const ya = (b) => (b ? 'ya' : 'tidak');
  // Setiap tabel memakai angka yang sama dengan grafiknya (bukan salinan terpisah)
  const TABLES = {
    ch3d: () => { const Y = YEAR[S.year3d]; return { title: `Menara sampah per daerah, ${S.year3d} (${Y.src})`, cols: ['Daerah', 'Tahun', 'Timbulan (t/hari)', '% terkelola', 'Terkelola (t/hari)', 'Tak terkelola (t/hari)', 'TPA aktual (DLH 2024)', 'Klaster'], dec: { 2: 1, 3: 1, 4: 1, 5: 1 },
      rows: calc.viewRows().map((r) => [r.kab, String(S.year3d), Y.h(r), Y.p(r), (Y.h(r) * Y.p(r)) / 100, (Y.h(r) * (100 - Y.p(r))) / 100, isODactual(r) ? 'Open dumping' : 'Controlled landfill', r.klaster]).sort((a, b) => b[5] - a[5]) }; },
    minis: () => ({ title: 'Empat kondisi per daerah', cols: ['Daerah', '% terkelola 2026', 'Operasi TPA aktual (DLH 2024)', 'Status RIPS (SIPSN 2026)', 'Bank sampah aktif per 100 ribu'], dec: { 1: 1, 4: 2 },
      rows: calc.viewRows().map((r) => [r.kab, r.terkelola26_pct, isODactual(r) ? 'Open dumping' : 'Controlled landfill', r.status_rips, r.bsu_aktif_per100rb]) }),
    chPareto: () => { const prov = calc.provRows(); const tot = calc.tak(prov); let c = 0; return { title: 'Sampah tak terkelola per daerah, 2026', cols: ['Urutan', 'Daerah', 'Tak terkelola (t/hari)', 'Porsi provinsi (%)', 'Kumulatif (%)'], dec: { 0: 0, 2: 1, 3: 1, 4: 1 },
      rows: [...calc.viewRows()].sort((a, b) => b.tak_terkelola26_tpd - a.tak_terkelola26_tpd).map((r, i) => { c += r.tak_terkelola26_tpd; return [i + 1, r.kab, r.tak_terkelola26_tpd, (r.tak_terkelola26_tpd / tot) * 100, (c / tot) * 100]; }) }; },
    chTrend: () => { const d = trendData(); return { title: `Capaian pengelolaan sampah Provinsi Lampung, ${TL_MIN}–${YT}`, cols: ['Tahun', 'Seri', '% terkelola', 'Jenis', 'Sumber'], dec: { 2: 1 },
      rows: [...D.tren.dlh.map((t) => [String(t.tahun), 'Versi DLH (jumlah kab/kota)', t.terkelola_pct, 'angka resmi', t.sumber]),
        [String(Y0), 'Versi KLH, 15 daerah', d.all[0][1], 'angka resmi', YEAR[Y0].src], [String(Y0), 'Versi KLH, tanpa Lampung Selatan', d.exl[0][1], 'angka resmi', YEAR[Y0].src],
        [String(Y1), 'SIPSN, 15 daerah', d.all[1][1], 'angka resmi', YEAR[Y1].src], [String(Y1), 'SIPSN, tanpa Lampung Selatan', d.exl[1][1], 'angka resmi', YEAR[Y1].src],
        [String(YT), 'Target RPJMN', TARGET, 'target', 'Perpres 12/2025 (RPJMN 2025–2029)'], [String(YT), `Jika laju ${Y0}–${Y1} berlanjut`, d.p26 + d.h * (YT - Y1), 'proyeksi aritmetika', 'dihitung tim']] }; },
    chSlope: () => ({ title: `Capaian per daerah, ${Y0} (versi KLH) vs ${Y1} (SIPSN)`, cols: ['Daerah', `% terkelola ${Y0}`, `% terkelola ${Y1}`, 'Perubahan (poin)'], dec: { 1: 1, 2: 1, 3: 1 },
      rows: calc.viewRows().map((r) => [r.kab, r.terkelola23_klh_pct, r.terkelola26_pct, r.terkelola26_pct - r.terkelola23_klh_pct]).sort((a, b) => b[3] - a[3]) }),
    chRank: () => { const lp = calc.pct26(calc.provRows()); return { title: 'Peringkat 38 provinsi, % sampah terkelola 2026', cols: ['Peringkat', 'Provinsi', '% terkelola', 'Entri kab/kota'], dec: { 0: 0, 2: 1, 3: 0 },
      rows: D.provinsi.map((q) => [q.provinsi, q.provinsi === 'Lampung' ? lp : q.pct_terkelola, q.n]).sort((a, b) => b[1] - a[1]).map((x, i) => [i + 1, ...x]) }; },
    chDumbbell: () => ({ title: 'Dua versi capaian 2023', cols: ['Daerah', '% terkelola versi DLH', '% terkelola versi KLH', 'Selisih (poin)', 'Verifikasi DLH'], dec: { 1: 1, 2: 1, 3: 1 },
      rows: [...calc.viewRows()].sort((a, b) => b.selisih_dlh_vs_klh23_pp - a.selisih_dlh_vs_klh23_pp).map((r) => [r.kab, r.terkelola23_dlh_pct, r.terkelola23_klh_pct, r.selisih_dlh_vs_klh23_pp, r.status_verifikasi_dlh]) }),
    chKapita: () => ({ title: 'Timbulan per kapita, 2026', cols: ['Daerah', 'kg/orang/hari', 'Timbulan (t/hari)', 'Penduduk 2025 (ribu)', 'Di kisaran faktor seragam'], dec: { 1: 3, 2: 1, 3: 1 },
      rows: [...calc.viewRows()].sort((a, b) => b.timbulan_kg_kapita_hari - a.timbulan_kg_kapita_hari).map((r) => [r.kab, r.timbulan_kg_kapita_hari, r.timbulan26_tpd, r.penduduk25_ribu, ya(r.timbulan_faktor_standar)]) }),
    chForest: () => ({ title: 'Korelasi Spearman dengan % terkelola 2026', cols: ['Faktor', 'Sampel', 'ρ', 'IK 95% bawah', 'IK 95% atas', 'p'], dec: { 2: 2, 3: 2, 4: 2, 5: 3 },
      rows: D.korelasi.map((k) => [k.variabel, k.sampel, k.rho_spearman, k.CI95_lo, k.CI95_hi, k.p]) }),
    chScatter: () => TABLES.ch3dCluster(),
    ch3dCluster: () => ({ title: 'Tipe daerah, 2026', cols: ['Daerah', 'Klaster', 'Kepadatan (jiwa/km²)', '% terkelola', 'Tak terkelola (t/hari)'], dec: { 2: 0, 3: 1, 4: 1 },
      rows: calc.viewRows().map((r) => [r.kab, r.klaster, r.kepadatan25_jiwa_km2, r.terkelola26_pct, r.tak_terkelola26_tpd]) }),
    chSim: () => { const t = S.sim; return { title: 'Hasil simulasi per daerah', cols: ['Daerah', '% terkelola 2026', '% terkelola simulasi', 'Tambahan terkelola (t/hari)'], dec: { 1: 1, 2: 1, 3: 1 },
      rows: calc.provRows().map((r) => [r.kab, r.terkelola26_pct, calc.simRow(r, t), (r.timbulan26_tpd * (calc.simRow(r, t) - r.terkelola26_pct)) / 100]).sort((a, b) => b[3] - a[3]) }; },
    ch3dSim: () => TABLES.chSim(),
    chScen: () => { const rows = calc.provRows(); return { title: 'Capaian provinsi per skenario', cols: ['Skenario', 'Capaian provinsi (%)'], dec: { 1: 1 },
      rows: PRESETS.map((q) => [q.label, calc.simProv(rows, q.t)]).concat([['Pengaturan Anda', calc.simProv(rows, S.sim)]]) }; },
    ch3dSurface: () => ({ title: `Lanskap kebijakan (target open dumping ${f(S.sim.od)}%)`, cols: ['Target 3 prioritas (%)', 'Minimal semua daerah (%)', 'Capaian provinsi (%)'], dec: { 0: 0, 1: 0, 2: 1 },
      rows: surfaceData(calc.provRows(), S.sim.od || 0) }),
  };
  const cellFmt = (v, d) => (d != null && typeof v === 'number' ? f(v, d) : esc(v == null ? '–' : v));
  function tableHTML(id, sortCol, sortDir) {
    const t = TABLES[id](); const rows = [...t.rows];
    if (sortCol != null) rows.sort((a, b) => { const x = a[sortCol], y = b[sortCol]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'id')) * sortDir; });
    const dec = t.dec || {}; const isN = (i) => i in dec;
    return `<div class="ttl">${esc(t.title)} · ${rows.length} baris · klik judul kolom untuk mengurutkan</div><table><thead><tr>${t.cols.map((c, i) => `<th class="${isN(i) ? 'n' : ''}" data-col="${i}" style="cursor:pointer">${esc(c)}${sortCol === i ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr${byKab[r[0]] ? ` class="clk" data-kab="${esc(r[0])}"` : ''}>${r.map((v, i) => `<td class="${isN(i) ? 'n' : ''}">${i === 0 && byKab[v] ? `<b>${esc(v)}</b>` : cellFmt(v, dec[i])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
  function csvOf(id) {
    const t = TABLES[id](); const q = (v) => { const s = String(n4(v) == null ? '' : n4(v)); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return '﻿' + [t.cols.map(q).join(','), ...t.rows.map((r) => r.map(q).join(','))].join('\n') + `\n# Sumber: ${t.title}. Diangkut, Bukan Dikelola — Tim Tree Frog (2026).\n`;
  }
  function download(name, href) { const a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  function chartImage(id) {
    // Kembalikan Promise<HTMLCanvasElement> berisi grafik saja
    return new Promise((resolve, reject) => {
      const ec = gl[id] || charts[id];
      if (id === 'minis') { Promise.all(['mPct', 'mTpa', 'mRips', 'mBsu'].map(chartImage)).then((cs) => { const w = cs[0].width, h = cs[0].height; const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); cs.forEach((im, i) => x.drawImage(im, (i % 2) * w, Math.floor(i / 2) * h)); resolve(c); }, reject); return; }
      if (!ec) { reject(new Error('grafik belum ada')); return; }
      let url;
      try { url = ec.getDataURL({ type: gl[id] ? 'png' : 'svg', pixelRatio: 2, backgroundColor: '#ffffff' }); } catch (e) { reject(e); return; }
      const img = new Image();
      img.onload = () => { const el = ec.getDom(); const c = document.createElement('canvas'); c.width = el.clientWidth * 2; c.height = el.clientHeight * 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); resolve(c); };
      img.onerror = reject; img.src = url;
    });
  }
  function wrapText(ctx, text, maxW) { const words = String(text).split(/\s+/); const lines = []; let cur = ''; words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; }
  function savePNG(fig) {
    const id = fig.dataset.chart;
    const title = fig.querySelector('.gc-title').textContent.replace(/\s+/g, ' ').trim();
    const sub = (fig.querySelector('.gc-sub') || { textContent: '' }).textContent.trim();
    const src = fig.querySelector('.gc-foot p').textContent.replace(/\s+/g, ' ').replace(/ – Pelajari data ini.*/, '').trim();
    return chartImage(id).then((im) => {
      const W = Math.max(im.width, 1400), pad = 48; const c = document.createElement('canvas'); const x = c.getContext('2d');
      x.font = '600 44px Newsreader, Georgia, serif'; const tl = wrapText(x, title, W - pad * 2 - 200);
      x.font = '26px "IBM Plex Sans", Arial, sans-serif'; const sl = wrapText(x, sub, W - pad * 2); const fl = wrapText(x, src, W - pad * 2);
      const H = pad + tl.length * 54 + 10 + sl.length * 36 + 24 + im.height * (W - pad * 2) / im.width + 28 + fl.length * 34 + 40 + pad;
      c.width = W; c.height = Math.ceil(H); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      let y = pad + 40; x.fillStyle = P.ink; x.font = '600 44px Newsreader, Georgia, serif'; tl.forEach((l) => { x.fillText(l, pad, y); y += 54; });
      x.fillStyle = P.ink; x.fillRect(W - pad - 190, pad, 190, 44); x.fillStyle = '#d4ff00'; x.font = '700 19px Archivo, Arial, sans-serif'; x.fillText('DIANGKUT, BUKAN', W - pad - 176, pad + 20); x.fillText('DIKELOLA', W - pad - 176, pad + 39);
      y += 4; x.fillStyle = P.ink2; x.font = '26px "IBM Plex Sans", Arial, sans-serif'; sl.forEach((l) => { x.fillText(l, pad, y); y += 36; });
      y += 12; const ih = im.height * (W - pad * 2) / im.width; x.drawImage(im, pad, y, W - pad * 2, ih); y += ih + 30;
      x.fillStyle = '#dfe5ee'; x.fillRect(pad, y - 14, W - pad * 2, 2);
      x.fillStyle = P.ink3; x.font = '24px "IBM Plex Sans", Arial, sans-serif'; fl.forEach((l) => { y += 30; x.fillText(l, pad, y); });
      y += 36; x.fillText(`Tim ${M.tim} · ${M.kampus} · Diangkut, Bukan Dikelola (2026)`, pad, y);
      download(`${slug(title)}.png`, c.toDataURL('image/png'));
    });
  }
  function flash(btn, txt) { const old = btn.innerHTML; btn.classList.add('done'); btn.innerHTML = txt; setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = old; }, 1600); }
  function copyText(s) { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s); const t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) { /* abaikan */ } t.remove(); return Promise.resolve(); }
  function setView(fig, view) {
    const id = fig.dataset.chart; S.views[id] = view;
    fig.dataset.view = view;
    fig.querySelectorAll('.gc-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.view === view)));
    const tw = fig.querySelector('.gc-table');
    if (view === 'table') { tw.innerHTML = tableHTML(id, tw._sc, tw._sd || 1); }
  }
  function refreshTables() { document.querySelectorAll('.gc[data-view="table"]').forEach((fig) => { const tw = fig.querySelector('.gc-table'); tw.innerHTML = tableHTML(fig.dataset.chart, tw._sc, tw._sd || 1); }); }
  function initCards() {
    document.querySelectorAll('figure.gc[data-chart]').forEach((fig, i) => {
      const id = fig.dataset.chart; if (!fig.id) fig.id = `g-${id}`;
      const isGL = fig.dataset.mode === 'gl';
      const tabs = fig.querySelector('.gc-tabs');
      const main = id === 'minis' ? ['map', 'Peta'] : isGL ? ['cube', '3D'] : ['chart', 'Grafik'];
      tabs.innerHTML = `<button type="button" role="tab" data-view="chart" aria-selected="true">${ICON[main[0]]}${main[1]}</button>` + (TABLES[id] ? `<button type="button" role="tab" data-view="table" aria-selected="false">${ICON.table}Tabel</button>` : '');
      const body = fig.querySelector('.gc-body');
      const tw = document.createElement('div'); tw.className = 'gc-table'; body.appendChild(tw);
      tabs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setView(fig, b.dataset.view); });
      tw.addEventListener('click', (e) => { const th = e.target.closest('th[data-col]'); if (!th) return; const c = +th.dataset.col; tw._sd = tw._sc === c ? -(tw._sd || 1) : c in (TABLES[id]().dec || {}) ? -1 : 1; tw._sc = c; tw.innerHTML = tableHTML(id, c, tw._sd); });
      const act = document.createElement('div'); act.className = 'gc-act';
      act.innerHTML = (TABLES[id] ? `<button type="button" data-act="csv" title="Unduh tabel CSV">${ICON.down}<span class="t">CSV</span></button>` : '') +
        `<button type="button" data-act="png" title="Unduh gambar PNG">${ICON.image}<span class="t">Gambar</span></button><button type="button" data-act="share" title="Salin tautan ke grafik ini">${ICON.share}<span class="t">Bagikan</span></button><button type="button" data-act="full" title="Layar penuh">${ICON.full}<span class="t">Layar penuh</span></button>`;
      fig.querySelector('.gc-foot').appendChild(act);
      act.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const title = fig.querySelector('.gc-title').textContent.replace(/\s+/g, ' ').trim();
        if (b.dataset.act === 'csv') { download(`${slug(title)}.csv`, 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvOf(id))); flash(b, `${ICON.down}<span class="t">Terunduh</span>`); }
        if (b.dataset.act === 'png') savePNG(fig).then(() => flash(b, `${ICON.image}<span class="t">Terunduh</span>`), (err) => { console.warn('PNG gagal', err); flash(b, 'Gagal'); });
        if (b.dataset.act === 'share') { const u = /^https?:/.test(location.protocol) ? location.href.split('#')[0] + '#' + fig.id : '#' + fig.id; copyText(u).then(() => flash(b, `${ICON.share}<span class="t">Tautan disalin</span>`)); }
        if (b.dataset.act === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else if (fig.requestFullscreen) fig.requestFullscreen(); }
      });
    });
    document.addEventListener('fullscreenchange', () => setTimeout(() => { Object.values(charts).forEach((c) => c.resize()); Object.values(gl).forEach((c) => c.resize()); if (charts.chSlope) renderSlope(); }, 120));
  }

  // ---------------------------------------------------------------- timeline & tombol putar
  let tlTimer = null, y3Timer = null;
  function setPlayIcon(btn, playing) { btn.innerHTML = playing ? ICON.pause : ICON.play; btn.setAttribute('aria-label', playing ? 'Jeda' : btn.dataset.label); }
  function stopTrend() { clearInterval(tlTimer); tlTimer = null; setPlayIcon($('#playTrend'), false); }
  function playTrend() {
    if (tlTimer) { stopTrend(); return; }
    if (S.tlYear >= YT) S.tlYear = TL_MIN - 1;
    setPlayIcon($('#playTrend'), true);
    const step = () => { S.tlYear += 1; renderTrend(); refreshTables(); if (S.tlYear >= YT) stopTrend(); };
    step(); tlTimer = setInterval(step, 1100);
  }
  function setYear3d(y) { S.year3d = y; renderHero3D(); refreshTables(); }
  function play3d() {
    const b = $('#play3d');
    if (y3Timer) { clearTimeout(y3Timer); y3Timer = null; setPlayIcon(b, false); return; }
    setPlayIcon(b, true); setYear3d(Y0);
    y3Timer = setTimeout(() => { setYear3d(Y1); y3Timer = setTimeout(() => { y3Timer = null; setPlayIcon(b, false); }, 1200); }, 2200);
  }
  function buildTimelines() {
    const tk = $('#ticksTrend'); const n = YT - TL_MIN;
    tk.innerHTML = Array.from({ length: n + 1 }, (_, i) => { const y = TL_MIN + i; const k = yrKind(y); const show = !narrow('chTrend') || [TL_MIN, Y0, Y1, YT].includes(y); return `<span class="${k === 'd' ? 'd' : k === 't' ? 't' : ''}" style="left:${(i / n) * 100}%">${show ? y : ''}</span>`; }).join('');
    $('#playTrend').dataset.label = $('#playTrend').getAttribute('aria-label'); setPlayIcon($('#playTrend'), false);
    $('#playTrend').addEventListener('click', playTrend);
    $('#rngTrend').addEventListener('input', (e) => { stopTrend(); S.tlYear = +e.target.value; renderTrend(); refreshTables(); });
    $('#yr3d').innerHTML = [Y0, Y1].map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === S.year3d}">${y}</button>`).join('');
    $('#yr3d').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (y3Timer) { clearTimeout(y3Timer); y3Timer = null; setPlayIcon($('#play3d'), false); } setYear3d(+b.dataset.y); });
    $('#play3d').dataset.label = $('#play3d').getAttribute('aria-label'); setPlayIcon($('#play3d'), false);
    $('#play3d').addEventListener('click', play3d);
  }

  // ---------------------------------------------------------------- kutipan, info data, kaki halaman
  function renderMeta() {
    const url = /^https?:/.test(location.protocol) && !/127\.0\.0\.1|localhost/.test(location.host) ? location.href.split(/[?#]/)[0] : '';
    $('#dek').textContent = M.subjudul;
    $('#updated').textContent = `Data diakses ${M.tanggal_akses_data}; dashboard dibangun ${M.dibangun}.`;
    const ttl = `${M.judul}: ${M.subjudul}`;
    $('#citePlain').innerHTML = `Tim ${esc(M.tim)} (2026). <i>${esc(ttl)}</i>. Dashboard data interaktif, ${esc(M.kampus)}. Data diakses ${esc(M.tanggal_akses_data)}.${url ? ` Tersedia di ${esc(url)}.` : ''}`;
    $('#citeBib').textContent = `@misc{treefrog2026sampahlampung,\n  author       = {{Tim ${M.tim}}},\n  title        = {${ttl}},\n  year         = {2026},\n  howpublished = {Dashboard data interaktif},\n  organization = {${M.kampus}},\n  note         = {Data: SIPSN KLH 2026; Kepgub Lampung G/146/V.10/HK/2025; DLH Provinsi Lampung; BPS Provinsi Lampung; diakses ${M.tanggal_akses_data}}${url ? `,\n  url          = {${url}}` : ''}\n}`;
    document.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', () => copyText($('#' + b.dataset.copy).textContent).then(() => { b.classList.add('done'); b.textContent = 'Tersalin'; setTimeout(() => { b.classList.remove('done'); b.textContent = b.dataset.copy === 'citeBib' ? 'Salin BibTeX' : 'Salin kutipan'; }, 1600); })));
    const tot26 = calc.timbulan(ALL);
    const ki = [
      ['Sumber utama', 'SIPSN KLH (data terverifikasi update 2026)'], ['Sumber pendukung', 'Kepgub Lampung G/146/V.10/HK/2025; DLH Provinsi; BPS Lampung; geoBoundaries'],
      ['Data diakses', M.tanggal_akses_data], ['Rentang tahun', `${TL_MIN}–${Y1} (per daerah: ${Y0} dan ${Y1}); target ${YT}`],
      ['Cakupan', `${V.n_kab} kabupaten/kota; ${V.nprov} provinsi untuk peringkat`], ['Satuan', 'ton/hari timbulan; % timbulan yang terkelola'],
      ['Timbulan 2026', `${f(tot26)} ton/hari (${V.tak_tahun} juta ton/tahun tak terkelola)`], ['Diproses oleh', `Tim ${M.tim}, notebook dan skrip di repositori`],
    ];
    $('#keyinfo').innerHTML = ki.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#footer').innerHTML = `<div><b>${esc(M.judul)}</b>${esc(M.subjudul)}.<br>Tim ${esc(M.tim)} · ${esc(M.kampus)}<br>${esc(M.lomba)}</div>` +
      `<div><h5>Bagian</h5><ul>${[...document.querySelectorAll('.nav a')].map((a) => `<li><a href="${a.getAttribute('href')}">${esc(a.textContent.replace(/^\d+/, ''))}</a></li>`).join('')}</ul></div>` +
      `<div><h5>Data</h5><ul><li>SIPSN KLH 2026</li><li>Kepgub Lampung G/146/V.10/HK/2025</li><li>DLH Provinsi Lampung (2020–2022)</li><li>BPS Provinsi Lampung</li><li>geoBoundaries (CC BY 3.0 IGO)</li><li><a href="#kutip">Kutip karya ini</a></li></ul></div>`;
  }

  // ---------------------------------------------------------------- render & kontrol
  function renderHighlights() { renderMinis(); renderPareto(); renderDumbbell(); renderLabelTable(); renderScatter(); renderCluster3D(); renderSlope(); }
  function render() {
    renderKPIs(); renderHero3D(); renderMinis(); renderPareto(); renderTrend(); renderSlope(); renderRank(); renderDumbbell(); renderLabelTable(); renderKapita();
    renderForest(); renderScatter(); renderCluster3D(); renderKlasterTable(); renderSim(); refreshTables();
    document.querySelectorAll('#klList .kl-item').forEach((b) => { b.querySelector('.ct').textContent = calc.provRows().filter((r) => klKey(r.klaster) === b.dataset.k).length; });
  }
  function buildControls() {
    $('#klList').innerHTML = Object.keys(KL).map((k) => `<button type="button" class="kl-item" data-k="${k}" aria-pressed="true" title="${esc(D.kab.find((r) => klKey(r.klaster) === k).klaster)}"><span class="sw" style="background:${KL[k].color}"></span><span>${k} ${esc(KL[k].short)}</span><span class="ct"></span></button>`).join('');
    $('#klList').addEventListener('click', (e) => {
      const b = e.target.closest('.kl-item'); if (!b) return;
      const k = b.dataset.k;
      if (S.klaster.has(k) && S.klaster.size === 1) return; // minimal satu klaster
      S.klaster.has(k) ? S.klaster.delete(k) : S.klaster.add(k);
      b.setAttribute('aria-pressed', String(S.klaster.has(k)));
      render();
    });
    $('#tglLamsel').addEventListener('change', (e) => { S.inclLamsel = e.target.checked; render(); });
    $('#baseMode').innerHTML = Object.entries(BASE_MODES).map(([k, m]) => `<button type="button" data-m="${k}" aria-pressed="${k === S.baseMode}">${esc(m.label)}</button>`).join('');
    $('#baseMode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.baseMode = b.dataset.m; renderHero3D(); });
    document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => setCam(b.dataset.target, b.dataset.cam)));
    document.querySelectorAll('[data-cam="rotate"]').forEach((b) => { b.textContent = S.rotate[b.dataset.target] ? 'Jeda' : 'Putar'; });
    if (!HAS_GL) document.querySelectorAll('.gl-ctrl, .gl-hint, #baseMode').forEach((x) => { x.style.display = 'none'; });
    $('#selKab').innerHTML = '<option value="">Pilih kabupaten/kota</option>' + ORDER.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
    $('#selKab').addEventListener('change', (e) => (e.target.value ? openProfile(e.target.value) : closeProfile()));
    $('#dClose').addEventListener('click', closeProfile);
    $('#scrim').addEventListener('click', closeProfile);
    $('#dPrev').addEventListener('click', () => step(-1));
    $('#dNext').addEventListener('click', () => step(1));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#drawer').classList.contains('open')) closeProfile(); });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-kab]');
      if (el && !el.closest('#drawer')) { e.preventDefault(); openProfile(el.dataset.kab); }
    });
    $('#presets').innerHTML = PRESETS.map((p) => `<button type="button" data-id="${p.id}">${esc(p.label)}</button>`).join('');
    $('#presets').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const p = PRESETS.find((x) => x.id === b.dataset.id); S.preset = p.id; S.sim = { ...p.t }; renderSim();
    });
    [['rTop3', 'top3'], ['rOd', 'od'], ['rAll', 'all']].forEach(([id, key]) => $('#' + id).addEventListener('input', (e) => { S.sim[key] = +e.target.value; S.preset = null; renderSim(); }));
    const links = [...document.querySelectorAll('.nav a')];
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-35% 0px -60% 0px' });
      document.querySelectorAll('section.block').forEach((s) => io.observe(s));
    }
    links[0].classList.add('active');
  }

  function exportExtras() {
    document.querySelectorAll('#data details').forEach((d) => { d.open = true; });
    S.preset = 'S2b'; S.sim = { ...PRESETS.find((p) => p.id === 'S2b').t };
    const url = new URLSearchParams(location.search).get('url');
    $('#ringkasan').prepend(document.querySelector('.art-head'));
    const meta = document.createElement('p');
    meta.className = 'updated'; meta.style.fontStyle = 'normal';
    meta.innerHTML = url ? `Dashboard interaktif: <a href="${esc(url)}">${esc(url)}</a>` : 'Dashboard interaktif: buka <code>index.html</code> di repositori';
    $('#updated').after(meta);
    const sec = document.createElement('section');
    sec.className = 'block'; sec.id = 'profil-prioritas'; sec.dataset.export = '1';
    sec.innerHTML = '<div class="sec-head"><div class="wrap"><div class="sec-num"><b>07+</b>Profil daerah</div><h2>Profil tiga daerah <em>prioritas</em></h2><p class="lede">Di dashboard, profil ini terbuka untuk daerah mana pun dengan satu klik.</p></div></div>' +
      `<div class="wrap"><div class="grid">${TOP3.map((k) => `<div class="panel s4"><h3>${esc(k)}</h3><div style="margin:8px 0 10px;display:flex;gap:6px;flex-wrap:wrap">${badgesHTML(k)}</div>${profileHTML(k)}</div>`).join('')}</div></div>`;
    document.getElementById('rekomendasi').after(sec);
  }

  // ---------------------------------------------------------------- mode perekaman video timelapse (?timelapse=1, 1920×1080)
  // Memakai grafik dan peta 3D yang sama dengan dashboard; setiap bingkai diatur oleh scripts/render_timelapse.py.
  function timelapseMode() {
    document.body.classList.add('tlmode');
    const st = document.createElement('div'); st.id = 'tlstage';
    st.innerHTML = `<header class="tl-head"><div><div class="tl-eye"><svg width="28" height="28" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="6" fill="#0a1626"/><rect x="8" y="18" width="5" height="11" rx="1" fill="#d4ff00"/><rect x="15.5" y="11" width="5" height="18" rx="1" fill="#ff4f2b"/><rect x="23" y="7" width="5" height="22" rx="1" fill="#ff4f2b"/><rect x="23" y="22" width="5" height="7" rx="1" fill="#d4ff00"/></svg>${esc(M.judul)} · Timelapse</div>
      <h1>Sampah terkelola di Provinsi Lampung, ${TL_MIN}–${YT}</h1><p>% timbulan yang terkelola menurut angka resmi tiap tahun, dan jalur ke target RPJMN 100% pada ${YT}</p></div><div class="tl-big" id="tlBig"></div></header>
      <div class="tl-grid"><div class="tl-left"></div><div class="tl-right"><div class="tl-maphead" id="tlMapHead"></div><div class="tl-mapbox"></div><div class="tl-maplegend"><span><i style="background:${P.teal}"></i>Terkelola</span><span><i style="background:${P.orange}"></i>Tak terkelola</span><span class="g">Tinggi menara = timbulan (ton/hari)</span></div><div class="tl-veil" id="tlVeil"></div></div></div>
      <footer class="tl-foot"><div class="tl-cap" id="tlCap"></div><div class="tl-src">Sumber: DLH Provinsi Lampung (2020–2022); Kepgub Lampung G/146/V.10/HK/2025 Tabel 2.1–2.2 (2023); SIPSN KLH update 2026; target: Perpres 12/2025 (RPJMN 2025–2029). Tahun tanpa angka resmi tidak diisi. Tim ${esc(M.tim)} · ${esc(M.kampus)}</div></footer>
      <div class="tl-end" id="tlEnd"><div><div class="tl-eye">${esc(M.judul)}</div><h2><mark class="hl">${V.tak_pct}%</mark> sampah Lampung tidak terkelola (${Y1})</h2>
      <ul><li>Tiga daerah menanggung <b>${V.top3_share}%</b>: ${esc(V.top3_list)}</li><li>Dua angka resmi 2023 berselisih <b>${V.gap23} poin</b>: sampah diangkut, bukan dikelola</li><li>Target ${YT} menuntut <b>+${V.need} poin per tahun</b>, ${V.ratio} kali laju ${Y0}–${Y1}</li></ul>
      <p>Tim ${esc(M.tim)} · ${esc(M.kampus)}</p></div></div>`;
    document.body.appendChild(st);
    st.querySelector('.tl-left').appendChild(document.getElementById('chTrend'));
    st.querySelector('.tl-mapbox').appendChild(document.getElementById('ch3d'));
    Object.keys(S.rotate).forEach((k) => { S.rotate[k] = false; });
  }
  function tlCaption(y) {
    const d = trendData(); const dl = D.tren.dlh.find((t) => t.tahun === y);
    if (y === Y0) return `<b>${Y0}</b> · Dua angka resmi untuk tahun yang sama: <b>${f(DLH23.terkelola_pct)}%</b> versi DLH, tetapi hanya <b>${f(d.all[0][1])}%</b> versi KLH yang tidak menghitung TPA open dumping. Selisih ${V.gap23} poin: <i>diangkut, bukan dikelola</i>.`;
    if (dl) return `<b>${y}</b> · Versi DLH Provinsi mencatat <b>${f(dl.terkelola_pct)}%</b> sampah terkelola (pengurangan + penanganan, total provinsi).`;
    if (y > Y0 && y < Y1) return `<b>${y}</b> · Tidak ada angka resmi per tahun yang terbuka untuk publik. Peta masih menampilkan ${Y0}.`;
    if (y === Y1) return `<b>${Y1}</b> · SIPSN KLH: <b>${f(d.all[1][1])}%</b> terkelola. Tanpa angka Lampung Selatan yang belum terverifikasi: <b>${f(d.exl[1][1])}%</b>, praktis tidak bergerak sejak ${Y0}.`;
    if (y < YT) return `<b>${y}</b> · Jalur target: perlu <b>+${V.need} poin per tahun</b>. Dengan laju ${Y0}–${Y1} (+${V.hist} poin per tahun), capaian hanya sekitar ${f(d.p26 + d.h * (y - Y1))}%.`;
    return `<b>${YT}</b> · Target RPJMN: <b>${TARGET}% terkelola</b>. Peta: ilustrasi target, semua menara neon penuh (timbulan ${Y1}). Laju saat ini hanya mencapai sekitar ${f(d.p26 + d.h * (YT - Y1))}%.`;
  }
  function tlFrame(y, beta, phase) {
    if (S.tlYear !== y || S._tlPhase !== phase) {
      S.tlYear = y; S._tlPhase = phase; renderTrend();
      const map = y >= Y1 ? Y1 : Y0; S.tlTarget = phase === 'target';
      S.year3d = map; renderHero3D();
      $('#tlBig').innerHTML = `${y}<small>${yrKind(y) === 'd' ? 'angka resmi' : yrKind(y) === 't' ? 'jalur target' : 'tanpa angka resmi'}</small>`;
      $('#tlMapHead').innerHTML = y < Y0 ? 'Peta per daerah' : S.tlTarget ? `<b>Target ${YT}</b> · ilustrasi 100% terkelola` : `<b>${map}</b> · ${esc(YEAR[map].src)}`;
      $('#tlVeil').innerHTML = y < Y0 ? `<div><b>Data per daerah ${TL_MIN}–${Y0 - 1}</b><br>tidak tersedia untuk publik; DLH hanya menerbitkan total provinsi.</div>` : '';
      $('#tlVeil').style.display = y < Y0 ? 'flex' : 'none';
      $('#tlCap').innerHTML = tlCaption(y);
      $('#tlEnd').style.display = phase === 'end' ? 'flex' : 'none';
    }
    if (gl.ch3d) gl.ch3d.setOption({ geo3D: { viewControl: { autoRotate: false, animation: false, alpha: 44, beta } } });
    return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }

  // ---------------------------------------------------------------- mulai
  if (EXPORT) document.body.classList.add('export');
  if (TLMODE) timelapseMode();
  AFTER_RESIZE.chSlope = renderSlope;
  if (window.innerWidth < 1180 && !EXPORT) $('#ctl').open = false;
  initCards();
  buildControls();
  buildTimelines();
  fillText();
  renderMeta();
  renderStory();
  renderRecs();
  renderData();
  if (EXPORT) exportExtras();
  render();
  const q = new URLSearchParams(location.search);
  if (q.get('profil') && byKab[q.get('profil')]) openProfile(q.get('profil'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { renderHero3D(); renderSim3D(); renderCluster3D(); renderSurface3D(); renderSlope(); });
  if (location.hash) { const tgt = document.querySelector(location.hash); if (tgt) setTimeout(() => tgt.scrollIntoView(), 400); }
  // Hemat daya: putaran otomatis hanya berjalan saat peta 3D terlihat di layar
  if (HAS_GL && window.IntersectionObserver) {
    const vis = {};
    const glo = new IntersectionObserver((ents) => ents.forEach((en) => {
      const id = en.target.id; vis[id] = en.isIntersecting;
      if (gl[id]) gl[id].setOption({ [GLKIND[id]]: { viewControl: { autoRotate: S.rotate[id] && en.isIntersecting } } });
    }), { threshold: 0.15 });
    Object.keys(GLKIND).forEach((id) => glo.observe(document.getElementById(id)));
  }
  let wasNarrow = window.innerWidth < 760, rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const n = window.innerWidth < 760; if (n !== wasNarrow) { wasNarrow = n; render(); } }, 200); });

  // Antarmuka untuk pengujian otomatis (scripts/test_dashboard.py)
  window.APP = { tlFrame, D, S, V, calc, PRESETS, TOP3, HAS_GL, GLKIND, render, openProfile, closeProfile, charts, gl, setCam, TABLES, csvOf, trendData, YEAR, setYear3d, renderTrend, setState: (o) => { Object.assign(S, o); render(); } };
  window.APP_READY = true;
})();
