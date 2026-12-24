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

        const rows = await ConsultationMessage.findAll({
            where,
            include: [{ model: User, as: 'sender', attributes: ['id', 'inisial', 'role'] }],
            order: [['id', 'ASC']],
        });

        const data = rows.map((m) => {
            const json = m.toJSON();
            if (json.is_deleted) json.message_text = 'Pesan ini telah ditarik';
            return json;
        });

        return sendSuccess(res, 200, 'Pesan konsultasi berhasil dimuat', data);
    } catch (error) {
        return next(error);
    }
}

async function sendMessage(req, res, next) {
    try {
        const reportId = Number(req.params.id);
        const message_text = typeof req.body.message_text === 'string' ? req.body.message_text.trim() : '';

        if (!Number.isInteger(reportId) || reportId <= 0) return sendError(res, 400, 'ID aduan tidak valid');
        if (!message_text) return sendError(res, 400, 'Isi pesan tidak boleh kosong');

        const check = await verifyRoomAccess(reportId, req.user);
        if (check.error) return sendError(res, check.status, check.error);

        const msg = await ConsultationMessage.create({
            report_id: reportId,
            sender_id: req.user.id,
            is_auto_reply: 0,
            message_text,
            is_read: 0,
            is_deleted: 0,
        });

        if (req.user.role === 'mahasiswa' && check.report.handler_id === null) {
            const autoReplyExists = await ConsultationMessage.findOne({
                where: { report_id: reportId, is_auto_reply: 1 },
            });
            if (!autoReplyExists) {
                await ConsultationMessage.create({
                    report_id: reportId,
                    sender_id: null,
                    is_auto_reply: 1,
                    message_text:
                        'Pesan Anda telah tersimpan aman. Saat ini laporan belum diklaim oleh staf advokasi. Jika kondisi mendesak, silakan hubungi menu Kontak Darurat 24 Jam.',
                    is_read: 0,
                    is_deleted: 0,
                });
            }
        }

        return sendSuccess(res, 201, 'Pesan berhasil dikirim', msg);
    } catch (error) {
        return next(error);
    }
}

async function markMessagesRead(req, res, next) {
    try {
        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId) || reportId <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const check = await verifyRoomAccess(reportId, req.user);
        if (check.error) return sendError(res, check.status, check.error);

        await ConsultationMessage.update(
            { is_read: 1 },
            {
                where: {
                    report_id: reportId,
                    sender_id: { [Op.ne]: req.user.id },
                    is_read: 0,
                },
            }
        );

        return sendSuccess(res, 200, 'Pesan ditandai sudah dibaca');
    } catch (error) {
        return next(error);
    }
}

async function deleteMessage(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID pesan tidak valid');

        const msg = await ConsultationMessage.findByPk(id);
        if (!msg) return sendError(res, 404, 'Pesan tidak ditemukan');
        if (msg.sender_id !== req.user.id) {
            return sendError(res, 403, 'Anda hanya dapat menarik pesan milik sendiri');
        }

        await msg.update({ is_deleted: 1 });
        return sendSuccess(res, 200, 'Pesan berhasil ditarik');
    } catch (error) {
        return next(error);
    }
}

module.exports = { getMessages, sendMessage, markMessagesRead, deleteMessage };