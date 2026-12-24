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
