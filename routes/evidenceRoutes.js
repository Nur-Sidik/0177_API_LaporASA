const express = require('express');
const router = express.Router();
const evidenceController = require('../controller/evidenceController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');
const { uploadEvidence } = require('../middlewares/uploadMiddleware');

router.use(authMiddleware);

router.post('/', authorizeRole('mahasiswa'), uploadEvidence, evidenceController.uploadEvidenceItem);
router.get('/', evidenceController.getEvidences);
