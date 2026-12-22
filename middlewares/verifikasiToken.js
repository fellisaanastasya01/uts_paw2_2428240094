// Middleware verifikasi JWT dan pembatasan role admin.
const jwt = require('jsonwebtoken');

const FALLBACK_JWT_SECRET = 'uts-paw2-2428240094-peternakan-default-jwt-secret-key';

function getJwtSecret() {
    return process.env.JWT_SECRET || FALLBACK_JWT_SECRET;
}

function verifikasiToken(req, res, next) {
    const header = req.headers.authorization || '';
    const [skema, token] = header.split(' ');

    if (skema !== 'Bearer' || !token) {
        return res.status(401).json({ status: 'error', message: 'Token tidak ditemukan', data: null });
    }

    try {
        req.user = jwt.verify(token, getJwtSecret());
        return next();
    } catch {
        return res.status(401).json({ status: 'error', message: 'Token tidak valid atau kedaluwarsa', data: null });
    }
}

function khususAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ status: 'error', message: 'Akses ditolak: hanya admin', data: null });
    }
    return next();
}

module.exports = { verifikasiToken, khususAdmin, getJwtSecret };
