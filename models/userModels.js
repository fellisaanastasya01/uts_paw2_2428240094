// Model User untuk autentikasi JWT dan role admin.
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const alamatSchema = new mongoose.Schema(
    {
        jalan: { type: String, required: [true, 'alamat.jalan wajib diisi'], trim: true },
        kota: { type: String, required: [true, 'alamat.kota wajib diisi'], trim: true },
        kodePos: {
            type: String,
            required: [true, 'alamat.kodePos wajib diisi'],
            trim: true,
            match: [/^\d{5}$/, 'alamat.kodePos harus 5 digit angka']
        }
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        nama: {
            type: String,
            required: [true, 'nama wajib diisi'],
            trim: true,
            minlength: [3, 'nama minimal 3 karakter']
        },
        email: {
            type: String,
            required: [true, 'email wajib diisi'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^\S+@\S+\.\S+$/, 'format email tidak valid']
        },
        password: {
            type: String,
            required: [true, 'password wajib diisi'],
            minlength: [6, 'password minimal 6 karakter'],
            select: false
        },
        role: {
            type: String,
            enum: { values: ['user', 'admin'], message: 'role harus user atau admin' },
            default: 'user'
        },
        alamat: { type: alamatSchema, required: [true, 'alamat wajib diisi'] }
    },
    { timestamps: true, versionKey: false }
);

userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

module.exports = mongoose.model('User', userSchema, 'users');
