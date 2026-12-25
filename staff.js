document.addEventListener('DOMContentLoaded', async () => {
    // Scanners may reuse a tab and change only #ticket, which does not reload.
    window.addEventListener('hashchange', () => location.reload());
    const key = 'nadia-aldy-staff-session-v1';
    const $ = id => document.getElementById(id);
    const ticket = new URLSearchParams(location.hash.slice(1)).get('ticket');
    const undoLabel = 'Batalkan check-in ini';
    const undoConfirm = 'Ketuk sekali lagi untuk membatalkan';
    let session = '';
    let undoTimer;
    try { session = localStorage.getItem(key) || ''; }
    catch (_) { $('status').textContent = 'Izinkan penyimpanan browser dan buka di Chrome biasa untuk aktivasi petugas.'; return; }
    if (session && !/^[\w-]{43}$/.test(session)) { localStorage.removeItem(key); session = ''; }
    const showError = err => {
        $('status').textContent = err.message;
        if (err.code === 'STAFF_REQUIRED') {
            localStorage.removeItem(key); session = '';
            $('session').hidden = true; $('guest').hidden = true; $('activate').hidden = false;
        }
    };
    const resetUndo = () => { clearTimeout(undoTimer); $('uncheck').textContent = undoLabel; };
    const displayGuest = g => {
        $('guest-name').textContent = g.name;
        $('attendance').textContent = g.checked ? 'SUDAH CHECKED · ' + new Date(g.checkedAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' : 'Belum datang';
        $('attendance').className = g.checked ? 'checked' : '';
        $('checkin').hidden = g.checked;
        $('uncheck').hidden = !g.checked;
        resetUndo();
        $('guest').hidden = false;
    };
    async function inspect() {
        $('guest').hidden = true;
        if (!ticket) { $('status').textContent = 'Siap. Pindai QR tamu dan buka hasilnya di browser ini.'; return; }
        $('status').textContent = 'Memeriksa QR…';
        const g = await InvitationAPI.call('inspect', { session, ticket });
        displayGuest(g);
        $('status').textContent = g.checked ? 'QR valid. Tamu sudah pernah dicatat hadir.' : 'QR valid. Cocokkan nama sebelum mencatat kehadiran.';
    }
    async function loadSession() {
        const s = await InvitationAPI.call('session', { session });
        $('activate').hidden = true; $('session').hidden = false;
        $('staff-name').textContent = 'Petugas: ' + s.name;
        $('expires').textContent = 'Sesi berlaku sampai ' + new Date(s.expiresAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
        await inspect();
    }
    async function start() {
        $('retry').hidden = true; $('status').textContent = 'Memeriksa akses petugas…';
        try { await loadSession(); }
        catch (err) { showError(err); $('retry').hidden = !session; }
    }
    $('retry').addEventListener('click', start);
    $('activate').addEventListener('submit', async e => {
        e.preventDefault(); const button = e.target.querySelector('button'); button.disabled = true;
        $('status').textContent = 'Mengaktifkan browser…';
        try {
            // Check storage before consuming a one-time activation code.
            localStorage.setItem(key, session); localStorage.removeItem(key);
            const s = await InvitationAPI.call('activate', { code: $('code').value.trim() });
            session = s.session; localStorage.setItem(key, session); $('code').value = '';
            await loadSession();
        } catch (err) { showError(err); }
        finally { button.disabled = false; }
    });
    $('checkin').addEventListener('click', async () => {
        $('checkin').disabled = true; $('status').textContent = 'Menyimpan kedatangan…';
        try {
            const g = await InvitationAPI.call('checkin', { session, ticket });
            displayGuest(g); $('status').textContent = 'Kehadiran tercatat di spreadsheet.';
        } catch (err) { showError(err); }
        finally { $('checkin').disabled = false; }
    });
    // Two taps, so a slip of the finger does not erase an arrival.
    $('uncheck').addEventListener('click', async () => {
        if ($('uncheck').textContent !== undoConfirm) {
            $('uncheck').textContent = undoConfirm;
            undoTimer = setTimeout(resetUndo, 5000);
            return;
        }
        resetUndo(); $('uncheck').disabled = true; $('status').textContent = 'Membatalkan check-in…';
        try {
            displayGuest(await InvitationAPI.call('uncheck', { session, ticket }));
            $('status').textContent = 'Check-in dibatalkan. Tamu tercatat belum datang.';
        } catch (err) { showError(err); }
        finally { $('uncheck').disabled = false; }
    });
    $('refresh').addEventListener('click', async () => {
        $('refresh').disabled = true;
        try { await inspect(); } catch (err) { showError(err); }
        finally { $('refresh').disabled = false; }
    });
    $('logout').addEventListener('click', async () => {
        $('logout').disabled = true;
        try {
            await InvitationAPI.call('logout', { session });
            localStorage.removeItem(key); session = '';
            $('session').hidden = true; $('guest').hidden = true; $('activate').hidden = false;
            $('status').textContent = 'Sesi berakhir. Minta kode aktivasi baru kepada pengelola jika diperlukan.';
        } catch (err) { showError(err); }
        finally { $('logout').disabled = false; }
    });
    if (session) await start();
    else { $('activate').hidden = false; $('status').textContent = 'Akses petugas diperlukan. Memindai QR saja tidak mengubah status tamu.'; }
});
