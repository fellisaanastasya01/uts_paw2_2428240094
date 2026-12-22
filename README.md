# uts-paw2-2428240094

UTS Praktikum Pengembangan Aplikasi Web II (SI5B) — **Topik 26: Peternakan**
RESTful API Express.js + Mongoose, basis data **MongoDB Server lokal** (`uts_paw2`),
dengan autentikasi **JWT Bearer** dan role **admin**.

- Model utama: **Ternak** — endpoint `/ternak`
- Model pendukung: **Ras** — endpoint `/ras`

## Cara menjalankan

```bash
npm install
cp .env.example .env          # isi JWT_SECRET acak minimal 32 karakter; sesuaikan bila perlu
# pastikan MongoDB lokal sudah berjalan di 127.0.0.1:27017
npm run seed                  # mengisi 3 ras + 5 ternak + 2 user (mereset koleksi users juga)
npm start                     # http://localhost:3001
```

Variabel `.env`:

| Variabel | Keterangan |
|---|---|
| `PORT` | Port server (default `3001`) |
| `MONGO_URI` | URI MongoDB lokal (`mongodb://127.0.0.1:27017/uts_paw2`) |
| `JWT_SECRET` | Kunci tanda tangan JWT (wajib diisi, acak minimal 32 karakter) |
| `JWT_EXPIRES_IN` | Masa berlaku token (default `1d`) |
| `API_KEY` | Opsional; bila diisi, request tulis wajib menyertakan header `x-api-key` |

## Daftar endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/` | Info API (nama, NIM, topik, autentikasi, daftar endpoint) |
| POST | `/auth/register` | Registrasi user baru; `role` selalu `user` (201) |
| POST | `/auth/login` | Login (`email`, `password`); mengembalikan `token` JWT dan data user |
| GET | `/auth/me` | Profil user dari token Bearer |
| GET | `/ras` | Semua ras |
| POST | `/ras` | Tambah ras (`nama`, `asalDaerah`) |
| GET | `/ternak` | Semua ternak; mendukung `status`, `ras`, `minBerat`, `maxBerat`, `sort`, `fields`, `page`, `limit` |
| GET | `/ternak?status=sehat&sort=beratKG` | Filter status + urut berat menaik |
| GET | `/ternak/:id` | Satu ternak, field `ras` ter-populate (`nama`, `asalDaerah`) |
| POST | `/ternak` | Tambah ternak (201), wajib token Bearer; memuat `kandang` (embed) dan `ras` (ref) |
| PUT | `/ternak/:id` | Ubah data ternak, wajib token Bearer |
| DELETE | `/ternak/:id` | Hapus data ternak, wajib token Bearer dengan role `admin` |

Status error: `400` validasi / id tidak valid, `401` token tidak ada/tidak valid atau kredensial salah, `403` akses ditolak (hapus ternak oleh non-admin), `404` data atau rute tidak ditemukan, `409` nilai unik ganda (`kodeTernak`, `nama` ras, atau `email` user).

## Autentikasi JWT dan akun seed

Endpoint tulis `/ternak` (POST/PUT/DELETE) membutuhkan token JWT pada header:

```http
Authorization: Bearer <token>
```

Token diperoleh dari `POST /auth/login`:

```bash
curl -X POST http://localhost:3001/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@peternakan.test","password":"admin123"}'
```

Akun hasil `npm run seed`:

| Role | Email | Password |
|---|---|---|
| `admin` | `admin@peternakan.test` | `admin123` |
| `user` | `user@peternakan.test` | `user123` |

Register selalu membuat role `user` (field `role` dari body diabaikan); akun admin hanya dibuat oleh seed. Hapus ternak (`DELETE /ternak/:id`) hanya boleh dilakukan admin dan ditegakkan di server (403 untuk user biasa).

## Alasan desain data model

| Data | Pola | Alasan |
|---|---|---|
| `kandang` (kode, lokasi) | **Embedding** | Kandang selalu dibaca bersama dokumen ternak pada setiap `GET /ternak` dan tidak dipakai bersama dokumen lain, sehingga satu kali baca sudah lengkap tanpa `$lookup` tambahan. |
| `Ras` (koleksi terpisah) | **Referencing** | Data ras dipakai ulang oleh banyak ternak dan perlu diperbarui sekali untuk semua (mis. koreksi `asalDaerah`), sehingga disimpan sebagai rujukan `ObjectId` agar tidak terjadi duplikasi data. |

## Struktur

```
app.js                      # memasang middleware + router, start server
db.js                       # koneksi Mongoose
routes/authRoutes.js        # router /auth
routes/rasRoutes.js         # router /ras
routes/ternakRoutes.js      # router /ternak
controllers/authControllers.js    # register, login JWT, profil /auth/me
controllers/rasControllers.js     # logika request Ras
controllers/ternakControllers.js  # logika request Ternak
models/userModels.js        # skema User (bcrypt pre-save, role user/admin)
models/rasModels.js         # skema Ras (model pendukung, referencing)
models/ternakModels.js      # skema Ternak (model utama, embed kandang + ref ras)
middlewares/logger.js       # log setiap request ke terminal
middlewares/cekApiKey.js    # proteksi POST/PUT/DELETE via x-api-key (aktif bila API_KEY di .env)
middlewares/verifikasiToken.js # verifikasi JWT Bearer + khususAdmin
middlewares/errorHandler.js # asyncHandler, error handler terpusat, 404
data/seed.js                # data uji 3 ras, 5 ternak, 2 user (NIM pada kodeTernak)
data/info.json              # metadata API untuk GET /
```

## Deploy ke Vercel

Backend produksi: **https://backend-2428240094.vercel.app** (dipakai frontend https://2428240094-frontend.vercel.app).

- Vercel mendeteksi Express langsung dari `app.js` (`module.exports = app`), jadi tidak perlu build command, `vercel.json`, atau folder `api/`. Cukup import repo ini di Vercel atau jalankan `vercel deploy --prod`.
- Variabel lingkungan di Vercel: `JWT_SECRET` (disarankan, acak minimal 32 karakter), `JWT_EXPIRES_IN` (opsional), `ALLOWED_ORIGINS` (opsional, pisahkan dengan koma; kosong = semua origin diizinkan), `API_KEY` (opsional), `MONGO_URI` (opsional).
- Tanpa `MONGO_URI` di Vercel, server otomatis memakai local store di `/tmp` berisi seed 3 ras + 5 ternak + 2 user, sehingga login dan CRUD tetap berjalan untuk demo. Data yang ditulis bersifat sementara karena filesystem serverless tidak permanen; untuk penyimpanan permanen isi `MONGO_URI` dengan MongoDB Atlas.
- Frontend produksi meneruskan `/api/*` ke backend ini melalui rewrite di `vercel.json` frontend, sehingga tidak perlu konfigurasi CORS tambahan (backend tetap mengirim header CORS bila dipanggil langsung).

## Postman (Local Mode)

Project ini menyertakan koleksi Postman format v3 (git-native):

```
.postman/resources.yaml              # manifest workspace (local-only)
postman/collections/UTS PAW2 - Peternakan/
  info.request.yaml                  # GET /
  auth/   login admin (POST /auth/login, mengisi jwt_token)
  ras/    get all ras, get ras by :id, create ras
  ternak/ get all ternak, get ternak by :id, create ternak, update ternak, delete ternak
postman/environments/lokal.environment.yaml
postman/globals/workspace.globals.yaml
```

`jwt_token`, `ras_id`, `ternak_id`, `kode_ternak`, dan `hapus_id` diisi otomatis oleh test-script
saat koleksi dijalankan, jadi tidak perlu hardcode ObjectId atau token. Request login admin
berjalan lebih dulu (order 500); request create, update, dan delete ternak memakai header
`Authorization: Bearer {{jwt_token}}`.

```bash
postman workspace lint
postman collection run "postman/collections/UTS PAW2 - Peternakan" \
  -e postman/environments/lokal.environment.yaml
```

Hasil: 10 request, 0 gagal (200/201 sesuai endpoint).
