// Store lokal (in-memory + file JSON) untuk mode tanpa MongoDB/Atlas.
// Mempertahankan kontrak API, validasi, dan kode status yang sama dengan Mongoose.
const fs = require('fs');
const os = require('os');
const path = require('path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const POLA_EMAIL = /^\S+@\S+\.\S+$/;
const POLA_KODE_POS = /^\d{5}$/;
const STATUS_TERNAK = ['sehat', 'dirawat', 'sakit', 'mati'];

const STORE_FILE = process.env.VERCEL
    ? path.join(os.tmpdir(), 'uts-paw2-2428240094-local-db.json')
    : path.join(__dirname, 'local-db.json');

function buatValidationError(errors) {
    const err = new Error('Validasi gagal: ' + errors.map((e) => e.message).join(', '));
    err.status = 400;
    err.validationErrors = errors;
    return err;
}

function buatDuplicateError(field) {
    const err = new Error(`Data dengan ${field} tersebut sudah ada`);
    err.code = 11000;
    err.keyValue = { [field]: true };
    return err;
}

function buatObjectId() {
    return new mongoose.Types.ObjectId().toString();
}

function buatSeedAwal() {
    const now = new Date().toISOString();
    const rasAustriaId = '670000000000000000000001';
    const rasJapaneseId = '670000000000000000000002';
    const rasChineseId = '670000000000000000000003';

    const ras = [
        { _id: rasAustriaId, nama: 'Austria', asalDaerah: 'Australia', createdAt: now, updatedAt: now },
        { _id: rasJapaneseId, nama: 'Japanese', asalDaerah: 'Japan', createdAt: now, updatedAt: now },
        { _id: rasChineseId, nama: 'Chinese', asalDaerah: 'China', createdAt: now, updatedAt: now }
    ];

    const ternak = [
        {
            _id: '670000000000000000000101',
            kodeTernak: 'TRK-2428240094-001',
            nama: 'Sapi Perah Andini',
            beratKG: 120,
            status: 'sehat',
            kandang: { kode: 'K-01', lokasi: 'Blok A Palembang' },
            ras: rasAustriaId,
            createdAt: now,
            updatedAt: now
        },
        {
            _id: '670000000000000000000102',
            kodeTernak: 'TRK-2428240094-002',
            nama: 'Sapi Potong Bima',
            beratKG: 90,
            status: 'sehat',
            kandang: { kode: 'K-02', lokasi: 'Blok B Palembang' },
            ras: rasJapaneseId,
            createdAt: now,
            updatedAt: now
        },
        {
            _id: '670000000000000000000103',
            kodeTernak: 'TRK-2428240094-003',
            nama: 'Sapi Perah Citra',
            beratKG: 150,
            status: 'dirawat',
            kandang: { kode: 'K-01', lokasi: 'Blok A Palembang' },
            ras: rasAustriaId,
            createdAt: now,
            updatedAt: now
        },
        {
            _id: '670000000000000000000104',
            kodeTernak: 'TRK-2428240094-004',
            nama: 'Sapi Potong Darma',
            beratKG: 75,
            status: 'sehat',
            kandang: { kode: 'K-03', lokasi: 'Blok C Indralaya' },
            ras: rasChineseId,
            createdAt: now,
            updatedAt: now
        },
        {
            _id: '670000000000000000000105',
            kodeTernak: 'TRK-2428240094-005',
            nama: 'Sapi Perah Elok',
            beratKG: 200,
            status: 'sakit',
            kandang: { kode: 'K-02', lokasi: 'Blok B Palembang' },
            ras: rasJapaneseId,
            createdAt: now,
            updatedAt: now
        }
    ];

    const users = [
        {
            _id: '670000000000000000000201',
            nama: 'Admin Peternakan',
            email: 'admin@peternakan.test',
            password: bcrypt.hashSync('admin123', 10),
            role: 'admin',
            alamat: { jalan: 'Jl. Merdeka No. 1', kota: 'Palembang', kodePos: '30111' },
            createdAt: now,
            updatedAt: now
        },
        {
            _id: '670000000000000000000202',
            nama: 'Petugas Peternakan',
            email: 'user@peternakan.test',
            password: bcrypt.hashSync('user123', 10),
            role: 'user',
            alamat: { jalan: 'Jl. Sudirman No. 2', kota: 'Palembang', kodePos: '30112' },
            createdAt: now,
            updatedAt: now
        }
    ];

    return { ras, ternak, users };
}

function muatStore() {
    if (globalThis.__utsPaw2LocalStore) {
        return globalThis.__utsPaw2LocalStore;
    }

    let state = null;
    try {
        if (fs.existsSync(STORE_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
            if (Array.isArray(parsed?.ras) && Array.isArray(parsed?.ternak) && Array.isArray(parsed?.users)) {
                state = parsed;
            }
        }
    } catch {
        state = null;
    }

    if (!state) {
        state = buatSeedAwal();
        simpanStore(state);
    }

    globalThis.__utsPaw2LocalStore = state;
    return state;
}

function simpanStore(state) {
    try {
        fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch {
        // Abaikan bila filesystem read-only; data tetap aktif di memori proses.
    }
}

function populateTernak(state, item) {
    const rasObj = state.ras.find((r) => String(r._id) === String(item.ras));
    return {
        ...item,
        kandang: item.kandang ? { ...item.kandang } : item.kandang,
        ras: rasObj ? { _id: rasObj._id, nama: rasObj.nama, asalDaerah: rasObj.asalDaerah } : null
    };
}

// --- Users ---

function findUserByEmail(email) {
    const state = muatStore();
    const target = String(email || '').trim().toLowerCase();
    return state.users.find((u) => u.email === target) || null;
}

function findUserById(id) {
    const state = muatStore();
    return state.users.find((u) => String(u._id) === String(id)) || null;
}

async function createUser({ nama, email, password, role = 'user', alamat }) {
    const state = muatStore();
    const errors = [];

    const namaStr = String(nama ?? '').trim();
    const emailStr = String(email ?? '').trim().toLowerCase();
    const passwordStr = String(password ?? '');

    if (!namaStr) errors.push({ field: 'nama', message: 'nama wajib diisi' });
    else if (namaStr.length < 3) errors.push({ field: 'nama', message: 'nama minimal 3 karakter' });

    if (!emailStr) errors.push({ field: 'email', message: 'email wajib diisi' });
    else if (!POLA_EMAIL.test(emailStr)) errors.push({ field: 'email', message: 'format email tidak valid' });

    if (!passwordStr) errors.push({ field: 'password', message: 'password wajib diisi' });
    else if (passwordStr.length < 6) errors.push({ field: 'password', message: 'password minimal 6 karakter' });

    if (!alamat || typeof alamat !== 'object') {
        errors.push({ field: 'alamat', message: 'alamat wajib diisi' });
    } else {
        const jalan = String(alamat.jalan ?? '').trim();
        const kota = String(alamat.kota ?? '').trim();
        const kodePos = String(alamat.kodePos ?? '').trim();
        if (!jalan) errors.push({ field: 'alamat.jalan', message: 'alamat.jalan wajib diisi' });
        if (!kota) errors.push({ field: 'alamat.kota', message: 'alamat.kota wajib diisi' });
        if (!kodePos) errors.push({ field: 'alamat.kodePos', message: 'alamat.kodePos wajib diisi' });
        else if (!POLA_KODE_POS.test(kodePos)) errors.push({ field: 'alamat.kodePos', message: 'alamat.kodePos harus 5 digit angka' });
    }

    if (errors.length > 0) throw buatValidationError(errors);
    if (state.users.some((u) => u.email === emailStr)) throw buatDuplicateError('email');

    const now = new Date().toISOString();
    const hashedPassword = await bcrypt.hash(passwordStr, 10);
    const userBaru = {
        _id: buatObjectId(),
        nama: namaStr,
        email: emailStr,
        password: hashedPassword,
        role: role === 'admin' ? 'admin' : 'user',
        alamat: {
            jalan: String(alamat.jalan).trim(),
            kota: String(alamat.kota).trim(),
            kodePos: String(alamat.kodePos).trim()
        },
        createdAt: now,
        updatedAt: now
    };

    state.users.push(userBaru);
    simpanStore(state);
    return userBaru;
}

// --- Ras ---

function listRas() {
    const state = muatStore();
    return [...state.ras].sort((a, b) => a.nama.localeCompare(b.nama));
}

function findRasById(id) {
    const state = muatStore();
    return state.ras.find((r) => String(r._id) === String(id)) || null;
}

function createRas({ nama, asalDaerah }) {
    const state = muatStore();
    const namaStr = String(nama ?? '').trim();
    const asalStr = String(asalDaerah ?? '').trim();
    const errors = [];
    if (!namaStr) errors.push({ field: 'nama', message: 'nama wajib diisi' });
    if (!asalStr) errors.push({ field: 'asalDaerah', message: 'asalDaerah wajib diisi' });
    if (errors.length > 0) throw buatValidationError(errors);

    if (state.ras.some((r) => r.nama.toLowerCase() === namaStr.toLowerCase())) {
        throw buatDuplicateError('nama');
    }

    const now = new Date().toISOString();
    const baru = { _id: buatObjectId(), nama: namaStr, asalDaerah: asalStr, createdAt: now, updatedAt: now };
    state.ras.push(baru);
    simpanStore(state);
    return baru;
}

// --- Ternak ---

function validasiTernak(payload, { partial = false } = {}) {
    const errors = [];
    if (!partial || payload.kodeTernak !== undefined) {
        if (!String(payload.kodeTernak ?? '').trim()) {
            errors.push({ field: 'kodeTernak', message: 'kodeTernak wajib diisi' });
        }
    }
    if (!partial || payload.nama !== undefined) {
        if (!String(payload.nama ?? '').trim()) {
            errors.push({ field: 'nama', message: 'nama wajib diisi' });
        }
    }
    if (!partial || payload.beratKG !== undefined) {
        const berat = Number(payload.beratKG);
        if (payload.beratKG === undefined || payload.beratKG === null || String(payload.beratKG).trim() === '') {
            errors.push({ field: 'beratKG', message: 'beratKG wajib diisi' });
        } else if (!Number.isFinite(berat) || berat < 1) {
            errors.push({ field: 'beratKG', message: 'beratKG minimal 1 kg' });
        }
    }
    if (!partial || payload.status !== undefined) {
        const status = payload.status === undefined ? 'sehat' : payload.status;
        if (!STATUS_TERNAK.includes(status)) {
            errors.push({ field: 'status', message: 'status harus salah satu dari: sehat, dirawat, sakit, mati' });
        }
    }
    if (!partial || payload.kandang !== undefined) {
        const k = payload.kandang;
        if (!k || typeof k !== 'object') {
            errors.push({ field: 'kandang', message: 'kandang wajib diisi' });
        } else {
            if (!String(k.kode ?? '').trim()) errors.push({ field: 'kandang.kode', message: 'kandang.kode wajib diisi' });
            if (!String(k.lokasi ?? '').trim()) errors.push({ field: 'kandang.lokasi', message: 'kandang.lokasi wajib diisi' });
        }
    }
    if (!partial || payload.ras !== undefined) {
        if (!String(payload.ras ?? '').trim()) {
            errors.push({ field: 'ras', message: 'ras wajib diisi' });
        }
    }
    if (errors.length > 0) throw buatValidationError(errors);
}

function ambilNilaiSort(obj, key) {
    return key.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

function listTernak(query = {}) {
    const state = muatStore();
    const { status, ras, minBerat, maxBerat, sort, fields, page = 1, limit = 10 } = query;

    let hasil = state.ternak.slice();

    if (status) {
        const st = String(status).toLowerCase();
        hasil = hasil.filter((t) => t.status === st);
    }
    if (minBerat !== undefined && minBerat !== '') {
        const min = Number(minBerat);
        hasil = hasil.filter((t) => t.beratKG >= min);
    }
    if (maxBerat !== undefined && maxBerat !== '') {
        const max = Number(maxBerat);
        hasil = hasil.filter((t) => t.beratKG <= max);
    }
    if (ras) {
        const regex = new RegExp(`^${ras}$`, 'i');
        const cocokRas = new Set(state.ras.filter((r) => regex.test(r.nama)).map((r) => String(r._id)));
        if (cocokRas.size === 0) return [];
        hasil = hasil.filter((t) => cocokRas.has(String(t.ras)));
    }

    const sortKeys = sort
        ? String(sort)
              .split(',')
              .map((k) => {
                  const t = k.trim();
                  return t.startsWith('-') ? [t.slice(1), -1] : [t, 1];
              })
        : [['kodeTernak', 1]];

    hasil.sort((a, b) => {
        for (const [k, dir] of sortKeys) {
            const va = ambilNilaiSort(a, k);
            const vb = ambilNilaiSort(b, k);
            if (va === vb) continue;
            if (typeof va === 'number' && typeof vb === 'number') {
                return (va - vb) * dir;
            }
            return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
        }
        return 0;
    });

    const halaman = Math.max(1, Number(page) || 1);
    const batas = Math.min(100, Math.max(1, Number(limit) || 10));
    const halamanData = hasil.slice((halaman - 1) * batas, halaman * batas).map((item) => populateTernak(state, item));

    if (!fields) return halamanData;

    const daftarField = String(fields)
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean);
    return halamanData.map((item) => {
        const projected = { _id: item._id };
        for (const f of daftarField) {
            if (item[f] !== undefined) projected[f] = item[f];
        }
        return projected;
    });
}

function findTernakById(id) {
    const state = muatStore();
    const item = state.ternak.find((t) => String(t._id) === String(id));
    return item ? populateTernak(state, item) : null;
}

function createTernak({ kodeTernak, nama, beratKG, status = 'sehat', kandang, ras }) {
    const state = muatStore();
    validasiTernak({ kodeTernak, nama, beratKG, status, kandang, ras });

    const kodeStr = String(kodeTernak).trim();
    if (state.ternak.some((t) => t.kodeTernak === kodeStr)) {
        throw buatDuplicateError('kodeTernak');
    }

    const now = new Date().toISOString();
    const baru = {
        _id: buatObjectId(),
        kodeTernak: kodeStr,
        nama: String(nama).trim(),
        beratKG: Number(beratKG),
        status,
        kandang: {
            kode: String(kandang.kode).trim(),
            lokasi: String(kandang.lokasi).trim()
        },
        ras: String(ras),
        createdAt: now,
        updatedAt: now
    };
    state.ternak.push(baru);
    simpanStore(state);
    return populateTernak(state, baru);
}

function updateTernak(id, body = {}) {
    const state = muatStore();
    const idx = state.ternak.findIndex((t) => String(t._id) === String(id));
    if (idx === -1) return null;

    const lama = state.ternak[idx];
    const kandidat = {
        ...lama,
        ...body,
        kandang: body.kandang !== undefined ? body.kandang : lama.kandang
    };
    validasiTernak(kandidat);

    const kodeStr = String(kandidat.kodeTernak).trim();
    if (state.ternak.some((t, i) => i !== idx && t.kodeTernak === kodeStr)) {
        throw buatDuplicateError('kodeTernak');
    }

    const diperbarui = {
        ...lama,
        kodeTernak: kodeStr,
        nama: String(kandidat.nama).trim(),
        beratKG: Number(kandidat.beratKG),
        status: kandidat.status,
        kandang: {
            kode: String(kandidat.kandang.kode).trim(),
            lokasi: String(kandidat.kandang.lokasi).trim()
        },
        ras: String(kandidat.ras),
        updatedAt: new Date().toISOString()
    };
    state.ternak[idx] = diperbarui;
    simpanStore(state);
    return populateTernak(state, diperbarui);
}

function deleteTernak(id) {
    const state = muatStore();
    const idx = state.ternak.findIndex((t) => String(t._id) === String(id));
    if (idx === -1) return null;
    const [terhapus] = state.ternak.splice(idx, 1);
    simpanStore(state);
    return terhapus;
}

module.exports = {
    findUserByEmail,
    findUserById,
    createUser,
    listRas,
    findRasById,
    createRas,
    listTernak,
    findTernakById,
    createTernak,
    updateTernak,
    deleteTernak
};
