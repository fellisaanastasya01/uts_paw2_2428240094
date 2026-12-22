const mongoose = require('mongoose');

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/uts_paw2';

const cache =
    globalThis.__utsPaw2Mongoose ||
    (globalThis.__utsPaw2Mongoose = { conn: null, promise: null, mode: null });

function isLocalMode() {
    return cache.mode === 'local';
}

async function connectDB() {
    if (process.env.USE_LOCAL_STORE === 'true') {
        cache.mode = 'local';
        return { mode: 'local' };
    }

    if (cache.mode === 'local') {
        return { mode: 'local' };
    }

    if (mongoose.connection.readyState === 1) {
        cache.mode = 'mongo';
        cache.conn = mongoose.connection;
        return cache.conn;
    }

    const envUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!envUri && process.env.VERCEL) {
        cache.mode = 'local';
        console.log('[DB] Mode local store aktif di Vercel (tanpa MongoDB Atlas)');
        return { mode: 'local' };
    }

    if (!cache.promise) {
        const uri = envUri || DEFAULT_LOCAL_URI;
        cache.promise = mongoose
            .connect(uri, {
                serverSelectionTimeoutMS: envUri ? 5000 : 1500,
                bufferCommands: false
            })
            .then(() => {
                cache.mode = 'mongo';
                cache.conn = mongoose.connection;
                console.log(`[DB] Terhubung ke MongoDB: ${mongoose.connection.name}`);
                return cache.conn;
            })
            .catch((err) => {
                cache.promise = null;
                if (process.env.REQUIRE_MONGO === 'true') {
                    throw err;
                }
                cache.mode = 'local';
                console.warn(`[DB] MongoDB tidak tersedia (${err.message}), beralih ke local store`);
                return { mode: 'local' };
            });
    }

    return cache.promise;
}

module.exports = {
    connectDB,
    isLocalMode,
    MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI || DEFAULT_LOCAL_URI
};
