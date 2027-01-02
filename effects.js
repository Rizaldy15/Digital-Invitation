// Moving details of a theme: extra picture layers, falling petals and the like, and the way the cover opens.
// themes.js says which theme uses what (lapis, efek, buka); effects.css and bingkai.css hold the movements.
// Guests who ask their phone for less motion get the theme's pictures standing still, and none of the falling
// or floating details: frozen in the air, those would only cover the text.
(() => {
    const root = document.documentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const random = (from, to) => from + Math.random() * (to - from);

    // Falling pictures are cut from the same drawings as the themes: three on each sheet.
    const falling = (sheet, count, small, large, speed) => ({ sheet, count, small, large, speed });
    const KINDS = {
        mawar: falling('images/koleksi/kelopak-mawar.webp', 13, 13, 25, 34),
        sakura: falling('images/koleksi/kelopak-sakura.webp', 18, 8, 16, 30),
        melati: falling('images/koleksi/melati.webp', 12, 14, 26, 28),
        kunang: { count: 16, small: 9, large: 20, glow: '255,226,130', draw: firefly },
        bintang: { count: 40, small: 2, large: 7, glow: '255,255,255', draw: star },
        emas: { count: 30, small: 2.5, large: 8, glow: '255,206,112', draw: rise }
    };

    let canvas, pen, width, height, ratio = 1, items = [], kind, picture, frame = 0, last = 0;
    const seen = new Set();

    function newItem(first) {
        const depth = Math.random();
        return {
            x: random(0, width), y: first ? random(-.1, 1) * height : -40, depth,
            size: kind.small + (kind.large - kind.small) * depth, phase: random(0, 6.3), turn: random(0, 6.3),
            spin: random(-1, 1), pace: random(.75, 1.25), cell: Math.floor(random(0, 3))
        };
    }

    function glowPicture(rgb) {
        const dot = document.createElement('canvas');
        dot.width = dot.height = 64;
        const ink = dot.getContext('2d');
        const light = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
        light.addColorStop(0, '#fff'); light.addColorStop(.14, `rgba(${rgb},.95)`);
        light.addColorStop(.4, `rgba(${rgb},.22)`); light.addColorStop(1, `rgba(${rgb},0)`);
        ink.fillStyle = light; ink.fillRect(0, 0, 64, 64);
        return dot;
    }
    const glow = (x, y, size, strength) => {
        pen.globalAlpha = Math.min(1, Math.max(0, strength));
        pen.drawImage(picture, x - size, y - size, size * 2, size * 2);
    };

    function petal(p, time, step) {
        p.y += kind.speed * p.pace * (.6 + p.depth) * step;
        p.x += (Math.sin(time * .7 + p.phase) * 20 + 7) * step;
        p.turn += p.spin * step;
        if (p.y > height + 40) Object.assign(p, newItem(false));
        // Squashing one side while it turns makes the flat picture tumble through the air.
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.scale(ratio, ratio); pen.translate(p.x, p.y); pen.rotate(p.turn);
        pen.scale(.28 + .72 * Math.abs(Math.cos(time * p.pace + p.phase)), 1);
        pen.globalAlpha = .62 + .38 * p.depth;
        const cell = picture.naturalWidth / 3;
        pen.drawImage(picture, cell * p.cell, 0, cell, cell, -p.size, -p.size, p.size * 2, p.size * 2);
        pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function firefly(p, time, step) {
        p.x += Math.cos(time * .4 * p.pace + p.phase * 3) * 15 * step; p.y += Math.sin(time * .55 * p.pace + p.phase) * 13 * step;
        glow(p.x, p.y, p.size, Math.sin(time * 1.2 * p.pace + p.phase) * 1.2);
    }
    function star(p, time) { glow(p.x, p.y * .62, p.size, .5 + .5 * Math.sin(time * 1.4 * p.pace + p.phase * 4)); }
    function rise(p, time, step) {
        p.y -= (9 + 22 * p.depth) * step; p.x += Math.sin(time * .6 + p.phase) * 9 * step;
        if (p.y < -12) Object.assign(p, newItem(false), { y: height + 10 });
        glow(p.x, p.y, p.size, .35 + .65 * Math.sin(time * 2.1 * p.pace + p.phase));
    }

    function resize() {
        ratio = Math.min(2, devicePixelRatio || 1);
        width = innerWidth; height = innerHeight;
        canvas.width = width * ratio; canvas.height = height * ratio;
        pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function draw(now) {
        const step = Math.min(.05, (now - last) / 1000 || 0);
        last = now;
        pen.clearRect(0, 0, width, height);
        for (const item of items) (kind.draw || petal)(item, now / 1000, step);
        pen.globalAlpha = 1;
        frame = requestAnimationFrame(draw);
    }
    // Particles run on the cover and over the picture chapters only, so forms stay calm and the battery lasts.
    function run() {
        const wanted = canvas && !document.hidden && (!kind.sheet || picture.naturalWidth) && (!document.body.classList.contains('invitation-open') || seen.size > 0);
        canvas?.classList.toggle('tampak', Boolean(wanted));
        cancelAnimationFrame(frame);
        if (wanted) { last = performance.now(); frame = requestAnimationFrame(draw); }
    }

    function particles(name) {
        cancelAnimationFrame(frame);
        canvas?.remove();
        canvas = null; kind = KINDS[name];
        if (!kind || calm.matches) return;
        canvas = document.createElement('canvas');
        canvas.id = 'efek'; canvas.setAttribute('aria-hidden', 'true');
        document.body.append(canvas);
        pen = canvas.getContext('2d');
        resize();
        const room = Math.min(2, Math.max(.8, width * height / 330000));
        items = Array.from({ length: Math.round(kind.count * room) }, () => newItem(true));
        if (!kind.sheet) { picture = kind.glow && glowPicture(kind.glow); return run(); }
        const sheet = picture = new Image();
        sheet.onload = () => { if (picture === sheet) run(); };
        sheet.src = kind.sheet;
    }

    // <i> layers for the parts of a cover that move on their own, such as each butterfly.
    function layers(count = 0) {
        const art = document.querySelector('.cover-art');
        art.replaceChildren(...Array.from({ length: count }, () => document.createElement('i')));
    }

    function apply() {
        const { lapis, efek } = DAFTAR_TEMA[root.dataset.tema];
        layers(lapis);
        particles(efek);
    }

    // Prepares the opening movement and returns how long it takes. When the cover parts in
    // the middle it is needed in two halves, so its picture is copied; the movement itself is in effects.css.
    window.siapkanBukaan = cover => {
        const { buka } = root.dataset;
        if (!buka) return null;
        if (buka === 'gerbang') {
            for (const side of ['awal', 'akhir']) {
                const half = document.createElement('div');
                half.className = 'belahan ' + side;
                half.append(cover.querySelector('.cover-art').cloneNode(true));
                cover.prepend(half);
            }
            cover.classList.add('terbelah');
        }
        return parseFloat(getComputedStyle(root).getPropertyValue('--lama-buka')) * 1000;
    };
    window.selesaiBukaan = cover => {
        cover.querySelectorAll('.belahan').forEach(half => half.remove());
        run();
    };

    document.addEventListener('DOMContentLoaded', () => {
        const watcher = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) seen[isIntersecting ? 'add' : 'delete'](target);
            run();
        });
        document.querySelectorAll('.opening, .quote-section, .closing-paper').forEach(part => watcher.observe(part));
        apply();
    });
    document.addEventListener('gantitema', apply);
    document.addEventListener('visibilitychange', () => canvas && run());
    addEventListener('resize', () => canvas && resize());
    calm.addEventListener('change', () => particles(DAFTAR_TEMA[root.dataset.tema].efek));
})();
