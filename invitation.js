document.addEventListener('DOMContentLoaded', async () => {
    const token = new URLSearchParams(location.search).get('invite');
    const status = document.getElementById('ticket-status');
    const name = document.getElementById('guest-name');
    const form = document.getElementById('rsvp-form');
    const rsvpStatus = document.getElementById('rsvp-status');
    const submit = form.querySelector('button[type="submit"]');
    const attendance = document.getElementById('kehadiran');
    const count = document.getElementById('jumlah-tamu');
    document.getElementById('nama').readOnly = true;
    if (!token || !/^[\w-]{43}$/.test(token)) {
        status.textContent = 'Gunakan link pribadi dari pengundang untuk melihat nama, QR, dan mengirim RSVP.';
        rsvpStatus.textContent = 'RSVP hanya tersedia melalui link undangan yang valid.';
        return;
    }
    name.textContent = 'Memverifikasi undangan…';
    status.textContent = 'Memuat kartu masuk…';
    try {
        const guest = await InvitationAPI.call('guest', { token });
        name.textContent = guest.name;
        document.getElementById('nama').value = guest.name;
        document.getElementById('ticket-name').textContent = guest.name;
        const url = new URL('staff.html', location.href);
        url.search = ''; url.hash = 'ticket=' + guest.ticket;
        const qr = qrcode(0, 'M');
        qr.addData(url.href); qr.make();
        const img = document.createElement('img');
        img.src = qr.createDataURL(6, 24); img.alt = 'QR masuk untuk ' + guest.name;
        document.getElementById('ticket-qr').replaceChildren(img);
        const download = document.getElementById('ticket-download');
        download.href = img.src; download.download = 'QR-undangan.gif';
        document.getElementById('ticket-card').hidden = false;
        status.textContent = 'Tunjukkan QR ini kepada penerima tamu. Simpan gambarnya sebelum berangkat.';
        submit.disabled = false; submit.textContent = 'Kirim RSVP';
        rsvpStatus.textContent = 'Nama mengikuti daftar undangan. Jawaban berikutnya memperbarui RSVP Anda.';
        async function wishes() {
            const host = document.getElementById('wishes');
            try {
                const items = await InvitationAPI.call('wishes', { token });
                host.replaceChildren();
                items.forEach(item => {
                    const article = document.createElement('article');
                    const author = document.createElement('strong'); author.textContent = item.name;
                    const message = document.createElement('p'); message.textContent = item.message;
                    article.append(author, message); host.append(article);
                });
                if (!items.length) host.textContent = 'Belum ada ucapan yang dipublikasikan.';
            } catch (err) { host.textContent = err.message; }
        }
        document.getElementById('refresh-wishes').addEventListener('click', wishes);
        wishes();
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (submit.disabled || !form.reportValidity()) return;
            submit.disabled = true; rsvpStatus.textContent = 'Menyimpan…';
            try {
                await InvitationAPI.call('rsvp', { token, attendance: attendance.value,
                    count: attendance.value === 'Hadir' ? Number(count.value) : 0,
                    message: document.getElementById('ucapan').value,
                    consent: document.getElementById('publish-consent').checked });
                rsvpStatus.textContent = 'RSVP tersimpan. Terima kasih! Ucapan ditampilkan setelah disetujui pengelola.';
            } catch (err) { rsvpStatus.textContent = err.message; }
            finally { submit.disabled = false; }
        });
    } catch (err) {
        name.textContent = 'Undangan belum terverifikasi'; status.textContent = err.message;
        rsvpStatus.textContent = 'RSVP belum tersedia. ' + err.message;
    }
});
