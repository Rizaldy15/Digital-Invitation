// Stands in for Google in the tests: runs the real Code.gs against a spreadsheet in memory.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const readScript = name => fs.readFileSync(path.join(__dirname, '../apps-script', name), 'utf8');

// A cell whose stored value differs from its text on screen, like a time typed into Sheets.
class Typed { constructor(value, shown) { this.value = value; this.shown = shown; } }

function environment() {
    const sheets = new Map();
    class Sheet {
        constructor(name, rows = []) { this.name = name; this.rows = rows; }
        getLastRow() { return this.rows.length; }
        setFrozenRows() {}
        appendRow(row) { this.rows.push(row.slice()); }
        getDataRange() { return { getValues: () => this.rows.map(r => r.slice()) }; }
        getRange(row, col, height = 1, width = 1) {
            const cells = read => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => read(this.rows[row - 1 + y]?.[col - 1 + x] ?? '')));
            return {
                getValues: () => cells(cell => cell instanceof Typed ? cell.value : cell),
                getDisplayValues: () => cells(cell => cell instanceof Typed ? cell.shown : String(cell)),
                setNumberFormat: format => { this.format = format; },
                setValues: values => {
                    values.forEach((r, y) => r.forEach((v, x) => {
                        this.rows[row - 1 + y] ||= [];
                        this.rows[row - 1 + y][col - 1 + x] = v;
                    }));
                },
                setValue: value => { this.rows[row - 1] ||= []; this.rows[row - 1][col - 1] = value; },
                clearContent: () => { for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) this.rows[row - 1 + y][col - 1 + x] = ''; }
            };
        }
    }
    let lockHeld = false, busy = false;
    const book = { getSpreadsheetTimeZone: () => 'Asia/Jakarta', getSheetByName: n => sheets.get(n), insertSheet: n => { const s = new Sheet(n); sheets.set(n, s); return s; } };
    const HtmlService = {
        XFrameOptionsMode: { ALLOWALL: 'ALLOWALL' },
        createHtmlOutput: html => ({ html }),
        createTemplateFromFile: name => {
            const template = {
                evaluate() {
                    const html = readScript(name + '.html').replace(/<\?= (\w+) \?>/g, (_, key) => JSON.stringify(template[key]));
                    const output = { html, setTitle: () => output, setXFrameOptionsMode: () => output };
                    return output;
                }
            };
            return template;
        }
    };
    const context = vm.createContext({
        Date, Set, console, HtmlService,
        SpreadsheetApp: { openById: () => book, flush() {} },
        PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'a'.repeat(64) }) },
        LockService: { getScriptLock: () => ({ tryLock: () => { if (busy || lockHeld) return false; lockHeld = true; return true; }, releaseLock: () => { lockHeld = false; } }) },
        Utilities: {
            DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
            getUuid: () => crypto.randomUUID(),
            formatDate: (date, timeZone) => date.toLocaleDateString('sv-SE', { timeZone }),
            computeDigest: (_, s) => Array.from(crypto.createHash('sha256').update(s).digest()),
            computeHmacSha256Signature: (s, secret) => Array.from(crypto.createHmac('sha256', secret).update(s).digest()),
            base64EncodeWebSafe: bytes => Buffer.from(bytes).toString('base64url')
        }
    });
    vm.runInContext(readScript('Code.gs'), context);
    context.setup_();
    sheets.get('Event').appendRow(['2027-11-06', '09:30', '', '11:15', '14:30', 'Venue Uji', 'Alamat Uji',
        'https://maps.app.goo.gl/Example', '']);
    const source = new Sheet('ISI_NAMA_TAB_TAMU', [['Nama'], ['Budi'], ['Siti']]);
    sheets.set(source.name, source);
    context.syncGuests_();
    const guests = sheets.get('Invitations').rows;
    const staff = sheets.get('Staff').rows;
    function createStaff() {
        const code = context.mint_('activation');
        staff.push([crypto.randomUUID(), 'Petugas 1', true, context.hash_(code), new Date(Date.now() + 86400000), '', '', '']);
        return code;
    }
    return {
        context, sheets, guests, staff, source, createStaff,
        siteUrl: vm.runInContext('CONFIG.siteUrl', context),
        busy: v => { busy = v; },
        api: (a, p) => context.api(a, p)
    };
}

module.exports = { Typed, environment };
