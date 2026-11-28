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
        INVALID_INPUT: 'Periksa isian Anda.', SERVER_ERROR: 'Layanan belum dapat memproses permintaan.'
    };
    let ready, peer, peerOrigin;
    const pending = new Map();
    function connect() {
        if (ready) return ready;
        ready = new Promise((resolve, reject) => {
            const endpoint = String(window.RSVP_WEB_APP_URL || '');
            if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
                reject(new Error('URL Apps Script belum dikonfigurasi.')); return;
            }
            const channel = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
            const timeout = setTimeout(() => reject(new Error('Koneksi belum tersedia. Muat ulang untuk mencoba lagi; status belum diubah.')), 30000);
            window.addEventListener('message', event => {
                const m = event.data;
                if (!/^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/.test(event.origin) || !m || m.channel !== channel) return;
                if (m.type === 'invitation-ready' && !peer) {
                    peer = event.source; peerOrigin = event.origin; clearTimeout(timeout); resolve();
                } else if (m.type === 'invitation-result' && event.source === peer && event.origin === peerOrigin) {
                    const job = pending.get(m.id);
                    if (!job) return;
                    clearTimeout(job.timeout); pending.delete(m.id);
                    if (m.result && m.result.ok) job.resolve(m.result.data);
                    else {
                        const code = m.result && m.result.error;
                        const error = new Error(messages[code] || 'Permintaan gagal. Silakan coba lagi.');
                        error.code = code; job.reject(error);
                    }
                }
            });
            const frame = document.createElement('iframe');
            frame.hidden = true; frame.title = 'Koneksi aman undangan'; frame.referrerPolicy = 'no-referrer';
            frame.src = endpoint + '?channel=' + channel;
            document.body.append(frame);
            connect.channel = channel;
        });
        return ready;
    }
    async function call(action, payload) {
        await connect();
        return new Promise((resolve, reject) => {
            const id = crypto.randomUUID();
            const timeout = setTimeout(() => {
                pending.delete(id);
                reject(new Error('Respons belum diterima. Periksa status kembali sebelum mengulang; penyimpanan mungkin sudah terjadi.'));
            }, 30000);
            pending.set(id, { resolve, reject, timeout });
            peer.postMessage({ type: 'invitation-request', channel: connect.channel, id, action, payload }, peerOrigin);
        });
    }
    return { call };
})();
