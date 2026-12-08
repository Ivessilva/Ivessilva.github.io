/*
 * Minimal stand-in for window.Yes2SDK, for the standalone (installable) build.
 * No ads: rewarded ads are reported as unsupported and interstitials return noFill at once.
 * Data is kept in localStorage. The Yes2Games dashboard build does not use this file.
 */
(function () {
  "use strict";
  if (window.Yes2SDK) return;
  var NS = "standalone:" + location.pathname + ":";
  var listeners = {};
  function store() { try { return window.localStorage; } catch (e) { return null; } }
  function emit(evt) { (listeners[evt] || []).slice().forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }
  var audioOn = true;
  document.addEventListener("visibilitychange", function () { emit(document.hidden ? "pause" : "resume"); });
  window.Yes2SDK = {
    initializeAsync: function () { return Promise.resolve(); },
    startGameAsync: function () { return Promise.resolve(); },
    setLoadingProgress: function () {},
    getPlatform: function () { return "standalone"; },
    on: function (evt, fn) {
      (listeners[evt] = listeners[evt] || []).push(fn);
      return function off() { listeners[evt] = (listeners[evt] || []).filter(function (f) { return f !== fn; }); };
    },
    off: function (evt, fn) { listeners[evt] = (listeners[evt] || []).filter(function (f) { return f !== fn; }); },
    game: { gameplayStart: function () {}, gameplayStop: function () {}, happyTime: function () {} },
    session: {
      getLocale: function () { return (navigator.language || "en").slice(0, 2); },
      isAudioEnabled: function () { return audioOn; }
    },
    data: {
      getItem: function (k) { var s = store(); return s ? s.getItem(NS + k) : null; },
      setItem: function (k, v) { var s = store(); if (s) try { s.setItem(NS + k, String(v)); } catch (e) {} },
      getInt: function (k, d) { var v = parseInt(this.getItem(k), 10); return isNaN(v) ? (d || 0) : v; },
      setInt: function (k, v) { this.setItem(k, String(Math.round(v))); }
    },
    player: { setDataStorageNamespace: function () {} },
    ads: {
      isInterstitialSupported: function () { return false; },
      isRewardedSupported: function () { return false; },
      isRewardedAdAvailable: function () { return false; },
      isBannerSupported: function () { return false; },
      isAdBlocked: function () { return false; },
      showInterstitial: function (placement, cb) { if (cb && cb.noFill) setTimeout(cb.noFill, 0); },
      showRewarded: function (placement, cb) { if (cb && cb.noFill) setTimeout(cb.noFill, 0); }
    }
  };
})();
