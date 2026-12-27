const express = require('express');
const router = express.Router();
const evidenceController = require('../controller/evidenceController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');
const { uploadEvidence } = require('../middlewares/uploadMiddleware');
