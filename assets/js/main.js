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
//  2. after a moment they walk on and fade out at the left end of the ground line;
//  3. a few seconds later they come back from the left (now facing right) and go into the house.
// The smoke and the tree crown keep swaying all the time (style.css).
// Without JavaScript, or for people who prefer reduced motion, the drawing just stays still.
(function () {
  var svg = document.querySelector('.casetta');
  if (!svg || !window.requestAnimationFrame) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function part(name) { return svg.querySelector('.c-' + name); }
  var group = part('gruppo'), man = part('omino'), paws = part('zampe'), leaf = part('anta');

  // Positions are how far the man and the dog are shifted from where they stand in the drawing
  // (in the drawing's own units, 460 x 392); times are in milliseconds.
  var HOME = 350;       // shifted this far right they are inside the house (hidden behind the door jamb)
  var AWAY = -190;      // shifted this far left they have faded out completely
  var STEP = 35;        // length of one step of the man: calm, 10 steps from the door to his place
  var DOG_STEP = 350 / 24; // the dog trots: its legs go back and forth more than twice as often
  var POSES = 7;        // the man's poses in omino-passi.png, from legs together (0) to wide open (6)
  var POSE_H = 78, POSE_PITCH = 82, POSE_W = 54;
  var PAWS = 14;        // how far the dog's legs sway, in degrees
  var HINGE = 430;      // the door hinge (right jamb)
  var PAUSE = 500;      // after the page has loaded, wait this long before starting
  var DOOR = 600;       // the door takes this long to open or close
  var MIRROR = 260;     // coming back they face the other way: mirrored around x = 130
  // The story, one part after the other: [what happens, how long]
  var STORY = [
    ['wait', 450],      // the door starts to open
    ['out', 7000],      // from the house to their place in the drawing (slows down to a stop)
    ['stop', 1300],     // a moment, still: exactly the original drawing
    ['leave', 3600],    // they walk on to the left and fade out
    ['gone', 4000],     // only the house, the smoke and the tree
    ['back', 9300]      // they come back from the left and go into the house
  ];

  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2; }
  // share of the way walked at time p (0 … 1): speeds up for the first `a` part, slows down for the last `b`
  function walked(p, a, b) {
    var v = 1 / (1 - a / 2 - b / 2);
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    if (p < a) return v * p * p / (2 * a);
    if (p < 1 - b || !b) return v * (a / 2 + p - a);
    return 1 - v * (1 - p) * (1 - p) / (2 * b);
  }
  function pose(x, walkedSoFar, mirrored) {
    // the man's legs open and close once per step: show the matching pose of the strip
    var open = Math.abs(Math.sin(Math.PI * walkedSoFar / STEP));
    man.setAttribute('viewBox', '0 ' + Math.round(open * (POSES - 1)) * POSE_PITCH + ' ' + POSE_W + ' ' + POSE_H);
    paws.setAttribute('transform', 'translate(0 340) skewX(' + (PAWS * Math.sin(2 * Math.PI * walkedSoFar / DOG_STEP)).toFixed(2) + ') translate(0 -340)');
    group.setAttribute('transform', 'translate(' + x.toFixed(2) + ' 0)' + (mirrored ? ' translate(' + MIRROR + ' 0) scale(-1 1)' : ''));
  }
  // where they are at time t: [shift, distance walked so far, mirrored?, part of the story]
  function where(t) {
    for (var i = 0, start = 0; i < STORY.length; start += STORY[i][1], i++) {
      var p = (t - start) / STORY[i][1];
      if (p > 1) continue;
      switch (STORY[i][0]) {
        case 'wait': return [HOME, 0, false, 'out'];
        case 'out': var x = HOME * (1 - walked(p, .08, .2)); return [x, HOME - x, false, 'out'];
        case 'stop': return [0, HOME, false, 'stop'];
        case 'leave': x = AWAY * walked(p, .15, 0); return [x, HOME - x, false, 'leave'];
        case 'gone': return [AWAY, HOME - AWAY, false, 'gone'];
        case 'back': x = AWAY + (HOME - AWAY) * p; return [x, HOME - AWAY + x - AWAY, true, 'back'];
      }
    }
    return null; // the end: they are home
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

  pose(HOME, 0, false); // hidden inside the house until the pictures have loaded
  var t = 0, last = null;
  function frame(now) {
    if (last !== null) t += Math.min(now - last, 50); // a tab in the background just pauses the story
    last = now;
    var w = where(t);
    if (w) pose(w[0], w[1], w[2]);
    // open while they come out (until they are well past the door) and while they walk in
    var open = w && ((w[3] === 'out' && w[0] > 215) || (w[3] === 'back' && w[0] > 155));
    var moving = door(t, open);
    if (w || moving) requestAnimationFrame(frame);
  }
  function start() { setTimeout(function () { requestAnimationFrame(frame); }, PAUSE); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
