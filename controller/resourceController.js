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

async function updateHotline(req, res, next) {
    try {
        const hotline = await EmergencyHotline.findByPk(Number(req.params.id));
        if (!hotline) return sendError(res, 404, 'Kontak darurat tidak ditemukan');
        await hotline.update({
            unit_name: req.body.unit_name?.trim() || hotline.unit_name,
            kategori: req.body.kategori?.trim() || hotline.kategori,
            phone_number: req.body.phone_number?.trim() || hotline.phone_number,
            operational_hours: req.body.operational_hours?.trim() || hotline.operational_hours,
            updated_by: req.user.id,
        });
        return sendSuccess(res, 200, 'Kontak darurat berhasil diperbarui', hotline);
    } catch (error) {
        return next(error);
    }
}

async function deleteHotline(req, res, next) {
    try {
        const hotline = await EmergencyHotline.findByPk(Number(req.params.id));
        if (!hotline) return sendError(res, 404, 'Kontak darurat tidak ditemukan');
        await hotline.destroy();
        return sendSuccess(res, 200, 'Kontak darurat berhasil dihapus');
    } catch (error) {
        return next(error);
    }
}

// --- ARTICLES ---
async function getArticles(req, res, next) {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const where = q
            ? { [Op.or]: [{ judul: { [Op.like]: `%${q}%` } }, { kategori: { [Op.like]: `%${q}%` } }, { konten: { [Op.like]: `%${q}%` } }] }
            : {};
        const rows = await EducationArticle.findAll({ where, order: [['created_at', 'DESC']] });
        return sendSuccess(res, 200, 'Daftar artikel edukasi berhasil dimuat', rows);
    } catch (error) {
        return next(error);
    }
}

async function createArticle(req, res, next) {
    try {
        const { judul, kategori, konten } = req.body;
        if (!judul?.trim() || !kategori?.trim() || !konten?.trim()) {
            return sendError(res, 400, 'Judul, kategori, dan konten artikel wajib diisi');
        }
        const created = await EducationArticle.create({
            judul: judul.trim(),
            kategori: kategori.trim(),
            konten: konten.trim(),
            author_id: req.user.id,
        });
        return sendSuccess(res, 201, 'Artikel edukasi berhasil ditambahkan', created);
    } catch (error) {
        return next(error);
    }
}

async function updateArticle(req, res, next) {
    try {
        const article = await EducationArticle.findByPk(Number(req.params.id));
        if (!article) return sendError(res, 404, 'Artikel edukasi tidak ditemukan');
        await article.update({
            judul: req.body.judul?.trim() || article.judul,
            kategori: req.body.kategori?.trim() || article.kategori,
            konten: req.body.konten?.trim() || article.konten,
        });
        return sendSuccess(res, 200, 'Artikel edukasi berhasil diperbarui', article);
    } catch (error) {
        return next(error);
    }
}

async function deleteArticle(req, res, next) {
    try {
        const article = await EducationArticle.findByPk(Number(req.params.id));
        if (!article) return sendError(res, 404, 'Artikel edukasi tidak ditemukan');
        await article.destroy();
        return sendSuccess(res, 200, 'Artikel edukasi berhasil dihapus');
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    getHotlines,
    createHotline,
    updateHotline,
    deleteHotline,
    getArticles,
    createArticle,
    updateArticle,
    deleteArticle,
};