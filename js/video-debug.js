(function () {
  'use strict';
  // Opt-in, local-only diagnostics. Nothing is sent to a server.
  if (new URLSearchParams(location.search).get('video-debug') !== '1') return;
  var events = [];
  var start = performance.now();
  window.portfolioVideoDebug = function (name, detail) {
    events.push({ seconds: +((performance.now() - start) / 1000).toFixed(2), event: name, detail: detail });
    if (events.length > 100) events.shift();
  };
  var log = window.portfolioVideoDebug;
  function setup() {
    var video = document.getElementById('ltk-home-reel');
    if (!video) return;
    var panel = document.createElement('aside');
    panel.setAttribute('aria-label', 'Video diagnostics');
    panel.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;padding:12px;background:#111;color:white;border:1px solid #888;border-radius:12px;font:13px/1.4 monospace;max-width:540px;margin:auto;box-sizing:border-box';
    var title = document.createElement('strong');
    title.textContent = 'LTK playback diagnostics · d2';
    var status = document.createElement('p');
    status.style.cssText = 'margin:8px 0;font:inherit;color:white';
    var output = document.createElement('textarea');
    output.readOnly = true;
    output.setAttribute('aria-label', 'Playback report');
    output.style.cssText = 'display:none;width:100%;height:110px;color:#fff;background:#222;font:11px monospace;margin-top:8px';
    panel.append(title, status);
    function button(label, action) {
      var el = document.createElement('button');
      el.type = 'button';
      el.textContent = label;
      el.style.cssText = 'padding:8px;margin:0 6px 0 0;background:#444;color:white;border:1px solid #888;border-radius:6px;font:13px sans-serif';
      el.addEventListener('click', action);
      panel.appendChild(el);
      return el;
    }
    function ranges(value) {
      return Array.from({ length: value.length }, function (_, i) { return [value.start(i), value.end(i)]; });
    }
    function state() {
      var ancestors = [];
      for (var node = video; node; node = node.parentElement) {
        var css = getComputedStyle(node), rect = node.getBoundingClientRect();
        ancestors.push({ tag: node.tagName, id: node.id, class: node.className, top: Math.round(rect.top), height: Math.round(rect.height), width: Math.round(rect.width), display: css.display, visibility: css.visibility, opacity: css.opacity, overflow: css.overflow, zIndex: css.zIndex, transform: css.transform });
      }
      var fallback = document.querySelector('.ltk-tile .video-play-fallback');
      return {
        diagnostic: 'd2', helper: window.portfolioVideoPlaybackVersion || 'not initialized',
        browser: navigator.userAgent, hidden: document.hidden,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        viewport: [innerWidth, innerHeight], source: video.currentSrc,
        paused: video.paused, muted: video.muted, defaultMuted: video.defaultMuted,
        inline: video.playsInline, autoplay: video.autoplay, time: video.currentTime,
        readyState: video.readyState, networkState: video.networkState,
        size: [video.videoWidth, video.videoHeight], buffered: ranges(video.buffered),
        frameCallbacks: frameCount, lastPresentedMediaTime: lastFrameTime, samples: samples,
        error: video.error ? { code: video.error.code, message: video.error.message } : null,
        fallback: fallback ? { text: fallback.textContent, rect: fallback.getBoundingClientRect().toJSON() } : null,
        ancestors: ancestors, events: events
      };
    }
    button('Test playback', function () {
      log('manual test');
      video.muted = true;
      video.playsInline = true;
      try {
        var result = video.play();
        if (result) result.then(function () { log('manual play resolved'); }, function (error) { log('manual play rejected', error.name + ': ' + error.message); });
      } catch (error) { log('manual play threw', error.message); }
    });
    var copy = button('Copy report', function () {
      output.value = JSON.stringify(state(), null, 2);
      output.style.display = 'block';
      output.select();
      if (navigator.clipboard) navigator.clipboard.writeText(output.value).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Select report to copy'; });
    });
    button('Close', function () { clearInterval(timer); panel.remove(); });
    panel.appendChild(output);
    document.body.appendChild(panel);
    ['loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'playing', 'pause', 'waiting', 'stalled', 'suspend', 'emptied', 'error'].forEach(function (name) {
      video.addEventListener(name, function () { log(name, { time: video.currentTime, paused: video.paused, readyState: video.readyState }); });
    });
    ['pageshow', 'pagehide'].forEach(function (name) { window.addEventListener(name, function (event) { log(name, { persisted: event.persisted }); }); });
    document.addEventListener('visibilitychange', function () { log('visibility', document.visibilityState); });
    var samples = [];
    var frameCount = 0;
    var lastFrameTime = null;
    if (video.requestVideoFrameCallback) {
      function frame(now, metadata) {
        frameCount++;
        lastFrameTime = metadata.mediaTime;
        if (panel.isConnected) video.requestVideoFrameCallback(frame);
      }
      video.requestVideoFrameCallback(frame);
    }
    var previous = video.currentTime;
    var timer = setInterval(function () {
      var delta = video.currentTime - previous;
      previous = video.currentTime;
      samples.push({ time: +video.currentTime.toFixed(3), frames: frameCount, lastFrameTime: lastFrameTime });
      if (samples.length > 20) samples.shift();
      status.textContent = 'Helper: ' + (window.portfolioVideoPlaybackVersion || 'missing') + ' | ' + (video.paused ? 'paused' : 'playing') + ' | time ' + video.currentTime.toFixed(2) + 's | change ' + delta.toFixed(2) + 's | ready ' + video.readyState + '/4';
    }, 500);
    log('diagnostic ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
  else setup();
})();
