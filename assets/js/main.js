// Mobile menu
(function () {
  var toggle = document.querySelector('.menu-toggle');
  if (!toggle) return;
  toggle.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) toggle.click();
  });
})();

// Header: gets a light background and a thin line once the page has scrolled a little
(function () {
  var last = null;
  function update() {
    var scrolled = window.pageYOffset > 24;
    if (scrolled !== last) {
      document.body.classList.toggle('is-scrolled', scrolled);
      last = scrolled;
    }
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// Before/after slider: drag across the picture (or use the arrow keys) to compare
document.querySelectorAll('.compare').forEach(function (box) {
  var input = box.querySelector('input');
  var dragging = false;
  function set(percent) {
    percent = Math.max(0, Math.min(100, percent));
    box.style.setProperty('--pos', percent + '%');
    if (input) input.value = Math.round(percent);
  }
  function follow(e) {
    var r = box.getBoundingClientRect();
    set((e.clientX - r.left) / r.width * 100);
  }
  box.addEventListener('pointerdown', function (e) {
    dragging = true;
    box.classList.add('is-dragging');
    try { box.setPointerCapture(e.pointerId); } catch (err) { /* keep going without capture */ }
    if (e.pointerType !== 'touch') follow(e); // on phones, wait for a sideways swipe (so the page can still scroll)
  });
  box.addEventListener('pointermove', function (e) { if (dragging) follow(e); });
  function stop() { dragging = false; box.classList.remove('is-dragging'); }
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  if (input) input.addEventListener('input', function () { set(+input.value); });
});

// Before/after carousel arrows (loops around at both ends)
document.querySelectorAll('.carousel').forEach(function (carousel) {
  var track = carousel.querySelector('.carousel-track');
  function step() {
    var item = track.querySelector('li');
    return item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth;
  }
  function go(dir) {
    var max = track.scrollWidth - track.clientWidth - 2;
    if (dir > 0 && track.scrollLeft >= max) track.scrollTo({ left: 0 });
    else if (dir < 0 && track.scrollLeft <= 2) track.scrollTo({ left: track.scrollWidth });
    else track.scrollBy({ left: dir * step() });
  }
  carousel.querySelector('[data-dir="prev"]').addEventListener('click', function () { go(-1); });
  carousel.querySelector('[data-dir="next"]').addEventListener('click', function () { go(1); });
});

// Home: the big photo zooms in slightly while you scroll down, and back out when you scroll up.
// Same maths as the old Squarespace site (its background "parallax" effect with intensity 5,
// angle 179° and zoom end 14): about +2.6% at the top of the page up to about +20% when the photo
// has scrolled away, with a small sideways drift, softly following the scroll.
(function () {
  var photos = document.querySelectorAll('.zoom-on-scroll');
  if (!photos.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var AMOUNT = 5 * 0.01 * 0.5;               // intensity 5
  var ZOOM_START = 0, ZOOM_END = 0.14;       // zoom end 14
  var DRIFT = Math.cos(179 * Math.PI / 180); // angle 179°: drifts to the left as you scroll down

  var items = Array.prototype.map.call(photos, function (img) {
    return { img: img, box: img.parentNode, shown: -1, target: 0, visible: false };
  });

  // How far you have scrolled past the photo: 0 at the start, 1 once it has left the top of the screen.
  // Like Squarespace, it starts counting from the top of the page when the photo is near it.
  function measure(item) {
    var screen = window.innerHeight;
    var rect = item.box.getBoundingClientRect();
    var pageTop = rect.top + window.pageYOffset;
    var pageBelow = document.body.scrollHeight - pageTop - rect.height;
    var before = Math.min(pageTop, screen);
    var after = Math.min(pageBelow, screen);
    var range = before + rect.height + after - screen;
    var progress = range <= 0 ? 1 : (before - rect.top) / range;
    item.target = Math.min(1, Math.max(0, progress));
    item.visible = rect.bottom > 0 && rect.top < screen;
  }

  function draw(item) {
    var p = item.shown;
    var k = 1 - AMOUNT - (ZOOM_START + (ZOOM_END - ZOOM_START) * p);
    var shift = DRIFT * AMOUNT * (p - 0.5) / k * item.img.offsetWidth;
    item.img.style.transform =
      'translate(calc(-50% + ' + shift.toFixed(2) + 'px), -50%) scale(' + (1 / k).toFixed(4) + ')';
  }

  var queued = false;
  function frame() {
    queued = false;
    var moving = false;
    items.forEach(function (item) {
      measure(item);
      var gap = item.target - item.shown;
      if (!item.visible || item.shown < 0 || Math.abs(gap) < 0.001) {
        item.shown = item.target;          // off screen: jump straight there
      } else {
        item.shown += gap * 0.1;           // on screen: follow the scroll softly
        moving = true;
      }
      draw(item);
    });
    if (moving) wake();
  }
  function wake() {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  window.addEventListener('load', wake);
  wake();
})();

// Servizi: services open and close smoothly, and the photo beside them grows and shrinks with them
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.accordion details').forEach(function (item) {
    var busy = false;
    item.querySelector('summary').addEventListener('click', function (e) {
      if (reduce.matches) return; // no animation: the browser opens/closes it instantly
      e.preventDefault();
      if (busy) return;
      busy = true;
      var opening = !item.open;
      var from = item.offsetHeight;
      item.open = opening;        // measure the final height...
      var to = item.offsetHeight;
      item.open = true;           // ...but keep the text visible while it closes
      item.classList.toggle('is-closing', !opening);
      item.style.overflow = 'hidden';
      item.style.height = from + 'px';
      void item.offsetHeight;     // start from the current height
      item.style.transition = 'height .4s ease 0s';
      item.style.height = to + 'px';
      setTimeout(function () {
        item.open = opening;
        item.classList.remove('is-closing');
        item.style.height = item.style.overflow = item.style.transition = '';
        busy = false;
      }, 450);
    });
  });
})();

// Fade-in as things scroll into view: images, text and buttons.
// The fade is switched on from here, so everything stays visible if JavaScript doesn't run.
(function () {
  if (!('IntersectionObserver' in window)) return;
  var items = document.querySelectorAll([
    'main img:not(.zoom-on-scroll):not(.compare img):not(.carousel-track img):not(.card img):not(.row img)',
    'main .row > figure',
    'main .compare-wrap',
    'main .carousel',
    'main .card',
    'main h1:not(.visually-hidden)',
    'main h2:not(summary h2)',
    'main h3:not(.card h3)',
    'main p:not(details p):not(.card p)',
    'main li:not(.carousel-track li)',
    'main details',
    'main .btn',
    'main .swatches',
    '.footer-cta-text > *',
    '.footer-cta .btn'
  ].join(','));
  var io = new IntersectionObserver(function (entries) {
    var n = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      io.unobserve(el);
      el.style.transitionDelay = Math.min(n++ * 0.08, 0.6) + 's'; // things that appear together fade in one after another
      el.classList.add('is-visible');
      setTimeout(function () { // done: give the element back its normal styles (e.g. button hover)
        el.classList.remove('reveal', 'is-visible');
        el.style.transitionDelay = '';
      }, 1600);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
})();

// Home: the house sketch comes alive once, as a little story:
//  1. the door opens, the dog and then the man come out and walk to the left, step by step, and stop
//     exactly where they are in the original drawing (the door closes behind them);
//  2. two birds fly across the sky, from left to right, rising a little: the man looks up at them,
//     while the dog lowers its head and sniffs the ground;
//  3. they walk on and fade out at the left end of the ground line;
//  4. a single bird comes from the right, lands on a branch of the tree, stays a moment, flies off to the left;
//  5. a gust of wind bends the smoke and then the tree, and blows a few leaves off, which fade before the ground;
//  6. the man and the dog come back from the left (now facing right) and go into the house.
// The smoke and the tree crown keep swaying all the time (style.css); the bird on the branch sways with it.
// Without JavaScript, or for people who prefer reduced motion, the drawing just stays still.
(function () {
  var svg = document.querySelector('.casetta');
  if (!svg || !window.requestAnimationFrame) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function part(name) { return svg.querySelector('.c-' + name); }
  var group = part('gruppo'), man = part('omino'), dog = part('cane'), paws = part('zampe'), leaf = part('anta');
  var birds = svg.querySelectorAll('.c-uccello'), solo = part('uccello-solo');
  var gust = part('raffica'), puff = part('soffio'), leaves = svg.querySelectorAll('.c-foglia');

  // Positions are how far the man and the dog are shifted from where they stand in the drawing
  // (in the drawing's own units, 460 x 392); times are in milliseconds.
  var HOME = 350;       // shifted this far right they are inside the house (hidden behind the door jamb)
  var AWAY = -190;      // shifted this far left they have faded out completely
  var STEP = 35;        // length of one step of the man: calm, 10 steps from the door to his place
  var DOG_STEP = 350 / 24; // the dog trots: its legs go back and forth more than twice as often
  // The pictures with the poses, one under the other (see _strumenti/casetta-livelli.py):
  var MAN = { w: 54, h: 78, pitch: 82 };  // 0-6 walking (legs together … wide open), 7-12 looking up (a little … fully)
  var DOG = { w: 77, h: 44, pitch: 48 };  // 0 head up … 6 nose on the ground
  var PAWS = 14;        // how far the dog's legs sway, in degrees
  var HINGE = 430;      // the door hinge (right jamb)
  var PAUSE = 500;      // after the page has loaded, wait this long before starting
  var DOOR = 600;       // the door takes this long to open or close
  var MIRROR = 260;     // coming back they face the other way: mirrored around x = 130
  // The story, one part after the other: [what happens, how long]
  var STORY = [
    ['wait', 450],      // the door starts to open
    ['out', 7000],      // from the house to their place in the drawing (slows down to a stop)
    ['stop', 5600],     // two birds fly by, the man looks up at them, the dog sniffs; then both as in the drawing
    ['leave', 3600],    // they walk on to the left and fade out
    ['gone', 12600],    // the single bird comes, rests on a branch, goes; a pause; a gust of wind; a pause
    ['back', 9300]      // they come back from the left and go into the house
  ];
  // The birds are drawn like the rest of the sketch, as with a felt-tip pen: the line is a little thicker or
  // thinner here and there and wobbles slightly (always in the same places for the same bird: `seed`).
  // The two birds: [start (ms into 'stop'), time to cross, height at the left edge, how much they rise,
  // size, wing beats per second, shape]. Not regular: each wing has its own length and curve, and the right
  // wing beats a little after the left one.
  // A wing is [tip x, tip y up, tip y down, 1st curve point x, y up, y down, 2nd curve point x, y up, y down]
  // (the points of the curve from the tip to the body); body = where the two wings meet; pen = line thickness.
  var BIRDS = [
    [200, 5000, 150, 80, 1.2, 3.1, { left: [-11.5, -4.5, 6, -8, -7, 2, -3.5, -3.5, .5],
                                     right: [8.5, -2, 5, 5.5, -4.5, 1.5, 2, -2.5, .8], body: [0, 2.2], lag: .5, pen: 3.5, seed: 1 }],
    [700, 4700, 170, 72, 1, 3.7, { left: [-8, -1.5, 5, -5.5, -4, 1.5, -2, -2, .6],
                                   right: [11, -5, 5.5, 8, -6.5, 2.5, 3.5, -3, 1], body: [.6, 2.6], lag: -.6, pen: 3.4, seed: 3 }]
  ];
  // The single bird: smaller, and once on the branch just a small shapeless black spot: its line gets short
  // and thick, so the wings seem to fold into the body.
  // Leaving, it swoops off the branch, quick, with its wings almost still: glide = [where the wings are
  // (0 up … 1 down), how much they still move, beats per second].
  var SOLO = { left: [-10, -3.5, 5.5, -7, -6, 1.5, -3, -3, .6], right: [10.5, -4, 5, 7, -6.5, 2, 2.5, -3, .8],
               body: [0, 2.2], lag: .4, pen: 3, seed: 5, size: .65, beats: 3.4, glide: [.45, .2, 1.5] };
  // Its swoop, one curve from the branch: it drops almost straight down, bottoms out low and rises a little
  // as it flies off to the left (two curve points and the end, past the left edge)
  var SWOOP = [[205, 305], [110, 318], [-40, 290]];
  var PERCHED = [[-3.8, -2.9], [-2.8, -3.2], [-1.4, -2.9], [0, -2.7], [1.4, -2.5], [2.8, -2.6], [3.9, -2.9]]; // its line: 2 curves
  var PERCHED_PEN = [[0, 2.4], [.2, 4.3], [.5, 5.1], [.8, 4.1], [1, 2.2]]; // [along the line, thickness]
  var BRANCH = [215, 268.6];  // where it sits: on the leftmost branch of the tree (its belly on the line)
  // [time] within 'gone': a moment of nothing, it flies in and lands, rests, flies off (quicker), a moment of nothing
  var SOLO_IN = [600, 2600], SOLO_REST = 1800, SOLO_OUT = 1200;
  var PEN = 25;               // points along a bird's line: 12 steps for each of its two curves
  // The gust of wind, before they come back, blowing to the left like the breeze but stronger: at (ms into
  // 'gone'), how long, how far the crown bends (degrees, at most), how long the wind takes to build up (ms),
  // how the smoke bends ([turn, bend], degrees), how much earlier the smoke feels it (the wind comes from the
  // right, so it reaches the chimney first). The crown bends where it sits on the trunk, the smoke at the chimney.
  var GUST = { at: 7600, length: 4500, lean: 7, rise: 900, smoke: [-3, 7], lead: 250 };
  var CROWN = [247, 317], CHIMNEY = [350, 192];
  // The leaves it blows off: [start (ms into the gust), x, y where they come off, how far the wind carries
  // them, how far they fall, turns, how long until they have faded away, size]
  var LEAVES = [[300, 205, 250, -75, 55, 1.2, 2500, 1.35], [550, 222, 296, -60, 42, -.9, 2200, 1.15],
                [750, 200, 272, -95, 60, 1.6, 2700, 1.5], [900, 236, 224, -110, 75, -1.3, 2900, 1.2],
                [1150, 262, 302, -50, 40, 1, 2100, 1.1]];
  var LEAF = [[-2.8, 0], [-1.8, -.7], [-.9, -.9], [0, -.9], [.9, -.9], [1.8, -.7], [2.8, 0]]; // a leaf's line
  var LEAF_PEN = [[0, .5], [.5, 2.8], [1, .4]];                                                 // and its thickness
  var GONE_AT = 0;            // when 'gone' starts
  for (var s = 0; STORY[s][0] !== 'gone'; s++) GONE_AT += STORY[s][1];

  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2; }
  function clamp(p) { return Math.max(0, Math.min(1, p)); }
  // share of the way walked at time p (0 … 1): speeds up for the first `a` part, slows down for the last `b`
  function walked(p, a, b) {
    var v = 1 / (1 - a / 2 - b / 2);
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    if (p < a) return v * p * p / (2 * a);
    if (p < 1 - b || !b) return v * (a / 2 + p - a);
    return 1 - v * (1 - p) * (1 - p) / (2 * b);
  }
  // 0 before a, eases up to 1 by b, stays 1 until c, eases back to 0 by d
  function hold(ms, a, b, c, d) {
    if (ms <= a || ms >= d) return 0;
    if (ms < b) return ease((ms - a) / (b - a));
    if (ms <= c) return 1;
    return 1 - ease((ms - c) / (d - c));
  }
  function show(strip, el, k) { el.setAttribute('viewBox', '0 ' + k * strip.pitch + ' ' + strip.w + ' ' + strip.h); }
  function pose(x, walkedSoFar, mirrored, sniff, look) {
    // the man's legs open and close once per step; when he looks up, his legs are together
    var open = Math.abs(Math.sin(Math.PI * walkedSoFar / STEP));
    var up = Math.round(look * 6);
    show(MAN, man, up ? 6 + up : Math.round(open * 6));
    show(DOG, dog, Math.round(sniff * 6));
    paws.setAttribute('transform', 'translate(0 340) skewX(' + (PAWS * Math.sin(2 * Math.PI * walkedSoFar / DOG_STEP)).toFixed(2) + ') translate(0 -340)');
    group.setAttribute('transform', 'translate(' + x.toFixed(2) + ' 0)' + (mirrored ? ' translate(' + MIRROR + ' 0) scale(-1 1)' : ''));
  }
  // where they are at time t: [shift, distance walked so far, mirrored?, part of the story,
  // dog's head down (0 … 1), man looking up (0 … 1), ms into this part]
  function where(t) {
    for (var i = 0, start = 0; i < STORY.length; start += STORY[i][1], i++) {
      var p = (t - start) / STORY[i][1], ms = t - start;
      if (p > 1) continue;
      switch (STORY[i][0]) {
        case 'wait': return [HOME, 0, false, 'out', 0, 0, ms];
        case 'out': var x = HOME * (1 - walked(p, .08, .2)); return [x, HOME - x, false, 'out', 0, 0, ms];
        case 'stop':
          // the dog lowers its head (0.7 s), makes one small sniff, raises it again;
          // the man looks up while the birds are in the sky, then looks down again
          var sniff = hold(ms, 0, 700, 1900, 2500);
          if (ms > 900 && ms < 1500) sniff *= 1 - .1 * (1 - Math.cos(2 * Math.PI * (ms - 900) / 600));
          return [0, HOME, false, 'stop', sniff, hold(ms, 900, 1600, 3900, 4500), ms];
        case 'leave': x = AWAY * walked(p, .15, 0); return [x, HOME - x, false, 'leave', 0, 0, ms];
        case 'gone': return [AWAY, HOME - AWAY, false, 'gone', 0, 0, ms];
        case 'back': x = AWAY + (HOME - AWAY) * p; return [x, HOME - AWAY + x - AWAY, true, 'back', 0, 0, ms];
      }
    }
    return null; // the end: they are home
  }

  // A bird is one line of two curves (in flight: left wing + right wing; sitting: head + body and tail),
  // followed in PEN points and drawn as a filled outline around it, with round ends.
  function bez(a, b, c, d, t) {
    var u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
            u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
  }
  function line(p) { // p: start, 2 curve points, middle, 2 curve points, end
    var out = [], j;
    for (j = 0; j <= 12; j++) out.push(bez(p[0], p[1], p[2], p[3], j / 12));
    for (j = 1; j <= 12; j++) out.push(bez(p[3], p[4], p[5], p[6], j / 12));
    return out;
  }
  // the line of a bird in flight, with its wings where they are at this moment, k times its size;
  // the wings go up and down around `mid` by `amp` (normally all the way: .5 ± .5)
  function wings(s, beats, ms, i, k, mid, amp) {
    var beat = 2 * Math.PI * beats * ms / 1000 + i * 2;
    if (mid === undefined) { mid = .5; amp = .5; }
    function wing(w, g) { // tip, 1st and 2nd curve point, with the wing at g (0 up … 1 down)
      function y(up, down) { return (up + (down - up) * g) * k; }
      return [[w[0] * k, y(w[1], w[2])], [w[3] * k, y(w[4], w[5])], [w[6] * k, y(w[7], w[8])]];
    }
    var l = wing(s.left, mid + amp * Math.sin(beat)), r = wing(s.right, mid + amp * Math.sin(beat - s.lag));
    return line([l[0], l[1], l[2], [s.body[0] * k, s.body[1] * k], r[2], r[1], r[0]]);
  }
  // the thickness along a flying bird's line: a little thinner at the wing tips
  function flightPen(pen) {
    var out = [];
    for (var i = 0; i < PEN; i++) out.push(pen * (.7 + .3 * Math.min(1, Math.min(i, PEN - 1 - i) / (PEN - 1) / .12)));
    return out;
  }
  // smooth random values (about -1 … 1) with a little roughness on top, always the same for the same seed
  function wobble(seed) {
    var r = [], out = [], k, v;
    for (k = 0; k < PEN + 2; k++) { v = Math.sin((k + 1) * 12.9898 + seed * 78.233) * 43758.5453; r.push(2 * (v - Math.floor(v)) - 1); }
    for (k = 0; k < PEN; k++) out.push(.25 * r[k] + .95 * r[k + 1] + .25 * r[k + 2]);
    return out;
  }
  // the outline of a line (pts) drawn with a pen of thickness pen[i]: thick[] makes it thicker or thinner,
  // wob[] moves it sideways (by `amount` at most)
  function outline(pts, pen, thick, wob, amount) {
    var left = [], right = [], ends = [];
    for (var i = 0; i < PEN; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(PEN - 1, i + 1)];
      var tx = b[0] - a[0], ty = b[1] - a[1], len = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= len; ty /= len;
      var h = pen[i] * (1 + .16 * thick[i]) / 2;
      var cx = pts[i][0] - ty * amount * wob[i], cy = pts[i][1] + tx * amount * wob[i];
      left.push([cx - ty * h, cy + tx * h]);
      right.unshift([cx + ty * h, cy - tx * h]);
      if (i === 0 || i === PEN - 1) ends.push([cx, cy, tx, ty, h]);
    }
    function cap(e, sgn) { // a round end
      var out = [];
      for (var q = 1; q <= 3; q++) {
        var c = Math.cos(q * Math.PI / 4), s = Math.sin(q * Math.PI / 4);
        out.push([e[0] + sgn * (e[2] * s - e[3] * c) * e[4], e[1] + sgn * (e[2] * c + e[3] * s) * e[4]]);
      }
      return out;
    }
    var all = left.concat(cap(ends[1], 1), right, cap(ends[0], -1));
    return 'M' + all.map(function (p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join(' L') + 'Z';
  }
  function put(el, d, x, y) { el.setAttribute('d', d); el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'); }
  function hide(el) { el.setAttribute('transform', 'translate(-80 0)'); }
  var looks = BIRDS.map(function (b) { return { pen: flightPen(b[6].pen), thick: wobble(b[6].seed), wob: wobble(b[6].seed + 1) }; });
  var soloLook = { pen: flightPen(SOLO.pen), thick: wobble(SOLO.seed), wob: wobble(SOLO.seed + 1) };
  // the thickness along a line, from [along the line (0 … 1), thickness] pairs
  function profile(keys) {
    var out = [];
    for (var k = 0, j = 1; k < PEN; k++) {
      var along = k / (PEN - 1);
      while (along > keys[j][0]) j++;
      var a = keys[j - 1], b = keys[j];
      out.push(a[1] + (b[1] - a[1]) * (along - a[0]) / (b[0] - a[0]));
    }
    return out;
  }
  var perched = line(PERCHED), perchedPen = profile(PERCHED_PEN);
  // each leaf drawn once, with the same pen, at its own size
  function shapeLeaf(el, n) {
    var size = LEAVES[n][7];
    var pts = line(LEAF.map(function (p) { return [p[0] * size, p[1] * size]; }));
    el.setAttribute('d', outline(pts, profile(LEAF_PEN), wobble(11 + 2 * n), wobble(12 + 2 * n), .15));
  }
  for (var n = 0; n < leaves.length; n++) shapeLeaf(leaves[n], n);

  // How hard the wind pushes, g ms into the gust (0 … 1): it builds up smoothly, then lets go slowly, and the
  // tree swings back a little past straight before it settles
  function push(g) {
    function bump(g, top) { return g <= 0 ? 0 : (g / top) * (g / top) * Math.exp(2 * (1 - g / top)); }
    return g > GUST.length ? 0 : bump(g, GUST.rise) - .18 * bump(g - 2.3 * GUST.rise, .8 * GUST.rise);
  }
  function bend(el, at, turn, skew) { // turn and bend el around the point `at`
    if (!turn && !skew) return el.removeAttribute('transform');
    el.setAttribute('transform', 'translate(' + at[0] + ' ' + at[1] + ') rotate(' + turn.toFixed(2) + ') skewX(' +
                    skew.toFixed(2) + ') translate(' + -at[0] + ' ' + -at[1] + ')');
  }
  // The gust (g = ms into it): first the smoke, then the crown bend softly to the left and slowly come back;
  // the leaves come off one after the other, the wind carries them to the left, they turn and sway as they
  // fall, and fade away
  function blow(g) {
    var air = push(g + GUST.lead), tree = push(g);
    bend(puff, CHIMNEY, GUST.smoke[0] * air, GUST.smoke[1] * air);
    bend(gust, CROWN, 0, GUST.lean * tree);
    for (var i = 0; i < leaves.length; i++) {
      var L = LEAVES[i], u = g - L[0], p = u / L[6];
      if (p < 0 || p > 1) { leaves[i].setAttribute('opacity', '0'); continue; }
      var x = L[1] + L[3] * (1 - (1 - p) * (1 - p)) + 3 * Math.sin(2 * Math.PI * 1.3 * u / 1000 + i);
      var y = L[2] + L[4] * Math.pow(p, 1.2);
      var turn = L[5] * 360 * p + 25 * Math.sin(2 * Math.PI * 1.6 * u / 1000 + i);
      leaves[i].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + turn.toFixed(1) + ')');
      leaves[i].setAttribute('opacity', Math.min(1, p / .06, (1 - p) / .3).toFixed(2));
    }
  }

  // the two birds crossing the sky (ms into 'stop', or -1 when it is not their turn)
  function fly(ms) {
    for (var i = 0; i < birds.length; i++) {
      var b = BIRDS[i], q = (ms - b[0]) / b[1];
      if (ms < 0 || q < 0 || q > 1) { hide(birds[i]); continue; }
      put(birds[i], outline(wings(b[6], b[5], ms, i, b[4]), looks[i].pen, looks[i].thick, looks[i].wob, .3),
          -30 + 520 * q, b[2] - b[3] * q + 4 * Math.sin(2 * Math.PI * q));
    }
  }
  // the single bird (ms into 'gone', or -1 when it is not its turn)
  function visit(ms) {
    var a = SOLO_IN[0], b = a + SOLO_IN[1], c = b + SOLO_REST, d = c + SOLO_OUT;
    if (ms < a || ms > d) return hide(solo);
    var x, y, fold;
    if (ms < b) { // from the right edge, slowing down and gliding down onto the branch; the wings fold at the end
      var p = (ms - a) / (b - a), e = 1 - (1 - p) * (1 - p);
      x = 490 + (BRANCH[0] - 490) * e;
      y = 165 + (BRANCH[1] - 165) * Math.pow(p, 1.6);
      fold = ease(clamp((p - .78) / .22));
    } else if (ms < c) { // resting
      x = BRANCH[0]; y = BRANCH[1]; fold = 1;
    } else { // it lets itself drop and swoops off along its curve, faster and faster
      var q = (ms - c) / (d - c), at = bez(BRANCH, SWOOP[0], SWOOP[1], SWOOP[2], .6 * q + .4 * q * q);
      x = at[0]; y = at[1];
      fold = 1 - ease(clamp(q / .15));
    }
    // its line and thickness, between flying (fold 0) and sitting (fold 1)
    var f = ms < c ? wings(SOLO, SOLO.beats, ms, 0, SOLO.size)
                   : wings(SOLO, SOLO.glide[2], ms, 0, SOLO.size, SOLO.glide[0], SOLO.glide[1]);
    var pts = [], pen = [];
    for (var k = 0; k < PEN; k++) {
      pts.push([f[k][0] + (perched[k][0] - f[k][0]) * fold, f[k][1] + (perched[k][1] - f[k][1]) * fold]);
      pen.push(soloLook.pen[k] + (perchedPen[k] - soloLook.pen[k]) * fold);
    }
    put(solo, outline(pts, pen, soloLook.thick, soloLook.wob, .3 + .15 * fold), x, y); // sitting: lumpier
  }

  // The door eases towards open or closed, starting from wherever it is
  var doorFrom = 0, doorTo = 0, doorSince = 0;
  function door(t, wantOpen) {
    var target = wantOpen ? 1 : 0;
    var now = doorFrom + (doorTo - doorFrom) * Math.min(1, (t - doorSince) / DOOR);
    if (target !== doorTo) { doorFrom = now; doorTo = target; doorSince = t; }
    var k = ease(doorFrom + (doorTo - doorFrom) * Math.min(1, (t - doorSince) / DOOR));
    leaf.setAttribute('transform', 'translate(' + HINGE + ' 0) scale(' + (1 - 1.45 * k).toFixed(3) + ' 1) translate(' + -HINGE + ' 0)');
    return k > 0 && t - doorSince < DOOR; // still moving
  }

  pose(HOME, 0, false, 0, 0); // hidden inside the house until the pictures have loaded
  var t = 0, last = null;
  function frame(now) {
    if (last !== null) t += Math.min(now - last, 50); // a tab in the background just pauses the story
    last = now;
    var w = where(t);
    if (w) pose(w[0], w[1], w[2], w[4], w[5]);
    fly(w && w[3] === 'stop' ? w[6] : -1);
    visit(w && w[3] === 'gone' ? w[6] : -1);
    blow(t - GONE_AT - GUST.at);
    // open while they come out (until they are well past the door) and while they walk in
    var open = w && ((w[3] === 'out' && w[0] > 215) || (w[3] === 'back' && w[0] > 155));
    var moving = door(t, open);
    if (w || moving) requestAnimationFrame(frame);
  }
  function start() { setTimeout(function () { requestAnimationFrame(frame); }, PAUSE); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
