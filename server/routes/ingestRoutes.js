const express = require('express');
const router = express.Router();
const multer = require('multer');
const { importReceipt, barcodeLookup } = require('../controllers/ingestController');
const { protect, verifyHousehold } = require('../middleware/auth');

// Setup temporary folder for multipart/form uploads
const upload = multer({ dest: 'uploads/' });

router.post('/receipt', protect, verifyHousehold, upload.single('file'), importReceipt);
router.get('/barcode/:code', protect, barcodeLookup);

module.exports = router;
