const express = require('express');
const router = express.Router();
const logController = require('../controller/logController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');

router.use(authMiddleware);
router.put('/:id', authorizeRole('satgas_bem'), logController.updateLog);
router.delete('/:id', authorizeRole('satgas_bem'), logController.deleteLog);

module.exports = router;