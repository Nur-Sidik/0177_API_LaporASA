const express = require('express');
const router = express.Router();
const resourceController = require('../controller/resourceController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');

router.use(authMiddleware);
