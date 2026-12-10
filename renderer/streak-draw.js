/* Streak overlay drawing, used by the overlay window (streak.html).

   One small card: the chosen character's portrait, its name, the
   current streak (big) and the best streak (small). Colors can be
   changed in the app, like the timer and the maps.

   window.kStreak.create(container) -> { root, update(settings, state) }
   - settings: see DEFAULTS below (colors, layout)
   - state: { id, role, streak, best, labels: { streak, best, rule } }

   Also holds the list of every killer and survivor (window.kStreak.CHARS),
   so the app and the overlay always agree on names and portraits. */
(function(){
  var FILES = [
    'K01_TheTrapper','K02_TheWraith','K03_TheHillbilly','K04_TheNurse','K05_TheShape','K06_TheHag','K07_TheDoctor',
    'K08_TheHuntress','K09_TheCannibal','K10_TheNightmare','K11_ThePig','K12_TheClown','K13_TheSpirit','K14_TheLegion',
    'K15_ThePlague','K16_TheGhostFace','K17_TheDemogorgon','K18_TheOni','K19_TheDeathslinger','K20_TheExecutioner',
    'K21_TheBlight','K22_TheTwins','K23_TheTrickster','K24_TheNemesis','K25_TheCenobite','K26_TheArtist','K27_TheOnryo',
    'K28_TheDredge','K29_TheMastermind','K30_TheKnight','K31_TheSkullMerchant','K32_TheSingularity','K33_TheXenomorph',
    'K34_TheGoodGuy','K35_TheUnknown','K36_TheLich','K37_TheDarkLord','K38_TheHoundmaster','K39_TheGhoul',
    'K40_TheAnimatronic','K41_TheKrasue','K42_TheFirst','K43_TheSlasher','K44_TheJudgment','K45_TheTerrifier',
    'S01_DwightFairfield','S02_MegThomas','S03_ClaudetteMorel','S04_JakePark','S05_NeaKarlsson','S06_LaurieStrode',
    'S07_AceVisconti','S08_BillOverbeck','S09_FengMin','S10_DavidKing','S11_QuentinSmith','S12_DavidTapp',
    'S13_KateDenson','S14_AdamFrancis','S15_JeffJohansen','S16_JaneRomero','S17_AshWilliams','S18_NancyWheeler',
    'S19_SteveHarrington','S20_YuiKimura','S21_ZarinaKassir','S22_CherylMason','S23_FelixRichter','S24_ElodieRakoto',
    'S25_LeeYun-jin','S26_JillValentine','S27_LeonScottKennedy','S28_MikaelaReid','S29_JonahVasquez','S30_YoichiAsakawa',
    'S31_HaddieKaur','S32_AdaWong','S33_RebeccaChambers','S34_VittorioToscano','S35_ThalitaLyra','S36_RenatoLyra',
    'S37_GabrielSoma','S38_NicolasCage','S39_EllenRipley','S40_AlanWake','S41_SableWard','S42_TheTroupe',
    'S43_LaraCroft','S44_TrevorBelmont','S45_TaurieCain','S46_OrelaRose','S47_RickGrimes','S48_MichonneGrimes',
    'S49_VeeBoonyasak','S50_DustinHenderson','S51_Eleven','S52_KwonTae-young','S53_ShaneWiigwaas',
    'S54_AuroraStardotter','S55_SiennaShaw'
  ];
  // "K01_TheTrapper" -> { id:'K01', role:'killer', name:'The Trapper', img:'chars/K01_TheTrapper.webp' }
  var CHARS = FILES.map(function(f){
    var id = f.slice(0, 3);
    return {
      id: id,
      role: id.charAt(0) === 'K' ? 'killer' : 'survivor',
      name: f.slice(4).replace(/([a-z])([A-Z])/g, '$1 $2'),
      img: 'chars/' + f + '.webp'
    };
  });
  var BY_ID = {};
  CHARS.forEach(function(c){ BY_ID[c.id] = c; });

  var DEFAULTS = {
    role: 'killer',       // which list the app shows
    killer: 'K01',        // chosen killer
    survivor: 'S01',      // chosen survivor
    customColors: false,
    // accent: portrait frame, STREAK label, best number. outline: the
    // card's own border + glow ('transparent' = none). The number is
    // always white.
    colors: { accent: '#f3b116', outline: '#ffffff' },
    showBest: true,
    showName: true,
    x: 3, y: 12,          // first-run position, % of the screen
    cx: null, cy: null,   // saved position (top-left of the card, px), after dragging
    dockX: null, dockY: null,   // 'center' / 'top' once it clicked into the top-centre magnet
    locked: true,
    size: 100,            // %
    opacity: 100
  };

  function hex(v){ return (typeof v === 'string' && v.indexOf('neon:') === 0) ? v.slice(5) : (v || '#ffffff'); }
  function rgb(h){
    h = hex(h).replace('#','');
    if(h.length === 3) h = h.split('').map(function(c){ return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(',');
  }

  function normalize(s){
    s = s || {};
    var o = {};
    Object.keys(DEFAULTS).forEach(function(k){ if(k !== 'colors') o[k] = s[k] !== undefined ? s[k] : DEFAULTS[k]; });
    o.colors = {};
    Object.keys(DEFAULTS.colors).forEach(function(k){ o.colors[k] = (s.colors && s.colors[k]) || DEFAULTS.colors[k]; });
    if(o.role !== 'survivor') o.role = 'killer';
    if(!BY_ID[o.killer] || BY_ID[o.killer].role !== 'killer') o.killer = DEFAULTS.killer;
    if(!BY_ID[o.survivor] || BY_ID[o.survivor].role !== 'survivor') o.survivor = DEFAULTS.survivor;
    return o;
  }

  function el(tag, cls){ var e = document.createElement(tag); if(cls) e.className = cls; return e; }

  var CSS =
    '.skk{position:absolute;left:0;top:0;transform-origin:0 0;font-family:"Orbitron","Chakra Petch",sans-serif;color:#fff;pointer-events:none;user-select:none}' +
    '.skk-card{position:relative;display:flex;align-items:center;gap:12px;padding:8px 14px 8px 8px;box-sizing:border-box;border-radius:14px;' +
      'background:linear-gradient(135deg,rgba(16,20,44,.92),rgba(7,9,22,.92));' +
      // same outline as the map card: a thin line with a soft light around it
      'box-shadow:0 0 0 1.5px rgba(var(--oc),.75) inset,0 0 14px rgba(var(--oc),.22),0 4px 16px rgba(0,0,0,.45)}' +
    // Glow: brighter line, light inside and out (same as the map's glow frame)
    '.skk.neon .skk-card{box-shadow:0 0 0 2px rgb(var(--oc)) inset,0 0 10px rgba(var(--oc),.45) inset,0 0 7px rgba(var(--oc),.9),0 0 20px rgba(var(--oc),.55),0 4px 16px rgba(0,0,0,.45)}' +
    '.skk.no-outline .skk-card{box-shadow:0 4px 16px rgba(0,0,0,.45)}' +
    '.skk-pic{position:relative;width:64px;height:64px;flex:none;border-radius:10px;overflow:hidden;' +
      'background:radial-gradient(circle at 50% 30%,rgba(var(--ac),.28),rgba(8,10,24,.95) 70%)}' +
    // The frame is drawn ON TOP of the portrait, so no character ever
    // covers it, whatever its picture looks like.
    '.skk-pic::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 2px rgba(var(--ac),.9) inset,0 0 8px rgba(var(--ac),.35) inset;pointer-events:none}' +
    '.skk-pic img{display:block;width:100%;height:100%;object-fit:cover}' +
    '.skk-info{display:flex;flex-direction:column;justify-content:center;gap:1px;min-width:140px;max-width:140px;min-height:69px}' +
    '.skk-name{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:15px;letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,.88);white-space:nowrap;line-height:1.15}' +
    '.skk-row{display:flex;align-items:baseline;gap:8px}' +
    '.skk-num{font-weight:900;font-size:34px;line-height:1;color:#fff;text-shadow:0 0 12px rgba(255,255,255,.6);font-variant-numeric:tabular-nums;display:inline-block}' +
    '.skk-lab{font-weight:700;font-size:13px;letter-spacing:2px;color:rgb(var(--ac));white-space:nowrap}' +
    '.skk-best{font-family:"Chakra Petch",sans-serif;font-weight:700;font-size:14px;letter-spacing:1px;color:rgba(255,255,255,.7);white-space:nowrap;line-height:1.15}' +
    '.skk-best b{color:rgb(var(--ac));font-weight:700}' +
    '.skk.no-name .skk-name,.skk.no-best .skk-best{display:none}' +
    // A win makes the number pop, a lost streak gives it a little shake.
    '.skk-num.up{animation:skkUp .45s ease-out}' +
    '.skk-num.down{animation:skkDown .4s ease-out}' +
    '@keyframes skkUp{0%{transform:scale(1)}35%{transform:scale(1.35)}100%{transform:scale(1)}}' +
    '@keyframes skkDown{0%,100%{transform:translateX(0)}20%{transform:translateX(-4px)}40%{transform:translateX(4px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}';

  function ensureCss(){
    if(document.getElementById('skk-css')) return;
    var st = document.createElement('style'); st.id = 'skk-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function create(container){
    ensureCss();
    var root = el('div', 'skk');
    var card = el('div', 'skk-card');
    var pic = el('div', 'skk-pic'); var img = new Image(); pic.appendChild(img);
    var info = el('div', 'skk-info');
    var name = el('div', 'skk-name');
    var row = el('div', 'skk-row'); var num = el('span', 'skk-num'); var lab = el('span', 'skk-lab');
    row.appendChild(num); row.appendChild(lab);
    var best = el('div', 'skk-best');
    info.appendChild(name); info.appendChild(row); info.appendChild(best);
    card.appendChild(pic); card.appendChild(info);
    root.appendChild(card);
    container.appendChild(root);
    var last = null;

    function update(s, st){
      s = normalize(s); st = st || {};
      var sc = Math.max(0.4, Math.min(3, (Number(s.size) || 100) / 100));
      root.style.transform = 'scale(' + sc + ')';
      root.style.opacity = Math.max(0.1, Math.min(1, (Number(s.opacity) || 100) / 100));
      root.style.setProperty('--ac', rgb(s.colors.accent));
      var oc = s.colors.outline;
      root.classList.toggle('no-outline', !oc || oc === 'transparent');
      root.classList.toggle('neon', typeof oc === 'string' && oc.indexOf('neon:') === 0);
      if(oc && oc !== 'transparent') root.style.setProperty('--oc', rgb(oc));
      root.classList.toggle('no-name', !s.showName);
      root.classList.toggle('no-best', !s.showBest);
      var ch = BY_ID[st.id] || BY_ID[s[s.role]] || CHARS[0];
      if(img.getAttribute('src') !== ch.img) img.src = ch.img;
      name.textContent = ch.name;
      var labels = st.labels || {};
      lab.textContent = labels.streak || 'STREAK';
      var n = Number(st.streak) || 0;
      // Same character, number changed: animate it.
      if(last && last.id === ch.id && last.n !== n){
        num.classList.remove('up', 'down'); void num.offsetWidth;
        num.classList.add(n > last.n ? 'up' : 'down');
      }
      last = { id: ch.id, n: n };
      num.textContent = n;
      best.innerHTML = '';
      best.appendChild(document.createTextNode((labels.best || 'BEST') + ' '));
      var b = document.createElement('b'); b.textContent = Number(st.best) || 0; best.appendChild(b);
      if(labels.rule) best.appendChild(document.createTextNode(' · ' + labels.rule));
      // Bigger text, same card: a long name (or a long rule word in some
      // languages) shrinks just enough to fit instead of widening it.
      fit(name, 15); fit(best, 14);
      // STREAK shares its row with the number
      lab.style.fontSize = '13px';
      var room = info.clientWidth - num.offsetWidth - 8;
      if(room > 0 && lab.scrollWidth > room) lab.style.fontSize = Math.max(9, 13 * room / lab.scrollWidth) + 'px';
    }
    function fit(el, px){
      el.style.fontSize = px + 'px';
      var w = info.clientWidth;
      if(w && el.scrollWidth > w) el.style.fontSize = Math.max(10, px * w / el.scrollWidth) + 'px';
    }

    return { root: root, update: update };
  }

  window.kStreak = { create: create, normalize: normalize, DEFAULTS: DEFAULTS, CHARS: CHARS, BY_ID: BY_ID };
})();
