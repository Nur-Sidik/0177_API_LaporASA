const { Op } = require('sequelize');
const { ConsultationMessage, Report, User } = require('../models');
const { sendSuccess, sendError } = require('../utils/response');

async function verifyRoomAccess(reportId, user) {
    const report = await Report.findByPk(reportId);
    if (!report) return { error: 'Aduan tidak ditemukan', status: 404 };
    if (user.role === 'mahasiswa' && report.reporter_id !== user.id) {
        return { error: 'Akses ruang konsultasi ditolak', status: 403 };
    }
    if (user.role === 'satgas_bem' && report.handler_id !== null && report.handler_id !== user.id) {
        return { error: 'Ruang konsultasi terkunci untuk staf lain', status: 403 };
    }
    return { report };
}

async function getMessages(req, res, next) {
    try {
        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId) || reportId <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const check = await verifyRoomAccess(reportId, req.user);
        if (check.error) return sendError(res, check.status, check.error);

        const where = { report_id: reportId };
        const after = req.query.after ? Number(req.query.after) : 0;
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

        if (Number.isInteger(after) && after > 0) {
            where.id = { [Op.gt]: after };
        }
        if (q) {
            where.message_text = { [Op.like]: `%${q}%` };
            where.is_deleted = 0;
        }
