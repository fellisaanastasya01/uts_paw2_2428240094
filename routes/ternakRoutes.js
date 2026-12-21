// routes/ternakRoutes.js
const express = require('express');
const router = express.Router();
const c = require('../controllers/ternakControllers');
const cekApiKey = require('../middlewares/cekApiKey');
const { verifikasiToken, khususAdmin } = require('../middlewares/verifikasiToken');

router.get('/', c.kirimDaftar);
router.get('/:id', c.kirimSatu);
router.post('/', cekApiKey, verifikasiToken, c.kirimBuat);
router.put('/:id', cekApiKey, verifikasiToken, c.kirimPerbarui);
router.delete('/:id', cekApiKey, verifikasiToken, khususAdmin, c.kirimHapus);

module.exports = router;
