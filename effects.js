// Moving details of a theme: extra picture layers, falling petals and the like, and the way the cover opens.
// themes.js says which theme uses what (lapis, efek, buka); effects.css and istimewa.css hold the movements.
// Guests who ask their phone for less motion get the theme's pictures standing still, and none of the falling
// or floating details: frozen in the air, those would only cover the text.
(() => {
    const root = document.documentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const random = (from, to) => from + Math.random() * (to - from);

    // Falling pictures are cut from the same drawings as the themes: three on each sheet.
    const falling = (sheet, count, small, large, speed) => ({ sheet, count, small, large, speed });
    const KINDS = {
        mawar: falling('images/istimewa/kelopak-mawar.webp', 13, 13, 25, 34),
        sakura: falling('images/istimewa/kelopak-sakura.webp', 18, 8, 16, 30),
        'kelopak-kuning': falling('images/istimewa/kelopak-kuning.webp', 11, 11, 20, 34),
        'daun-hijau': falling('images/istimewa/daun-hijau.webp', 11, 13, 24, 30),
        'daun-gugur': falling('images/istimewa/daun-gugur.webp', 14, 15, 29, 36),
        melati: falling('images/istimewa/melati.webp', 12, 14, 26, 28),
        salju: { count: 46, small: 1.2, large: 3.6, draw: snow },
        hujan: { count: 70, small: 9, large: 20, draw: rain },
        kunang: { count: 16, small: 9, large: 20, glow: '255,226,130', draw: firefly },
        bintang: { count: 40, small: 2, large: 7, glow: '255,255,255', draw: star },
        emas: { count: 30, small: 2.5, large: 8, glow: '255,206,112', draw: rise },
        bara: { count: 20, small: 3, large: 8, glow: '255,138,48', draw: rise },
        gelembung: { count: 18, small: 3, large: 11, draw: bubble },
        'kembang-api': { count: 5, small: 0, large: 0, draw: firework }
    };

    let canvas, pen, width, height, ratio = 1, items = [], kind, picture, frame = 0, last = 0;
    const seen = new Set();

    function newItem(first) {
        const depth = Math.random();
        return {
            x: random(0, width), y: first ? random(-.1, 1) * height : -40, depth,
            size: kind.small + (kind.large - kind.small) * depth, phase: random(0, 6.3), turn: random(0, 6.3),
            spin: random(-1, 1), pace: random(.75, 1.25), cell: Math.floor(random(0, 3)), wait: random(0, 3)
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
    function snow(p, time, step) {
        p.y += (16 + 34 * p.depth) * step; p.x += Math.sin(time * .5 + p.phase) * 11 * step;
        if (p.y > height + 5) Object.assign(p, newItem(false));
        pen.globalAlpha = .45 + .5 * p.depth; pen.fillStyle = '#fff';
        pen.beginPath(); pen.arc(p.x, p.y, p.size, 0, 6.3); pen.fill();
    }
    function rain(p, time, step) {
        p.y += (520 + 300 * p.depth) * step; p.x -= 60 * step;
        if (p.y > height + 20) Object.assign(p, newItem(false), { x: random(0, width * 1.15) });
        pen.globalAlpha = .12 + .22 * p.depth; pen.strokeStyle = '#dce8ff'; pen.lineWidth = 1;
        pen.beginPath(); pen.moveTo(p.x, p.y); pen.lineTo(p.x + p.size * .11, p.y - p.size); pen.stroke();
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
    function bubble(p, time, step) {
        p.y -= (20 + 34 * p.depth) * step; p.x += Math.sin(time * 1.6 + p.phase) * 11 * step;
        if (p.y < -20) Object.assign(p, newItem(false), { y: height + 20 });
        pen.globalAlpha = .28 + .3 * p.depth; pen.strokeStyle = '#dffcf5'; pen.lineWidth = 1;
        pen.beginPath(); pen.arc(p.x, p.y, p.size, 0, 6.3); pen.stroke();
        pen.beginPath(); pen.arc(p.x, p.y, p.size * .68, 3.5, 4.5); pen.stroke();
    }
    const FIRE = ['255,196,92', '255,112,96', '150,206,255', '255,236,196', '236,132,206'];
    function firework(p, time, step) {
        if (!p.sparks || p.age > 2.6) {
            if ((p.wait -= step) > 0) return;
            const power = random(70, 150);
            Object.assign(p, { age: 0, wait: random(.2, 1.8), x: random(.1, .9) * width, y: random(.07, .42) * height, rgb: FIRE[Math.floor(random(0, 5))] });
            // Two rings with a little irregularity, like a real shell.
            p.sparks = Array.from({ length: 62 }, (_, i) => {
                const angle = i / 62 * 6.283 + random(-.07, .07), speed = power * (i % 3 ? random(.86, 1.05) : random(.42, .6));
                return [Math.cos(angle) * speed, Math.sin(angle) * speed];
            });
        }
        p.age += step;
        const spread = 1 - Math.exp(-2.1 * p.age), fade = Math.max(0, 1 - p.age / 2.6), drop = 20 * p.age * p.age;
        pen.lineWidth = 1.5; pen.lineCap = 'round'; pen.strokeStyle = `rgb(${p.rgb})`;
        pen.globalAlpha = fade * (p.age > 1.4 ? random(.5, 1) : 1);
        pen.beginPath();
        for (const [x, y] of p.sparks) {
            const tail = Math.max(0, spread - .12 * fade);
            pen.moveTo(p.x + x * tail, p.y + y * tail + drop * .8); pen.lineTo(p.x + x * spread, p.y + y * spread + drop);
        }
        pen.stroke();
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
        items = Array.from({ length: name === 'kembang-api' ? kind.count : Math.round(kind.count * room) }, () => newItem(true));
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

    // Prepares the opening movement and returns how long it takes. A curtain, a door or torn paper
    // needs the cover in two halves, so its picture is copied; the movement itself is in effects.css.
    window.siapkanBukaan = cover => {
        const { buka } = root.dataset;
        if (!buka) return null;
        if (['tirai', 'pintu', 'gerbang', 'geser', 'sobek', 'gulung'].includes(buka)) {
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
