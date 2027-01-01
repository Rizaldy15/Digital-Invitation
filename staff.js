document.addEventListener('DOMContentLoaded', () => {
    // Scanners may reuse a tab and change only #ticket, which does not reload.
    window.addEventListener('hashchange', () => location.reload());
    const key = 'nadia-aldo-staff-session-v1';
    const $ = id => document.getElementById(id);
    const ticket = new URLSearchParams(location.hash.slice(1)).get('ticket');
    const undoLabel = 'Batalkan check-in ini';
    const undoConfirm = 'Ketuk sekali lagi untuk membatalkan';
    let session = '';
    let undoTimer;
    try { session = localStorage.getItem(key) || ''; }
    catch (_) { $('status').textContent = 'Izinkan penyimpanan browser dan buka di Chrome biasa untuk aktivasi petugas.'; return; }
    if (session && !/^[\w-]{43}$/.test(session)) { localStorage.removeItem(key); session = ''; }

    function endSession() {
        localStorage.removeItem(key); session = '';
        $('session').hidden = true; $('guest').hidden = true; $('activate').hidden = false;
    }
    // Runs one task at a time, so a late reply can never overwrite a newer one.
    // Each task returns the message to end with.
    async function run(message, task) {
        const buttons = document.querySelectorAll('button');
        buttons.forEach(button => { button.disabled = true; });
        $('retry').hidden = true;
        $('status').textContent = message;
        try { $('status').textContent = await task(); }
        catch (err) {
            $('status').textContent = err.message;
            if (err.code === 'STAFF_REQUIRED') endSession();
            if (err.code === 'INVALID_INVITATION') $('guest').hidden = true;
            // Without a guest on screen, no other button can try again.
            $('retry').hidden = !session || !$('guest').hidden;
        } finally { buttons.forEach(button => { button.disabled = false; }); }
    }
    const resetUndo = () => { clearTimeout(undoTimer); $('uncheck').textContent = undoLabel; };
    function displayGuest(g) {
        $('guest-name').textContent = g.name;
        $('attendance').textContent = g.checked ? 'SUDAH CHECKED · ' + new Date(g.checkedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : 'Belum datang';
        $('attendance').className = g.checked ? 'checked' : '';
        $('checkin').hidden = g.checked;
        $('uncheck').hidden = !g.checked;
        resetUndo();
        $('guest').hidden = false;
    }
    async function inspect() {
        if (!ticket) return 'Siap. Pindai QR tamu dan buka hasilnya di browser ini.';
        $('status').textContent = 'Memeriksa QR…';
        const g = await InvitationAPI.call('inspect', { session, ticket });
        displayGuest(g);
        return g.checked ? 'QR valid. Tamu sudah pernah dicatat hadir.' : 'QR valid. Cocokkan nama sebelum mencatat kehadiran.';
    }
    async function loadSession() {
        const s = await InvitationAPI.call('session', { session });
        $('session').hidden = false;
        $('staff-name').textContent = 'Petugas: ' + s.name;
        $('expires').textContent = 'Sesi berlaku sampai ' + new Date(s.expiresAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
        return inspect();
    }
    const start = () => run('Memeriksa akses petugas…', loadSession);

    $('retry').addEventListener('click', start);
    $('refresh').addEventListener('click', () => run('Memeriksa QR…', inspect));
    $('activate').addEventListener('submit', e => {
        e.preventDefault();
        run('Mengaktifkan browser…', async () => {
            // Check that a session fits in storage before consuming a one-time activation code.
            // Under its own key, because another tab may have saved a session since this page opened.
            localStorage.setItem(key + '-cek', '-'.repeat(43)); localStorage.removeItem(key + '-cek');
            const s = await InvitationAPI.call('activate', { code: $('code').value.trim() });
            // The code is used up now. Even if saving fails, this tab goes on with the session.
            session = s.session; $('code').value = ''; $('activate').hidden = true;
            localStorage.setItem(key, session);
            return loadSession();
        });
    });
    $('checkin').addEventListener('click', () => run('Menyimpan kedatangan…', async () => {
        displayGuest(await InvitationAPI.call('checkin', { session, ticket }));
        return 'Kehadiran tercatat di spreadsheet.';
    }));
    // Two taps, so a slip of the finger does not erase an arrival.
    $('uncheck').addEventListener('click', () => {
        if ($('uncheck').textContent !== undoConfirm) {
            $('uncheck').textContent = undoConfirm;
            undoTimer = setTimeout(resetUndo, 5000);
            return;
        }
        resetUndo();
        run('Membatalkan check-in…', async () => {
            displayGuest(await InvitationAPI.call('uncheck', { session, ticket }));
            return 'Check-in dibatalkan. Tamu tercatat belum datang.';
        });
    });
    $('logout').addEventListener('click', () => run('Mengakhiri sesi…', async () => {
        await InvitationAPI.call('logout', { session });
        endSession();
        return 'Sesi berakhir. Minta kode aktivasi baru kepada pengelola jika diperlukan.';
    }));

    if (session) start();
    else { $('activate').hidden = false; $('status').textContent = 'Akses petugas diperlukan. Memindai QR saja tidak mengubah status tamu.'; }
});
