const express = require('express');
const router = express.Router();
const resourceController = require('../controller/resourceController');
const authMiddleware = require('../middlewares/authMiddleware');
const authorizeRole = require('../middlewares/roleMiddleware');

router.use(authMiddleware);

router.get('/hotlines', resourceController.getHotlines);
router.post('/hotlines', authorizeRole('satgas_bem'), resourceController.createHotline);
router.put('/hotlines/:id', authorizeRole('satgas_bem'), resourceController.updateHotline);
router.delete('/hotlines/:id', authorizeRole('satgas_bem'), resourceController.deleteHotline);

router.get('/articles', resourceController.getArticles);
router.post('/articles', authorizeRole('satgas_bem'), resourceController.createArticle);
router.put('/articles/:id', authorizeRole('satgas_bem'), resourceController.updateArticle);
router.delete('/articles/:id', authorizeRole('satgas_bem'), resourceController.deleteArticle);

module.exports = router;