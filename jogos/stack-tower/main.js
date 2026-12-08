// @ts-check
/**
 * Stack Tower — a block slides side to side; tap to drop it on the tower.
 * The overhang is cut off; miss completely and the tower falls.
 * Plain JavaScript + canvas, no assets, no build step.
 *
 * Yes2SDK flow (via window.Yes2Runtime), same as the other games:
 *   initializeAsync -> loading progress -> startGameAsync once playable
 *   gameplayStart / gameplayStop around each run
 *   interstitial at the game-over break ("game-over")
 *   rewarded "continue" (one more block), granted only on adViewed
 *   pause/mute via the lifecycle helper; best score saved with Yes2SDK.data
 */
(function () {
    "use strict";

    var R = window.Yes2Runtime;
    var BEST_KEY = "best";
    var WORLD_W = 400, WORLD_H = 700;
    var BH = 30, BASE_W = 220, PERFECT = 5;

    var STRINGS = {
        en: { tap: "Tap to drop the block", best: "Best", over: "The tower fell!", newBest: "New best!", cont: "One more try", again: "Play again", perfect: "Perfect!", noAd: "No ad available right now" },
        pt: { tap: "Toque para soltar o bloco", best: "Recorde", over: "A torre caiu!", newBest: "Novo recorde!", cont: "Mais uma chance", again: "Jogar de novo", perfect: "Perfeito!", noAd: "Nenhum anúncio disponível agora" },
        es: { tap: "Toca para soltar el bloque", best: "Récord", over: "¡La torre cayó!", newBest: "¡Nuevo récord!", cont: "Otra oportunidad", again: "Jugar otra vez", perfect: "¡Perfecto!", noAd: "No hay anuncios ahora" },
        ru: { tap: "Нажми, чтобы опустить блок", best: "Рекорд", over: "Башня упала!", newBest: "Новый рекорд!", cont: "Ещё попытка", again: "Играть снова", perfect: "Идеально!", noAd: "Реклама сейчас недоступна" },
        tr: { tap: "Bloğu bırakmak için dokun", best: "Rekor", over: "Kule yıkıldı!", newBest: "Yeni rekor!", cont: "Bir şans daha", again: "Tekrar oyna", perfect: "Mükemmel!", noAd: "Şu an reklam yok" },
    };
    /** @type {Record<string,string>} */
    var T = STRINGS.en;

    /** @param {string} id @returns {any} */
    function el(id) {
        var n = document.getElementById(id);
        if (!n) throw new Error("#" + id + " missing");
        return n;
    }
    var canvas = /** @type {HTMLCanvasElement} */ (el("game"));
    var ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
    var scoreEl = el("score"), menuEl = el("menu"), overEl = el("over");
    var btnContinue = /** @type {HTMLButtonElement} */ (el("btn-continue"));
    var btnAgain = /** @type {HTMLButtonElement} */ (el("btn-again"));

    // ---------- view ----------
    var dpr = 1, scale = 1, offX = 0, viewH = WORLD_H;
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        var cw = window.innerWidth, ch = window.innerHeight;
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        scale = Math.min(cw / WORLD_W, ch / WORLD_H);
        offX = (cw / scale - WORLD_W) / 2;
        viewH = ch / scale;
    }
    window.addEventListener("resize", resize);
    resize();

    // ---------- audio ----------
    /** @type {AudioContext | null} */ var audio = null;
    /** @type {GainNode | null} */ var master = null;
    var muted = false, paused = false;
    function ensureAudio() {
        if (audio) return;
        try {
            audio = new AudioContext();
            master = audio.createGain();
            master.gain.value = muted ? 0 : 0.35;
            master.connect(audio.destination);
        } catch (e) { audio = null; }
    }
    /** @param {boolean} m */
    function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.35; }
    /** @param {number} f0 @param {number} f1 @param {number} dur @param {OscillatorType} type @param {number} vol */
    function tone(f0, f1, dur, type, vol) {
        if (!audio || !master || muted || paused) return;
        var t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, t);
        o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g).connect(master);
        o.start(t); o.stop(t + dur + 0.02);
    }

    // ---------- state ----------
    /** @typedef {{x:number,w:number,hue:number}} Block */
    /** @type {Block[]} */ var tower = [];
    /** @type {{x:number,w:number,dir:number,speed:number,hue:number}} */
    var mover = { x: 0, w: BASE_W, dir: 1, speed: 160, hue: 200 };
    /** @type {{x:number,y:number,w:number,vy:number,vx:number,rot:number,hue:number}[]} */ var debris = [];
    /** @type {{text:string,x:number,y:number,life:number}[]} */ var popups = [];
    var state = "loading", score = 0, best = 0, combo = 0, continued = false;
    var camY = 0, flash = 0;

    function baseY() { return WORLD_H - 90; } // y of the top of the base block (world)
    function levelY(i) { return baseY() - i * BH; } // top edge of tower[i]

    function resetTower() {
        tower = [{ x: (WORLD_W - BASE_W) / 2, w: BASE_W, hue: 200 }];
        debris = []; popups = [];
        score = 0; combo = 0; continued = false;
        camY = 0;
        newMover();
        updateScore();
    }

    function newMover() {
        var top = tower[tower.length - 1];
        var fromLeft = tower.length % 2 === 0;
        mover = {
            w: top.w,
            x: fromLeft ? -top.w : WORLD_W,
            dir: fromLeft ? 1 : -1,
            speed: Math.min(170 + score * 6, 420),
            hue: (top.hue + 9) % 360,
        };
    }

    function updateScore() { scoreEl.textContent = String(score); }

    // ---------- input ----------
    function onTap() {
        ensureAudio();
        if (paused) return;
        if (state === "menu") { startRun(); return; }
        if (state !== "play") return;
        var top = tower[tower.length - 1];
        var diff = mover.x - top.x;
        var y = levelY(tower.length);
        if (Math.abs(diff) <= PERFECT) {
            combo++;
            var w = top.w;
            if (combo >= 3) w = Math.min(w + 8, BASE_W);
            tower.push({ x: top.x - (w - top.w) / 2, w: w, hue: mover.hue });
            popups.push({ text: T.perfect + (combo > 1 ? " x" + combo : ""), x: WORLD_W / 2, y: y - 30, life: 0.9 });
            tone(520 + combo * 60, 1040 + combo * 80, 0.16, "square", 0.22);
            flash = 1;
        } else {
            combo = 0;
            var left = Math.max(mover.x, top.x);
            var right = Math.min(mover.x + mover.w, top.x + top.w);
            var overlap = right - left;
            if (overlap <= 0) {
                debris.push({ x: mover.x, y: y, w: mover.w, vy: 0, vx: mover.dir * 40, rot: 0, hue: mover.hue });
                die();
                return;
            }
            // cut piece
            var cutX = diff > 0 ? right : mover.x;
            var cutW = mover.w - overlap;
            debris.push({ x: cutX, y: y, w: cutW, vy: 0, vx: (diff > 0 ? 1 : -1) * 60, rot: 0, hue: mover.hue });
            tower.push({ x: left, w: overlap, hue: mover.hue });
            tone(420, 300, 0.09, "triangle", 0.45);
        }
        score++;
        updateScore();
        newMover();
    }
    canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); onTap(); });
    window.addEventListener("keydown", function (e) {
        if (e.repeat || state === "dead") return;
        if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowDown") { e.preventDefault(); onTap(); }
    });

    // ---------- SDK-facing flow ----------
    /** @type {any} */ var sdk = null;
    /** @type {any} */ var lifecycle = null;

    function startRun() {
        resetTower();
        state = "play";
        menuEl.hidden = true; overEl.hidden = true; scoreEl.hidden = false;
        sdk.game.gameplayStart();
    }

    function die() {
        state = "dead";
        tone(260, 50, 0.5, "sawtooth", 0.35);
        sdk.game.gameplayStop();
        var isBest = score > best;
        if (isBest) { best = score; sdk.data.setInt(BEST_KEY, best); sdk.game.happyTime(); }
        setTimeout(function () {
            el("over-score").textContent = String(score);
            el("over-best").textContent = String(best);
            el("new-best").hidden = !isBest;
            btnContinue.hidden = continued || !R.ads.isRewardedSupported();
            btnContinue.disabled = false; btnAgain.disabled = false;
            scoreEl.hidden = true; overEl.hidden = false;
        }, 700);
    }

    function continueRun() {
        continued = true;
        newMover();
        state = "play";
        overEl.hidden = true; scoreEl.hidden = false;
        sdk.game.gameplayStart();
    }

    btnContinue.addEventListener("click", function () {
        if (R.ads.isAdShowing()) return;
        ensureAudio();
        btnContinue.disabled = true; btnAgain.disabled = true;
        var granted = false;
        lifecycle.showRewarded("continue", { adViewed: function () { granted = true; } }).then(function (outcome) {
            if (granted && outcome === "viewed") continueRun();
            else {
                btnAgain.disabled = false; btnContinue.hidden = true;
                if (outcome === "noFill") popups.push({ text: T.noAd, x: WORLD_W / 2, y: camY + 160, life: 2 });
            }
        });
    });
    btnAgain.addEventListener("click", function () {
        if (R.ads.isAdShowing()) return;
        ensureAudio();
        btnContinue.disabled = true; btnAgain.disabled = true;
        lifecycle.showInterstitial("game-over").then(function () { startRun(); });
    });

    // ---------- update ----------
    /** @param {number} dt */
    function update(dt) {
        if (state === "play" || state === "menu") {
            mover.x += mover.dir * mover.speed * dt;
            if (mover.x + mover.w > WORLD_W + 40) { mover.x = WORLD_W + 40 - mover.w; mover.dir = -1; }
            if (mover.x < -40) { mover.x = -40; mover.dir = 1; }
        }
        // keep the moving block around 40% from the top
        var target = Math.min(0, levelY(tower.length) - viewH * 0.42);
        camY += (target - camY) * (1 - Math.exp(-5 * dt));
        for (var i = debris.length - 1; i >= 0; i--) {
            var d = debris[i];
            d.vy += 1400 * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.rot += d.vx * 0.002;
            if (d.y - camY > viewH + 200) debris.splice(i, 1);
        }
        for (var m = popups.length - 1; m >= 0; m--) {
            popups[m].life -= dt; popups[m].y -= 40 * dt;
            if (popups[m].life <= 0) popups.splice(m, 1);
        }
        if (flash > 0) flash = Math.max(0, flash - dt * 3);
    }

    // ---------- draw ----------
    /** @param {number} x @param {number} y @param {number} w @param {number} hue */
    function drawBlock(x, y, w, hue) {
        ctx.fillStyle = "hsl(" + hue + ",60%,38%)";
        ctx.fillRect(x, y + BH - 7, w, 7);
        var g = ctx.createLinearGradient(0, y, 0, y + BH - 7);
        g.addColorStop(0, "hsl(" + hue + ",80%,66%)");
        g.addColorStop(1, "hsl(" + hue + ",70%,54%)");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, BH - 7);
        ctx.fillStyle = "rgba(255,255,255,.25)";
        ctx.fillRect(x, y, w, 3);
    }

    function draw() {
        var topHue = tower.length ? tower[tower.length - 1].hue : 200;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var g = ctx.createLinearGradient(0, 0, 0, canvas.height);
        g.addColorStop(0, "hsl(" + ((topHue + 180) % 360) + ",45%,22%)");
        g.addColorStop(1, "hsl(" + ((topHue + 210) % 360) + ",50%,9%)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + flash * 0.12 + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height); }

        var k = scale * dpr;
        ctx.setTransform(k, 0, 0, k, offX * k, -camY * k);

        // ground
        ctx.fillStyle = "rgba(0,0,0,.3)";
        ctx.fillRect(-offX, baseY() + BH, WORLD_W + offX * 2, 400);

        for (var i = 0; i < tower.length; i++) {
            var y = levelY(i);
            if (y - camY > viewH + BH || y - camY < -BH * 2) continue;
            drawBlock(tower[i].x, y, tower[i].w, tower[i].hue);
        }
        if (state === "play" || state === "menu") drawBlock(mover.x, levelY(tower.length), mover.w, mover.hue);

        for (var d = 0; d < debris.length; d++) {
            var p = debris[d];
            ctx.save();
            ctx.translate(p.x + p.w / 2, p.y + BH / 2);
            ctx.rotate(p.rot);
            drawBlock(-p.w / 2, -BH / 2, p.w, p.hue);
            ctx.restore();
        }

        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 22px system-ui, sans-serif";
        for (var u = 0; u < popups.length; u++) {
            ctx.globalAlpha = Math.min(popups[u].life * 2, 1);
            ctx.fillStyle = "#ffe08a";
            ctx.fillText(popups[u].text, popups[u].x, popups[u].y);
        }
        ctx.globalAlpha = 1;
    }

    var last = 0;
    /** @param {number} now */
    function frame(now) {
        var dt = Math.min((now - last) / 1000 || 0, 0.05);
        last = now;
        if (!paused && state !== "loading") update(dt);
        draw();
        requestAnimationFrame(frame);
    }

    function applyLanguage() {
        var lang = "en";
        try { if (sdk.session && typeof sdk.session.getLocale === "function") lang = String(sdk.session.getLocale() || "en"); } catch (e) { /* English */ }
        lang = lang.slice(0, 2).toLowerCase();
        T = /** @type {any} */ (STRINGS)[lang] || STRINGS.en;
        document.documentElement.lang = lang;
        el("t-tap").textContent = T.tap;
        el("t-best").textContent = T.best;
        el("t-best2").textContent = T.best;
        el("t-over").textContent = T.over;
        el("new-best").textContent = T.newBest;
        el("t-continue").textContent = T.cont;
        el("t-again").textContent = T.again;
    }

    async function main() {
        // Wait for the page to finish loading (plus a tick) so platform wrappers and the
        // QA Inspector are attached before the first SDK call.
        await new Promise(function (resolve) {
            function go() { setTimeout(resolve, 150); }
            if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
        });
        R.installInputGuards(canvas);
        sdk = R.requireSdk();
        await sdk.initializeAsync();
        var progress = R.createLoadingProgressReporter();
        var fill = el("bar-fill");
        progress.fraction(0.3); fill.style.width = "30%";
        applyLanguage();
        best = sdk.data.getInt(BEST_KEY, 0);
        el("menu-best").textContent = String(best);
        resetTower();
        // a short decorative tower behind the menu
        for (var i = 0; i < 6; i++) tower.push({ x: tower[i].x + (i % 2 ? 6 : -4), w: tower[i].w - 10, hue: (200 + (i + 1) * 9) % 360 });
        newMover();
        progress.fraction(1); fill.style.width = "100%";

        lifecycle = R.createGameLifecycle({
            onPause: function () { paused = true; },
            onResume: function () { paused = false; last = performance.now(); },
            onMuteChange: setMuted,
            audioContext: function () { return audio; },
        }).attach();

        // Debug handle for testing: `__stackTower.state()` in the console. Safe to delete.
        Object.defineProperty(window, "__stackTower", {
            configurable: true,
            value: {
                state: function () {
                    var top = tower[tower.length - 1];
                    return { state: state, paused: paused, score: score, best: best, moverX: mover.x, topX: top.x, width: top.w };
                },
            },
        });

        state = "menu";
        el("loading").hidden = true;
        menuEl.hidden = false;
        requestAnimationFrame(function (n) { last = n; frame(n); });
        await sdk.startGameAsync();
    }

    main().catch(function (err) {
        console.error(err);
        el("loading").textContent = "Failed to start.";
    });
})();
