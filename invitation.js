function startCountdown(startAt) {
    const units = [['hari', 86400], ['jam', 3600], ['menit', 60], ['detik', 1]];
    const countdown = document.getElementById('countdown');
    function update() {
        let seconds = Math.ceil((startAt.getTime() - Date.now()) / 1000);
        if (seconds <= 0) {
            const title = document.createElement('h3');
            title.textContent = 'Hari bahagia telah tiba';
            countdown.replaceChildren(title);
            return;
        }
        for (const [id, size] of units) {
            document.getElementById(id).textContent = Math.floor(seconds / size);
            seconds %= size;
        }
        window.setTimeout(update, 1000);
    }
    update();
}

function calendarUrl({ id, title, date, startAt, endAt, venue, address }) {
    const stamp = value => value.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const escapeText = value => value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');
    const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nadia Aldy//Wedding Invitation//ID',
        'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
        'UID:' + id + '-' + date.replaceAll('-', '') + '@' + location.hostname,
        'DTSTAMP:' + stamp(new Date()), 'DTSTART:' + stamp(startAt)
    ];
    if (endAt) lines.push('DTEND:' + stamp(endAt));
    lines.push(
        'SUMMARY:' + title + ' - Nadia & Aldy',
        'LOCATION:' + escapeText(venue + ', ' + address),
        'END:VEVENT', 'END:VCALENDAR'
    );
    const encoder = new TextEncoder();
    const folded = lines.map(line => {
        let result = '';
        let bytes = 0;
        for (const character of line) {
            const size = encoder.encode(character).length;
            if (bytes + size > 75) {
                result += '\r\n ';
                bytes = 1;
            }
            result += character;
            bytes += size;
        }
        return result;
    });
    return URL.createObjectURL(new Blob([folded.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
}

function renderEvent(event) {
    const { date, venue, address, mapsUrl, mapEmbedUrl } = event;
    const day = new Date(date + 'T00:00:00Z');
    const fullDate = day.toLocaleDateString('id-ID', { timeZone: 'UTC', day: '2-digit', month: 'long', year: 'numeric' });
    const [year, , dayOfMonth] = date.split('-');
    const weekday = day.toLocaleDateString('id-ID', { timeZone: 'UTC', weekday: 'long' });
    const month = day.toLocaleDateString('id-ID', { timeZone: 'UTC', month: 'long' });
    const inWib = time => new Date(date + 'T' + time + ':00+07:00');
    const displayTime = time => time.replace(':', '.');
    const coverDate = document.getElementById('cover-date');
    coverDate.textContent = fullDate.toLocaleUpperCase('id-ID');
    coverDate.hidden = false;
    document.getElementById('event-summary').textContent = fullDate;
    document.getElementById('venue-name').textContent = venue;
    document.getElementById('venue-address').textContent = address;
    document.getElementById('venue-link').href = mapsUrl;
    if (mapEmbedUrl) {
        document.getElementById('venue-map').src = mapEmbedUrl;
        document.getElementById('venue-map-container').hidden = false;
    }

    for (const [id, start, end] of [
        ['akad', event.akadStart, event.akadEnd],
        ['resepsi', event.resepsiStart, event.resepsiEnd]
    ]) {
        const card = document.querySelector('.event-' + id);
        const calendarDate = card.querySelector('.event-date');
        calendarDate.dateTime = date;
        const [weekdayEl, dayEl, monthAndYear] = calendarDate.children;
        weekdayEl.textContent = weekday;
        dayEl.textContent = dayOfMonth;
        monthAndYear.children[0].textContent = month;
        monthAndYear.children[1].textContent = year;

        const time = card.querySelector('.event-time');
        const suffix = time.querySelector('span');
        time.replaceChildren(displayTime(start) + (end ? ' - ' + displayTime(end) + ' ' : ' WIB '), suffix);
        suffix.textContent = end ? 'WIB' : '- selesai';
        card.querySelector('a[download]').href = calendarUrl({
            id, title: card.querySelector('h3').textContent, date,
            startAt: inWib(start), endAt: end ? inWib(end) : null, venue, address
        });
    }
    startCountdown(inWib(event.akadStart));
}

function renderFamily(family) {
    for (const [id, intro, parents] of [
        ['bride-parents', 'Putri dari', family && family.bride],
        ['groom-parents', 'Putra dari', family && family.groom]
    ]) {
        const [father, mother] = parents || [];
        const names = [father && 'Bapak ' + father, mother && 'Ibu ' + mother].filter(Boolean);
        const line = document.getElementById(id);
        line.textContent = intro + ' ' + names.join('\n& ');
        line.hidden = !names.length;
    }
}

function renderGifts(gifts = []) {
    const template = document.getElementById('gift-template');
    document.getElementById('gift-list').replaceChildren(...gifts.map(({ bank, number, holder }) => {
        const box = template.content.firstElementChild.cloneNode(true);
        box.querySelector('h3').textContent = bank;
        box.querySelector('.account-number').textContent = number;
        box.querySelector('.account-holder').textContent = 'a.n. ' + holder;
        box.querySelector('button').addEventListener('click', () => salinRekening(number.replace(/\D/g, '')));
        return box;
    }));
    document.getElementById('tanda-kasih').hidden = !gifts.length;
}

function renderTicket({ name, ticket }) {
    document.getElementById('ticket-name').textContent = name;
    const url = new URL('staff.html', location.href);
    url.search = ''; url.hash = 'ticket=' + ticket;
    const qr = qrcode(0, 'M');
    qr.addData(url.href); qr.make();
    const img = document.createElement('img');
    img.src = qr.createDataURL(6, 24); img.alt = 'QR masuk untuk ' + name;
    document.getElementById('ticket-qr').replaceChildren(img);
    const download = document.getElementById('ticket-download');
    download.href = img.src; download.download = 'QR-undangan.gif';
    document.getElementById('ticket-card').hidden = false;
    document.getElementById('ticket-status').textContent = 'Tunjukkan QR ini kepada penerima tamu. Simpan gambarnya sebelum berangkat.';
}

document.addEventListener('DOMContentLoaded', () => {
    const token = new URLSearchParams(location.search).get('invite');
    const open = document.getElementById('open-invitation');
    const retry = document.getElementById('retry-invitation');
    const access = document.getElementById('access-status');
    const name = document.getElementById('guest-name');
    const form = document.getElementById('rsvp-form');
    const rsvpStatus = document.getElementById('rsvp-status');
    const submit = form.querySelector('button[type="submit"]');
    const attendance = document.getElementById('kehadiran');
    const count = document.getElementById('jumlah-tamu');
    const message = document.getElementById('ucapan');
    const consent = document.getElementById('publish-consent');
    if (!token) return;
    if (!/^[\w-]{43}$/.test(token)) {
        access.textContent = 'Link undangan tidak valid. Gunakan link pribadi dari pengundang.';
        return;
    }

    function prepareRsvp({ name: guestName, rsvp }) {
        document.getElementById('nama').value = guestName;
        submit.disabled = false; submit.textContent = 'Kirim RSVP';
        rsvpStatus.textContent = 'Nama mengikuti daftar undangan. Jawaban berikutnya memperbarui RSVP Anda.';
        if (!rsvp) return;
        attendance.value = rsvp.attendance;
        attendance.dispatchEvent(new Event('change'));
        count.value = rsvp.count || 1;
        message.value = rsvp.message;
        consent.checked = rsvp.consent;
        submit.textContent = 'Perbarui RSVP';
        rsvpStatus.textContent = 'Jawaban Anda sebelumnya sudah dimuat. Ubah bila perlu, lalu kirim kembali.';
    }

    async function loadWishes() {
        const host = document.getElementById('wishes');
        try {
            const items = await InvitationAPI.call('wishes', { token });
            host.replaceChildren();
            items.forEach(item => {
                const article = document.createElement('article');
                const author = document.createElement('strong'); author.textContent = item.name;
                const text = document.createElement('p'); text.textContent = item.message;
                article.append(author, text); host.append(article);
            });
            if (!items.length) host.textContent = 'Belum ada ucapan yang dipublikasikan.';
        } catch (err) { host.textContent = err.message; }
    }

    async function verify() {
        retry.hidden = true; open.hidden = false;
        access.textContent = 'Memverifikasi link undangan…';
        const slow = setTimeout(() => { access.textContent = 'Masih menghubungkan. Mohon tunggu sebentar…'; }, 8000);
        try {
            const guest = await InvitationAPI.call('guest', { token });
            if (!guest.event) throw new Error('Detail acara belum tersedia. Silakan hubungi pengundang.');
            name.textContent = guest.name;
            name.classList.toggle('panjang', guest.name.length > 32);
            renderFamily(guest.family);
            renderGifts(guest.gifts);
            renderTicket(guest);
            prepareRsvp(guest);
            renderEvent(guest.event);
            loadWishes();
            access.hidden = true;
            open.disabled = false;
        } catch (err) {
            name.textContent = 'Tamu Undangan';
            access.textContent = err.message;
            // A wrong or revoked link stays wrong; any other failure may pass on a second try.
            retry.hidden = err.code === 'INVALID_INVITATION' || err.code === 'INVALID_TOKEN';
            open.hidden = !retry.hidden;
        } finally { clearTimeout(slow); }
    }

    document.getElementById('refresh-wishes').addEventListener('click', loadWishes);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled || !form.reportValidity()) return;
        submit.disabled = true; rsvpStatus.textContent = 'Menyimpan…';
        try {
            await InvitationAPI.call('rsvp', { token, attendance: attendance.value,
                count: attendance.value === 'Hadir' ? Number(count.value) : 0,
                message: message.value,
                consent: consent.checked });
            submit.textContent = 'Perbarui RSVP';
            rsvpStatus.textContent = 'RSVP tersimpan. Terima kasih! Ucapan ditampilkan setelah disetujui pengelola.';
        } catch (err) { rsvpStatus.textContent = err.message; }
        finally { submit.disabled = false; }
    });
    retry.addEventListener('click', verify);
    verify();
});
