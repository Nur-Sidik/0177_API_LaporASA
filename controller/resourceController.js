const { Op } = require('sequelize');
const { EmergencyHotline, EducationArticle } = require('../models');
const { sendSuccess, sendError } = require('../utils/response');

// --- HOTLINES ---
async function getHotlines(req, res, next) {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const where = q
            ? { [Op.or]: [{ unit_name: { [Op.like]: `%${q}%` } }, { kategori: { [Op.like]: `%${q}%` } }] }
            : {};
        const rows = await EmergencyHotline.findAll({ where, order: [['unit_name', 'ASC']] });
        return sendSuccess(res, 200, 'Daftar kontak darurat berhasil dimuat', rows);
    } catch (error) {
        return next(error);
    }
}
