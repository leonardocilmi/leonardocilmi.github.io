(function () {
  'use strict';
  var root = document.documentElement;
  var key = 'portfolio-page-transition';
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pending = false;
  var timer;
  var routes = /^\/(?:index\.html|(?:ltk|meta)(?:\.html|\/(?:index\.html)?)?|past-work\.html)?$/;

  if (root.hasAttribute('data-page-entering') && !reducedMotion.matches) {
    root.classList.add('page-entering');
  }

  // Only carry the entrance fade to the destination of a recent internal click.
  try {
    var arrival = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (arrival && arrival.path === location.pathname && Date.now() - arrival.time < 10000 && !reducedMotion.matches) {
      root.classList.add('page-entering');
    }
  } catch (_) {}

  function reveal() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!root.classList.contains('page-entering')) return;
        root.classList.remove('page-entering');
        root.removeAttribute('data-page-entering');
        root.classList.add('page-revealing');
        setTimeout(function () { root.classList.remove('page-revealing'); }, 500);
      });
    });
  }
  document.addEventListener('DOMContentLoaded', reveal, { once: true });
  window.addEventListener('pageshow', function () {
    clearTimeout(timer);
    pending = false;
    root.classList.remove('page-leaving');
    reveal();
  });

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;
    var link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    var destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin || !routes.test(destination.pathname)) return;
    // Section shortcuts, external links, and all art navigation remain immediate.
    if (destination.pathname === location.pathname && destination.search === location.search) return;
    event.preventDefault();
    if (pending) return;
    pending = true;
    root.classList.add('page-leaving');
    timer = setTimeout(function () {
      try {
        sessionStorage.setItem(key, JSON.stringify({ path: destination.pathname, time: Date.now() }));
      } catch (_) {}
      location.assign(destination.href);
    }, 300);
  });
})();
