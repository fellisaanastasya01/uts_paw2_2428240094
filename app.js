// RESTful API UTS PAW II - Topik 26: Peternakan
// Model utama: Ternak (/ternak) | Model pendukung: Ras (/ras)
const express = require('express');
const { connectDB } = require('./db');
const logger = require('./middlewares/logger');
const { errorHandler, notFound } = require('./middlewares/errorHandler');
const rasRoutes = require('./routes/rasRoutes');
const ternakRoutes = require('./routes/ternakRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();

// CORS untuk akses frontend lokal maupun produksi (Vercel)
const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (allowedOrigins.length === 0) {
        res.setHeader('Access-Control-Allow-Origin', origin || '*');
    } else if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    }
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key');

    if (req.method === 'OPTIONS') {
        return res.status(204).end();
    }
    return next();
});

app.use(express.json());
app.use(logger);

// GET / -> info API (tanpa perlu koneksi DB)
app.get('/', (req, res) => res.status(200).json(require('./data/info.json')));

// Pastikan MongoDB terhubung pada lingkungan serverless (Vercel)
const ensureDB = async (req, res, next) => {
    try {
        await connectDB();
        return next();
    } catch (err) {
        return next(err);
    }
};

// Kumpulan rute
app.use('/auth', ensureDB, authRoutes);
app.use('/ras', ensureDB, rasRoutes);
app.use('/ternak', ensureDB, ternakRoutes);

// 404 rute tidak dikenal + error handler terakhir
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
if (require.main === module) {
    connectDB()
        .then(() => app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`)))
        .catch((err) => {
            console.error('[DB] Gagal terhubung ke MongoDB:', err.message);
            process.exit(1);
        });
}

module.exports = app;
