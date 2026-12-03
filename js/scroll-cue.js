(function () {
  function init() {
    var cues = document.querySelectorAll('.lottie-animation');
    if (!cues.length) return;
    var dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      cues.forEach(function (cue) {
        cue.classList.add('scroll-cue-dismissed');
        cue.setAttribute('aria-hidden', 'true');
      });
      window.removeEventListener('scroll', onScroll);
    }

    function onScroll() {
      if (window.scrollY > 24) dismiss();
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
