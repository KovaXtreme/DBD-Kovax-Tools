/* Perk Timers overlay drawing, used by the overlay window (hooks.html).

   One block with the 4 perk timers stacked one above the other
   (Endurance, DS, OTR, BT). Each is grey and faint while waiting and
   lights up in its own colour while it counts down. The "Start all" key
   starts them all at once (the moment a survivor is unhooked); each perk
   can also have its own key.

   window.kHooks.create(container) -> { update(settings, state), tick() }
   - settings: see DEFAULTS below (timers, colors, layout)
   - state: { starts: { end, ds, otr, bt } } -- Date.now() of each start
   Timers are computed from those timestamps, so the app doesn't have to
   send every frame. */
(function(){
  var TIMERS = [
    { id:'end', label:'END', icon:'perks/endurance.png', color:'#3dffa0' },
    { id:'ds',  label:'DS',  icon:'perks/ds.png',        color:'#ffc93d' },
    { id:'otr', label:'OTR', icon:'perks/otr.png',       color:'#36e6ff' },
    { id:'bt',  label:'BT',  icon:'perks/bt.png',        color:'#9b6bff' }
  ];
  var DEFAULTS = {
    timers: {
      end: { on: true, sec: 10 },
      ds:  { on: true, sec: 60 },
      otr: { on: true, sec: 40 },
      bt:  { on: true, sec: 10 }   // extra Endurance on top of 'end'
    },
    customColors: false,
    colors: { end: '#3dffa0', ds: '#ffc93d', otr: '#36e6ff', bt: '#9b6bff' },
    // Outline of each timer block ('transparent' = no outline).
    outlines: { end: '#3dffa0', ds: '#ffc93d', otr: '#36e6ff', bt: '#9b6bff' },
    x: 7, y: 56,          // first-run position, % of the screen
    cx: null, cy: null,   // saved position (top-left of the timers, px), after dragging
    locked: true,         // false = the overlay can be dragged / resized
    size: 100,            // %
    spacing: 8,           // px between the timers
    opacity: 100,
    hideIdle: false       // true = waiting timers are invisible, only running ones show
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
    Object.keys(DEFAULTS).forEach(function(k){ if(k !== 'timers' && k !== 'colors' && k !== 'outlines') o[k] = s[k] !== undefined ? s[k] : DEFAULTS[k]; });
    o.timers = {};
    Object.keys(DEFAULTS.timers).forEach(function(k){
      var t = (s.timers && s.timers[k]) || {};
      o.timers[k] = { on: t.on !== undefined ? !!t.on : DEFAULTS.timers[k].on, sec: t.sec !== undefined ? Number(t.sec) : DEFAULTS.timers[k].sec };
    });
    o.colors = {};
    Object.keys(DEFAULTS.colors).forEach(function(k){ o.colors[k] = (s.colors && s.colors[k]) || DEFAULTS.colors[k]; });
    o.outlines = {};
    Object.keys(DEFAULTS.outlines).forEach(function(k){ o.outlines[k] = (s.outlines && s.outlines[k]) || DEFAULTS.outlines[k]; });
    return o;
  }

  // Seconds each timer lasts after the unhook (BT = base Endurance + extra).
  function durations(s){
    return { end: s.timers.end.sec, ds: s.timers.ds.sec, otr: s.timers.otr.sec, bt: s.timers.end.sec + s.timers.bt.sec };
  }

  // Fallback drawings if a perk icon file can't load.
  var SVG = {
    end: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 2l8 3.5v6c0 5-3.4 9-8 10.5C7.4 20.5 4 16.5 4 11.5v-6z"/></svg>',
    ds: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3l-7 10h5l-2 8 7-10h-5z"/></svg>',
    otr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><path d="M4 20L20 4"/></svg>',
    bt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/></svg>'
  };

  function el(tag, cls, html){ var e = document.createElement(tag); if(cls) e.className = cls; if(html != null) e.innerHTML = html; return e; }

  var CSS =
    '.htk{position:absolute;left:0;top:0;transform-origin:0 0;font-family:"Orbitron","Chakra Petch",sans-serif;color:#fff;pointer-events:none;user-select:none}' +
    '.htk-row{display:flex;align-items:center}' +
    '.htk-t{position:relative;display:flex;align-items:center;gap:7px;height:42px;padding:0 11px 0 5px;box-sizing:border-box;border-radius:11px;' +
      'background:linear-gradient(135deg,rgba(16,20,44,.92),rgba(7,9,22,.92));' +
      'box-shadow:0 0 0 1.5px rgba(var(--oc),.75) inset,0 0 12px rgba(var(--oc),.22),0 4px 14px rgba(0,0,0,.45);transition:opacity .35s,transform .35s}' +
    // Glow: same as the map's glow frame -- brighter line, light inside and out.
    '.htk-t.neon{box-shadow:0 0 0 2px rgb(var(--oc)) inset,0 0 8px rgba(var(--oc),.45) inset,0 0 6px rgba(var(--oc),.9),0 0 16px rgba(var(--oc),.55),0 4px 14px rgba(0,0,0,.45)}' +
    '.htk-t.no-outline{box-shadow:0 4px 14px rgba(0,0,0,.45)}' +
    '.htk-t.gone{opacity:0;transform:scale(.85)}' +
    // Waiting (not started yet / finished): grey and faint, full time shown,
    // so the whole layout is visible as soon as the overlay is on.
    // Same neutral grey whatever color the timer has, so changing a
    // color never changes how the waiting timers look.
    '.htk-t.idle{--tc:205,210,226 !important;filter:grayscale(1);opacity:.38;box-shadow:0 0 0 1.5px rgba(255,255,255,.3) inset,0 4px 14px rgba(0,0,0,.35)}' +
    '.htk-t.idle.no-outline{box-shadow:0 4px 14px rgba(0,0,0,.35)}' +
    '.htk-t.idle .htk-ic::before{box-shadow:none}' +
    '.htk-t.idle .htk-s{text-shadow:none}' +
    '.htk-t.idle .htk-bar i{box-shadow:none}' +
    // "Show only while running": waiting timers fade out completely but keep
    // their place, so the block never jumps around.
    '.htk-t.hid{opacity:0}' +
    '.htk-ic{position:relative;width:36px;height:36px;flex:none;display:grid;place-items:center;color:rgb(var(--tc))}' +
    '.htk-ic::before{content:"";position:absolute;inset:5px;transform:rotate(45deg);border-radius:3px;border:1.5px solid rgba(var(--tc),.85);background:rgba(var(--tc),.16);box-shadow:0 0 8px rgba(var(--tc),.45)}' +
    '.htk-ic img{position:relative;width:30px;height:30px;object-fit:contain;filter:drop-shadow(0 0 2px rgba(0,0,0,.9))}' +
    '.htk-ic svg{position:relative;width:18px;height:18px}' +
    '.htk-tv{display:flex;flex-direction:column;gap:4px;min-width:46px}' +
    '.htk-s{font-weight:800;font-size:16px;line-height:1;color:rgb(var(--tc));text-shadow:0 0 8px rgba(var(--tc),.6);font-variant-numeric:tabular-nums}' +
    '.htk-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden}' +
    '.htk-bar i{display:block;height:100%;background:rgb(var(--tc));box-shadow:0 0 6px rgb(var(--tc))}' +
    '.htk-t.low .htk-s{animation:htkBlink .5s steps(2,start) infinite}' +
    '@keyframes htkBlink{to{opacity:.35}}';

  function ensureCss(){
    if(document.getElementById('htk-css')) return;
    var st = document.createElement('style'); st.id = 'htk-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function create(container){
    ensureCss();
    var root = el('div', 'htk');
    container.appendChild(root);
    // One row per timer, stacked.
    var rows = [];
    TIMERS.forEach(function(t){
      var row = el('div', 'htk-row');
      var c = el('div', 'htk-t gone');
      var ic = el('div', 'htk-ic');
      var img = new Image();
      img.onerror = function(){ ic.innerHTML = SVG[t.id]; };
      img.src = t.icon;
      ic.appendChild(img);
      var tv = el('div', 'htk-tv');
      var sv = el('div', 'htk-s'); var bar = el('div', 'htk-bar'); var fill = el('i');
      bar.appendChild(fill); tv.appendChild(sv); tv.appendChild(bar);
      c.appendChild(ic); c.appendChild(tv);
      row.style.display = 'none';
      row.appendChild(c);
      root.appendChild(row);
      rows.push({ id: t.id, row: row, chip: { el: c, s: sv, fill: fill, shown: false } });
    });
    var settings = normalize({}), state = null;

    function layout(){
      var sc = Math.max(0.4, Math.min(3, (Number(settings.size) || 100) / 100));
      root.style.transform = 'scale(' + sc + ')';
      root.style.opacity = Math.max(0.1, Math.min(1, (Number(settings.opacity) || 100) / 100));
      var gap = Number(settings.spacing) || 0;
      // Spacing only between visible timers (none under the last one).
      var vis = rows.filter(function(r){ return settings.timers[r.id].on; });
      rows.forEach(function(r){
        r.row.style.marginBottom = (vis.indexOf(r) >= 0 && vis.indexOf(r) < vis.length - 1 ? gap : 0) + 'px';
        // The switch only shows/hides the color controls in the app:
        // the picked colors always stay (same as the timer and maps).
        var col = (settings.colors && settings.colors[r.id]) || TIMERS.filter(function(t){ return t.id === r.id; })[0].color;
        r.chip.el.style.setProperty('--tc', rgb(col));
        var oc = settings.outlines && settings.outlines[r.id];
        r.chip.el.classList.toggle('no-outline', !oc || oc === 'transparent');
        r.chip.el.classList.toggle('neon', typeof oc === 'string' && oc.indexOf('neon:') === 0);
        if(oc && oc !== 'transparent') r.chip.el.style.setProperty('--oc', rgb(oc));
      });
    }

    function tick(){
      if(!state) return;
      var now = Date.now();
      var dur = durations(settings);
      var starts = state.starts || {};
      rows.forEach(function(r){
        var c = r.chip, id = r.id;
        if(!settings.timers[id].on){
          // Timer switched off in the app: not shown at all.
          if(c.shown){ c.shown = false; r.row.style.display = 'none'; }
          return;
        }
        var active = false, left = 0;
        if(starts[id]){ left = dur[id] - (now - starts[id]) / 1000; active = left > 0; }
        if(!c.shown){ r.row.style.display = ''; void c.el.offsetWidth; c.el.classList.remove('gone'); c.shown = true; }
        // Hidden while waiting, if asked -- but never while unlocked, so
        // you can still see what you're moving.
        var hide = !active && !!settings.hideIdle && settings.locked !== false;
        c.el.classList.toggle('hid', hide);
        if(hide){
          // Fading out: keep the running look (in colour, at 0s, empty bar)
          // instead of flashing the grey "full time" version while it fades.
          if(c.wasActive){ c.s.textContent = '0s'; c.fill.style.width = '0%'; c.el.classList.remove('low'); }
          c.wasActive = false;
          return;
        }
        c.wasActive = active;
        // Lit up in its own colour while running, grey and full otherwise.
        c.el.classList.toggle('idle', !active);
        c.s.textContent = Math.ceil(active ? left : dur[id]) + 's';
        c.fill.style.width = (active ? Math.max(0, Math.min(100, left / dur[id] * 100)) : 100) + '%';
        c.el.classList.toggle('low', active && left <= 5);
      });
    }

    return {
      root: root,
      update: function(s, st){ settings = normalize(s); state = st; layout(); tick(); },
      tick: tick
    };
  }

  window.kHooks = { create: create, normalize: normalize, DEFAULTS: DEFAULTS, TIMERS: TIMERS };
})();
