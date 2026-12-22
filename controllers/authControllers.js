// Controller autentikasi: register, login JWT, dan profil user.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/userModels');
const { asyncHandler } = require('../middlewares/errorHandler');

function userPublik(user) {
    return {
        _id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        alamat: user.alamat
    };
}

const kirimRegister = asyncHandler(async (req, res) => {
    const { nama, email, password, alamat = {} } = req.body || {};
    const user = await User.create({ nama, email, password, role: 'user', alamat });
    res.status(201).json({ status: 'success', message: 'User berhasil terdaftar', data: userPublik(user) });
});

const kirimLogin = asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    const emailBersih = String(email || '').trim().toLowerCase();
    if (!emailBersih || !password) {
        return res.status(400).json({ status: 'error', message: 'Email dan password wajib diisi', data: null });
    }
    if (!process.env.JWT_SECRET) {
        return res.status(500).json({ status: 'error', message: 'JWT_SECRET belum diatur di .env', data: null });
    }

    const user = await User.findOne({ email: emailBersih }).select('+password');
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
        return res.status(401).json({ status: 'error', message: 'Email atau password salah', data: null });
    }

    const token = jwt.sign(
        { sub: String(user._id), nama: user.nama, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
    res.status(200).json({ status: 'success', message: 'Login berhasil', data: { token, user: userPublik(user) } });
});

const kirimMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.sub);
    if (!user) {
        return res.status(404).json({ status: 'error', message: 'User tidak ditemukan', data: null });
    }
    res.status(200).json({ status: 'success', data: userPublik(user) });
});

module.exports = { kirimRegister, kirimLogin, kirimMe };
