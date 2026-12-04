(function () {
  'use strict';
  function setup() {
    var device = document.querySelector('.ltk-watch-device');
    if (!device) return;
    var video = device.querySelector('video');
    var canvas = document.createElement('canvas');
    canvas.className = 'ltk-video-glow';
    canvas.width = 24;
    canvas.height = 48;
    canvas.setAttribute('aria-hidden', 'true');
    var context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    device.prepend(canvas);
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var inView = false;
    var frame = null;
    var lastPaint = -Infinity;
    var failed = false;
    var painted = false;
    var useVideoFrames = typeof video.requestVideoFrameCallback === 'function';
    function stop() {
      if (frame === null) return;
      if (useVideoFrames) video.cancelVideoFrameCallback(frame);
      else window.clearTimeout(frame);
      frame = null;
    }
    function paint() {
      if (!inView || document.hidden || video.readyState < 2 || failed) return;
      try {
        // Blend into the previous sample so scene changes gently shift the glow.
        context.globalAlpha = painted && !motion.matches ? 0.12 : 1;
        // Reuse the playing video, with no second download or decoder.
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        painted = true;
        canvas.classList.add('is-ready');
      } catch (_) { failed = true; stop(); }
    }
    function tick(now) {
      frame = null;
      if (now - lastPaint >= 100) { paint(); lastPaint = now; }
      schedule();
    }
    function schedule() {
      if (frame !== null || failed || !inView || document.hidden || video.paused || video.ended || motion.matches) return;
      frame = useVideoFrames ? video.requestVideoFrameCallback(tick) : window.setTimeout(function () { tick(performance.now()); }, 100);
    }
    function refresh() {
      stop();
      paint();
      schedule();
    }
    var observer = new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      refresh();
    });
    observer.observe(device);
    ['loadeddata', 'playing', 'seeked'].forEach(function (event) { video.addEventListener(event, refresh); });
    ['pause', 'ended'].forEach(function (event) { video.addEventListener(event, stop); });
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', refresh);
    motion.addEventListener('change', refresh);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
