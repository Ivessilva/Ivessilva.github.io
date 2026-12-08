/* @yes2games/js runtime (window.Yes2Runtime). MIT License. Does not contain the Yes2SDK. */
"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    AdRuntime: () => AdRuntime,
    GameLifecycle: () => GameLifecycle,
    LOG_PREFIX: () => LOG_PREFIX,
    ManualFrameClock: () => ManualFrameClock,
    ads: () => ads,
    animationFrameClock: () => animationFrameClock,
    consoleLogger: () => consoleLogger,
    createGameLifecycle: () => createGameLifecycle,
    createLoadingProgressReporter: () => createLoadingProgressReporter,
    getSdk: () => getSdk,
    hasMethod: () => hasMethod,
    installInputGuards: () => installInputGuards,
    installSdkRejectionHandler: () => installSdkRejectionHandler,
    isModuleSupported: () => isModuleSupported,
    isSdkError: () => isSdkError,
    onNextFrame: () => onNextFrame,
    requireSdk: () => requireSdk
  });

  // src/frame-clock.ts
  function now() {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }
  var animationFrameClock = {
    subscribe(onFrame) {
      let active = true;
      let last;
      const step = (time) => {
        const dt = last === void 0 ? 0 : Math.max(0, (time - last) / 1e3);
        last = time;
        onFrame(dt);
      };
      if (typeof requestAnimationFrame === "function") {
        let handle = 0;
        const tick = (time) => {
          if (!active) {
            return;
          }
          step(time);
          if (active) {
            handle = requestAnimationFrame(tick);
          }
        };
        handle = requestAnimationFrame(tick);
        return () => {
          active = false;
          cancelAnimationFrame(handle);
        };
      }
      const interval = setInterval(() => {
        if (active) {
          step(now());
        }
      }, 16);
      return () => {
        active = false;
        clearInterval(interval);
      };
    }
  };
  function onNextFrame(clock, fn) {
    let done = false;
    let unsubscribe = null;
    unsubscribe = clock.subscribe(() => {
      if (done) {
        return;
      }
      done = true;
      unsubscribe == null ? void 0 : unsubscribe();
      fn();
    });
    return () => {
      done = true;
      unsubscribe == null ? void 0 : unsubscribe();
    };
  }
  var ManualFrameClock = class {
    constructor() {
      __publicField(this, "listeners", /* @__PURE__ */ new Set());
    }
    subscribe(onFrame) {
      this.listeners.add(onFrame);
      return () => {
        this.listeners.delete(onFrame);
      };
    }
    /** Advance one frame of `dtSeconds`. */
    tick(dtSeconds = 1 / 60) {
      for (const listener of [...this.listeners]) {
        if (this.listeners.has(listener)) {
          listener(dtSeconds);
        }
      }
    }
    /** Advance `seconds` in frames of `frameSeconds`. */
    advance(seconds, frameSeconds = 0.25) {
      let left = seconds;
      while (left > 1e-9) {
        const dt = Math.min(frameSeconds, left);
        this.tick(dt);
        left -= dt;
      }
    }
    /** Number of active subscriptions (watchdogs and pending next-frame calls). */
    get pending() {
      return this.listeners.size;
    }
  };

  // src/sdk.ts
  var LOG_PREFIX = "[Yes2SDK]";
  function getSdk() {
    if (typeof window === "undefined") {
      return void 0;
    }
    const sdk = window.Yes2SDK;
    return typeof sdk === "object" && sdk !== null ? sdk : void 0;
  }
  var consoleLogger = {
    info: (message, ...details) => console.info(`${LOG_PREFIX} ${message}`, ...details),
    warn: (message, ...details) => console.warn(`${LOG_PREFIX} ${message}`, ...details),
    error: (message, ...details) => console.error(`${LOG_PREFIX} ${message}`, ...details)
  };
  function describeError(error) {
    var _a;
    if (error instanceof Error) {
      return (_a = error.stack) != null ? _a : `${error.name}: ${error.message}`;
    }
    return error;
  }
  function safeCall(logger, name, fn) {
    if (fn === void 0) {
      return;
    }
    try {
      fn();
    } catch (error) {
      logger.error(`${name} callback threw:`, describeError(error));
    }
  }
  function requireSdk() {
    const sdk = getSdk();
    if (sdk === void 0) {
      throw new Error(
        "window.Yes2SDK is missing. Upload this build to the Yes2Games Dashboard, which injects the SDK, or install the @yes2games/js mock for local development."
      );
    }
    return sdk;
  }

  // src/ads.ts
  var AdRuntime = class {
    constructor(options = {}) {
      __publicField(this, "sdkSource");
      __publicField(this, "clock");
      __publicField(this, "logger");
      __publicField(this, "startTimeout");
      __publicField(this, "playingTimeout");
      __publicField(this, "maxFrame");
      __publicField(this, "inFlight", false);
      __publicField(this, "active", null);
      __publicField(this, "awaiting", null);
      __publicField(this, "requestCount", 0);
      var _a, _b, _c, _d, _e, _f;
      this.sdkSource = (_a = options.getSdk) != null ? _a : getSdk;
      this.clock = (_b = options.clock) != null ? _b : animationFrameClock;
      this.logger = (_c = options.logger) != null ? _c : consoleLogger;
      this.startTimeout = (_d = options.startTimeoutSeconds) != null ? _d : 30;
      this.playingTimeout = (_e = options.playingTimeoutSeconds) != null ? _e : 180;
      this.maxFrame = (_f = options.maxFrameSeconds) != null ? _f : 0.5;
    }
    /** True from a `show*` call until that ad is released (`afterAd`, `noFill` or the watchdog). */
    isAdShowing() {
      return this.inFlight;
    }
    /** Show an interstitial. Resolves after `afterAd` (or at once with `"noFill"` if another ad is in flight). Never rejects. */
    showInterstitial(placement, callbacks = {}) {
      return this.show("interstitial", placement, callbacks);
    }
    /** Show a rewarded ad. Grant the reward in `adViewed` or when this resolves `"viewed"`. Never rejects. */
    showRewarded(placement, callbacks = {}) {
      return this.show("rewarded", placement, callbacks);
    }
    // -- Support checks: false (never a throw) when the SDK is missing or older than the method. --
    isInterstitialSupported() {
      return this.adsCheck("isInterstitialSupported");
    }
    isRewardedSupported() {
      return this.adsCheck("isRewardedSupported");
    }
    isBannerSupported() {
      return this.adsCheck("isBannerSupported");
    }
    isRewardedAdAvailable() {
      return this.adsCheck("isRewardedAdAvailable");
    }
    isAdBlocked() {
      return this.adsCheck("isAdBlocked");
    }
    adsCheck(method) {
      var _a;
      try {
        const ads2 = (_a = this.sdkSource()) == null ? void 0 : _a.ads;
        const fn = ads2 == null ? void 0 : ads2[method];
        return typeof fn === "function" ? fn.call(ads2) === true : false;
      } catch (error) {
        this.logger.warn(`ads.${method}() threw; treating as false.`, describeError(error));
        return false;
      }
    }
    // -- Request lifecycle --
    show(kind, placement, callbacks) {
      this.settleAwaiting();
      if (this.inFlight) {
        this.logger.warn(
          `show${kind === "interstitial" ? "Interstitial" : "Rewarded"}("${placement}") rejected: another ad is already in flight (AdAlreadyShowing). This call gets noFill only. Wait for afterAd or noFill before showing another ad.`
        );
        safeCall(this.logger, "noFill", callbacks.noFill);
        return Promise.resolve("noFill");
      }
      return new Promise((resolve) => {
        this.requestCount += 1;
        const request = {
          id: this.requestCount,
          kind,
          callbacks,
          resolve,
          started: false,
          outcome: null,
          afterDone: false,
          released: false,
          elapsed: 0,
          deadline: this.startTimeout,
          stopWatchdog: null,
          awaitingAfter: false,
          cancelAfterTimer: null,
          beforeDropped: false
        };
        this.active = request;
        this.inFlight = true;
        this.startWatchdog(request);
        this.callSdk(request, placement);
      });
    }
    callSdk(request, placement) {
      var _a;
      const ads2 = (_a = this.sdkSource()) == null ? void 0 : _a.ads;
      const method = request.kind === "interstitial" ? ads2 == null ? void 0 : ads2.showInterstitial : ads2 == null ? void 0 : ads2.showRewarded;
      if (ads2 === void 0 || typeof method !== "function") {
        this.failSdkCall(request, new Error("window.Yes2SDK.ads is not available"));
        return;
      }
      const wrapped = {
        beforeAd: () => this.onBeforeAd(request),
        afterAd: () => this.onAfterAd(request),
        noFill: () => this.onNoFill(request)
      };
      if (request.kind === "rewarded") {
        wrapped.adViewed = () => this.onOutcome(request, "viewed", "adViewed");
        wrapped.adDismissed = () => this.onOutcome(request, "dismissed", "adDismissed");
      }
      try {
        const result = method.call(ads2, placement, wrapped);
        Promise.resolve(result).catch((error) => this.failSdkCall(request, error));
      } catch (error) {
        this.failSdkCall(request, error);
      }
    }
    /**
     * The SDK call threw or rejected. If it already settled the request (the SDK
     * delivers noFill + afterAd before rejecting a failed ad) this only logs.
     * Otherwise noFill then afterAd follow on the next frame; the latch is held
     * until then so a same-frame second call is rejected as concurrent.
     */
    failSdkCall(request, error) {
      if (request.released || request !== this.active) {
        this.logger.warn(`ad ${request.id} call rejected after it settled:`, describeError(error));
        return;
      }
      this.logger.warn(`ad ${request.id} call failed, reporting noFill:`, describeError(error));
      onNextFrame(this.clock, () => {
        if (this.release(request)) {
          this.endWithNoFill(request);
        }
      });
    }
    startWatchdog(request) {
      request.stopWatchdog = this.clock.subscribe((dt) => {
        var _a;
        if (request.released) {
          (_a = request.stopWatchdog) == null ? void 0 : _a.call(request);
          return;
        }
        request.elapsed += Math.min(Math.max(dt, 0), this.maxFrame);
        if (request.elapsed < request.deadline) {
          return;
        }
        const phase = request.started ? "playing" : "start";
        const seconds = request.deadline;
        if (!this.release(request)) {
          return;
        }
        if (phase === "start" && request.outcome === null) {
          this.logger.warn(
            `ad watchdog: no beforeAd after ${seconds}s, releasing ad ${request.id} and reporting noFill.`
          );
          this.endWithNoFill(request);
        } else {
          this.logger.warn(
            `ad watchdog: ${phase === "playing" ? `no afterAd ${seconds}s after beforeAd` : `no beforeAd after ${seconds}s`}, releasing ad ${request.id} and reporting afterAd.`
          );
          this.deliverAfterAd(request);
        }
      });
    }
    /** Release `request` exactly once, and only if it still owns the latch. */
    release(request) {
      var _a;
      if (request.released || request !== this.active) {
        return false;
      }
      request.released = true;
      (_a = request.stopWatchdog) == null ? void 0 : _a.call(request);
      request.stopWatchdog = null;
      this.active = null;
      this.inFlight = false;
      return true;
    }
    onBeforeAd(request) {
      if (request.released) {
        if (!request.beforeDropped) {
          request.beforeDropped = true;
          this.logger.warn(`beforeAd dropped for ad ${request.id}: the ad was already released.`);
        }
        return;
      }
      request.started = true;
      request.elapsed = 0;
      request.deadline = this.playingTimeout;
      safeCall(this.logger, "beforeAd", request.callbacks.beforeAd);
    }
    onOutcome(request, outcome, name) {
      if (request.afterDone) {
        this.logger.warn(`${name} dropped for ad ${request.id}: it already ended.`);
        return;
      }
      this.deliverOutcome(request, outcome, name);
    }
    /** First outcome wins; later ones are dropped. */
    deliverOutcome(request, outcome, name) {
      if (request.outcome !== null) {
        this.logger.warn(`${name} dropped for ad ${request.id}: its outcome was already ${request.outcome}.`);
        return;
      }
      request.outcome = outcome;
      const fn = outcome === "viewed" ? request.callbacks.adViewed : outcome === "dismissed" ? request.callbacks.adDismissed : request.callbacks.noFill;
      safeCall(this.logger, name, fn);
    }
    onAfterAd(request) {
      if (this.release(request)) {
        if (!request.started && request.outcome === null) {
          this.logger.warn(`afterAd for ad ${request.id} came without beforeAd or an outcome; reporting noFill first.`);
          request.awaitingAfter = true;
          this.awaiting = request;
          this.deliverOutcome(request, "noFill", "noFill");
          if (!request.afterDone) {
            this.deliverAfterAd(request);
          }
          return;
        }
        this.deliverAfterAd(request);
      } else if (request.awaitingAfter && !request.afterDone) {
        this.deliverAfterAd(request);
      } else {
        this.logger.warn(`afterAd dropped for ad ${request.id}: it was already released.`);
      }
    }
    onNoFill(request) {
      if (request.outcome !== null) {
        this.deliverOutcome(request, "noFill", "noFill");
        return;
      }
      if (this.release(request)) {
        this.endWithNoFill(request);
      } else {
        this.logger.warn(`noFill dropped for ad ${request.id}: it was already released.`);
      }
    }
    /**
     * The request is released (so the game may retry from inside noFill). The
     * SDK's own afterAd normally follows; if none arrives by the next frame it is
     * delivered here.
     */
    endWithNoFill(request) {
      request.awaitingAfter = true;
      this.awaiting = request;
      this.deliverOutcome(request, "noFill", "noFill");
      if (request.afterDone || request.cancelAfterTimer !== null) {
        return;
      }
      request.cancelAfterTimer = onNextFrame(this.clock, () => {
        request.cancelAfterTimer = null;
        if (!request.afterDone) {
          this.deliverAfterAd(request);
        }
      });
    }
    deliverAfterAd(request) {
      var _a, _b;
      if (request.afterDone) {
        this.logger.warn(`afterAd dropped for ad ${request.id}: it was already delivered.`);
        return;
      }
      request.afterDone = true;
      if (this.awaiting === request) {
        this.awaiting = null;
      }
      (_a = request.cancelAfterTimer) == null ? void 0 : _a.call(request);
      request.cancelAfterTimer = null;
      if (request.kind === "rewarded" && request.outcome === null) {
        this.logger.warn(`rewarded ad ${request.id} ended with no outcome, reporting adDismissed.`);
        this.deliverOutcome(request, "dismissed", "adDismissed");
      }
      safeCall(this.logger, "afterAd", request.callbacks.afterAd);
      request.resolve((_b = request.outcome) != null ? _b : "shown");
    }
    /** A new show* while an earlier ad still awaits its post-noFill afterAd: deliver that afterAd first. */
    settleAwaiting() {
      const request = this.awaiting;
      this.awaiting = null;
      if (request === null || request.afterDone) {
        return;
      }
      this.logger.info(`a new ad was requested while ad ${request.id} awaited afterAd; delivering that afterAd first.`);
      this.deliverAfterAd(request);
    }
  };
  var ads = new AdRuntime();

  // src/input.ts
  var SCROLL_KEYS = /* @__PURE__ */ new Set([" ", "Spacebar", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown"]);
  function installInputGuards(canvas, options = {}) {
    if (typeof window === "undefined") {
      return () => void 0;
    }
    const cleanups = [];
    if (options.preventScrollKeys !== false) {
      const onKey = (event) => {
        const target = event.target;
        const editing = target !== null && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
        if (!editing && SCROLL_KEYS.has(event.key)) {
          event.preventDefault();
        }
      };
      window.addEventListener("keydown", onKey, { passive: false });
      cleanups.push(() => window.removeEventListener("keydown", onKey));
    }
    if (canvas !== null && options.focusCanvas !== false) {
      if (!canvas.hasAttribute("tabindex")) {
        canvas.setAttribute("tabindex", "0");
      }
      const focus = () => canvas.focus({ preventScroll: true });
      focus();
      canvas.addEventListener("pointerdown", focus);
      cleanups.push(() => canvas.removeEventListener("pointerdown", focus));
    }
    return () => cleanups.forEach((fn) => fn());
  }

  // src/lifecycle.ts
  var GameLifecycle = class {
    constructor(target, options = {}) {
      __publicField(this, "target");
      __publicField(this, "adRuntime");
      __publicField(this, "sdkSource");
      __publicField(this, "logger");
      __publicField(this, "pauseReasons", /* @__PURE__ */ new Set());
      __publicField(this, "muteReasons", /* @__PURE__ */ new Set());
      __publicField(this, "subscriptions", []);
      var _a, _b, _c;
      this.target = target;
      this.adRuntime = (_a = options.ads) != null ? _a : ads;
      this.sdkSource = (_b = options.getSdk) != null ? _b : getSdk;
      this.logger = (_c = options.logger) != null ? _c : consoleLogger;
    }
    /** Whether the game is currently paused by an ad or the platform. */
    get paused() {
      return this.pauseReasons.size > 0;
    }
    /** Whether audio is currently muted by an ad, a platform pause or the platform mute switch. */
    get muted() {
      return this.muteReasons.size > 0;
    }
    /** The ad runtime this lifecycle uses (for `isAdShowing()` and support checks). */
    get ads() {
      return this.adRuntime;
    }
    /**
     * Subscribe to the SDK's `pause`, `resume` and `audioEnabledChange` events and
     * apply the platform's current mute state. Call after `initializeAsync`.
     */
    attach() {
      var _a;
      this.detach();
      const sdk = this.sdkSource();
      try {
        if (sdk !== void 0 && typeof ((_a = sdk.session) == null ? void 0 : _a.isAudioEnabled) === "function") {
          this.setMute("platform-audio", !sdk.session.isAudioEnabled());
        }
      } catch (error) {
        this.logger.warn("session.isAudioEnabled() failed:", describeError(error));
      }
      if (sdk === void 0 || typeof sdk.on !== "function") {
        this.logger.warn("Yes2SDK.on is not available; platform pause/resume/mute events are not tracked.");
        return this;
      }
      this.subscriptions = [
        sdk.on("pause", () => {
          this.setPause("platform", true);
          this.setMute("platform-pause", true);
        }),
        sdk.on("resume", () => {
          this.setPause("platform", false);
          this.setMute("platform-pause", false);
        }),
        sdk.on("audioEnabledChange", ({ enabled }) => this.setMute("platform-audio", !enabled))
      ];
      return this;
    }
    /** Drop the SDK subscriptions. */
    detach() {
      this.subscriptions.forEach((s) => s.unsubscribe());
      this.subscriptions = [];
    }
    /** Your callbacks, wrapped so the game pauses/mutes for the ad's duration. Yours run after the lifecycle's. */
    adCallbacks(extra = {}) {
      return __spreadProps(__spreadValues({}, extra), {
        beforeAd: () => {
          this.setPause("ad", true);
          this.setMute("ad", true);
          safeCall(this.logger, "beforeAd", extra.beforeAd);
        },
        afterAd: () => {
          this.endAd();
          safeCall(this.logger, "afterAd", extra.afterAd);
        }
      });
    }
    /** Show an interstitial through the ad runtime with pause/mute/audio handling. Never rejects. */
    showInterstitial(placement, extra = {}) {
      return this.adRuntime.showInterstitial(placement, this.adCallbacks(extra)).finally(() => this.resumeAudio());
    }
    /** Show a rewarded ad. Resolves `"viewed"` only when the reward should be granted. Never rejects. */
    showRewarded(placement, extra = {}) {
      return this.adRuntime.showRewarded(placement, this.adCallbacks(extra)).finally(() => this.resumeAudio());
    }
    /** Resume every suspended AudioContext of the target. Safe to call any time. */
    resumeAudio() {
      var _a, _b, _c;
      let contexts = [];
      try {
        contexts = (_c = (_b = (_a = this.target).audioContexts) == null ? void 0 : _b.call(_a)) != null ? _c : [];
      } catch (error) {
        this.logger.warn("reading the AudioContext failed:", describeError(error));
      }
      for (const context of contexts) {
        const resumable = context;
        if ((resumable == null ? void 0 : resumable.state) === "suspended" && typeof resumable.resume === "function") {
          resumable.resume().catch((error) => {
            this.logger.warn("AudioContext.resume() failed:", describeError(error));
          });
        }
      }
    }
    endAd() {
      this.setPause("ad", false);
      this.setMute("ad", false);
      this.resumeAudio();
    }
    setPause(reason, on) {
      var _a, _b;
      const was = this.paused;
      if (on) {
        this.pauseReasons.add(reason);
      } else {
        this.pauseReasons.delete(reason);
      }
      if (this.paused === was) {
        return;
      }
      safeCall(this.logger, this.paused ? "pause" : "resume", this.paused ? (_a = this.target.pause) == null ? void 0 : _a.bind(this.target) : (_b = this.target.resume) == null ? void 0 : _b.bind(this.target));
    }
    setMute(reason, on) {
      const was = this.muted;
      if (on) {
        this.muteReasons.add(reason);
      } else {
        this.muteReasons.delete(reason);
      }
      if (this.muted === was || this.target.setMuted === void 0) {
        return;
      }
      const muted = this.muted;
      safeCall(this.logger, "setMuted", () => {
        var _a, _b;
        return (_b = (_a = this.target).setMuted) == null ? void 0 : _b.call(_a, muted);
      });
    }
  };
  function createGameLifecycle(options = {}) {
    const _a = options, { onPause, onResume, onMuteChange, audioContext } = _a, rest = __objRest(_a, ["onPause", "onResume", "onMuteChange", "audioContext"]);
    const target = {
      pause: onPause,
      resume: onResume,
      setMuted: onMuteChange,
      audioContexts: () => [
        typeof audioContext === "function" ? audioContext() : audioContext
      ]
    };
    return new GameLifecycle(target, rest);
  }

  // src/loading.ts
  function createLoadingProgressReporter(sdkSource = getSdk, logger = consoleLogger) {
    let last = -1;
    const send = (percent) => {
      var _a;
      if (!Number.isFinite(percent)) {
        return;
      }
      const value = Math.min(100, Math.max(0, Math.floor(percent + 1e-9)));
      if (value === last) {
        return;
      }
      last = value;
      try {
        (_a = sdkSource()) == null ? void 0 : _a.setLoadingProgress(value);
      } catch (error) {
        logger.warn("setLoadingProgress failed:", describeError(error));
      }
    };
    return {
      fraction: (value) => send(value * 100),
      percent: send,
      get last() {
        return last;
      }
    };
  }

  // src/rejections.ts
  function isSdkError(value) {
    return typeof value === "object" && value !== null && !(value instanceof Error) && typeof value.code === "string" && typeof value.message === "string";
  }
  function installSdkRejectionHandler(logger = consoleLogger) {
    if (typeof window === "undefined") {
      return () => void 0;
    }
    const handler = (event) => {
      if (isSdkError(event.reason)) {
        event.preventDefault();
        logger.warn(`unhandled SDK rejection ${event.reason.code}: ${event.reason.message}`);
      }
    };
    window.addEventListener("unhandledrejection", handler);
    return () => window.removeEventListener("unhandledrejection", handler);
  }

  // src/support.ts
  function isModuleSupported(module, sdk = getSdk()) {
    try {
      const target = sdk == null ? void 0 : sdk[module];
      return typeof (target == null ? void 0 : target.isSupported) === "function" ? target.isSupported() === true : false;
    } catch (e) {
      return false;
    }
  }
  function hasMethod(module, method, sdk = getSdk()) {
    try {
      const target = sdk == null ? void 0 : sdk[module];
      return typeof target === "object" && target !== null && typeof target[method] === "function";
    } catch (e) {
      return false;
    }
  }

  // src/global.ts
  if (typeof window !== "undefined") {
    window.Yes2Runtime = index_exports;
  }
})();
