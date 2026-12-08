(function () {
  'use strict';
  if (!document.querySelector('script[data-site-glow]')) {
    var glowScript = document.createElement('script');
    glowScript.src = '/js/video-glow.js?v=3';
    glowScript.dataset.siteGlow = 'true';
    document.head.appendChild(glowScript);
  }
  function setup() {
    window.portfolioVideoPlaybackVersion = '5';
    function debug(video, name, detail) {
      if (window.portfolioVideoDebug && video.id === 'ltk-home-reel') window.portfolioVideoDebug(name, detail);
    }
    var videos = Array.from(document.querySelectorAll('video[autoplay], video[data-preview-autoplay]'));
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var started = new WeakSet();
    var pending = new WeakMap();
    var retries = new WeakMap();
    var retryTimers = new WeakMap();
    var buttons = new Map();
    var progressTimers = new WeakMap();
    var reloaded = new WeakSet();
    var suspended = false;
    function visible(video) {
      var r = video.getBoundingClientRect();
      return !suspended && !document.hidden && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
    }
    function removeButton(video) {
      var button = buttons.get(video);
      if (button) button.remove();
      buttons.delete(video);
    }
    function showButton(video, stalled) {
      // Videos with native controls already offer an accessible play button.
      if (video.controls || buttons.has(video) || (!video.paused && !stalled)) return;
      var host = video.closest('.media-section') || video.closest('.intro-big-wrap') || video.closest('.ltk-discovery-recording') || video.closest('.ltk-watch-device') || video.parentElement;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'video-play-fallback';
      button.textContent = '▶ Play video';
      button.setAttribute('aria-label', 'Play ' + (video.getAttribute('aria-label') || 'video preview'));
      host.classList.add('video-play-host');
      host.appendChild(button);
      debug(video, 'fallback added');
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
    function watchProgress(video) {
      if (video.controls || reducedMotion.matches || progressTimers.has(video) || !visible(video)) return;
      var position = video.currentTime;
      progressTimers.set(video, window.setTimeout(function () {
        progressTimers.delete(video);
        if (!visible(video)) return;
        if (Math.abs(video.currentTime - position) > 0.05) {
          removeButton(video);
          watchProgress(video);
          return;
        }
        // A restored media element can report paused=false without advancing.
        // Reload only once per page restoration, and only after data is ready.
        if (video.readyState >= 3 && !reloaded.has(video)) {
          reloaded.add(video);
          clearPending(video);
          video.load();
          attempt(video, false, true);
        } else {
          showButton(video, true);
          retry(video);
        }
      }, 2500));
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
    function attempt(video, userInitiated, recover) {
      debug(video, 'attempt', { visible: visible(video), pending: pending.has(video), paused: video.paused, userInitiated: !!userInitiated, recover: !!recover });
      if (!visible(video) || (!userInitiated && video.controls && started.has(video))) return;
      if ((userInitiated || recover) && !video.controls) clearPending(video);
      if (pending.has(video)) return;
      if (!userInitiated && reducedMotion.matches) { showButton(video); return; }
      if (!loadSources(video)) return;
      if (!video.paused && !userInitiated && !recover) { watchProgress(video); return; }
      // Reassert inline, muted playback after tab/session restoration.
      video.muted = true;
      video.playsInline = true;
      var request = {};
      pending.set(video, request);
      request.timer = window.setTimeout(function () {
        if (pending.get(video) !== request) return;
        pending.delete(video);
        showButton(video, true);
        retry(video);
      }, 6000);
      function settled(failed) {
        if (pending.get(video) !== request) return;
        clearPending(video);
        if (failed) { showButton(video); retry(video); }
        else { removeButton(video); watchProgress(video); }
      }
      try {
        var promise = video.play();
        if (promise && promise.then) promise.then(function () { debug(video, 'play resolved'); settled(false); }, function (error) { debug(video, 'play rejected', error && (error.name + ': ' + error.message)); settled(true); });
        else settled(false);
      } catch (error) { debug(video, 'play threw', error.message); settled(true); }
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
        watchProgress(video);
      });
      video.addEventListener('pause', function () { retry(video); });
      video.addEventListener('loadeddata', function () { attempt(video, false); });
      video.addEventListener('canplay', function () { attempt(video, false); });
      if (observer) observer.observe(video);
      attempt(video, false);
    });
    // iOS grants media activation at touchend/click; pointerdown alone is not enough.
    function gesture(event) {
      if (event.target.closest('video[controls], button, input')) return;
      videos.forEach(function (video) {
        if (!video.controls && !reducedMotion.matches && (video.paused || pending.has(video))) attempt(video, true);
      });
    }
    document.addEventListener('pointerdown', gesture, { passive: true });
    document.addEventListener('touchend', gesture, { passive: true });
    document.addEventListener('click', gesture, { passive: true });
    function suspend() {
      suspended = true;
      videos.forEach(function (video) {
        clearPending(video);
        window.clearTimeout(progressTimers.get(video));
        progressTimers.delete(video);
        window.clearTimeout(retryTimers.get(video));
        retryTimers.delete(video);
        if (!video.controls) video.pause();
      });
    }
    function resume() {
      suspended = false;
      videos.forEach(function (video) {
        clearPending(video);
        retries.set(video, 0);
        reloaded.delete(video);
        attempt(video, false, !video.controls);
      });
      // Scroll restoration and page transition visibility can settle after pageshow.
      [250, 1000].forEach(function (delay) {
        window.setTimeout(function () {
          videos.forEach(function (video) { attempt(video, false); });
        }, delay);
      });
    }
    window.addEventListener('pagehide', suspend);
    window.addEventListener('pageshow', resume);
    window.addEventListener('load', function () { videos.forEach(function (video) { attempt(video, false); }); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) suspend();
      else resume();
    });

  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
