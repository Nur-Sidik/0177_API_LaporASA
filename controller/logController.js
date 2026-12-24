const { Op } = require('sequelize');
const { AdvocacyLog, Report, User } = require('../models');
const { sendSuccess, sendError } = require('../utils/response');

async function getLogs(req, res, next) {
    try {
        const reportId = Number(req.params.id);
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        if (!Number.isInteger(reportId) || reportId <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const report = await Report.findByPk(reportId);
        if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');
        if (req.user.role === 'mahasiswa' && report.reporter_id !== req.user.id) {
            return sendError(res, 403, 'Akses linimasa ditolak');
        }
