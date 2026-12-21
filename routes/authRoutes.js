// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/authControllers');
const { verifikasiToken } = require('../middlewares/verifikasiToken');

router.post('/register', c.kirimRegister);
router.post('/login', c.kirimLogin);
router.get('/me', verifikasiToken, c.kirimMe);

module.exports = router;
