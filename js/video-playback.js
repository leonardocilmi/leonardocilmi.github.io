(function () {
  'use strict';
  function setup() {
    var videos = Array.from(document.querySelectorAll('video[autoplay]'));
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var started = new WeakSet();
    var pending = new WeakSet();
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
    function attempt(video, userInitiated) {
      if (!visible(video) || pending.has(video) || (!userInitiated && started.has(video))) return;
      if (!userInitiated && reducedMotion.matches) { showButton(video); return; }
      if (!video.paused) return;
      pending.add(video);
      var promise = video.play();
      if (promise && promise.then) {
        promise.then(function () { pending.delete(video); removeButton(video); }, function () {
          pending.delete(video);
          showButton(video);
        });
      } else pending.delete(video);
    }
    var observer = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) attempt(entry.target, false); });
    }, { threshold: 0.1 }) : null;
    videos.forEach(function (video) {
      video.defaultMuted = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.addEventListener('playing', function () { started.add(video); removeButton(video); });
      video.addEventListener('canplay', function () { attempt(video, false); });
      if (observer) observer.observe(video);
      attempt(video, false);
    });
    // A real touch/click can start videos that the browser declined to autoplay.
    document.addEventListener('pointerdown', function (event) {
      if (event.target.closest('video[controls], button, input, a')) return;
      videos.forEach(function (video) { attempt(video, false); });
    }, { passive: true });
    window.addEventListener('pageshow', function () { videos.forEach(function (video) { attempt(video, false); }); });
    document.addEventListener('visibilitychange', function () { videos.forEach(function (video) { attempt(video, false); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
