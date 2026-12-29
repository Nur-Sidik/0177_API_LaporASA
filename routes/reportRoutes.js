const express = require('express');
const router = express.Router();
const reportController = require('../controller/reportController');
const messageController = require('../controller/messageController');
const logController = require('../controller/logController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');

router.use(authMiddleware);

router.post('/', authorizeRole('mahasiswa'), reportController.createReport);
router.get('/', reportController.getReports);
router.get('/:id', reportController.getReportById);
