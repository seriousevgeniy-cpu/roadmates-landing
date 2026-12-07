// New Year look. Switches itself on from 1 December to 14 January and off for the rest of the year.
// For checking out of season: add ?ny=1 (force on) or ?ny=0 (force off) to the address.
// Loaded in <head> so the `ny` class is set before the page is drawn.
(function () {
  var now = new Date();
  var month = now.getMonth();
  var force = new URLSearchParams(window.location.search).get('ny');
  var on = force === '1' || (force !== '0' && (month === 11 || (month === 0 && now.getDate() <= 14)));
  if (!on) return;
  document.documentElement.classList.add('ny');

  var SNOW_KEY = 'rm-snow';

  function snowOff() {
    try { return localStorage.getItem(SNOW_KEY) === 'off'; } catch (e) { return false; }
  }

  // Six-armed snowflakes, drawn once into small off-screen pictures and then reused every frame.
  // Each shape: where the side branches sit on an arm (share of its length) and how long they are.
  var SHAPES = [
    [[0.42, 0.34], [0.68, 0.24]],
    [[0.55, 0.42]],
    [[0.3, 0.2], [0.52, 0.3], [0.76, 0.18]],
  ];

  function makeSprite(branches) {
    var size = 72, c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var R = size / 2 - 6;
    g.translate(size / 2, size / 2);
    g.strokeStyle = '#ffffff';
    g.lineCap = 'round';
    g.lineWidth = 4.2;
    g.shadowColor = 'rgba(170, 215, 255, 0.95)';
    g.shadowBlur = 6;
    g.beginPath();
    for (var arm = 0; arm < 6; arm++) {
      g.moveTo(0, 0);
      g.lineTo(0, -R);
      for (var b = 0; b < branches.length; b++) {
        var y = -R * branches[b][0], len = R * branches[b][1];
        g.moveTo(0, y);
        g.lineTo(len * 0.8, y - len * 0.65);
        g.moveTo(0, y);
        g.lineTo(-len * 0.8, y - len * 0.65);
      }
      g.rotate(Math.PI / 3);
    }
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 4.5, 0, 6.2832);
    g.fill();
    return c;
  }

  // Light snow on one canvas: never catches clicks, stops in a background tab,
  // and is not started at all for visitors who asked the system for less motion.
  function setupSnow() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'ny-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var flakes = [], w = 0, h = 0, raf = 0, last = 0;
    var sprites = SHAPES.map(makeSprite);

    function newFlake(anyHeight) {
      // Mostly small flakes with a few big ones, so the snow has depth.
      var size = 9 + Math.pow(Math.random(), 2) * 19;
      return {
        x: Math.random() * w,
        y: anyHeight ? Math.random() * h : -size,
        size: size,
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
        speed: 16 + size * 1.7,
        phase: Math.random() * 6.28,
        angle: Math.random() * 6.28,
        spin: (Math.random() - 0.5) * 0.9,
        alpha: 0.65 + Math.random() * 0.35,
      };
    }

    function resize() {
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      var oldW = w;
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      var want = Math.min(80, Math.round(w / 16));
      if (oldW !== w) {
        flakes = [];
        for (var i = 0; i < want; i++) flakes.push(newFlake(true));
      }
    }

    function frame(t) {
      var dt = Math.min(0.05, (t - last) / 1000 || 0);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.speed * dt;
        f.phase += dt;
        f.x += Math.sin(f.phase) * 12 * dt;
        f.angle += f.spin * dt;
        if (f.y > h + f.size) flakes[i] = f = newFlake(false);
        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.drawImage(f.sprite, -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf || document.hidden || snowOff()) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, w, h);
    }

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'ny-snow-toggle';
    function label() {
      toggle.textContent = snowOff() ? '❄ Включить снег' : '❄ Выключить снег';
    }
    toggle.addEventListener('click', function () {
      var off = !snowOff();
      try { localStorage.setItem(SNOW_KEY, off ? 'off' : 'on'); } catch (e) {}
      label();
      if (off) stop(); else start();
    });
    label();
    var footer = document.querySelector('footer');
    (footer || document.body).appendChild(toggle);

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  // New Year music (Pixabay, author "starostin"). Browsers do not let a page start sound by itself,
  // so it plays only after a tap on the button. The file is downloaded only then (preload "none").
  function setupMusic() {
    var audio = new Audio();
    audio.preload = 'none';
    audio.src = 'audio/ny-happy-christmas.mp3';
    audio.loop = true;
    audio.volume = 0.4;

    var btn = document.getElementById('nyMusicBtn');
    if (!btn) return;
    var icon = btn.querySelector('.ny-music-icon');
    var label = btn.querySelector('.ny-music-label');
    // Small copy in the corner: only while music plays and the big button is scrolled away.
    var mini = document.createElement('button');
    mini.type = 'button';
    mini.className = 'ny-music-mini';
    mini.textContent = '🔊 Выключить музыку';
    mini.hidden = true;
    document.body.appendChild(mini);

    var wanted = false; // the visitor turned the music on (it may still be paused in a hidden tab)
    var bigVisible = true;

    function show() {
      icon.textContent = wanted ? '🔊' : '🎵';
      label.textContent = wanted ? 'Выключить музыку' : 'Включить новогоднюю музыку';
      btn.classList.toggle('ny-music--on', wanted);
      btn.setAttribute('aria-pressed', wanted ? 'true' : 'false');
      mini.hidden = !wanted || bigVisible;
    }
    function play() {
      var started = audio.play();
      if (started && started.catch) {
        started.catch(function (err) {
          if (err && err.name === 'AbortError') return; // paused again before it started
          wanted = false;
          show();
        });
      }
    }
    function toggle() {
      wanted = !wanted;
      show();
      if (wanted) {
        play();
        if (window.ym) { try { ym(113654814, 'reachGoal', 'ny_music_on'); } catch (e) {} }
      } else {
        audio.pause();
      }
    }
    btn.addEventListener('click', toggle);
    mini.addEventListener('click', toggle);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        bigVisible = entries[entries.length - 1].isIntersecting;
        show();
      }).observe(btn);
    }
    document.addEventListener('visibilitychange', function () {
      if (!wanted) return;
      if (document.hidden) audio.pause(); else play();
    });
    show();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var year = month === 11 ? now.getFullYear() + 1 : now.getFullYear();
    var greeting = month === 0 ? 'С Новым ' + year + ' годом!' : 'С наступающим ' + year + ' годом!';
    document.querySelectorAll('[data-ny-greeting]').forEach(function (el) { el.textContent = greeting; });
    setupSnow();
    setupMusic();
  });
})();
