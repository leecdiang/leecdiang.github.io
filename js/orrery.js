/* =========================================================
   Beyond the Clock — Live Orrery
   实时太阳系 / 中国传统星盘 / 西方占星盘 / 现代天体力学
   ========================================================= */
(function () {
  'use strict';

  var DEG = Math.PI / 180;
  var TAU = Math.PI * 2;
  var AU_KM = 149597870.7;

  /* ---------- 轨道根数 (JPL approximate elements, 1800–2050) ----------
     a, e, I, L, varpi, Omega, then rates per Julian century        */
  var EL = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593,
              0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus:   [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255,
              0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
    earth:   [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0,
              0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
    mars:    [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891,
              0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909,
              -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn:  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448,
              -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    uranus:  [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503,
              -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574,
              0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]
  };

  var PLANETS = [
    { key: 'mercury', cn: '水星', west: 'Mercury', glyph: '☿', color: '#9fb0bf', size: 2.4, el: EL.mercury, cnName: '辰星', element: '水' },
    { key: 'venus',   cn: '金星', west: 'Venus',   glyph: '♀', color: '#e3c489', size: 2.9, el: EL.venus,   cnName: '太白', element: '金' },
    { key: 'mars',    cn: '火星', west: 'Mars',    glyph: '♂', color: '#d98b6a', size: 2.6, el: EL.mars,    cnName: '荧惑', element: '火' },
    { key: 'jupiter', cn: '木星', west: 'Jupiter', glyph: '♃', color: '#d9b483', size: 3.4, el: EL.jupiter, cnName: '岁星', element: '木' },
    { key: 'saturn',  cn: '土星', west: 'Saturn',  glyph: '♄', color: '#e0cf9a', size: 3.1, el: EL.saturn,  cnName: '镇星', element: '土' },
    { key: 'uranus',  cn: '天王星', west: 'Uranus', glyph: '♅', color: '#8fd3d8', size: 2.7, el: EL.uranus, cnName: '天王', element: '水' },
    { key: 'neptune', cn: '海王星', west: 'Neptune', glyph: '♆', color: '#7f9fe0', size: 2.7, el: EL.neptune, cnName: '海王', element: '水' }
  ];

  var ORRERY_BODIES = PLANETS.slice(0, 2).concat([{
    key: 'earth', cn: '地球', west: 'Earth', glyph: '♁', color: '#7fb7e0', size: 3.0,
    cnName: '地', element: '土', el: EL.earth
  }]).concat(PLANETS.slice(2));

  var ZODIAC = [
    { cn: '白羊', en: 'Aries', glyph: '♈\uFE0E' },
    { cn: '金牛', en: 'Taurus', glyph: '♉\uFE0E' },
    { cn: '双子', en: 'Gemini', glyph: '♊\uFE0E' },
    { cn: '巨蟹', en: 'Cancer', glyph: '♋\uFE0E' },
    { cn: '狮子', en: 'Leo', glyph: '♌\uFE0E' },
    { cn: '处女', en: 'Virgo', glyph: '♍\uFE0E' },
    { cn: '天秤', en: 'Libra', glyph: '♎\uFE0E' },
    { cn: '天蝎', en: 'Scorpio', glyph: '♏\uFE0E' },
    { cn: '射手', en: 'Sagittarius', glyph: '♐\uFE0E' },
    { cn: '摩羯', en: 'Capricorn', glyph: '♑\uFE0E' },
    { cn: '水瓶', en: 'Aquarius', glyph: '♒\uFE0E' },
    { cn: '双鱼', en: 'Pisces', glyph: '♓\uFE0E' }
  ];

  /* 二十八宿：传统距度（古度），按 365.25 折算为黄道 360° */
  var XIU = [
    { name: '角', width: 12,    group: '青龙' }, { name: '亢', width: 9,     group: '青龙' },
    { name: '氐', width: 15,    group: '青龙' }, { name: '房', width: 5,     group: '青龙' },
    { name: '心', width: 5,     group: '青龙' }, { name: '尾', width: 18,    group: '青龙' },
    { name: '箕', width: 11,    group: '青龙' },
    { name: '斗', width: 26.25, group: '玄武' }, { name: '牛', width: 8,     group: '玄武' },
    { name: '女', width: 12,    group: '玄武' }, { name: '虚', width: 10,    group: '玄武' },
    { name: '危', width: 17,    group: '玄武' }, { name: '室', width: 16,    group: '玄武' },
    { name: '壁', width: 9,     group: '玄武' },
    { name: '奎', width: 16,    group: '白虎' }, { name: '娄', width: 12,    group: '白虎' },
    { name: '胃', width: 14,    group: '白虎' }, { name: '昴', width: 11,    group: '白虎' },
    { name: '毕', width: 16,    group: '白虎' }, { name: '觜', width: 2,     group: '白虎' },
    { name: '参', width: 9,     group: '白虎' },
    { name: '井', width: 33,    group: '朱雀' }, { name: '鬼', width: 4,     group: '朱雀' },
    { name: '柳', width: 15,    group: '朱雀' }, { name: '星', width: 7,     group: '朱雀' },
    { name: '张', width: 18,    group: '朱雀' }, { name: '翼', width: 18,    group: '朱雀' },
    { name: '轸', width: 17,    group: '朱雀' }
  ];

  /* 浅色盘面用深色传统色；深色盘面用高亮传统色，保证 4.5:1 以上的文字对比 */
  var GROUP_COLOR_LIGHT = { 青龙: '#1d6b53', 玄武: '#31567d', 白虎: '#7a5a1c', 朱雀: '#9c392d' };
  var GROUP_COLOR_DARK = { 青龙: '#84e2bf', 玄武: '#9cc4ee', 白虎: '#edc77c', 朱雀: '#f39b87' };

  /* 二十四节气：太阳黄经 */
  var TERMS = [
    ['春分', 0], ['清明', 15], ['谷雨', 30], ['立夏', 45], ['小满', 60], ['芒种', 75],
    ['夏至', 90], ['小暑', 105], ['大暑', 120], ['立秋', 135], ['处暑', 150], ['白露', 165],
    ['秋分', 180], ['寒露', 195], ['霜降', 210], ['立冬', 225], ['小雪', 240], ['大雪', 255],
    ['冬至', 270], ['小寒', 285], ['大寒', 300], ['立春', 315], ['雨水', 330], ['惊蛰', 345]
  ];


  /* ---------------- 天文计算 ---------------- */

  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function norm180(x) { x = norm360(x); return x > 180 ? x - 360 : x; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function julian(date) { return date.getTime() / 86400000 + 2440587.5; }
  function century(date) { return (julian(date) - 2451545.0) / 36525; }

  function helio(el, date) {
    var T = century(date);
    var a = el[0] + el[6] * T;
    var e = el[1] + el[7] * T;
    var I = (el[2] + el[8] * T) * DEG;
    var L = el[3] + el[9] * T;
    var wbar = el[4] + el[10] * T;
    var Om = (el[5] + el[11] * T) * DEG;

    var M = norm360(L - wbar) * DEG;
    var E = M;
    for (var i = 0; i < 12; i++) {
      var dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-12) break;
    }

    var xv = a * (Math.cos(E) - e);
    var yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
    var w = (el[4] + el[10] * T) * DEG - Om;
    var cw = Math.cos(w), sw = Math.sin(w);
    var cO = Math.cos(Om), sO = Math.sin(Om);
    var ci = Math.cos(I), si = Math.sin(I);

    return {
      x: (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv,
      y: (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv,
      z: (sw * si) * xv + (cw * si) * yv,
      a: a, e: e
    };
  }

  function geoOf(el, earth, date) {
    var p = helio(el, date);
    var dx = p.x - earth.x, dy = p.y - earth.y, dz = p.z - earth.z;
    return {
      lon: norm360(Math.atan2(dy, dx) / DEG),
      lat: Math.atan2(dz, Math.hypot(dx, dy)) / DEG,
      dist: Math.sqrt(dx * dx + dy * dy + dz * dz)
    };
  }

  function geoOfApparent(el, earth, date) {
    var g = geoOf(el, earth, date);
    for (var i = 0; i < 2; i++) {
      var dt = g.dist * 499.004784 / 86400;
      var pDate = new Date(date.getTime() - dt * 86400000);
      var p = helio(el, pDate);
      var dx = p.x - earth.x, dy = p.y - earth.y, dz = p.z - earth.z;
      g = {
        lon: norm360(Math.atan2(dy, dx) / DEG),
        lat: Math.atan2(dz, Math.hypot(dx, dy)) / DEG,
        dist: Math.sqrt(dx * dx + dy * dy + dz * dz)
      };
    }
    return g;
  }

  function apparentLon(lon, lat, sunLon, T) {
    var Ls = (280.4665 + 36000.7698 * T) * DEG;
    var Lm = (218.3165 + 481267.8813 * T) * DEG;
    var Om = (125.04452 - 1934.136261 * T) * DEG;
    var dPsi = (-17.20 * Math.sin(Om) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * Om)) / 3600;
    var aberr = -(20.4955 / 3600) * Math.cos((lon - sunLon) * DEG) / Math.max(0.1, Math.cos(lat * DEG));
    return norm360(lon + dPsi + aberr);
  }

  function sunGeo(earth) {
    return {
      lon: norm360(Math.atan2(-earth.y, -earth.x) / DEG),
      lat: 0,
      dist: Math.hypot(earth.x, earth.y)
    };
  }

  function moonGeo(date) {
    var d = julian(date) - 2451545.0;
    var Lp = 218.316 + 13.176396 * d;
    var D = 297.8502 + 12.190749 * d;
    var M = 357.5291 + 0.98560028 * d;
    var Mp = 134.9634 + 13.064993 * d;
    var F = 93.2721 + 13.229350 * d;
    var sin = function (x) { return Math.sin(x * DEG); };
    var cos = function (x) { return Math.cos(x * DEG); };
    var lon = Lp
      + 6.289 * sin(Mp) + 1.274 * sin(2 * D - Mp) + 0.658 * sin(2 * D)
      + 0.214 * sin(2 * Mp) - 0.186 * sin(M) - 0.114 * sin(2 * F)
      + 0.059 * sin(2 * D - 2 * Mp) + 0.057 * sin(2 * D - M - Mp)
      + 0.053 * sin(2 * D + Mp) + 0.046 * sin(2 * D - M)
      + 0.041 * sin(Mp - M) - 0.035 * sin(D) - 0.031 * sin(Mp + M)
      - 0.015 * sin(2 * F - 2 * D) + 0.011 * sin(Mp - 4 * D);
    var lat = 5.128 * sin(F)
      + 0.280 * sin(Mp + F) + 0.277 * sin(Mp - F) + 0.173 * sin(2 * D - F)
      + 0.055 * sin(2 * D + F - Mp) + 0.046 * sin(2 * D - F - Mp)
      + 0.033 * sin(2 * D + F) + 0.017 * sin(2 * Mp + F);
    var distKm = 385000.56
      - 20905.355 * cos(Mp) - 3699.111 * cos(2 * D - Mp) - 2955.968 * cos(2 * D)
      - 569.925 * cos(2 * Mp) + 48.888 * cos(M) - 3.149 * cos(2 * F)
      + 246.158 * cos(2 * D - 2 * Mp) - 152.138 * cos(2 * D - M - Mp)
      - 170.733 * cos(2 * D + Mp) - 204.586 * cos(2 * D - M)
      - 129.620 * cos(Mp - M) + 108.743 * cos(D) + 104.755 * cos(Mp + M)
      + 10.321 * cos(2 * F - 2 * D) + 79.661 * cos(Mp - 2 * D);
    return { lon: norm360(lon), lat: lat, dist: distKm / AU_KM, distKm: distKm };
  }

  function mansionAt(lon, date) {
    var years = (julian(date) - 2451545.0) / 365.25;
    var origin = 204.10 + 0.01397 * years; /* 角宿距星 Spica 的黄经 */
    var scale = 360 / 365.25;
    var d = norm360(lon - origin);
    var acc = 0;
    for (var i = 0; i < XIU.length; i++) {
      var w = XIU[i].width * scale;
      if (d < acc + w) {
        return { name: XIU[i].name, group: XIU[i].group, index: i, start: norm360(origin + acc), width: w };
      }
      acc += w;
    }
    return { name: XIU[0].name, group: XIU[0].group, index: 0, start: norm360(origin), width: XIU[0].width * scale };
  }

  function termAt(sunLon) {
    var lon = norm360(sunLon);
    var chosen = TERMS[TERMS.length - 1];
    for (var i = 0; i < TERMS.length; i++) {
      if (TERMS[i][1] <= lon) chosen = TERMS[i];
    }
    return chosen;
  }

  function zodiacName(i) { return state.lang === 'en' ? ZODIAC[i].en : ZODIAC[i].cn; }

  function signInfo(lon) {
    lon = norm360(lon);
    var i = Math.floor(lon / 30);
    var within = lon - i * 30;
    var d = Math.floor(within);
    var m = Math.floor((within - d) * 60);
    return { i: i, d: d, m: m, text: zodiacName(i) + ' ' + d + '°' + pad2(m) + '′' };
  }

  function shortSign(lon) {
    var s = signInfo(lon);
    return (state.lang === 'en' ? ZODIAC[s.i].en.slice(0, 3) : ZODIAC[s.i].cn) + ' ' + s.d + '°';
  }

  function formatDist(dist) {
    return dist < 0.01 ? dist.toFixed(5) : dist.toFixed(3);
  }

  function lightTime(dist) {
    var s = dist * 499.004784;
    if (s < 60) return s.toFixed(1) + ' ' + L('sec');
    if (s < 3600) return (s / 60).toFixed(1) + ' ' + L('min');
    return (s / 3600).toFixed(1) + ' ' + L('hour');
  }

  function moonPhase(sunLon, moonLon) {
    var e = norm360(moonLon - sunLon);
    var names = state.lang === 'en'
      ? ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
      : ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月'];
    var idx = Math.floor(((e + 22.5) % 360) / 45);
    var illum = (1 - Math.cos(e * DEG)) / 2;
    return { name: names[idx], illum: illum, age: e / 360 * 29.53059, elong: e };
  }

  function aspectsOf(bodies) {
    var defs = [
      { angle: 0, orb: 6, color: '#d9b483', name: '合' },
      { angle: 60, orb: 5, color: '#7fb7e0', name: '六合' },
      { angle: 90, orb: 5, color: '#d97b6c', name: '刑' },
      { angle: 120, orb: 5, color: '#6fbfa0', name: '三合' },
      { angle: 180, orb: 6, color: '#c58fb0', name: '冲' }
    ];
    var out = [];
    for (var i = 0; i < bodies.length; i++) {
      for (var j = i + 1; j < bodies.length; j++) {
        var diff = Math.abs(norm180(bodies[i].lon - bodies[j].lon));
        for (var k = 0; k < defs.length; k++) {
          var d = Math.abs(diff - defs[k].angle);
          if (d <= defs[k].orb) {
            out.push({ a: bodies[i], b: bodies[j], def: defs[k], orb: d });
            break;
          }
        }
      }
    }
    return out;
  }

  /* ---------------- 状态 ---------------- */

  const pauseSeconds = 4;
  var state = {
    view: 'orrery',
    layers: { cn: window.innerWidth >= 1080 && window.innerHeight >= 760, west: false, sci: true },
    rotating: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    offset: 0, live: true, trueScale: false, enlarged: false, lang: 'zh', open: false
  };

  var I18N = {
    zh: {
      title: '天象仪', orreryTab: '星图', chartTab: '星盘', views: '视图', settings: '设置', close: '关闭',
      viewportLabel: '太阳系轨道，拖动旋转，双指或滚轮缩放，点选天体', chartLabel: '地心黄道星盘，点选天体查看位置',
      system: '太阳系', orbitScale: '轨道比例', compressed: '压缩', trueScale: '真实', trueScaleLabel: '真实轨道比例',
      pause: '暂停旋转 ' + pauseSeconds + ' 秒', resume: '立即恢复旋转', zoomIn: '放大', zoomOut: '缩小', reset: '复位', enlarge: '放大星盘', fit: '适合窗口',
      selectBody: '选择天体', layersCn: '二十八宿', layersWest: '黄道十二宫', layersSci: '现代星座',
      timeOffset: '时间偏移（天）', live: '实时', now: '今天', age: '月龄', ageUnit: '天',
      body: '天体', position: '黄道位置', distanceStatus: '距地球', direct: '顺行', retro: '逆行', station: '留',
      sun: '太阳', moon: '月亮', earth: '地球', geocentric: '地心', here: '博主在这里', sec: '秒', min: '分', hour: '时',
      diameter: '视直径', illum: '亮面占比', mag: '视星等', light: '光行时', solar: '距太阳',
      source: '星表与算法', hint: '拖动改变视角，滚轮或双指缩放。点选天体靠近，双击复位。',
      chartHint: '点选天体，双击放大。角度表示从地球看到的黄经，半径仅用于错开天体。三个图层可叠加对照。',
      note: '轨道采用 JPL 近似根数（1800–2050），月球采用主要周期项。天体大小及地月间距为示意。恒星取自 HYG 星表，星座边界采用 IAU 分区。二十八宿为传统文化映射。',
      entryTitle: '实时天象仪', entryDesc: '太阳系与黄道星盘'
    },
    en: {
      title: 'Orrery', orreryTab: 'Orbits', chartTab: 'Chart', views: 'View', settings: 'Settings', close: 'Close',
      viewportLabel: 'Solar system. Drag to rotate, pinch or scroll to zoom and select a body to focus.', chartLabel: 'Geocentric ecliptic chart. Select a body to see its position.',
      system: 'Solar system', orbitScale: 'Orbit scale', compressed: 'Compact', trueScale: 'True', trueScaleLabel: 'True orbital scale',
      pause: 'Pause rotation for ' + pauseSeconds + ' seconds', resume: 'Resume rotation now', zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset', enlarge: 'Enlarge chart', fit: 'Fit to view',
      selectBody: 'Choose a body', layersCn: 'Mansions', layersWest: 'Zodiac', layersSci: 'Constellations',
      timeOffset: 'Time offset in days', live: 'Live', now: 'Today', age: 'Moon age', ageUnit: 'd',
      body: 'Body', position: 'Ecliptic', distanceStatus: 'From Earth', direct: 'Direct', retro: 'Retrograde', station: 'Stationary',
      sun: 'Sun', moon: 'Moon', earth: 'Earth', geocentric: 'Earth', here: "I'M HERE", sec: 's', min: 'min', hour: 'h',
      diameter: 'Apparent size', illum: 'Illuminated', mag: 'Magnitude', light: 'Light time', solar: 'From Sun',
      source: 'Data and methods', hint: 'Drag to orbit. Pinch or scroll to zoom. Choose a body to move closer. Double click to reset.',
      chartHint: 'Select a body or double click to zoom. Angles show geocentric longitude. The radius separates markers. Combine layers to compare them.',
      note: 'JPL approximate elements (1800–2050) and principal lunar terms. Body sizes and the Moon’s orbit are illustrative. HYG stars and IAU boundaries. The 28 mansions follow a traditional mapping.',
      entryTitle: 'Live orrery', entryDesc: 'Solar system and ecliptic chart'
    }
  };

  function L(k) {
    var d = I18N[state.lang] || I18N.zh;
    return d[k] !== undefined ? d[k] : (I18N.zh[k] !== undefined ? I18N.zh[k] : k);
  }

  try {
    var savedLang = window.StudioLanguage ? window.StudioLanguage.language : document.documentElement.dataset.language;
    if (savedLang === 'en' || savedLang === 'zh') state.lang = savedLang;
  } catch (e) {}

  var els = {};
  var returnFocus = null;
  var inertBackground = [];

  function currentDate() {
    return new Date(Date.now() + state.offset * 86400000);
  }


  /* 物理半径（km）与相位/视直径/视星等近似 */
  var PLANET_RADII = {
    mercury: 2439.7, venus: 6051.8, mars: 3389.5, jupiter: 69911,
    saturn: 58232, uranus: 25362, neptune: 24622, earth: 6371,
    moon: 1737.4, sun: 696340
  };

  function phaseAngleOf(h, earth) {
    var r = Math.hypot(h.x, h.y, h.z) || 1;
    var dx = earth.x - h.x, dy = earth.y - h.y, dz = earth.z - h.z;
    var d = Math.hypot(dx, dy, dz) || 1;
    var cosA = (-h.x * dx - h.y * dy - h.z * dz) / (r * d);
    return Math.acos(Math.max(-1, Math.min(1, cosA)));
  }

  function planetMagnitude(key, r, d, aDeg) {
    var base = 5 * Math.log10(Math.max(1e-6, r * d));
    var m;
    if (key === 'mercury') m = -0.42 + base + 0.0380 * aDeg - 0.000273 * aDeg * aDeg + 0.000002 * aDeg * aDeg * aDeg;
    else if (key === 'venus') m = -4.40 + base + 0.0009 * aDeg + 0.000239 * aDeg * aDeg - 0.00000065 * aDeg * aDeg * aDeg;
    else if (key === 'mars') m = -1.52 + base + 0.016 * aDeg;
    else if (key === 'jupiter') m = -9.40 + base + 0.005 * aDeg;
    else if (key === 'saturn') m = -8.88 + base + 0.044 * aDeg;
    else if (key === 'uranus') m = -7.19 + base;
    else if (key === 'neptune') m = -6.87 + base;
    else m = null;
    return m;
  }

  function angularDiameter(radiusKm, distAu) {
    return 2 * Math.atan(radiusKm / Math.max(1, distAu * AU_KM)) / DEG * 3600;
  }

  function snapshot() {
    var date = currentDate();
    var earth = helio(EL.earth, date);
    var T = century(date);
    var sunG = sunGeo(earth);
    var sunLon = apparentLon(sunG.lon, 0, sunG.lon, T);
    var sun = { lon: sunLon, lat: 0, dist: sunG.dist, angDia: angularDiameter(PLANET_RADII.sun, sunG.dist) };
    var moonG = moonGeo(date);
    var moonLon = apparentLon(moonG.lon, moonG.lat, sunLon, T);
    var moon = { lon: moonLon, lat: moonG.lat, dist: moonG.dist, distKm: moonG.distKm, angDia: angularDiameter(PLANET_RADII.moon, moonG.dist) };

    var planets = PLANETS.map(function (p) {
      var g = geoOfApparent(p.el, earth, date);
      var lon = apparentLon(g.lon, g.lat, sunLon, T);

      var bDate = new Date(date.getTime() - 43200000);
      var aDate = new Date(date.getTime() + 43200000);
      var bEarth = helio(EL.earth, bDate);
      var aEarth = helio(EL.earth, aDate);
      var bG = geoOfApparent(p.el, bEarth, bDate);
      var aG = geoOfApparent(p.el, aEarth, aDate);
      var bLon = apparentLon(bG.lon, bG.lat, sunGeo(bEarth).lon, century(bDate));
      var aLon = apparentLon(aG.lon, aG.lat, sunGeo(aEarth).lon, century(aDate));

      var speed = norm180(aLon - bLon);
      var status = Math.abs(speed) < 0.02 ? '留' : (speed < 0 ? '逆行' : '顺行');
      var hel = helio(p.el, date);
      var alpha = phaseAngleOf(hel, earth);
      return {
        key: p.key, cn: p.cn, west: p.west, glyph: p.glyph, color: p.color, size: p.size,
        cnName: p.cnName, lon: lon, lat: g.lat, dist: g.dist, speed: speed, status: status,
        helio: hel, a: p.el[0],
        illum: (1 + Math.cos(alpha)) / 2,
        phaseAngle: alpha / DEG,
        angDia: angularDiameter(PLANET_RADII[p.key], g.dist),
        mag: planetMagnitude(p.key, Math.hypot(hel.x, hel.y, hel.z), g.dist, alpha / DEG)
      };
    });

    return {
      date: date, earth: earth, sun: sun, moon: moon, planets: planets,
      sunLon: sunLon, moonLon: moonLon,
      phase: moonPhase(sunLon, moonLon),
      term: termAt(sunLon),
      mansions: { sun: mansionAt(sunLon, date), moon: mansionAt(moonLon, date) }
    };
  }

  /* ---------------- 绘图工具 ---------------- */

  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }

  function isDark3D() {
    if (document.documentElement.dataset.color) return document.documentElement.dataset.color === 'dark';
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function hexA(hex, a) {
    if (hex.charAt(0) !== '#') return hex;
    var h = hex.slice(1);
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function colorA(c, a) {
    if (!c) return c;
    if (c.charAt(0) === '#') return hexA(c, a);
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return c;
    var p = m[1].split(',').map(parseFloat);
    return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
  }

  function polar(cx, cy, r, lon) {
    var a = Math.PI - lon * DEG;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }

  var labelFamily = cssVar('--font-ui', 'system-ui, sans-serif');

  function setFont(ctx, size, weight) {
    ctx.font = (weight ? weight + ' ' : '') + size + 'px ' + labelFamily;
  }

  function fmtAngDia(arcsec) {
    if (!isFinite(arcsec)) return '—';
    return arcsec >= 60 ? (arcsec / 60).toFixed(1) + '′' : arcsec.toFixed(1) + '″';
  }

  // The 13 astronomical constellations, 12 equal signs and 28 mansions
  // use separate bands. All angles share the same longitude scale.
  function ringLabel(ctx,cx,cy,label,r,lon,color) {
    const [x,y]=polar(cx,cy,r,lon);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate((norm360(180-lon)%180-90)*DEG);
    ctx.fillStyle=color;
    ctx.fillText(label,0,0);
    ctx.restore();
  }

  function constellationBand(ctx, cx, cy, outer, inner, prec, theme) {
    const sky = window.BTC_SKY;
    if (!sky) return;
    const thick = outer-inner;
    const large = thick >= 48;
    const names = thick >= 34;
    const inset = names ? (large ? 21 : 16) : 1;
    const ring = outer - inset - (thick-inset)/2;
    const pos = (lon, lat) => polar(cx,cy,ring+lat*(thick-inset)/76,lon+prec);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx,cy,outer,0,TAU);
    ctx.arc(cx,cy,inner,0,TAU,true);
    ctx.clip('evenodd');
    function paths(data, stroke, width) {
      ctx.beginPath();
      for (const segments of Object.values(data)) {
        for (const segment of segments) {
          for (let j=0;j<segment.length;j+=2) {
            const pt = pos(segment[j],segment[j+1]);
            if (j) ctx.lineTo(...pt); else ctx.moveTo(...pt);
          }
        }
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.setLineDash([1.5,3.5]);
    paths(sky.borders,hexA(theme.fine,0.36),0.7);
    ctx.setLineDash([]);
    paths(sky.lines,hexA(theme.fine,0.56),0.85);
    for (const [lon,lat,mag,bv] of sky.stars) {
      if (mag > (large ? 5.65 : thick<25 ? 3.9 : 4.65)) continue;
      const [x,y] = pos(lon,lat);
      ctx.globalAlpha = Math.min(0.95,0.24 + (5.8-mag)*0.16);
      disc(ctx,x,y,Math.max(0.33,(5.85-mag)*0.32),bv>0.9 ? theme.gold : theme.ink);
    }
    ctx.restore();
    if (!names) return;
    setFont(ctx,large?11.5:10,'500');
    ctx.fillStyle = theme.ink;
    for (const [key,[lon,,cn,en]] of Object.entries(sky.names)) {
      // Ophiuchus and Scorpius share nearly the same catalogue centre.
      const shift = key==='Oph' ? 7 : key==='Sco' ? -8 : 0;
      const angle = lon+prec+shift;
      const title = state.lang==='en' ? (outer<295 ? key : en) : cn;
      ringLabel(ctx,cx,cy,title,outer-(large?12:9),angle,theme.ink);
    }
  }

  function drawChart(canvas, snap) {
    const theme = theme3D();
    const frame = prepareCanvas(canvas,theme);
    if (!frame) return;
    const {ctx,w,h} = frame;
    const cx=w/2, cy=h/2;
    const R = Math.max(48,Math.min(cx,cy)-10);
    const small = R<236;
    const layers = state.layers;
    const years = (julian(snap.date)-2451545)/365.25;
    const prec = 0.01397 * years;
    const fine = hexA(theme.fine,0.42), brass = hexA(theme.gold,0.72);
    const circle = (r,color,width=0.75) => disc(ctx,cx,cy,r,null,color,width);
    const ray = (start,end,lon,color,width) => line(ctx,polar(cx,cy,start,lon),polar(cx,cy,end,lon),color,width);
    const write = (text,r,lon,ink) => ringLabel(ctx,cx,cy,text,r,lon,ink);
    const tiny = R < 144;
    disc(ctx,cx,cy,R,hexA(theme.paper,0.26),brass,1);
    circle(R-3.5,hexA(theme.gold,0.4),0.65);
    setFont(ctx,small?9:11,'500');
    for (let d=0;d<360;d+=tiny?5:1) {
      const major = d%30===0;
      const mid = d%5===0;
      const length = (major ? 11 : mid ? 7 : 3)*(small ? 0.72 : 1);
      ray(R-4,R-4-length,d,mid ? brass : fine,mid ? 0.96 : 0.65);
      if (!tiny && major && (!small || d%90===0)) write(d+'°',R-(small?18:24),d,theme.gold);
      if (d%90===0) {
        const [x,y] = polar(cx,cy,R,d);
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(Math.PI/4);
        ctx.fillStyle=theme.gold; ctx.fillRect(-2.1,-2.1,4.2,4.2);
        ctx.restore();
      }
    }
    let rim=R-(tiny?13:small?26:37);
    circle(rim,fine);
    if (layers.cn) {
      const band = tiny ? 13 : small ? 16 : 22;
      setFont(ctx,small?9:11,'500');
      if (!tiny) for (const [term,lon] of TERMS) {
        ray(rim-band,rim,lon,fine,0.72);
        write(term,rim-band/2,lon+7.5,snap.term[0]===term?theme.gold:theme.ink);
      }
      if (!tiny) rim-=band;
      circle(rim,fine);
      ctx.font = '600 '+(small ? 10 : 13)+'px "Songti SC","STSong",serif';
      let angle = 204.10 + prec;
      for (const mansion of XIU) {
        const span=mansion.width*360/365.25;
        const color = (theme.dark?GROUP_COLOR_DARK:GROUP_COLOR_LIGHT)[mansion.group];
        ray(rim-3.5,rim,angle,color,0.7);
        if (!tiny || R>100) write(mansion.name,rim-band/2,angle+span/2,color);
        angle+=span;
      }
      rim-=band;
      circle(rim,fine);
    }
    if (layers.west) {
      const band = tiny ? 14 : small ? 19 : 27;
      for (let i=0;i<12;i++) {
        ray(rim-band,rim,30*i,fine,0.8);
        const wide = rim>207 && state.lang!=='en';
        const short = rim<190 || (state.lang==="en" && rim<220);
        ctx.font = (small ? 13 : 16)+'px "Apple Symbols","Segoe UI Symbol",serif';
        if (short || wide) write(ZODIAC[i].glyph,rim-band/2,30*i+(wide?20:15),theme.gold);
        if (!short) {
          setFont(ctx,11.5,'500');
          write(zodiacName(i),rim-band/2,30*i+(wide?12:15),theme.ink);
        }
      }
      rim-=band;
      circle(rim,fine);
    }
    if (layers.sci) {
      const width = Math.min(81,rim*(tiny?0.19:0.26));
      constellationBand(ctx,cx,cy,rim,rim-width,prec,theme);
      rim-=width;
      circle(rim,brass);
    }
    const data = skyBodies(snap);
    const lanes = [0.72,0.72,0.55,0.58,0.76,0.54,0.78,0.74,0.57];
    circle(rim*0.72,hexA(theme.fine,0.19));
    circle(rim*0.55,hexA(theme.fine,0.17));
    for (let d=0;d<360;d+=30) ray(10,rim,d,hexA(theme.fine,d%90?0.1:0.23),0.65);
    const marks = data.map((b,i)=>{
      const [x,y] = polar(cx,cy,rim*lanes[i],b.lon);
      return {...b,q:{x,y},r:(i===0?7:i===1?6:4.8)*(tiny ? 0.56 : small ? 0.76 : 1),label:localized(b)};
    });
    if (layers.west) {
      for (const {a,b,def} of aspectsOf(marks.slice(0,7))) {
        const active = selectedKey===a.key || selectedKey===b.key;
        line(ctx,[a.q.x,a.q.y],[b.q.x,b.q.y],hexA(def.color,active?0.96:0.52),active?1.65:0.95);
      }
    }
    for (const b of marks) {
      const {x,y} = b.q;
      const active = b.key===selectedKey;
      const color = theme.dark ? b.color : shadeHex(b.color,-0.32);
      ray(active?0:Math.hypot(x-cx,y-cy),rim,b.lon,active?theme.gold:fine,active?1.4:0.8);
      if (active) ray(rim,R,b.lon,brass,1);
      disc(ctx,...polar(cx,cy,rim,b.lon),active ? 3 : 1.7,color);
      if (b.key==='moon') drawMoon(ctx,x,y,b.r,snap.phase,theme);
      else {
        disc(ctx,x,y,b.r*2.25,colorA(color,0.10));
        disc(ctx,x,y,b.r,color,hexA(theme.paper,0.85),1);
      }
    }
    disc(ctx,cx,cy,small ? 7 : 9,theme.paper,theme.gold);
    disc(ctx,cx,cy,small ? 2.6 : 3.6,theme.gold);
    const earth = {key:'earth',label:L('geocentric'),q:{x:cx,y:cy},r:small ? 7 : 9};
    orreryHits = marks.concat(earth);
    drawLabels(ctx,orreryHits,theme,w,h,rim-1);
  }

  const defaultCamera = { az: -1.53, el: 0.48, dist: 2.58 };
  const orreryCam = { ...defaultCamera, target: [0, 0, 0] };
  var miniCam = { az: -0.86, el: 0.50, dist: 2.95 };
  var orrerySnap = null;
  var orreryHits = [];
  var selectedKey = null;
  var cameraMove = null;
  var miniSnap = null;
  var raf3d = null;
  var rafMini = null;
  var last3dFrame = 0;
  var lastMiniFrame = 0;
  var rotationTimer = null;
  var dragging3d = false;
  var ORBIT_CACHE = {};
  var BELT_CACHE = null;
  var SKY3D_STARS;
  var REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function clampNum(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function vecSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vecCross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vecDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vecNorm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function orbitRadius3(a, trueScale) {
    if (trueScale) return a / EL.neptune[0];
    return 0.155 + 0.845 * Math.log(a / EL.mercury[0]) / Math.log(EL.neptune[0] / EL.mercury[0]);
  }

  function shadeHex(hex, amt) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (isNaN(n)) return hex;
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var t = amt > 0 ? 255 : 0, k = Math.abs(amt);
    r = Math.round(r + (t - r) * k);
    g = Math.round(g + (t - g) * k);
    b = Math.round(b + (t - b) * k);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function cameraBasis(cam, w, h) {
    // Give a portrait view more elevation to separate the near and far orbits.
    var portrait = clampNum((1.55 - w / h) / 0.85, 0, 1);
    var el = Math.min(1.45, cam.el + portrait * 0.14);
    var ce = Math.cos(el), se = Math.sin(el);
    var eye = [Math.cos(cam.az) * ce, se, Math.sin(cam.az) * ce];
    var fwd = eye.map(x => -x);
    var right = vecNorm(vecCross(fwd, [0, 1, 0]));
    var up = vecCross(right, fwd);
    var roll = 0.22 + portrait * 0.99;
    var tilt = right.map((x, i) => x * Math.cos(roll) - up[i] * Math.sin(roll));
    var distance = cam.dist + 2.4;
    return {
      eye: eye.map((x, i) => x * distance + (cam.target?.[i] || 0)),
      fwd: fwd, right: tilt, up: vecCross(tilt, fwd),
      focal: distance * defaultCamera.dist / cam.dist,
      scale: Math.min(w * (0.433 + portrait * 0.17), h * (0.76 - portrait * 0.34)),
      cx: w / 2, cy: h * (0.461 + portrait * 0.025)
    };
  }

  function project3(p, c) {
    var d = vecSub(p, c.eye);
    var z = vecDot(d, c.fwd);
    if (z <= 0.15) return null;
    var s = c.focal / z;
    return {x: c.cx + vecDot(d,c.right) * c.scale * s, y: c.cy - vecDot(d,c.up) * c.scale * s, z: z, s: s};
  }

  function worldOf(helio, a, trueScale) {
    // Scale positions and their ellipses by the same factor, preserving eccentricity.
    var k = orbitRadius3(a, trueScale) / a;
    return [helio.x * k, helio.z * k, helio.y * k];
  }

  function orbitPoints3(el, date, a, segments, trueScale) {
    var T = century(date);
    var e = el[1] + el[7] * T;
    var I = (el[2] + el[8] * T) * DEG;
    var wbar = el[4] + el[10] * T;
    var Om = (el[5] + el[11] * T) * DEG;
    var w = wbar * DEG - Om;
    var cw = Math.cos(w), sw = Math.sin(w);
    var cO = Math.cos(Om), sO = Math.sin(Om);
    var ci = Math.cos(I), si = Math.sin(I);
    var k = orbitRadius3(a, trueScale) / a;
    var pts = [];
    for (var i = 0; i <= segments; i++) {
      var M = (i / segments) * TAU;
      var E = M;
      for (var j = 0; j < 8; j++) {
        var d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        E -= d;
        if (Math.abs(d) < 1e-10) break;
      }
      var xv = a * (Math.cos(E) - e);
      var yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
      var x = (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv;
      var y = (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv;
      var z = (sw * si) * xv + (cw * si) * yv;
      pts.push([x * k, z * k, y * k]);
    }
    return pts;
  }

  function getOrbitPoints(body, date, detail, trueScale) {
    var key = body.key + '|' + date.getUTCFullYear() + '|' + (detail ? 240 : 80) + '|' + (trueScale ? 'true' : 'false');
    if (ORBIT_CACHE[key]) return ORBIT_CACHE[key];
    var pts = orbitPoints3(body.el, date, body.a, detail ? 240 : 80, trueScale);
    ORBIT_CACHE[key] = pts;
    return pts;
  }

  function beltField() {
    if (BELT_CACHE) return BELT_CACHE;
    var seed = 20261019, out = [];
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 420; i++) {
      out.push({
        a: 2.10 + rnd() * 1.25,
        th: rnd() * TAU,
        inc: (rnd() - 0.5) * 0.22
      });
    }
    BELT_CACHE = out;
    return out;
  }

  function drawBelt3(ctx, c, theme, trueScale) {
    var belt = beltField();
    for (var i = 0; i < belt.length; i++) {
      var b = belt[i];
      var R = orbitRadius3(b.a, trueScale);
      var q = project3([Math.cos(b.th) * R, Math.sin(b.inc) * R * 0.10, Math.sin(b.th) * R], c);
      if (!q) continue;
      ctx.globalAlpha = 0.17 + (i % 5) * 0.065;
      ctx.fillStyle = theme.belt;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 0.55, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function theme3D() {
    var dark = isDark3D();
    return {
      dark, paper: dark ? '#0b1421' : '#f7f8f7', ink: dark ? '#e7eef6' : '#203249',
      fine: dark ? '#adc3dc' : '#365374', gold: dark ? '#e4bf85' : '#855d28',
      belt: dark ? '#d4b88c' : '#927446', glow: dark ? 0.11 : 0.04,
      rim: dark ? '#ffffff96' : '#ffffffbe'
    };
  }

  function disc(ctx, x, y, r, fill, stroke, width) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1; ctx.stroke(); }
  }

  function line(ctx, a, b, ink, width) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineWidth = width || 1;
    ctx.strokeStyle = ink;
    ctx.stroke();
  }

  function prepareCanvas(canvas, theme) {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A single cached wash fades to the same paper as the edge of the instrument.
    var key = [w, h, dpr, theme.dark].join('/');
    if (canvas._orreryBackdrop?.key !== key) {
      var backdrop = document.createElement('canvas');
      backdrop.width = canvas.width; backdrop.height = canvas.height;
      var bg = backdrop.getContext('2d');
      bg.setTransform(w * dpr, 0, 0, h * dpr, 0, 0);
      var g = bg.createRadialGradient(0.49, 0.47, 0, 0.49, 0.47, 0.51);
      g.addColorStop(0, theme.dark ? '#182d45' : '#e4ebf0');
      g.addColorStop(1, theme.paper);
      bg.fillStyle = g;
      bg.fillRect(0, 0, 1, 1);
      canvas._orreryBackdrop = {key, canvas:backdrop};
    }
    ctx.drawImage(canvas._orreryBackdrop.canvas, 0, 0, w, h);
    return {ctx, w, h};
  }

  function drawRealSky3D(ctx, c, w, h, theme) {
    var focal = Math.min(w, h) * 0.85;
    for (const star of realSky3DStars()) {
      var d = vecDot(star.p, c.fwd);
      if (d <= 0) continue;
      var x = w / 2 + vecDot(star.p, c.right) * focal / d;
      var y = h / 2 - vecDot(star.p, c.up) * focal / d;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      var brightness = (6.6 - star.mag) / 6;
      var fade = clampNum(Math.min(x,w-x,y,h-y) / 45, 0, 1);
      ctx.globalAlpha = fade * (theme.dark ? 0.15 + 0.74 * brightness : 0.09 + 0.46 * brightness);
      var color = star.bv > 0.9 ? theme.gold : theme.dark ? (star.bv < 0.3 ? theme.fine : theme.ink) : theme.fine;
      disc(ctx, x, y, 0.4 + brightness * 0.97, color);
      if (star.mag < 2) {
        line(ctx,[x-3,y],[x+3,y],color,0.65);
        line(ctx,[x,y-3],[x,y+3],color,0.65);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawOrbit3(ctx, c, pts, body, theme, selected) {
    ctx.beginPath();
    for (const p of pts) {
      var q = project3(p,c);
      if (q) ctx.lineTo(q.x,q.y);
    }
    ctx.lineWidth = selected ? 1.4 : 0.9;
    ctx.strokeStyle = selected ? theme.gold : hexA(theme.fine, theme.dark ? 0.41 : 0.36);
    ctx.stroke();
    // Pull the eye along a short section of the orbit immediately behind the planet.
    var pos = project3(worldOf(body.helio,body.a,state.trueScale), c);
    if (!pos) return;
    var size = c.scale * orbitRadius3(body.a,state.trueScale) * pos.s;
    var light = ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,size * 0.82);
    var tint = theme.dark ? body.color : shadeHex(body.color, -0.34);
    light.addColorStop(0, colorA(tint, 0.92));
    light.addColorStop(1, colorA(tint, 0));
    ctx.lineWidth = 1.45;
    ctx.strokeStyle = light;
    ctx.stroke();
  }

  function drawSun3(ctx, x, y, r, theme) {
    var halo = ctx.createRadialGradient(x,y,0,x,y,r * 8.5);
    halo.addColorStop(0, '#ffcd82bd');
    halo.addColorStop(0.13, '#f0ac5866');
    halo.addColorStop(0.4, '#de8a411a');
    halo.addColorStop(1, '#cd883900');
    disc(ctx,x,y,r*8.5,halo);
    var solid = ctx.createRadialGradient(x-r*0.15,y-r*0.22,r*0.1,x,y,r);
    solid.addColorStop(0, '#fffeec');
    solid.addColorStop(0.78, '#ffe1a0');
    solid.addColorStop(1, '#ffb85d');
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ffbb54';
    disc(ctx,x,y,r,solid,theme.dark ? '#fff6d6' : '#cb772e',0.8);
    ctx.shadowBlur = 0;
  }

  function drawMoon(ctx, x, y, r, phase, theme) {
    var light = theme.dark ? '#fff1d0' : '#fffdf2';
    ctx.save();
    ctx.translate(x,y);
    disc(ctx,0,0,r,theme.dark ? '#304154' : '#63768b');
    if (phase.elong > 180) ctx.scale(-1,1);
    var edge = 1 - phase.illum * 2;
    ctx.beginPath();
    ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
    // The projected terminator is half an ellipse, with zero width at quarter phase.
    ctx.ellipse(0,0,Math.abs(edge)*r,r,0,Math.PI/2,-Math.PI/2,edge>=0);
    ctx.closePath();
    ctx.fillStyle = light;
    ctx.fill();
    disc(ctx,0,0,r,null,hexA(theme.gold,0.65),0.85);
    ctx.restore();
  }

  function drawPlanet3(ctx, q, body, sunQ, detail, cam, theme) {
    var boost = detail && ctx.canvas.clientWidth < 600 ? 0.78 : 1;
    var r = Math.max(detail ? 2.4 : 1.2, body.size * q.s * (detail ? 3.2 : 1.8)) * boost;
    var lit = sunQ ? [sunQ.x - q.x, sunQ.y - q.y] : [-1, -1];
    var ll = Math.hypot(lit[0], lit[1]) || 1;
    lit = [lit[0] / ll, lit[1] / ll];
    var hx = q.x + lit[0] * r * 0.42;
    var hy = q.y + lit[1] * r * 0.42;

    if (detail) {
      var glow = ctx.createRadialGradient(q.x, q.y, r * 0.5, q.x, q.y, r * 2.8);
      glow.addColorStop(0, colorA(body.color, theme.glow));
      glow.addColorStop(1, hexA(body.color, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(q.x, q.y, r * 2.8, 0, TAU);
      ctx.fill();
    }

    var g = ctx.createRadialGradient(hx, hy, r * 0.04, q.x, q.y, r * 1.04);
    g.addColorStop(0, shadeHex(body.color, 0.55));
    g.addColorStop(0.46, body.color);
    g.addColorStop(1, shadeHex(body.color, -0.62));
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();

    if (detail && r > 2.4) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, TAU);
      ctx.clip();

      if (body.key === 'jupiter' || body.key === 'saturn') {
        for (var b = -3; b <= 3; b++) {
          ctx.fillStyle = colorA(b % 2 ? shadeHex(body.color, 0.22) : shadeHex(body.color, -0.14), 0.16);
          ctx.fillRect(q.x - r, q.y + b * r * 0.19 - r * 0.05, r * 2, r * 0.11);
        }
      } else if (body.key === 'venus') {
        for (var v = -2; v <= 2; v++) {
          ctx.fillStyle = 'rgba(255, 244, 214, 0.15)';
          ctx.fillRect(q.x - r, q.y + v * r * 0.26 - r * 0.05, r * 2, r * 0.10);
        }
      } else if (body.key === 'earth') {
        ctx.fillStyle = 'rgba(92, 154, 112, 0.55)';
        ctx.beginPath();
        ctx.ellipse(q.x - r * 0.22, q.y - r * 0.08, r * 0.34, r * 0.22, -0.5, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(q.x + r * 0.28, q.y + r * 0.22, r * 0.24, r * 0.16, 0.6, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.beginPath();
        ctx.ellipse(q.x + r * 0.02, q.y - r * 0.32, r * 0.30, r * 0.09, 0.3, 0, TAU);
        ctx.fill();
      } else if (body.key === 'mars') {
        ctx.fillStyle = 'rgba(120, 60, 35, 0.24)';
        ctx.beginPath();
        ctx.ellipse(q.x - r * 0.18, q.y + r * 0.18, r * 0.28, r * 0.14, 0.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 246, 236, 0.62)';
        ctx.beginPath();
        ctx.ellipse(q.x, q.y - r * 0.76, r * 0.24, r * 0.12, 0, 0, TAU);
        ctx.fill();
      } else if (body.key === 'mercury') {
        ctx.fillStyle = 'rgba(60, 70, 80, 0.22)';
        for (var c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.arc(q.x + (c - 1.5) * r * 0.28, q.y + (c % 2 ? r * 0.22 : -r * 0.16), r * 0.09, 0, TAU);
          ctx.fill();
        }
      } else if (body.key === 'uranus' || body.key === 'neptune') {
        for (var u = -1; u <= 1; u++) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
          ctx.fillRect(q.x - r, q.y + u * r * 0.30 - r * 0.04, r * 2, r * 0.08);
        }
      }

      var sh = ctx.createLinearGradient(q.x - lit[0] * r, q.y - lit[1] * r, q.x + lit[0] * r, q.y + lit[1] * r);
      sh.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
      sh.addColorStop(0.5, 'rgba(0, 0, 0, 0.08)');
      sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sh;
      ctx.fillRect(q.x - r, q.y - r, r * 2, r * 2);
      ctx.restore();
    }

    if (detail) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, r * 1.06, 0, TAU);
      ctx.strokeStyle = colorA(body.color, theme.dark ? 0.10 : 0.18);
      ctx.lineWidth = Math.max(0.5, r * 0.10);
      ctx.stroke();
    }

    var rimAng = Math.atan2(lit[1], lit[0]);
    ctx.beginPath();
    ctx.arc(q.x, q.y, r * 0.98, rimAng - 0.65, rimAng + 0.65);
    ctx.strokeStyle = theme.rim;
    ctx.lineWidth = Math.max(0.5, r * 0.07);
    ctx.stroke();

    if (detail && r > 2) {
      ctx.beginPath();
      ctx.arc(q.x + lit[0] * r * 0.42, q.y + lit[1] * r * 0.42, r * 0.13, 0, TAU);
      ctx.fillStyle = theme.dark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.38)';
      ctx.fill();
    }

    if (body.key === 'saturn') {
      var ang = -0.42 + Math.cos(cam.az) * 0.18;
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.15, r * 0.58, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(226, 208, 154, 0.55)';
      ctx.lineWidth = Math.max(0.9, r * 0.26);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.72, r * 0.42, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(226, 208, 154, 0.25)';
      ctx.lineWidth = Math.max(0.6, r * 0.14);
      ctx.stroke();
      ctx.restore();
    }

    return r;
  }

  function realSky3DStars() {
    if (SKY3D_STARS) return SKY3D_STARS;
    var data = window.BTC_SKY && window.BTC_SKY.stars3d;
    if (!data) { SKY3D_STARS = []; return SKY3D_STARS; }
    var R = 40, out = [];
    for (var i = 0; i < data.length; i++) {
      var st = data[i];
      var lon = st[0] * DEG, lat = st[1] * DEG, cb = Math.cos(lat);
      out.push({
        p: [cb * Math.cos(lon) * R, Math.sin(lat) * R, cb * Math.sin(lon) * R],
        mag: st[2], bv: st[3]
      });
    }
    SKY3D_STARS = out;
    return out;
  }

  function localized(body) {
    return state.lang === 'en' ? body.west : body.cn;
  }

  function moonWorld(snap) {
    const earth = worldOf(snap.earth, EL.earth[0], state.trueScale);
    const r = state.trueScale ? 0.009 : 0.059;
    return [earth[0] + Math.cos(snap.moonLon*DEG)*r, earth[1], earth[2] + Math.sin(snap.moonLon*DEG)*r];
  }

  function bodyWorld(key, snap) {
    if (!key || key === 'sun') return [0,0,0];
    if (key === 'moon') return moonWorld(snap);
    const h = key === 'earth' ? snap.earth : snap.planets.find(p => p.key === key).helio;
    return worldOf(h, EL[key][0], state.trueScale);
  }

  function drawHereCallout(ctx, earth, box, theme) {
    const {q,r} = earth;
    const x = box.x + box.w/2, y = box.y + box.h/2;
    const dx = clampNum(q.x,box.x+5,box.x+box.w-5) - q.x;
    const dy = clampNum(q.y,box.y+5,box.y+box.h-5) - q.y;
    const pulse = REDUCED_MOTION ? 0 : Math.sin(performance.now()/700);
    disc(ctx,q.x,q.y,r+7+pulse*1.5,null,hexA(theme.gold,0.38),0.8);
    ctx.save();
    ctx.translate(q.x,q.y);
    ctx.rotate(Math.atan2(dy,dx));
    line(ctx,[r+3,0],[Math.hypot(dx,dy),0],theme.gold,1);
    line(ctx,[r+3,0],[r+7,-2],theme.gold,1);
    line(ctx,[r+3,0],[r+7,2],theme.gold,1);
    ctx.restore();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(box.x,box.y,box.w,box.h,8);
    else ctx.rect(box.x,box.y,box.w,box.h);
    ctx.fillStyle = theme.paper;
    ctx.fill();
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = hexA(theme.gold,0.58);
    ctx.stroke();
    ctx.fillStyle = theme.gold;
    ctx.fillText(L('here'),x,y);
  }

  function drawLabels(ctx, hits, theme, w, h, chart) {
    const compact = w < 530 || h < 350;
    const size = compact ? 11 : 13;
    const boxes = hits.map(({q,r}) => ({x:q.x-r-3,y:q.y-r-3,w:r*2+6,h:r*2+6}));
    const order = hits.slice().sort((a,b) =>
      (b.key === selectedKey) - (a.key === selectedKey) || (b.key === 'earth') - (a.key === 'earth') || b.r-a.r);
    // Place the Easter egg after the planet names so it never covers them.
    const earth = !chart && hits.find(hit=>hit.key==='earth');
    if (earth && (selectedKey==='earth' || (w>=600 && orreryCam.dist>=2))) {
      order.push({q:earth.q, r:earth.r, label:L('here'), here:true});
    }
    for (const hit of order) {
      const {q, r, key, here} = hit;
      const active = selectedKey === key;
      if (q.x < 0 || q.x > w || q.y < 0 || q.y > h) continue;
      if (chart && chart<70 && !active) continue;
      if (!chart && !active && (key === 'moon' || (state.trueScale && orreryCam.dist >= 2 && ['mercury','venus','mars'].includes(key)))) continue;
      if (active) {
        disc(ctx,q.x,q.y,r+5,null,theme.gold,1.15);
        disc(ctx,q.x,q.y,r+8,null,hexA(theme.gold,0.35),0.6);
      }
      const text = hit.label;
      setFont(ctx,here ? 11 : size,active ? '650' : '500');
      const tw = ctx.measureText(text).width + (here ? 18 : 0), th = here ? 23 : size + 3;
      // Try neighbouring positions before using a leader. Reserve every body first.
      const sign = q.x < w/2 ? -1 : 1;
      const v = q.y < h/2 ? -1 : 1;
      const spots = here ? [[-1,-1],[1,-1],[-1,1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]
        : [[0,v],[0,-v],[sign,0],[-sign,0],[sign,v],[-sign,v],[sign,-v],[-sign,-v]];
      let found = false;
      for (const extra of (active ? [0,12,28,48] : [0,12,24])) {
        for (const [sx,sy] of spots) {
          const gap = r + (here ? 22 : active ? 12 : 6) + extra;
          const x = q.x + sx * ((sy ? gap*0.81 : gap) + tw/2);
          const y = q.y + sy * ((sx ? gap*0.81 : gap) + th/2);
          const box = {x:x-tw/2,y:y-th/2,w:tw,h:th};
          if (box.x < 4 || box.y < 4 || box.x+tw>w-4 || box.y+th>h-4) continue;
          if (chart && Math.hypot(Math.abs(x-w/2)+tw/2,Math.abs(y-h/2)+th/2)>chart) continue;
          if (boxes.some(b=>box.x < b.x+b.w+2 && box.x+tw+2>b.x && box.y < b.y+b.h+1 && box.y+th+1>b.y)) continue;
          if (here) {
            earth.badge = box;
            drawHereCallout(ctx,earth,box,theme);
            found = true;
            break;
          }
          if (extra) {
            const dx = x - sx*tw/2 - q.x, dy = y - sy*th/2 - q.y;
            const t = (r+2) / Math.hypot(dx,dy);
            line(ctx,[q.x+dx*t,q.y+dy*t],[q.x+dx,q.y+dy],hexA(theme.fine,0.68),0.75);
          }
          boxes.push(box);
          hit.box = box;
          ctx.lineWidth = 3;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = hexA(theme.paper,0.82);
          ctx.strokeText(text,x,y);
          ctx.fillStyle = active || key === 'sun' ? theme.gold : theme.ink;
          ctx.fillText(text,x,y);
          found = true;
          break;
        }
        if (found) break;
      }
    }
  }

  function drawOrrery3D(canvas, snap, detail, cam) {
    const theme = theme3D();
    const frame = prepareCanvas(canvas, theme);
    if (!frame) return;
    const {ctx,w,h} = frame;
    const c = cameraBasis(cam,w,h);
    const ts = state.trueScale;
    drawRealSky3D(ctx,c,w,h,theme);
    const bodies = ORRERY_BODIES.map(b=>({...b,a:b.el[0],helio:b.key==='earth'?snap.earth:snap.planets.find(p=>p.key===b.key).helio}));
    for (const b of bodies) {
      ctx.globalAlpha = selectedKey && selectedKey !== b.key ? 0.47 : 1;
      drawOrbit3(ctx,c,getOrbitPoints(b,snap.date,detail,ts),b,theme,b.key===selectedKey);
    }
    ctx.globalAlpha = 1;
    if (detail && !selectedKey) drawBelt3(ctx,c,theme,ts);
    if (detail && ts && h>185) {
      // Project a scale bar at the depth of the camera target, away from the orbits.
      const perAU = c.scale * defaultCamera.dist / cam.dist / EL.neptune[0];
      const au = [10,5,2,1,0.5,0.2].find(n => n*perAU < Math.min(130,w*0.26));
      if (au) {
        const x=w-28, y=h-19, length=au*perAU;
        const ink=hexA(theme.fine,0.72);
        line(ctx,[x-length,y],[x,y],ink,1);
        for (const f of [0,0.5,1]) line(ctx,[x-length*f,y-3],[x-length*f,y+3],ink,1);
        setFont(ctx,11,'500');
        ctx.fillStyle=theme.fine;
        ctx.fillText(au+' AU',x-length/2,y-13);
      }
    }
    const sun = project3([0,0,0],c);
    const items = bodies.map(b=>({key:b.key,body:b,q:project3(worldOf(b.helio,b.a,ts),c),label:localized(b)}));
    items.push({key:'sun',q:sun,label:L('sun')},{key:'moon',q:project3(moonWorld(snap),c),label:L('moon')});
    const hits = items.filter(it=>it.q).sort((a,b)=>
      (a.key===selectedKey)-(b.key===selectedKey) || b.q.z-a.q.z);
    for (const hit of hits) {
      const {q,key} = hit;
      // Keep the inner planets small on the full-scale overview, then show detail on approach.
      if (ts && detail) {
        const inner = key==='sun' || key==='moon' || hit.body.a<2;
        q.s = Math.min(q.s * (inner ? 0.34 : 1),inner ? 1.52 : 2.25);
      }
      if (key === 'sun') {
        hit.r = (detail ? (w<560 ? 10.5 : 16) : 4) * q.s;
        drawSun3(ctx,q.x,q.y,hit.r,theme);
      } else if (key === 'moon') {
        hit.r = (selectedKey === 'moon' ? 5 : 2.25)*q.s;
        drawMoon(ctx,q.x,q.y,hit.r,snap.phase,theme);
      } else {
        hit.r = drawPlanet3(ctx,q,hit.body,sun,detail,cam,theme);
        if (key === 'earth' && !selectedKey && !ts) disc(ctx,q.x,q.y,hit.r+3.5,null,hexA(theme.fine,0.7),0.8);
      }
    }
    if (detail) {
      drawLabels(ctx,hits,theme,w,h,0);
      orreryHits = hits;
    }
  }

  function redraw() {
    if (!state.open || !orrerySnap) return;
    if (state.view === 'chart') drawChart(els.canvas,orrerySnap);
    else drawOrrery3D(els.canvas,orrerySnap,true,orreryCam);
  }

  function resumeRotation() {
    clearTimeout(rotationTimer);
    rotationTimer = null;
    if (!state.rotating) {
      state.rotating = !REDUCED_MOTION;
      refreshControls();
    }
    start3dLoop();
  }

  // Wait for the last interaction without polling every frame. The pause button
  // gives a longer still view and can also resume it immediately.
  function deferRotation() {
    if (REDUCED_MOTION || !state.open || state.view !== 'orrery') return;
    clearTimeout(rotationTimer);
    rotationTimer = setTimeout(resumeRotation, state.rotating ? 1200 : pauseSeconds * 1000);
  }

  function stop3dLoop() {
    els.cancelGesture?.();
    clearTimeout(rotationTimer);
    rotationTimer = null;
    state.rotating = !REDUCED_MOTION;
    cancelAnimationFrame(raf3d);
    raf3d = null;
  }

  function start3dLoop() {
    if (raf3d || !state.open || state.view !== 'orrery' || document.hidden) return;
    if (REDUCED_MOTION || (!cameraMove && (dragging3d || rotationTimer))) return;
    function tick(t) {
      raf3d = null;
      const rotate = !dragging3d && !rotationTimer;
      if (t - last3dFrame >= 31 && (cameraMove || rotate)) {
        const dt = Math.min(65,t-last3dFrame);
        last3dFrame = t;
        if (cameraMove) {
          const f = Math.min(1, (t-cameraMove.start)/490);
          const k = 1-Math.pow(1-f,4);
          orreryCam.target = cameraMove.target.map((x,i)=>x+(cameraMove.to[i]-x)*k);
          orreryCam.dist = cameraMove.dist + (cameraMove.zoom-cameraMove.dist)*k;
          if (f === 1) cameraMove = null;
        } else {
          orreryCam.az += dt * 0.000036;
        }
        redraw();
      }
      start3dLoop();
    }
    raf3d = requestAnimationFrame(tick);
  }

  function focusDistance(key) {
    if (!key) return defaultCamera.dist;
    if (state.trueScale && (key==='sun' || key==='moon' || EL[key][0]<2)) return 0.22;
    return key==='moon' ? 0.78 : 1.37;
  }

  function selectBody(key, reset = false) {
    selectedKey = key || null;
    const zoom = focusDistance(key);
    const to = bodyWorld(key,orrerySnap);
    deferRotation();
    if (reset) { orreryCam.az = defaultCamera.az; orreryCam.el = defaultCamera.el; }
    if (REDUCED_MOTION || state.view === 'chart' || window.StudioMotion?.instant()) {
      cameraMove = null;
      orreryCam.target = to;
      orreryCam.dist = zoom;
    } else {
      cameraMove = {target:orreryCam.target,dist:orreryCam.dist,to,zoom,start:performance.now()};
      start3dLoop();
    }
    updateSelection();
    redraw();
  }

  function zoomBy(factor) {
    cameraMove = null;
    deferRotation();
    orreryCam.dist = clampNum(orreryCam.dist*factor,state.trueScale ? 0.12 : 0.65,6.5);
    redraw();
  }

  function attach3DControls(canvas) {
    const pointers = new Map();
    let start;
    function distance() {
      const [a,b] = pointers.values();
      return b ? Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY) : 0;
    }
    canvas.addEventListener('pointerdown',e=>{
      if (e.button !== 0) return;
      pointers.set(e.pointerId,e);
      start = pointers.size===1 ? e : null;
      if (state.view !== 'orrery') return;
      canvas.setPointerCapture(e.pointerId);
      dragging3d = true;
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove',e=>{
      const last = pointers.get(e.pointerId);
      if (!last || state.view !== 'orrery') return;
      const pinch = distance();
      pointers.set(e.pointerId,e);
      if (pinch) zoomBy(pinch/Math.max(1,distance()));
      else if (pointers.size===1) {
        cameraMove = null;
        orreryCam.az -= (e.clientX-last.clientX)*0.005;
        orreryCam.el = clampNum(orreryCam.el+(e.clientY-last.clientY)*0.003,-0.24,1.37);
        redraw();
      }
    });
    function cancelGesture() {
      pointers.clear();
      start = null;
      if (!dragging3d) return;
      dragging3d = false;
      canvas.classList.remove('is-dragging');
      deferRotation();
    }
    function end(e) {
      if (pointers.delete(e.pointerId) && !pointers.size) cancelGesture();
    }
    window.addEventListener('blur',cancelGesture);
    canvas.addEventListener('pointerup',e=>{
      if (start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<6) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX-rect.left, y = e.clientY-rect.top;
        let best = null, nearest = Infinity;
        for (const {q,r,key,box,badge} of orreryHits) {
          const label = [box,badge].some(b=>b && x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h);
          const d = label ? 0 : Math.hypot(q.x-x,q.y-y);
          if (d < Math.max(17,r+9) && d < nearest) { nearest = d; best = key; }
        }
        selectBody(best === selectedKey ? null : best);
      }
      end(e);
    });
    canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('lostpointercapture',end);
    canvas.addEventListener('pointerleave',e=>{ if (!canvas.hasPointerCapture(e.pointerId)) end(e); });
    canvas.addEventListener('wheel',e=>{
      if (state.view !== 'orrery') return;
      e.preventDefault();
      zoomBy(Math.exp(e.deltaY*(e.deltaMode ? 0.037 : 0.0015)));
    },{passive:false});
    canvas.addEventListener('dblclick',()=>{
      if (state.view === 'orrery') selectBody(null,true);
      else toggleChartZoom();
    });
    return cancelGesture;
  }

  function startMiniLoop() {
    if (REDUCED_MOTION || !state.rotating || rafMini || document.hidden) return;
    miniSnap = snapshot();
    function tick(t) {
      if (!document.getElementById('btc-orrery-mini') || !state.rotating || document.hidden) { rafMini = null; return; }
      if (t - lastMiniFrame > 45) {
        lastMiniFrame = t;
        miniCam.az += 0.0028;
        var m = document.getElementById('btc-orrery-mini');
        if (m && miniSnap) drawOrrery3D(m, miniSnap, false, miniCam);
      }
      rafMini = requestAnimationFrame(tick);
    }
    rafMini = requestAnimationFrame(tick);
  }

  function stopMiniLoop() {
    if (rafMini) { cancelAnimationFrame(rafMini); rafMini = null; }
  }

  /* ---------------- 文案 ---------------- */

  function statusLabel(s) {
    if (s === '逆行') return L('retro');
    if (s === '顺行') return L('direct');
    if (s === '留') return L('station');
    return s;
  }

  function clockText(date) {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }

  function renderSidebar(snap) {
    var date = snap.date;
    setText('btc-orrery-clock', clockText(date));
    setText('btc-orrery-sun', '☉ ' + shortSign(snap.sunLon));
    setText('btc-orrery-moon', '☽ ' + shortSign(snap.moonLon));
    setText('btc-orrery-term', TERM_LABEL(snap));
    setText('btc-orrery-phase', snap.phase.name + ' ' + Math.round(snap.phase.illum * 100) + '%');

    var mini = document.getElementById('btc-orrery-mini');
    if (mini) { miniSnap = snap; drawOrrery3D(mini, snap, false, miniCam); }
  }

  function TERM_LABEL(snap) {
    return state.lang === 'en' ? ['Spring equinox','Clear and bright','Grain rain','Start of summer','Grain buds','Grain in ear','Summer solstice','Minor heat','Major heat','Start of autumn','End of heat','White dew','Autumn equinox','Cold dew','Frost descent','Start of winter','Minor snow','Major snow','Winter solstice','Minor cold','Major cold','Start of spring','Rain water','Awakening of insects'][snap.term[1] / 15] : snap.term[0];
  }

  function setText(id,value) {
    const el = document.getElementById(id);
    if (el && el.textContent !== value) el.textContent = value;
  }

  function skyBodies(snap) {
    return [
      {...snap.sun,key:'sun',cn:'太阳',west:'Sun',color:'#efba68'},
      {...snap.moon,key:'moon',cn:'月亮',west:'Moon',color:'#bdcde0'},
      ...snap.planets
    ];
  }

  function applyLang() {
    if (!els.modal) return;
    const en = state.lang === 'en';
    els.modal.lang = en ? 'en' : 'zh-CN';
    els.modal.setAttribute('aria-label',L('title'));
    for (const el of els.modal.querySelectorAll('[data-i18n]')) el.textContent=L(el.dataset.i18n);
    for (const el of els.modal.querySelectorAll('[data-i18n-label]')) {
      const label = L(el.dataset.i18nLabel);
      el.setAttribute('aria-label',label);
      el.title = label;
    }
    els.select.replaceChildren(new Option(L('system'),''),new Option(L('sun'),'sun'),
      ...ORRERY_BODIES.map(b=>new Option(localized(b),b.key)),new Option(L('moon'),'moon'));
    for (const el of els.modal.querySelectorAll('[data-layer]')) {
      el.parentElement.title = (en ?
        {cn:'28 lunar mansions and solar terms',west:'Western zodiac and aspects',sci:'IAU constellations and stars'} :
        {cn:'中国传统二十八宿与二十四节气',west:'西方黄道十二宫与相位',sci:'现代星座、恒星与边界'})[el.dataset.layer];
    }
  }

  function setLang(lang) {
    state.lang = lang === 'en' ? 'en' : 'zh';
    applyLang();
    renderAll();
  }

  function refreshControls() {
    const map = state.view==='orrery';
    const rot = document.getElementById('btc-orrery-rotation');
    rot.disabled = REDUCED_MOTION;
    rot.setAttribute('aria-pressed',String(state.rotating));
    rot.setAttribute('aria-label',rot.title = L(state.rotating?'pause':'resume'));
    els.enlarge.setAttribute('aria-pressed',String(state.enlarged));
    els.enlarge.setAttribute('aria-label',els.enlarge.title=L(state.enlarged?'fit':'enlarge'));
    setText('btc-orrery-hint',L(map?'hint':'chartHint'));
    els.canvas.setAttribute('aria-label',L(map?'viewportLabel':'chartLabel'));
    els.viewport.setAttribute('aria-label',L(map?'viewportLabel':'chartLabel'));
    els.viewport.tabIndex = !map && state.enlarged ? 0 : -1;
    els.viewport.classList.toggle('expanded',!map && state.enlarged);
    els.modal.dataset.view=state.view;
  }

  function renderClock(snap) {
    const en = state.lang==='en', date=snap.date;
    const day = date.toLocaleDateString(en ? 'en-US':'zh-CN',{year:'numeric',month:en?'short':'long',day:'numeric'});
    const offset = (state.offset>0?'+':'')+Number(state.offset.toFixed(2))+' '+L('ageUnit');
    setText('btc-orrery-date',day);
    setText('btc-orrery-clock-full',clockText(date));
    const phase = snap.phase.name+' '+Math.round(snap.phase.illum*100)+'%';
    setText('btc-orrery-sub',TERM_LABEL(snap)+' · '+phase);
    els.now.title=date.toLocaleDateString(en?'en-US':'zh-CN',{weekday:'long'})+' · '+L('age')+' '+snap.phase.age.toFixed(1)+' '+L('ageUnit');
    els.offset.hidden=state.live;
    setText('btc-orrery-offset',offset);
    els.live.classList.toggle('is-live',state.live);
    els.live.setAttribute('aria-pressed',String(state.live));
    els.slider.setAttribute('aria-valuetext',day+' '+clockText(date)+' '+(state.live?L('live'):offset));
    const ctx = els.moon.getContext('2d');
    ctx.clearRect(0,0,88,88);
    drawMoon(ctx,44,44,39,snap.phase,theme3D());
  }

  function mansionText(body) {
    const m = mansionAt(body.lon,orrerySnap.date);
    return m.name+'宿 · '+m.group;
  }

  function updateSelection() {
    const map = state.view==='orrery';
    els.select.value=selectedKey || '';
    els.focus.hidden = !map || !selectedKey;
    if (!map) {
      for (const row of els.rows.children) {
        const active = row.dataset.body===selectedKey;
        const reveal = active && row.getAttribute('aria-pressed')!=='true';
        row.setAttribute('aria-pressed',String(active));
        // Only scroll the separate desktop ledger. On mobile keep the chart in place.
        if (reveal) {
          const pane = els.rows.parentElement;
          if (pane.scrollHeight>pane.clientHeight) row.scrollIntoView({block:'nearest'});
        }
      }
      return;
    }
    if (!selectedKey) return;
    if (selectedKey==='earth') {
      setText('btc-orrery-focus-meta',L('here')+' · '+L('solar')+' '+formatDist(orrerySnap.sun.dist)+' AU');
    } else {
      const b=skyBodies(orrerySnap).find(item=>item.key===selectedKey);
      const meta=[signInfo(b.lon).text,formatDist(b.dist)+' AU',L('light')+' '+lightTime(b.dist)];
      if (b.status) meta.push(statusLabel(b.status));
      setText('btc-orrery-focus-meta',meta.join(' · '));
    }
  }

  function renderLedger(snap) {
    const rows = skyBodies(snap);
    if (!els.rows.children.length) {
      for (const b of rows) {
        const row=document.createElement('button');
        row.className='btc-orrery-row';
        row.type='button';
        row.dataset.body=b.key;
        row.style.setProperty('--dot',b.color);
        row.innerHTML=`<span class="who"><i></i><b></b><small></small></span><span class="where"><b></b><small></small></span><span class="meta"><b></b><small></small></span><small class="orbit-detail"></small>`;
        row.addEventListener('click',()=>selectBody(selectedKey===b.key?null:b.key));
        els.rows.append(row);
      }
    }
    rows.forEach((b,i)=>{
      const row=els.rows.children[i];
      const secondary=state.lang==='en'?b.cn:b.west;
      const status=b.status?' · '+statusLabel(b.status):'';
      const sign=signInfo(b.lon);
      const position=state.lang==='en' && els.rows.clientWidth<355
        ? ZODIAC[sign.i].en.slice(0,3)+' '+sign.d+'°'+pad2(sign.m)+'′' : sign.text;
      const data = [localized(b),secondary,position,mansionText(b),formatDist(b.dist)+' AU',lightTime(b.dist)+status];
      row.querySelectorAll('span > b,span > small').forEach((node,j)=>{if (node.textContent!==data[j]) node.textContent=data[j];});
      row.classList.toggle('retro', b.status==='逆行');
      const specs=[b.lon.toFixed(2)+'°', L('diameter')+' '+fmtAngDia(b.angDia)];
      if (b.mag!=null) specs.push(L('mag')+' '+b.mag.toFixed(1));
      if (b.illum!=null || b.key==='moon') specs.push(L('illum')+' '+Math.round((b.illum??snap.phase.illum)*100)+'%');
      if (b.key==='moon') specs.push(L('age')+' '+snap.phase.age.toFixed(1)+' '+L('ageUnit'));
      row.querySelector('.orbit-detail').textContent=specs.join(' · ');
    });
  }

  function renderPanel(snap) {
    orrerySnap = snap;
    if (cameraMove) cameraMove.to=bodyWorld(selectedKey,snap);
    else orreryCam.target=bodyWorld(selectedKey,snap);
    refreshControls();
    renderClock(snap);
    if (state.view==='chart') renderLedger(snap);
    updateSelection();
    redraw();
  }

  function renderAll() {
    const snap=snapshot();
    if (document.getElementById('btc-orrery-mini')) renderSidebar(snap);
    if (state.open) renderPanel(snap);
  }

  function isLinksPage() { return /\/links\/?$/.test(location.pathname); }

  var ENTRY_HTML = ''
    + '<span class="btc-link-icon btc-link-icon--orrery" aria-hidden="true"><canvas id="btc-orrery-mini"></canvas></span>'
    + '<span class="btc-link-copy">'
    + '  <span class="btc-link-name"><span data-i18n="entryTitle">实时天象仪</span> <em>ORRERY</em></span>'
    + '  <span class="btc-link-desc" data-i18n="entryDesc">太阳系 3D · 二十八宿 · 黄道相位</span>'
    + '</span>'
    + '<span class="btc-orrery-clock" id="btc-orrery-clock">--:--</span>'
    + '<span class="btc-link-arrow" aria-hidden="true">↗</span>';

  var CARD_HTML = ''
    + '<span class="btc-orrery-chip-dot"></span>'
    + '<span class="btc-orrery-chip-label">ORRERY</span>';

  function icon(paths, size=18) {
    return `<svg viewBox="0 0 24 24" fill="none" width="${size}" height="${size}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  const MODAL_HTML = `
  <div class="btc-orrery-panel" role="document" data-site-dynamic>
    <header class="btc-orrery-top">
      <div class="btc-orrery-heading">
        <svg width="31" height="31" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
          <circle cx="18" cy="18" r="12"/><ellipse cx="18" cy="18" rx="17.5" ry="6.2" transform="rotate(-35 18 18)"/>
          <circle cx="18" cy="18" r="2.6" fill="currentColor" stroke="none"/><circle cx="27.2" cy="10.3" r="2.6" fill="currentColor" stroke="var(--sky)"/>
        </svg>
        <h2 data-i18n="title"></h2>
      </div>
      <div class="btc-orrery-seg" role="group" data-i18n-label="views">
        <button type="button" data-view="orrery" aria-pressed="true" class="is-active" data-i18n="orreryTab"></button>
        <button type="button" data-view="chart" aria-pressed="false" data-i18n="chartTab"></button>
      </div>
      <div class="btc-orrery-actions">
        <div class="btc-orrery-menu" id="btc-orrery-menu">
          <button type="button" class="btc-orrery-menu-btn" data-i18n-label="settings" aria-expanded="false" aria-controls="btc-orrery-menu-pop">${icon('<path d="M3 7h8m5 0h5M3 17h4m5 0h9"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>')}</button>
          <div class="btc-orrery-menu-pop" id="btc-orrery-menu-pop" hidden>
            <div class="btc-orrery-menu-row map-only"><span data-i18n="orbitScale"></span>
              <label class="btc-orrery-scale"><span data-i18n="compressed"></span><input id="btc-orrery-scale-input" type="checkbox" role="switch" data-i18n-label="trueScaleLabel"><span data-i18n="trueScale"></span></label>
            </div>
            <p id="btc-orrery-hint"></p>
            <details><summary data-i18n="source"></summary><p data-i18n="note"></p></details>
          </div>
        </div>
        <button type="button" class="btc-orrery-close" data-i18n-label="close">${icon('<path d="m6 6 12 12M6 18 18 6"/>',20)}</button>
      </div>
    </header>
    <div class="btc-orrery-body is-orrery">
      <section class="btc-orrery-stage is-orrery">
        <div class="btc-orrery-viewport" role="region"><canvas id="btc-orrery-canvas" role="img"></canvas></div>
        <div class="btc-orrery-toolbar map-only">
          <label class="orbit-picker">
            <select id="btc-orrery-select" data-i18n-label="selectBody"></select>
            ${icon('<path d="m6 9 6 6 6-6"/>',15)}
          </label>
          <div class="btc-orrery-focus" id="btc-orrery-focus" hidden><span id="btc-orrery-focus-meta"></span></div>
          <div class="orbit-camera">
            <button type="button" id="btc-orrery-rotation">
              ${icon('<path d="M8 6v12m8-12v12" stroke-width="3"/>')}
              ${icon('<path d="m7 5 11 7-11 7z" fill="currentColor"/>')}
            </button>
            <button type="button" data-action="minus" data-i18n-label="zoomOut">${icon('<path d="M5 12h14"/>')}</button>
            <button type="button" data-action="reset" data-i18n-label="reset">${icon('<path d="M4 10a8 8 0 1 1 1 6M4 5v5h5"/>')}</button>
            <button type="button" data-action="plus" data-i18n-label="zoomIn">${icon('<path d="M5 12h14M12 5v14"/>')}</button>
          </div>
        </div>
        <div class="btc-orrery-layers">
          <label><input type="checkbox" data-layer="sci"><span data-i18n="layersSci"></span></label>
          <label><input type="checkbox" data-layer="cn"><span data-i18n="layersCn"></span></label>
          <label><input type="checkbox" data-layer="west"><span data-i18n="layersWest"></span></label>
          <button type="button" data-action="enlarge" aria-pressed="false">${icon('<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6"/><path class="zoom-plus" d="M10 7v6"/>')}</button>
        </div>
      </section>
      <aside class="btc-orrery-info">
        <div class="btc-orrery-ledgerhead"><span data-i18n="body"></span><span data-i18n="position"></span><span data-i18n="distanceStatus"></span></div>
        <div class="btc-orrery-ledger" id="btc-orrery-tbody"></div>
      </aside>
    </div>
    <footer class="btc-orrery-timebar">
      <canvas id="btc-phase-disc" width="88" height="88" aria-hidden="true"></canvas>
      <div class="btc-orrery-now">
        <div class="btc-orrery-date"><span id="btc-orrery-date"></span> <span id="btc-orrery-clock-full"></span></div>
        <div class="btc-orrery-sub" id="btc-orrery-sub"></div>
      </div>
      <div class="orbit-ruler">
        <div class="orbit-ticks" aria-hidden="true"></div>
        <input id="btc-orrery-slider" type="range" min="-30" max="30" step="0.25" value="0" data-i18n-label="timeOffset">
        <div class="orbit-scale" aria-hidden="true"><span>−30 <i data-i18n="ageUnit"></i></span><span>−15</span><span data-i18n="now"></span><span>+15</span><span>+30 <i data-i18n="ageUnit"></i></span></div>
      </div>
      <div class="orbit-live">
        <button type="button" id="btc-orrery-live" class="is-live"><i></i><span data-i18n="live"></span></button>
        <output id="btc-orrery-offset" for="btc-orrery-slider" hidden></output>
      </div>
    </footer>
  </div>`;

  function mountCard() {
    if (document.getElementById('btc-orrery-card')) return true;
    if (isLinksPage()) return mountLinksEntry();
    var host = document.querySelector('.sidebar-blogroll') || document.querySelector('.site-overview-wrap');
    if (!host) return false;

    var card = document.createElement('div');
    card.className = 'btc-orrery-card';
    card.id = 'btc-orrery-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', '打开全屏 3D 天象仪');
    card.innerHTML = CARD_HTML;
    host.appendChild(card);

    card.addEventListener('click', openModal);
    card.addEventListener('pointerenter', startMiniLoop);
    card.addEventListener('pointerleave', stopMiniLoop);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); }
    });

    renderAll();
    return true;
  }

  function mountLinksEntry() {
    if (document.getElementById('btc-orrery-links-entry')) return true;
    var grid = document.querySelector('.friend-grid');
    if (!grid || !grid.parentNode) return false;

    var entry = document.createElement('button');
    entry.type = 'button';
    entry.setAttribute('aria-haspopup', 'dialog');
    entry.className = 'btc-link-card btc-link-card--orrery btc-orrery-entry';
    entry.id = 'btc-orrery-links-entry';
    entry.setAttribute('role', 'button');
    entry.setAttribute('tabindex', '0');
    entry.setAttribute('aria-label', '打开全屏 3D 天象仪');
    entry.innerHTML = ENTRY_HTML;
    var list = document.querySelector('.btc-link-stack');
    if (!list) return false;
    list.appendChild(entry);

    entry.addEventListener('click', openModal);
    entry.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); }
    });
    entry.addEventListener('pointerenter', startMiniLoop);
    entry.addEventListener('pointerleave', stopMiniLoop);

    renderAll();
    return true;
  }

  function toggleMenu(open) {
    if (window.StudioMotion) window.StudioMotion.setPopover(els.pop,els.menuBtn,open);
    else {
      els.pop.hidden = !open;
      els.menuBtn.setAttribute('aria-expanded',String(open));
    }
  }

  function toggleChartZoom() {
    state.enlarged = !state.enlarged;
    refreshControls();
    const vp=els.viewport;
    vp.scrollLeft=(vp.scrollWidth-vp.clientWidth)/2;
    vp.scrollTop=(vp.scrollHeight-vp.clientHeight)/2;
    redraw();
  }

  function ensureModal() {
    if (els.modal) return;
    const modal=document.createElement('div');
    modal.className='btc-orrery-modal';
    modal.id='btc-orrery-modal';
    modal.setAttribute('role','dialog');
    modal.setAttribute('aria-modal','true');
    modal.innerHTML=MODAL_HTML;
    document.body.appendChild(modal);
    const get=selector=>modal.querySelector(selector);
    els = {
      modal, canvas:get('#btc-orrery-canvas'),viewport:get('.btc-orrery-viewport'),rows:get('#btc-orrery-tbody'),
      select:get('#btc-orrery-select'),focus:get('#btc-orrery-focus'),moon:get('#btc-phase-disc'),
      menuBtn:get('.btc-orrery-menu-btn'),pop:get('.btc-orrery-menu-pop'),enlarge:get('[data-action=enlarge]'),
      live:get('#btc-orrery-live'),slider:get('#btc-orrery-slider'),ticks:get('.orbit-ticks'),offset:get('#btc-orrery-offset'),now:get('.btc-orrery-now')
    };
    applyLang();
    els.cancelGesture = attach3DControls(els.canvas);
    els.menuBtn.addEventListener('click',()=>toggleMenu(els.menuBtn.getAttribute('aria-expanded')!=='true'));
    modal.addEventListener('click',e=>{
      if (e.target===modal) closeModal();
      else if (!e.target.closest('.btc-orrery-menu')) toggleMenu(false);
    });
    get('.btc-orrery-close').addEventListener('click',closeModal);
    get('#btc-orrery-scale-input').addEventListener('change',e=>{
      state.trueScale=e.target.checked;
      cameraMove=null;
      orreryCam.dist=focusDistance(selectedKey);
      renderAll();
    });
    get('#btc-orrery-rotation').addEventListener('click',()=>{
      if (!state.rotating) return resumeRotation();
      state.rotating = false;
      deferRotation();
      refreshControls();
    });
    els.select.addEventListener('change',e=>selectBody(e.target.value));
    get('[data-action=reset]').addEventListener('click',()=>selectBody(null,true));
    get('[data-action=plus]').addEventListener('click',()=>zoomBy(0.8));
    get('[data-action=minus]').addEventListener('click',()=>zoomBy(1.25));
    els.enlarge.addEventListener('click',toggleChartZoom);
    const views=modal.querySelectorAll('[data-view]');
    for (const tab of views) {
      tab.addEventListener('click',()=>{
        if (tab.dataset.view===state.view) return;
        state.view=tab.dataset.view;
        const map=state.view==='orrery';
        for (const button of views) {
          button.classList.toggle('is-active',tab===button);
          button.setAttribute('aria-pressed',String(tab===button));
        }
        if (cameraMove) orreryCam.dist=cameraMove.zoom;
        cameraMove=null;
        state.enlarged=false;
        get('.btc-orrery-body').classList.toggle('is-orrery',map);
        get('.btc-orrery-stage').classList.toggle('is-orrery',map);
        get('.btc-orrery-body').scrollTop=0;
        renderAll();
        if (map) start3dLoop(); else stop3dLoop();
        window.StudioMotion?.respond(els.canvas, [
          {opacity:.55,transform:'translateX('+(map?-8:8)+'px)'}, {opacity:1,transform:'none'}
        ], {duration:260});
      });
    }
    for (const input of modal.querySelectorAll('[data-layer]')) {
      input.checked=state.layers[input.dataset.layer];
      input.addEventListener('change',()=>{
        state.layers[input.dataset.layer]=input.checked;
        redraw();
      });
    }
    // The range owns input, including keyboard and assistive technology.
    // Only a deliberate reset glides. Scrubbing must track the finger directly.
    let pendingFrame;
    function seek(reset) {
      const {slider,ticks}=els;
      state.offset=slider.valueAsNumber;
      state.live=state.offset===0;
      ticks.classList.toggle('is-snapping',reset);
      ticks.style.setProperty('--position',(state.offset-slider.min)/(slider.max-slider.min)*100+'%');
      deferRotation();
      if (!pendingFrame) pendingFrame=requestAnimationFrame(()=>{
        pendingFrame=null;
        if (state.open) renderAll();
      });
    }
    els.slider.addEventListener('pointerdown',()=>els.ticks.classList.remove('is-snapping'));
    els.slider.addEventListener('input',()=>seek(false));
    els.live.addEventListener('click',()=>{
      els.slider.value=0;
      seek(true);
    });
    if (window.ResizeObserver) {
      new ResizeObserver(redraw).observe(els.canvas);
    }
  }

  function openModal(event) {
    if (state.open) return;
    ensureModal();
    returnFocus = document.activeElement;
    const origin = event?.currentTarget?.getBoundingClientRect();
    if (origin) {
      const panel=els.modal.querySelector('.btc-orrery-panel');
      const x=origin.left+origin.width/2-panel.offsetLeft;
      const y=origin.top+origin.height/2-panel.offsetTop;
      panel.style.setProperty('--launch-origin',x+'px '+y+'px');
    }
    inertBackground = Array.from(document.body.children).filter(el=>el!==els.modal && !el.inert);
    inertBackground.forEach(el=>{ el.inert=true; });
    state.open=true;
    stopMiniLoop();
    els.modal.classList.add('is-open');
    document.documentElement.classList.add('btc-orrery-locked');
    renderAll();
    start3dLoop();
    els.modal.querySelector('.btc-orrery-close').focus({preventScroll:true});
  }

  function closeModal() {
    if (!state.open) return;
    state.open = false;
    toggleMenu(false);
    stop3dLoop();
    els.modal.classList.remove('is-open');
    document.documentElement.classList.remove('btc-orrery-locked');
    inertBackground.forEach(function (el) { el.inert = false; });
    inertBackground = [];
    if (returnFocus && returnFocus.isConnected && returnFocus !== document.body) returnFocus.focus({ preventScroll: true });
    else {
      const entry = document.querySelector('[data-orrery-open],#btc-orrery-card,#btc-orrery-links-entry');
      entry?.focus({preventScroll:true});
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!state.open) return;
    if (e.key === 'Escape') {
      if (els.menuBtn.getAttribute('aria-expanded') === 'true') {
        toggleMenu(false);
        els.menuBtn.focus();
      }
      else closeModal();
    }
    if (e.key === 'Tab') {
      var controls = Array.prototype.filter.call(els.modal.querySelectorAll('button,input,select,summary,[tabindex="0"]'), function (el) { return !el.disabled && !el.closest('[inert]') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; });
      var first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && (document.activeElement === first || !els.modal.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !els.modal.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });

  function boot() {
    window.addEventListener('studio:language',function(e){setLang(e.detail.language)});
    window.addEventListener('studio:theme', function () { renderAll(); });
    var tries = 0;
    function attempt() {
      if (mountCard()) return;
      if (++tries < 40) setTimeout(attempt, 120);
    }
    var projectButton = document.querySelector('#orrery [data-orrery-open]');
    if (projectButton) projectButton.addEventListener('click', openModal);
    else attempt();

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onScheme = function () { renderAll(); };
      if (mq.addEventListener) mq.addEventListener('change', onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    }

    setInterval(function () {
      if (document.hidden || (!state.open && !document.getElementById('btc-orrery-card'))) return;
      var snap = snapshot();
      if (document.getElementById('btc-orrery-card')) renderSidebar(snap);
      if (state.open) renderPanel(snap);
    }, 30000);

    if (!projectButton && location.hash === '#orrery') {
      setTimeout(openModal, 160);
    }

    var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', function () {
      REDUCED_MOTION = motionQuery.matches;
      state.rotating = !REDUCED_MOTION;
      if (REDUCED_MOTION) { cameraMove = null; stop3dLoop(); stopMiniLoop(); }
      else start3dLoop();
      renderAll();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stop3dLoop(); stopMiniLoop(); } else if (state.open) { renderAll(); start3dLoop(); } });
    window.addEventListener('resize', function () {
      if (document.getElementById('btc-orrery-card')) {
        var mini = document.getElementById('btc-orrery-mini');
        if (mini) renderSidebar(snapshot());
      }
      if (state.open) renderAll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
