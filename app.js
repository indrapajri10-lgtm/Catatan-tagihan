/**
 * ============================================================
 * CEKLIS UTANG - Riyal (SAR) & PayLater (IDR)
 * Versi JavaScript Murni (Modular & Self-Contained)
 * ============================================================
 */

const STORAGE_KEY = 'ceklis_utang_sar_idr_v1';
const STORAGE_KEY_SAR = 'ceklis_utang_sar_v1';
const STORAGE_KEY_IDR = 'ceklis_utang_idr_v1';
const ACCOUNT_KEY = 'ceklis_utang_account_v1';
const ACCOUNT_SESSION_KEY = 'ceklis_utang_account_logged_in';
const HIDE_HISTORY_PREFIX = 'ceklis_utang_hide_history_';

/**
 * Konfigurasi platform & toko terpisah per mata uang (SAR vs IDR)
 */
const CURRENCY_CONFIG = {
    SAR: {
        categories: ['Tabby', 'Tamara', 'Bank', 'Lainnya'],
        stores: ['Noon', 'Shein', 'Amazon', 'Trendyol', 'Jarir', 'Extra', 'Namshi', 'Nike', 'Lainnya'],
        defaultCategory: 'Tabby'
    },
    IDR: {
        categories: ['SPayLater', 'GoPay Later', 'Kredivo', 'Akulaku', 'Indodana', 'Bank', 'Lainnya'],
        stores: ['Shopee', 'Tokopedia', 'TikTok Shop', 'Blibli', 'Lazada', 'GoFood', 'Traveloka', 'Lainnya'],
        defaultCategory: 'SPayLater'
    }
};

/**
 * Data bawaan jika penyimpanan lokal masih kosong
 */
const DEFAULT_DEBTS = [
    { id: 'sar-1', currency: 'SAR', category: 'Tabby', store: 'Noon', title: 'Cicilan 1/3 - Belanja Noon', amount: 150.00, dueDate: '2026-12-25', paid: false },
    { id: 'sar-2', currency: 'SAR', category: 'Tabby', store: 'Noon', title: 'Cicilan 2/3 - Belanja Noon', amount: 150.00, dueDate: '2027-01-25', paid: false },
    { id: 'sar-3', currency: 'SAR', category: 'Tabby', store: 'Noon', title: 'Cicilan 3/3 - Belanja Noon', amount: 150.00, dueDate: '2027-02-25', paid: true },
    { id: 'sar-4', currency: 'SAR', category: 'Tamara', store: 'Nike', title: 'Sepatu Lari', amount: 420.00, dueDate: '2026-12-28', paid: false },
    { id: 'sar-5', currency: 'SAR', category: 'Bank', store: '', title: 'Tagihan Kartu Kredit', amount: 850.00, dueDate: '2026-12-15', paid: true },
    { id: 'idr-1', currency: 'IDR', category: 'SPayLater', store: 'Shopee', title: 'Cicilan 1/3 - Belanja Shopee via SPayLater', amount: 450000, dueDate: '2026-12-25', paid: false },
    { id: 'idr-2', currency: 'IDR', category: 'SPayLater', store: 'Shopee', title: 'Cicilan 2/3 - Belanja Shopee via SPayLater', amount: 450000, dueDate: '2027-01-25', paid: false },
    { id: 'idr-3', currency: 'IDR', category: 'SPayLater', store: 'Shopee', title: 'Cicilan 3/3 - Belanja Shopee via SPayLater', amount: 450000, dueDate: '2027-02-25', paid: true },
    { id: 'idr-4', currency: 'IDR', category: 'GoPay Later', store: 'GoFood', title: 'Cicilan 1/2 - Makan Malam GoFood', amount: 275000, dueDate: '2026-12-28', paid: false },
    { id: 'idr-5', currency: 'IDR', category: 'Kredivo', store: 'Tokopedia', title: 'Cicilan 1/3 - Headset Wireless', amount: 600000, dueDate: '2027-01-10', paid: false },
    { id: 'idr-6', currency: 'IDR', category: 'Bank', store: 'Blibli', title: 'Tagihan Kartu Kredit BCA', amount: 1250000, dueDate: '2026-12-18', paid: true }
];

/**
 * Class utama aplikasi CeklisUtangApp
 */
class CeklisUtangApp {
    constructor() {
        this.debts = this.loadDebts();
        this.currentCurrency = 'SAR';
        this.currentCategory = 'Semua';
        this.currentStatus = 'all'; // 'all' | 'unpaid' | 'paid'
        this.hideHistoryByCurrency = {
            SAR: this.readHidePref('SAR'),
            IDR: this.readHidePref('IDR')
        };
    }

    readHidePref(curr) {
        try {
            return localStorage.getItem(HIDE_HISTORY_PREFIX + curr) === 'true';
        } catch (err) {
            return false;
        }
    }

    normalizeDebts(items, forcedCurrency = null) {
        return items.map((d, idx) => ({
            id: String(d.id || `${Date.now()}-${idx}`),
            currency: forcedCurrency === 'IDR' || forcedCurrency === 'SAR'
                ? forcedCurrency
                : (d.currency === 'IDR' ? 'IDR' : 'SAR'),
            category: d.category || 'Lainnya',
            store: d.store || '',
            title: String(d.title || 'Tagihan'),
            amount: Number(d.amount || 0),
            dueDate: String(d.dueDate || '2026-12-25'),
            paid: Boolean(d.paid)
        }));
    }

    loadDebts() {
        try {
            const rawSar = localStorage.getItem(STORAGE_KEY_SAR);
            const rawIdr = localStorage.getItem(STORAGE_KEY_IDR);
            if (rawSar !== null || rawIdr !== null) {
                const sarList = rawSar ? this.normalizeDebts(JSON.parse(rawSar), 'SAR') : [];
                const idrList = rawIdr ? this.normalizeDebts(JSON.parse(rawIdr), 'IDR') : [];
                return [...sarList, ...idrList];
            }
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return this.normalizeDebts(parsed);
            }
        } catch (err) {
            console.error('Gagal memuat data:', err);
        }
        return [...DEFAULT_DEBTS];
    }

    saveData() {
        try {
            const sarDebts = this.normalizeDebts(this.debts.filter(d => d.currency === 'SAR'), 'SAR');
            const idrDebts = this.normalizeDebts(this.debts.filter(d => d.currency === 'IDR'), 'IDR');
            localStorage.setItem(STORAGE_KEY_SAR, JSON.stringify(sarDebts));
            localStorage.setItem(STORAGE_KEY_IDR, JSON.stringify(idrDebts));
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...sarDebts, ...idrDebts]));
        } catch (err) {
            console.error('Gagal menyimpan data:', err);
        }
    }

    loadAccount() {
        try {
            const raw = localStorage.getItem(ACCOUNT_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    isLoggedIn() {
        try {
            return Boolean(this.loadAccount() && localStorage.getItem(ACCOUNT_SESSION_KEY) === 'true');
        } catch (err) {
            return false;
        }
    }

    registerAccount({ name, identifier, pin }) {
        if (!name || !identifier || !pin || pin.length < 4) {
            throw new Error('Nama, email/username, dan PIN (min. 4 karakter) wajib diisi.');
        }
        const account = {
            name: name.trim(),
            identifier: identifier.trim().toLowerCase(),
            pin,
            createdAt: new Date().toISOString()
        };
        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
        localStorage.setItem(ACCOUNT_SESSION_KEY, 'true');
        return account;
    }

    loginAccount({ identifier, pin }) {
        const saved = this.loadAccount();
        if (!saved || saved.identifier !== identifier.trim().toLowerCase() || saved.pin !== pin) {
            throw new Error('Email/username atau PIN tidak cocok.');
        }
        localStorage.setItem(ACCOUNT_SESSION_KEY, 'true');
        return saved;
    }

    logoutAccount() {
        localStorage.removeItem(ACCOUNT_SESSION_KEY);
    }

    formatMoney(amount, currency = this.currentCurrency) {
        const val = Number(amount || 0);
        if (currency === 'IDR') {
            return 'Rp ' + val.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        }
        return val.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' SAR';
    }

    addMonths(dateStr, months) {
        const [y, m, d] = dateStr.split('-').map(Number);
        const dt = new Date(y, (m || 1) - 1 + months, d);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    }

    roundAmount(amount, currency) {
        return currency === 'IDR' ? Math.round(amount) : Number(amount.toFixed(2));
    }

    addTransaction({ currency = this.currentCurrency, category, store = '', title, totalAmount, firstDueDate, tenor = 1 }) {
        if (!this.isLoggedIn()) {
            throw new Error('Harus membuat akun / masuk terlebih dahulu untuk menulis transaksi.');
        }
        const curr = currency === 'IDR' ? 'IDR' : 'SAR';
        const cleanTitle = title.trim().replace(/^Cicilan\s+\d+\/\d+\s*-\s*/, '');
        const t = Math.max(1, parseInt(tenor, 10) || 1);

        if (t === 1) {
            this.debts.push({
                id: `${curr.toLowerCase()}-${Date.now()}`,
                currency: curr,
                category: category || CURRENCY_CONFIG[curr].defaultCategory,
                store,
                title: title.trim(),
                amount: this.roundAmount(totalAmount, curr),
                dueDate: firstDueDate,
                paid: false
            });
        } else {
            const perMonth = this.roundAmount(totalAmount / t, curr);
            const baseId = Date.now();
            for (let i = 0; i < t; i++) {
                this.debts.push({
                    id: `${baseId}-${i + 1}`,
                    currency: curr,
                    category: category || CURRENCY_CONFIG[curr].defaultCategory,
                    store,
                    title: `Cicilan ${i + 1}/${t} - ${cleanTitle}`,
                    amount: i === t - 1
                        ? this.roundAmount(totalAmount - perMonth * (t - 1), curr)
                        : perMonth,
                    dueDate: this.addMonths(firstDueDate, i),
                    paid: false
                });
            }
        }
        this.saveData();
    }

    togglePaid(id) {
        const item = this.debts.find(d => d.id === id);
        if (!item) return null;
        item.paid = !item.paid;
        this.saveData();
        return item;
    }

    deleteByIds(ids) {
        const idSet = new Set(ids);
        this.debts = this.debts.filter(d => !idSet.has(d.id));
        this.saveData();
    }

    toggleHistoryVisibility(curr = this.currentCurrency) {
        const nextState = !this.hideHistoryByCurrency[curr];
        this.hideHistoryByCurrency[curr] = nextState;
        try {
            localStorage.setItem(HIDE_HISTORY_PREFIX + curr, String(nextState));
        } catch (err) {}
        return nextState;
    }

    getSummary(currency = this.currentCurrency, category = this.currentCategory) {
        const currDebts = this.debts.filter(d => d.currency === currency);
        const filtered = currDebts.filter(d => category === 'Semua' || d.category === category);

        const total = filtered.reduce((s, d) => s + d.amount, 0);
        const paid = filtered.filter(d => d.paid).reduce((s, d) => s + d.amount, 0);
        const remaining = total - paid;
        const paidCount = filtered.filter(d => d.paid).length;
        const unpaidCount = filtered.length - paidCount;

        const byPlatform = CURRENCY_CONFIG[currency].categories.map(cat => {
            const items = currDebts.filter(d => d.category === cat);
            const pTotal = items.reduce((s, i) => s + i.amount, 0);
            const pPaid = items.filter(i => i.paid).reduce((s, i) => s + i.amount, 0);
            const pPaidCount = items.filter(i => i.paid).length;
            return {
                platform: cat,
                total: pTotal,
                paid: pPaid,
                remaining: pTotal - pPaid,
                progressLabel: items.length === 0
                    ? '0/0x'
                    : (pPaidCount === items.length ? 'Lunas' : `${pPaidCount}/${items.length}x`)
            };
        });

        return {
            currency,
            totalFormatted: this.formatMoney(total, currency),
            paidFormatted: this.formatMoney(paid, currency),
            remainingFormatted: this.formatMoney(remaining, currency),
            progressPercent: total > 0 ? Math.round((paid / total) * 100) : 0,
            paidCount,
            unpaidCount,
            historyHidden: this.hideHistoryByCurrency[currency],
            byPlatform
        };
    }

    exportBackup(currency = this.currentCurrency) {
        return JSON.stringify({
            app: 'ceklis-utang-strict-split',
            currency,
            exportedAt: new Date().toISOString(),
            debts: this.debts.filter(d => d.currency === currency)
        }, null, 2);
    }

    importBackup(jsonString, currency = this.currentCurrency) {
        const parsed = JSON.parse(jsonString);
        const items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.debts) ? parsed.debts : null);
        if (!items) throw new Error('Format JSON tidak valid.');
        const imported = this.normalizeDebts(items, currency);
        const others = this.debts.filter(d => d.currency !== currency);
        this.debts = [...others, ...imported];
        this.saveData();
        return imported.length;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CeklisUtangApp, CURRENCY_CONFIG, DEFAULT_DEBTS };
} else {
    window.CeklisUtangApp = CeklisUtangApp;
}
