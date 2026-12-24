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

async function createHotline(req, res, next) {
    try {
        const { unit_name, kategori, phone_number, operational_hours } = req.body;
        if (!unit_name?.trim() || !kategori?.trim() || !phone_number?.trim() || !operational_hours?.trim()) {
            return sendError(res, 400, 'Semua kolom kontak darurat wajib diisi');
        }
        const created = await EmergencyHotline.create({
            unit_name: unit_name.trim(),
            kategori: kategori.trim(),
            phone_number: phone_number.trim(),
            operational_hours: operational_hours.trim(),
            updated_by: req.user.id,
        });
        return sendSuccess(res, 201, 'Kontak darurat berhasil ditambahkan', created);
    } catch (error) {
        return next(error);
    }
}
