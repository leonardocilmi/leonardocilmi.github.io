(function () {
  var intro = document.querySelector('.home-page .section-4 .home-hero-text');
  if (!intro) return;
  var mobile = window.matchMedia('(max-width: 767px)');
  var frame;
  function fit() {
    if (!mobile.matches) {
      intro.style.removeProperty('font-size');
      return;
    }
    // Measure layout widths, which are unaffected by the entrance transforms.
    intro.style.fontSize = '64px';
    var widest = Math.max.apply(null, Array.from(intro.children, function (line) {
      return line.scrollWidth;
    }));
    var size = Math.floor(64 * (intro.clientWidth - 2) / widest * 10) / 10;
    intro.style.fontSize = size + 'px';
    // System fonts can change optical metrics as their size changes.
    for (var attempt = 0; attempt < 4; attempt += 1) {
      widest = Math.max.apply(null, Array.from(intro.children, function (line) { return line.scrollWidth; }));
      if (widest <= intro.clientWidth) break;
      size = Math.floor(size * (intro.clientWidth - 2) / widest * 10) / 10;
      intro.style.fontSize = size + 'px';
    }
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  }
  fit();
  window.addEventListener('resize', schedule);
  if (document.fonts) document.fonts.ready.then(schedule);

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // LTK starts in CSS with the headline. Reveal later projects once on scroll.
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      entry.target.classList.add('has-entered');
    });
  }, { rootMargin: '0px 0px 48px' });
  document.querySelectorAll('[data-reveal-tile]').forEach(function (tile) {
    observer.observe(tile);
  });
})();
