(function () {
  'use strict';
  function setup() {
    var videos = Array.from(document.querySelectorAll('video[autoplay], video[data-preview-autoplay]'));
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var started = new WeakSet();
    var pending = new WeakMap();
    var retries = new WeakMap();
    var retryTimers = new WeakMap();
    var buttons = new Map();
    function visible(video) {
      var r = video.getBoundingClientRect();
      return !document.hidden && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
    }
    function removeButton(video) {
      var button = buttons.get(video);
      if (button) button.remove();
      buttons.delete(video);
    }
    function showButton(video) {
      // Videos with native controls already offer an accessible play button.
      if (video.controls || buttons.has(video) || !video.paused) return;
      var host = video.closest('.media-section') || video.closest('.intro-big-wrap') || video.closest('.ltk-discovery-recording') || video.closest('.ltk-watch-device') || video.parentElement;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'video-play-fallback';
      button.textContent = '▶ Play video';
      button.setAttribute('aria-label', 'Play ' + (video.getAttribute('aria-label') || 'video preview'));
      host.classList.add('video-play-host');
      host.appendChild(button);
      buttons.set(video, button);
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        attempt(video, true);
      });
    }
    function loadSources(video) {
      var sources = Array.from(video.querySelectorAll('source[data-src]'));
      if (!sources.length) return true;
      var r = video.getBoundingClientRect();
      var visibleHeight = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      // Give the first homepage reel bandwidth before fetching lower tiles.
      if (visibleHeight < Math.min(r.height * 0.5, window.innerHeight * 0.5)) return false;
      sources.forEach(function (source) {
        source.src = source.getAttribute('data-src');
        source.removeAttribute('data-src');
      });
      video.autoplay = true;
      video.load();
      return true;
    }
    function clearPending(video) {
      var request = pending.get(video);
      if (request) window.clearTimeout(request.timer);
      pending.delete(video);
    }
    function retry(video) {
      // Background previews can recover automatically; native-control videos
      // must retain the viewer's deliberate pause state.
      if (video.controls || reducedMotion.matches || !visible(video) || retryTimers.has(video)) return;
      var count = retries.get(video) || 0;
      if (count >= 3) return;
      retries.set(video, count + 1);
      retryTimers.set(video, window.setTimeout(function () {
        retryTimers.delete(video);
        attempt(video, false);
      }, [250, 1000, 3000][count]));
    }
    function attempt(video, userInitiated) {
      if (!visible(video) || pending.has(video) || (!userInitiated && video.controls && started.has(video))) return;
      if (!userInitiated && reducedMotion.matches) { showButton(video); return; }
      if (!loadSources(video)) return;
      if (!video.paused) return;
      // Reassert inline, muted playback after tab/session restoration.
      video.muted = true;
      video.playsInline = true;
      var request = {};
      pending.set(video, request);
      request.timer = window.setTimeout(function () {
        if (pending.get(video) !== request) return;
        pending.delete(video);
        showButton(video);
        retry(video);
      }, 6000);
      function settled(failed) {
        if (pending.get(video) !== request) return;
        clearPending(video);
        if (failed) { showButton(video); retry(video); }
        else removeButton(video);
      }
      try {
        var promise = video.play();
        if (promise && promise.then) promise.then(function () { settled(false); }, function () { settled(true); });
        else settled(false);
      } catch (_) { settled(true); }
    }
    var observer = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) attempt(entry.target, false); });
    }, { threshold: [0.1, 0.5] }) : null;
    videos.forEach(function (video) {
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.addEventListener('playing', function () {
        started.add(video);
        clearPending(video);
        window.clearTimeout(retryTimers.get(video));
        retryTimers.delete(video);
        retries.set(video, 0);
        removeButton(video);
      });
      video.addEventListener('pause', function () { retry(video); });
      video.addEventListener('loadeddata', function () { attempt(video, false); });
      video.addEventListener('canplay', function () { attempt(video, false); });
      if (observer) observer.observe(video);
      attempt(video, false);
    });
    // A real touch/click can start videos that the browser declined to autoplay.
    document.addEventListener('pointerdown', function (event) {
      if (event.target.closest('video[controls], button, input')) return;
      videos.forEach(function (video) { attempt(video, false); });
    }, { passive: true });
    window.addEventListener('pageshow', function () {
      videos.forEach(function (video) { clearPending(video); attempt(video, false); });
    });
    window.addEventListener('load', function () { videos.forEach(function (video) { attempt(video, false); }); });
    document.addEventListener('visibilitychange', function () { videos.forEach(function (video) { attempt(video, false); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
