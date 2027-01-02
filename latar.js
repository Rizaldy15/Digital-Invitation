// The photos in the chapters (every theme but Ivory Songket, which shows those of index.html as they are) and the
// photos behind the page for a theme with `latar` in themes.js (bingkai.css). To use others, replace the files named here.
(() => {
    const root = document.documentElement;
    // Behind the whole page: one layer that stands still and shows the photo of the chapter in view.
    // The first file is for phones (upright), the second for laptops (wide).
    const FOTO = {
        utuh: ['images/bingkai/foto-utuh.webp', 'images/bingkai/foto-utuh-lebar.webp'],
        berdua: ['images/bingkai/foto-berdua.webp', 'images/bingkai/foto-berdua-lebar.webp']
    };
    const BAB = { '#beranda': 'utuh', '#mempelai': 'berdua', '#acara': 'berdua', '#galeri': 'utuh', '.closing-paper': 'utuh' };
    // In the frames: prints with matching colours take the place of the photos in index.html.
    const CETAK = {
        'images/diul_main1.png': 'images/bingkai/potret-nadia.webp',
        'images/copy_aldy.jpg': 'images/bingkai/potret-aldy.webp',
        'images/batamu_spc.jpg': 'images/bingkai/galeri-kucing.webp',
        'images/pnck.jpg': 'images/bingkai/galeri-selfie.webp',
        'images/diulala.jpg': 'images/bingkai/galeri-nadia.webp',
        'images/blok-m.jpg': 'images/bingkai/galeri-malam.webp'
    };
    const PEMBUKA = 'images/bingkai/foto-berdua.webp'; // on the first page of the themes in koleksi.css
    let latar, pengamat, bersih, urutan;

    function lapis(nama) {
        const ada = latar.querySelector(`[data-foto="${nama}"]`);
        if (ada) return ada;
        const picture = document.createElement('picture');
        const source = document.createElement('source');
        const img = document.createElement('img');
        picture.dataset.foto = nama;
        source.media = '(min-aspect-ratio: 1/1)';
        [img.src, source.srcset] = FOTO[nama];
        img.alt = '';
        img.decoding = 'async';
        picture.append(source, img);
        latar.append(picture);
        return picture;
    }

    // The new photo fades in on top. The old one stays underneath until then, so the page never turns empty in between.
    async function tampilkan(nama) {
        if (latar.dataset.kini === nama) return;
        latar.dataset.kini = nama;
        const tempat = latar;
        const baru = lapis(nama);
        await baru.lastChild.decode().catch(() => {});
        if (tempat !== latar || latar.dataset.kini !== nama) return;
        clearTimeout(bersih);
        baru.style.zIndex = ++urutan;
        baru.classList.add('tampil');
        bersih = setTimeout(() => tempat.querySelectorAll('.tampil').forEach(lain => lain !== baru && lain.classList.remove('tampil')), 1500);
    }

    function pasang() {
        const dipakai = Boolean(root.dataset.latar);
        document.querySelectorAll('#main-content img').forEach(img => {
            img.dataset.asli ||= img.getAttribute('src');
            const { asli } = img.dataset;
            const cetak = root.dataset.isi === 'foto' && img.matches('.opening-portrait') ? PEMBUKA : CETAK[asli];
            img.src = root.dataset.isi !== 'kain' && cetak || asli;
        });
        pengamat?.disconnect();
        latar?.remove();
        latar = null;
        if (!dipakai) return;
        latar = document.createElement('div');
        latar.id = 'latar';
        latar.setAttribute('aria-hidden', 'true');
        document.body.prepend(latar);
        urutan = 0;
        pengamat = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            latar.classList.toggle('dekat', target.matches('.closing-paper')); // the camera comes closer at the end
            tampilkan(BAB[target.id ? '#' + target.id : '.closing-paper']);
        }), { rootMargin: '-55% 0px -45% 0px' });
        tampilkan('utuh').then(() => latar && lapis('berdua')); // the second photo is ready before its chapter
        for (const bab of Object.keys(BAB)) pengamat.observe(document.querySelector(bab));
    }

    document.addEventListener('DOMContentLoaded', pasang);
    document.addEventListener('gantitema', () => document.body && pasang());
})();
