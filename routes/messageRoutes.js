const express = require('express');
const router = express.Router();
const messageController = require('../controller/messageController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);
router.delete('/:id', messageController.deleteMessage);

module.exports = router;