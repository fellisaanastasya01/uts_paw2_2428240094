const mongoose = require('mongoose');

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/uts_paw2';

function getMongoUri() {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (uri) return uri;
    if (process.env.VERCEL) {
        const err = new Error('MONGO_URI belum diatur di environment variables Vercel');
        err.status = 500;
        err.expose = true;
        throw err;
    }
    return DEFAULT_LOCAL_URI;
}

const cache = globalThis.__utsPaw2Mongoose || (globalThis.__utsPaw2Mongoose = { conn: null, promise: null });

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        cache.conn = mongoose.connection;
        return cache.conn;
    }

    if (!cache.promise) {
        const uri = getMongoUri();
        cache.promise = mongoose
            .connect(uri, {
                serverSelectionTimeoutMS: 5000,
                bufferCommands: false
            })
            .then(() => {
                cache.conn = mongoose.connection;
                console.log(`[DB] Terhubung ke MongoDB: ${mongoose.connection.name}`);
                return cache.conn;
            })
            .catch((err) => {
                cache.promise = null;
                throw err;
            });
    }

    return cache.promise;
}

module.exports = { connectDB, MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI || DEFAULT_LOCAL_URI };
