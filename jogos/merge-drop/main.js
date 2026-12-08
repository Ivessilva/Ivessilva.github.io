// @ts-check
/**
 * Merge Drop — drop numbered blocks into columns; equal neighbours merge and double.
 * Plain JavaScript + canvas, no assets, no build step.
 *
 * Yes2SDK flow (via window.Yes2Runtime), same as Orbit Hop:
 *   initializeAsync -> loading progress -> startGameAsync once playable
 *   gameplayStart / gameplayStop around each run
 *   interstitial at the game-over break ("game-over")
 *   rewarded "continue" (clears the top three rows), granted only on adViewed
 *   pause/mute via the lifecycle helper; best score saved with Yes2SDK.data
 */
(function () {
    "use strict";

    var R = window.Yes2Runtime;
    var BEST_KEY = "best";
    var COLS = 5, ROWS = 7, CELL = 70, GAP = 6;
    var BOARD_W = COLS * CELL + (COLS + 1) * GAP;
    var BOARD_H = ROWS * CELL + (ROWS + 1) * GAP;
    var WORLD_W = 400, WORLD_H = 700;
    var BX = (WORLD_W - BOARD_W) / 2, BY = 140;
    var STEP = 0.14;

    var STRINGS = {
        en: { tap: "Tap a column to drop", best: "Best", over: "No more room!", newBest: "New best!", cont: "Clear 3 rows", again: "Play again", next: "Next", noAd: "No ad available right now" },
        pt: { tap: "Toque numa coluna para soltar", best: "Recorde", over: "Sem espaço!", newBest: "Novo recorde!", cont: "Limpar 3 linhas", again: "Jogar de novo", next: "Próximo", noAd: "Nenhum anúncio disponível agora" },
        es: { tap: "Toca una columna para soltar", best: "Récord", over: "¡Sin espacio!", newBest: "¡Nuevo récord!", cont: "Limpiar 3 filas", again: "Jugar otra vez", next: "Siguiente", noAd: "No hay anuncios ahora" },
        ru: { tap: "Нажми на столбец", best: "Рекорд", over: "Нет места!", newBest: "Новый рекорд!", cont: "Убрать 3 ряда", again: "Играть снова", next: "Далее", noAd: "Реклама сейчас недоступна" },
        tr: { tap: "Bırakmak için sütuna dokun", best: "Rekor", over: "Yer kalmadı!", newBest: "Yeni rekor!", cont: "3 satırı temizle", again: "Tekrar oyna", next: "Sıradaki", noAd: "Şu an reklam yok" },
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
    var dpr = 1, scale = 1, offX = 0, offY = 0;
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        var cw = window.innerWidth, ch = window.innerHeight;
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
        scale = Math.min(cw / WORLD_W, ch / WORLD_H);
        offX = (cw / scale - WORLD_W) / 2;
        offY = Math.max(0, (ch / scale - WORLD_H) / 2);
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
    /** @typedef {{v:number,x:number,y:number,pop:number}} Block */
    /** @type {(Block|null)[][]} grid[c][r], r = 0 is the bottom row */
    var grid = [];
    var state = "loading"; // loading | menu | play | dead
    var score = 0, best = 0, next = 2, continued = false;
    var resolving = false, stepTimer = 0;
    /** @type {Block[]} */ var pending = [];
    var hoverCol = -1, shakeCol = -1, shakeT = 0;
    /** @type {{text:string,x:number,y:number,life:number}[]} */ var popups = [];

    function emptyGrid() {
        grid = [];
        for (var c = 0; c < COLS; c++) { grid.push([]); for (var r = 0; r < ROWS; r++) grid[c].push(null); }
    }
    function cellX(c) { return BX + GAP + c * (CELL + GAP); }
    function cellY(r) { return BY + BOARD_H - GAP - CELL - r * (CELL + GAP); }

    function maxOnBoard() {
        var m = 2;
        for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) { var b = grid[c][r]; if (b && b.v > m) m = b.v; }
        return m;
    }
    function rollNext() {
        var top = Math.max(2, Math.min(maxOnBoard() / 4, 64));
        var opts = [];
        for (var v = 2; v <= top; v *= 2) opts.push(v);
        // weight toward small values
        var total = 0, w = opts.map(function (_, i) { var x = 1 / (i + 1); total += x; return x; });
        var pick = Math.random() * total;
        for (var i = 0; i < opts.length; i++) { pick -= w[i]; if (pick <= 0) return opts[i]; }
        return 2;
    }

    function updateScore() { scoreEl.textContent = String(score); }

    /** @param {Block} b @returns {[number,number] | null} */
    function find(b) {
        for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) if (grid[c][r] === b) return [c, r];
        return null;
    }

    /** @returns {Block[]} blocks that moved */
    function gravity() {
        var moved = [];
        for (var c = 0; c < COLS; c++) {
            var w = 0;
            for (var r = 0; r < ROWS; r++) {
                var b = grid[c][r];
                if (b) { if (r !== w) { grid[c][w] = b; grid[c][r] = null; moved.push(b); } w++; }
            }
        }
        return moved;
    }

    /** One merge pass over pending blocks. @returns {boolean} whether something merged */
    function mergeStep() {
        for (var i = 0; i < pending.length; i++) {
            var b = pending[i];
            var pos = find(b);
            if (!pos) continue;
            var c = pos[0], r = pos[1], same = [];
            var around = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]];
            for (var k = 0; k < around.length; k++) {
                var ac = around[k][0], ar = around[k][1];
                if (ac < 0 || ac >= COLS || ar < 0 || ar >= ROWS) continue;
                var n = grid[ac][ar];
                if (n && n.v === b.v) same.push([ac, ar]);
            }
            if (!same.length) continue;
            for (var s = 0; s < same.length; s++) grid[same[s][0]][same[s][1]] = null;
            b.v = b.v * Math.pow(2, same.length);
            b.pop = 1;
            score += b.v;
            updateScore();
            popups.push({ text: "+" + b.v, x: cellX(c) + CELL / 2, y: cellY(r), life: 0.8 });
            tone(300 + Math.log2(b.v) * 40, 600 + Math.log2(b.v) * 60, 0.14, "triangle", 0.45);
            var moved = gravity();
            pending = [b].concat(moved);
            return true;
        }
        return false;
    }

    function hasRoom() {
        for (var c = 0; c < COLS; c++) if (!grid[c][ROWS - 1]) return true;
        return false;
    }

    // ---------- input ----------
    /** @param {number} clientX */
    function colAt(clientX) {
        var x = clientX / scale - offX;
        var c = Math.floor((x - BX - GAP / 2) / (CELL + GAP));
        return c >= 0 && c < COLS ? c : -1;
    }
    /** @param {number} c */
    function drop(c) {
        if (state !== "play" || resolving || paused || c < 0) return;
        var r = 0;
        while (r < ROWS && grid[c][r]) r++;
        if (r >= ROWS) { shakeCol = c; shakeT = 0.3; tone(160, 120, 0.12, "square", 0.2); return; }
        var b = { v: next, x: c, y: ROWS + 0.4, pop: 0 };
        grid[c][r] = b;
        next = rollNext();
        tone(500, 380, 0.08, "sine", 0.4);
        pending = [b];
        resolving = true;
        stepTimer = STEP;
    }
    canvas.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        ensureAudio();
        if (paused) return;
        if (state === "menu") { startRun(); return; }
        drop(colAt(e.clientX));
    });
    canvas.addEventListener("pointermove", function (e) { hoverCol = e.pointerType === "mouse" ? colAt(e.clientX) : -1; });
    window.addEventListener("keydown", function (e) {
        if (e.repeat || state === "dead") return;
        var n = parseInt(e.key, 10);
        if (n >= 1 && n <= COLS) { ensureAudio(); if (state === "menu") startRun(); else drop(n - 1); e.preventDefault(); }
        else if (e.code === "Space" || e.code === "Enter") { ensureAudio(); if (state === "menu") { startRun(); e.preventDefault(); } }
    });

    // ---------- SDK-facing flow ----------
    /** @type {any} */ var sdk = null;
    /** @type {any} */ var lifecycle = null;

    function startRun() {
        emptyGrid();
        score = 0; continued = false; resolving = false; pending = []; popups = [];
        next = 2;
        updateScore();
        state = "play";
        menuEl.hidden = true; overEl.hidden = true; scoreEl.hidden = false;
        sdk.game.gameplayStart();
    }

    function die() {
        state = "dead";
        tone(300, 60, 0.45, "sawtooth", 0.35);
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
        }, 600);
    }

    function continueRun() {
        continued = true;
        for (var c = 0; c < COLS; c++) for (var r = ROWS - 3; r < ROWS; r++) grid[c][r] = null;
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
                if (outcome === "noFill") popups.push({ text: T.noAd, x: WORLD_W / 2, y: BY - 20, life: 2 });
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
        // animate blocks toward their cells
        for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) {
            var b = grid[c][r];
            if (!b) continue;
            b.x += (c - b.x) * Math.min(1, dt * 18);
            b.y += (r - b.y) * Math.min(1, dt * 16);
            if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 4);
        }
        if (shakeT > 0) shakeT -= dt;
        for (var m = popups.length - 1; m >= 0; m--) {
            popups[m].life -= dt; popups[m].y -= 40 * dt;
            if (popups[m].life <= 0) popups.splice(m, 1);
        }
        if (resolving) {
            stepTimer -= dt;
            if (stepTimer <= 0) {
                if (mergeStep()) stepTimer = STEP;
                else {
                    resolving = false;
                    if (state === "play" && !hasRoom()) die();
                }
            }
        }
    }

    // ---------- draw ----------
    /** @param {number} v */
    function hueOf(v) { return (Math.log2(v) * 41 + 180) % 360; }
    /** @param {number} v */
    function label(v) { return v >= 1e6 ? Math.round(v / 1048576) + "M" : v >= 10000 ? Math.round(v / 1024) + "K" : String(v); }

    /** @param {number} x @param {number} y @param {number} w @param {number} h @param {number} rad */
    function rr(x, y, w, h, rad) {
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    /** @param {number} v @param {number} x @param {number} y @param {number} size */
    function drawBlock(v, x, y, size) {
        var h = hueOf(v);
        ctx.fillStyle = "hsl(" + h + ",65%,34%)";
        rr(x, y + 5, size, size, 14); ctx.fill();
        var g = ctx.createLinearGradient(0, y, 0, y + size);
        g.addColorStop(0, "hsl(" + h + ",85%,66%)");
        g.addColorStop(1, "hsl(" + h + ",75%,50%)");
        ctx.fillStyle = g;
        rr(x, y, size, size, 14); ctx.fill();
        ctx.fillStyle = "#fff";
        var t = label(v);
        ctx.font = "900 " + Math.round(size * (t.length > 3 ? 0.3 : 0.4)) + "px system-ui, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(t, x + size / 2, y + size / 2 + 1);
    }

    function draw() {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        var g = ctx.createLinearGradient(0, 0, 0, canvas.height);
        g.addColorStop(0, "#241b4d"); g.addColorStop(1, "#110c26");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        var k = scale * dpr;
        ctx.setTransform(k, 0, 0, k, offX * k, offY * k);

        // board
        ctx.fillStyle = "rgba(0,0,0,.28)";
        rr(BX, BY, BOARD_W, BOARD_H, 18); ctx.fill();
        for (var c = 0; c < COLS; c++) {
            var sx = shakeCol === c && shakeT > 0 ? Math.sin(shakeT * 60) * 4 : 0;
            ctx.fillStyle = hoverCol === c && state === "play" ? "rgba(255,255,255,.09)" : "rgba(255,255,255,.04)";
            rr(cellX(c) + sx, BY + GAP, CELL, BOARD_H - GAP * 2, 12); ctx.fill();
        }
        // danger line on the top row
        ctx.strokeStyle = "rgba(255,90,120,.35)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(BX + 8, cellY(ROWS - 1) - GAP / 2); ctx.lineTo(BX + BOARD_W - 8, cellY(ROWS - 1) - GAP / 2); ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        rr(BX, BY, BOARD_W, BOARD_H, 18); ctx.clip();
        for (var c2 = 0; c2 < COLS; c2++) for (var r = 0; r < ROWS; r++) {
            var b = grid[c2][r];
            if (!b) continue;
            var size = CELL * (1 + b.pop * 0.12);
            var x = BX + GAP + b.x * (CELL + GAP) - (size - CELL) / 2;
            var y = BY + BOARD_H - GAP - CELL - b.y * (CELL + GAP) - (size - CELL) / 2;
            drawBlock(b.v, x, y, size);
        }
        ctx.restore();

        // next block
        if (state === "play" || state === "menu") {
            ctx.fillStyle = "rgba(255,255,255,.7)";
            ctx.font = "700 14px system-ui, sans-serif";
            ctx.textAlign = "left"; ctx.textBaseline = "middle";
            ctx.fillText(T.next, BX + 4, BY - 34);
            drawBlock(next, BX + 4 + ctx.measureText(T.next).width + 10, BY - 58, 46);
        }

        // popups
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = "800 20px system-ui, sans-serif";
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
        emptyGrid();
        // a few decorative blocks behind the menu
        [[0, 0, 4], [1, 0, 2], [2, 0, 8], [3, 0, 16], [4, 0, 2], [2, 1, 32], [3, 1, 4]].forEach(function (s) {
            grid[s[0]][s[1]] = { v: s[2], x: s[0], y: s[1], pop: 0 };
        });
        progress.fraction(1); fill.style.width = "100%";

        lifecycle = R.createGameLifecycle({
            onPause: function () { paused = true; },
            onResume: function () { paused = false; last = performance.now(); },
            onMuteChange: setMuted,
            audioContext: function () { return audio; },
        }).attach();

        // Debug handle for testing: `__mergeDrop.state()` in the console. Safe to delete.
        Object.defineProperty(window, "__mergeDrop", {
            configurable: true,
            value: {
                state: function () {
                    return { state: state, paused: paused, score: score, best: best, next: next, resolving: resolving,
                        grid: grid.map(function (col) { return col.map(function (b) { return b ? b.v : 0; }); }) };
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
