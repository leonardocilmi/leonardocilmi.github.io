(function () {
  'use strict';
  function setup() {
    document.querySelectorAll('video').forEach(function (video) {
    if (video.dataset.glowReady) return;
    video.dataset.glowReady = 'true';
    var device = video.closest('.ltk-watch-device');
    var halo;
    if (!device) {
      halo = document.createElement('div');
      halo.style.cssText = 'position:fixed;pointer-events:none;z-index:1;padding:64px;box-sizing:border-box;-webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);-webkit-mask-composite:xor;mask-composite:exclude';
      document.body.appendChild(halo);
    }
    var canvas = document.createElement('canvas');
    canvas.className = 'ltk-video-glow';
    canvas.width = 24;
    canvas.height = 48;
    canvas.setAttribute('aria-hidden', 'true');
    var context = canvas.getContext('2d', { alpha: false });
    if (!context) return;
    if (device) device.prepend(canvas);
    else {
      canvas.style.cssText = 'position:absolute;left:64px;top:64px;width:calc(100% - 128px);height:calc(100% - 128px);filter:blur(64px) saturate(1.6);opacity:.35;pointer-events:none';
      halo.appendChild(canvas);
    }
    function place() {
      if (!halo) return;
      var r = video.getBoundingClientRect();
      halo.style.left = (r.left - 64) + 'px';
      halo.style.top = (r.top - 64) + 'px';
      halo.style.width = (r.width + 128) + 'px';
      halo.style.height = (r.height + 128) + 'px';
      halo.style.display = inView && r.width && r.height ? 'block' : 'none';
    }
    window.addEventListener('scroll', place, {passive:true});
    window.addEventListener('resize', place);
    new ResizeObserver(place).observe(video);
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
      place();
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
      place();
      paint();
      schedule();
    }
    var observer = new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      refresh();
    });
    observer.observe(video);
    ['loadeddata', 'playing', 'seeked'].forEach(function (event) { video.addEventListener(event, refresh); });
    ['pause', 'ended'].forEach(function (event) { video.addEventListener(event, stop); });
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', refresh);
    motion.addEventListener('change', refresh);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
