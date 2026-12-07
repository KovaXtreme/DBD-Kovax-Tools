/* Crosshair drawing, shared by the in-app preview and the overlay window.
   window.kCrosshair.draw(ctx, cx, cy, settings, scale) paints one
   crosshair centred on (cx, cy). scale is device pixels per CSS pixel. */
(function(){
  var DEFAULTS = {
    color: '#16f372', outlineColor: '#000000',
    opacity: 100,
    lines: true, lineLen: 8, lineThick: 2, gap: 4, tShape: false, rotate: 0,
    dot: false, dotSize: 2, dotSquare: false,
    circle: false, circleRadius: 12, circleThick: 2,
    outline: true, outlineThick: 1,
    offsetX: 0, offsetY: 0
  };
  var PRESETS = {
    classic:     { lines: true,  tShape: false, rotate: 0,  dot: false, circle: false, lineLen: 8,  lineThick: 2, gap: 4 },
    dot:         { lines: false, dot: true, dotSize: 3, dotSquare: false, circle: false },
    circle:      { lines: false, dot: true, dotSize: 2, circle: true, circleRadius: 12, circleThick: 2 },
    circlecross: { lines: true,  tShape: false, rotate: 0, lineLen: 7, lineThick: 2, gap: 6, dot: true, dotSize: 2, circle: true, circleRadius: 16, circleThick: 2 },
    tshape:      { lines: true,  tShape: true,  rotate: 0, lineLen: 9, lineThick: 2, gap: 3, dot: false, circle: false },
    xshape:      { lines: true,  tShape: false, rotate: 45, lineLen: 8, lineThick: 2, gap: 4, dot: false, circle: false }
  };

  function isNeon(v){ return typeof v === 'string' && v.indexOf('neon:') === 0; }
  function hex(v){ return isNeon(v) ? v.slice(5) : (v || '#ffffff'); }
  function num(v, d){ v = Number(v); return isFinite(v) ? v : d; }

  function normalize(s){
    var o = {};
    Object.keys(DEFAULTS).forEach(function(k){ o[k] = (s && s[k] !== undefined) ? s[k] : DEFAULTS[k]; });
    return o;
  }

  // Builds the crosshair as a list of filled shapes, in CSS pixels
  // around (0, 0), before rotation.
  function shapes(s){
    var list = [];
    if(s.lines){
      var len = num(s.lineLen, 8), th = num(s.lineThick, 2), gap = num(s.gap, 4);
      var h = th / 2;
      list.push({ t:'rect', x: gap, y: -h, w: len, h: th });           // right
      list.push({ t:'rect', x: -gap - len, y: -h, w: len, h: th });    // left
      list.push({ t:'rect', x: -h, y: gap, w: th, h: len });           // bottom
      if(!s.tShape) list.push({ t:'rect', x: -h, y: -gap - len, w: th, h: len }); // top
    }
    if(s.dot){
      var d = num(s.dotSize, 2);
      if(s.dotSquare) list.push({ t:'rect', x: -d / 2, y: -d / 2, w: d, h: d });
      else list.push({ t:'disc', r: d / 2 });
    }
    if(s.circle){
      list.push({ t:'ring', r: num(s.circleRadius, 12), w: num(s.circleThick, 2) });
    }
    return list;
  }

  function trace(ctx, sh, grow){
    ctx.beginPath();
    if(sh.t === 'rect'){
      ctx.rect(sh.x - grow, sh.y - grow, sh.w + grow * 2, sh.h + grow * 2);
    } else if(sh.t === 'disc'){
      ctx.arc(0, 0, Math.max(0.5, sh.r + grow), 0, Math.PI * 2);
    } else if(sh.t === 'ring'){
      var outer = sh.r + sh.w / 2 + grow, inner = Math.max(0, sh.r - sh.w / 2 - grow);
      ctx.arc(0, 0, outer, 0, Math.PI * 2, false);
      ctx.moveTo(inner, 0);
      ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
    }
  }

  function draw(ctx, cx, cy, settings, scale){
    var s = normalize(settings);
    scale = scale || 1;
    var list = shapes(s);
    if(!list.length) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, num(s.opacity, 100) / 100));
    // Snap the centre to a pixel so 1px and 2px lines stay crisp.
    ctx.translate(Math.round(cx * scale), Math.round(cy * scale));
    ctx.scale(scale, scale);
    if(s.lines && num(s.rotate, 0)) ctx.rotate(num(s.rotate, 0) * Math.PI / 180);

    var col = hex(s.color);
    var outline = s.outline && num(s.outlineThick, 1) > 0;
    var ocol = hex(s.outlineColor);
    var ow = num(s.outlineThick, 1);

    if(isNeon(s.outlineColor) && outline){
      ctx.shadowColor = ocol; ctx.shadowBlur = 10 * scale;
    }
    if(outline){
      ctx.fillStyle = ocol;
      list.forEach(function(sh){ trace(ctx, sh, ow); ctx.fill('evenodd'); });
    }
    ctx.shadowBlur = 0;
    if(isNeon(s.color)){ ctx.shadowColor = col; ctx.shadowBlur = 8 * scale; }
    ctx.fillStyle = col;
    list.forEach(function(sh){ trace(ctx, sh, 0); ctx.fill('evenodd'); });
    ctx.restore();
  }

  window.kCrosshair = { draw: draw, DEFAULTS: DEFAULTS, PRESETS: PRESETS, normalize: normalize };
})();
