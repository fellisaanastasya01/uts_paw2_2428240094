// Middleware verifikasi JWT dan pembatasan role admin.
const jwt = require('jsonwebtoken');

function verifikasiToken(req, res, next) {
    const header = req.headers.authorization || '';
    const [skema, token] = header.split(' ');

    if (skema !== 'Bearer' || !token) {
        return res.status(401).json({ status: 'error', message: 'Token tidak ditemukan', data: null });
    }
    if (!process.env.JWT_SECRET) {
        return res.status(500).json({ status: 'error', message: 'JWT_SECRET belum diatur di .env', data: null });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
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

module.exports = { verifikasiToken, khususAdmin };
