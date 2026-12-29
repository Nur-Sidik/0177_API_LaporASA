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
router.put('/:id', authorizeRole('mahasiswa'), reportController.updateReport);
router.patch('/:id/claim', authorizeRole('satgas_bem'), reportController.claimReport);
router.patch('/:id/status', authorizeRole('satgas_bem'), reportController.updateReportStatus);
router.delete('/:id', authorizeRole('mahasiswa'), reportController.deleteReport);

router.get('/:id/messages', messageController.getMessages);
router.post('/:id/messages', messageController.sendMessage);
router.put('/:id/messages/read', messageController.markMessagesRead);

router.get('/:id/logs', logController.getLogs);
router.post('/:id/logs', authorizeRole('satgas_bem'), logController.createLog);

module.exports = router;