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
        time.prepend(displayTime(start) + (end ? ' - ' + displayTime(end) + ' ' : ' WIB '));
        suffix.textContent = end ? 'WIB' : '- selesai';
        card.querySelector('a[download]').href = calendarUrl({
            id, title: card.querySelector('h3').textContent, date,
            startAt: inWib(start), endAt: end ? inWib(end) : null, venue, address
        });
    }
    startCountdown(inWib(event.akadStart));
}

document.addEventListener('DOMContentLoaded', async () => {
    const token = new URLSearchParams(location.search).get('invite');
    const open = document.getElementById('open-invitation');
    const access = document.getElementById('access-status');
    const status = document.getElementById('ticket-status');
    const name = document.getElementById('guest-name');
    const form = document.getElementById('rsvp-form');
    const rsvpStatus = document.getElementById('rsvp-status');
    const submit = form.querySelector('button[type="submit"]');
    const attendance = document.getElementById('kehadiran');
    const count = document.getElementById('jumlah-tamu');
    document.getElementById('nama').readOnly = true;
    if (!token) return;
    if (!/^[\w-]{43}$/.test(token)) {
        access.textContent = 'Link undangan tidak valid. Gunakan link pribadi dari pengundang.';
        return;
    }
    access.textContent = 'Memverifikasi link undangan…';
    try {
        const guest = await InvitationAPI.call('guest', { token });
        if (!guest.event) throw new Error('Detail acara belum tersedia. Silakan hubungi pengundang.');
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
        renderEvent(guest.event);
        access.hidden = true;
        open.disabled = false;
    } catch (err) {
        name.textContent = 'Tamu Undangan';
        access.textContent = err.message;
    }
});
