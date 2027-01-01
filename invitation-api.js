/* Apps Script HTML bridge avoids no-cors writes with unverifiable responses.
 * A fresh cryptographic channel binds the nested Google frame to this page. */
window.InvitationAPI = (() => {
    const messages = {
        INVALID_INVITATION: 'Link atau QR tidak valid / sudah dinonaktifkan.',
        INVALID_TOKEN: 'Kode tidak valid.', STAFF_REQUIRED: 'Sesi petugas tidak aktif. Silakan aktivasi kembali.',
        ACTIVATION_INVALID: 'Kode aktivasi tidak valid, kedaluwarsa, atau sudah dipakai.',
        SETUP_REQUIRED: 'Layanan belum disiapkan oleh pengelola.', SCHEMA_MISMATCH: 'Struktur spreadsheet perlu diperiksa pengelola.',
        EVENT_NOT_READY: 'Detail acara belum tersedia. Silakan hubungi pengundang.',
        BUSY: 'Layanan sedang sibuk. Silakan coba lagi.', RATE_LIMIT: 'Tunggu beberapa detik sebelum mengirim kembali.',
        INVALID_ACTION: 'Fitur ini memerlukan versi Apps Script terbaru. Hubungi pengelola.',
        INVALID_INPUT: 'Periksa isian Anda.', SERVER_ERROR: 'Layanan belum dapat memproses permintaan.'
    };
    // Web apps do not support visitors signed in to several Google accounts, so the first frame goes
    // without the visitor's Google cookies (in browsers that can). Google may still serve an error
    // page instead of the bridge, for example when it is busy, and nothing reports that. So when the
    // first frame stays silent, open a second one with cookies, and use whichever answers first.
    const secondFrameAfter = 10000;
    const giveUpAfter = 30000;
    let ready, lastId = 0, skipCookies = true;

    // Trouble can also show up later: a frame that gets no reply, or whose requests Google refuses,
    // which the bridge reports as SERVER_ERROR. The next request then gets a new frame, of the same
    // kind only if this one ever worked. The failed one stays while it owes a reply.
    function settle(link, id, failed) {
        link.jobs.delete(id);
        if (!failed) link.worked = true;
        else if (!link.failed) {
            link.failed = true; ready = undefined;
            skipCookies = link.worked ? link.withoutCookies : !link.withoutCookies;
        }
        if (link.failed && !link.jobs.size) link.close();
    }
    function openFrame(endpoint, onReady, withoutCookies) {
        const channel = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
        const frame = document.createElement('iframe');
        const link = { channel, withoutCookies, jobs: new Map(), close() { window.removeEventListener('message', receive); frame.remove(); } };
        function receive(event) {
            const m = event.data;
            if (!/^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/.test(event.origin) || !m || m.channel !== channel) return;
            if (m.type === 'invitation-ready' && !link.peer) {
                link.peer = event.source; link.origin = event.origin; onReady(link);
            } else if (m.type === 'invitation-result' && event.source === link.peer && event.origin === link.origin) {
                const job = link.jobs.get(m.id);
                if (!job) return;
                const code = m.result && m.result.error;
                clearTimeout(job.timeout); settle(link, m.id, code === 'SERVER_ERROR');
                if (m.result && m.result.ok) job.resolve(m.result.data);
                else {
                    const error = new Error(messages[code] || 'Permintaan gagal. Silakan coba lagi.');
                    error.code = code; job.reject(error);
                }
            }
        }
        window.addEventListener('message', receive);
        frame.hidden = true; frame.title = 'Koneksi aman undangan'; frame.referrerPolicy = 'no-referrer';
        frame.credentialless = withoutCookies;
        frame.src = endpoint + '?channel=' + channel;
        document.body.append(frame);
        return link;
    }
    function connect() {
        if (ready) return ready;
        const endpoint = String(window.RSVP_WEB_APP_URL || '');
        if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
            return Promise.reject(new Error('URL Apps Script belum dikonfigurasi.'));
        }
        ready = new Promise((resolve, reject) => {
            const links = [];
            const open = withoutCookies => links.push(openFrame(endpoint, finish, withoutCookies));
            const second = setTimeout(() => open(!skipCookies), secondFrameAfter);
            const limit = setTimeout(() => finish(), giveUpAfter);
            function finish(link) {
                clearTimeout(second); clearTimeout(limit);
                links.forEach(other => { if (other !== link) other.close(); });
                if (link) { resolve(link); return; }
                ready = undefined;
                reject(new Error('Koneksi belum tersedia. Periksa internet Anda, lalu coba lagi.'));
            }
            open(skipCookies);
        });
        return ready;
    }
    async function call(action, payload) {
        const link = await connect();
        return new Promise((resolve, reject) => {
            const id = String(++lastId);
            const timeout = setTimeout(() => {
                settle(link, id, true);
                reject(new Error('Respons belum diterima. Periksa status kembali sebelum mengulang; penyimpanan mungkin sudah terjadi.'));
            }, 30000);
            link.jobs.set(id, { resolve, reject, timeout });
            link.peer.postMessage({ type: 'invitation-request', channel: link.channel, id, action, payload }, link.origin);
        });
    }
    return { call };
})();
