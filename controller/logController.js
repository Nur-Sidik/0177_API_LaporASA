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

        const where = { report_id: reportId };
        if (req.user.role === 'mahasiswa') where.is_draft = 0;
        if (q) {
            where[Op.or] = [
                { action_taken: { [Op.like]: `%${q}%` } },
                { notes: { [Op.like]: `%${q}%` } },
            ];
        }

        const rows = await AdvocacyLog.findAll({
            where,
            include: [{ model: User, as: 'handler', attributes: ['id', 'inisial', 'nama_lengkap'] }],
            order: [['created_at', 'DESC']],
        });

        return sendSuccess(res, 200, 'Linimasa berhasil dimuat', rows);
    } catch (error) {
        return next(error);
    }
}

async function createLog(req, res, next) {
    try {
        const reportId = Number(req.params.id);
        const action_taken = typeof req.body.action_taken === 'string' ? req.body.action_taken.trim() : '';
        const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : null;
        const next_schedule = req.body.next_schedule || null;
        const is_draft = req.body.is_draft ? 1 : 0;

        if (!Number.isInteger(reportId) || reportId <= 0) return sendError(res, 400, 'ID aduan tidak valid');
        if (!action_taken) return sendError(res, 400, 'Ringkasan tindakan wajib diisi');

        const report = await Report.findByPk(reportId);
        if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');
        if (report.handler_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan penangan kasus ini');
        }

        const log = await AdvocacyLog.create({
            report_id: reportId,
            handler_id: req.user.id,
            action_taken,
            notes,
            next_schedule,
            is_draft,
        });

        return sendSuccess(res, 201, 'Log penanganan berhasil ditambahkan', log);
    } catch (error) {
        return next(error);
    }
}

async function updateLog(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID log tidak valid');

        const log = await AdvocacyLog.findByPk(id);
        if (!log) return sendError(res, 404, 'Log tidak ditemukan');
        if (log.is_draft === 0) {
            return sendError(res, 403, 'Log resmi bersifat permanen dan tidak dapat diubah');
        }
        if (log.handler_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan pembuat draf log ini');
        }

        await log.update({
            action_taken: req.body.action_taken?.trim() || log.action_taken,
            notes: req.body.notes !== undefined ? req.body.notes : log.notes,
            next_schedule: req.body.next_schedule !== undefined ? req.body.next_schedule : log.next_schedule,
            is_draft: req.body.is_draft !== undefined ? (req.body.is_draft ? 1 : 0) : log.is_draft,
        });

        return sendSuccess(res, 200, 'Log draf berhasil diperbarui', log);
    } catch (error) {
        return next(error);
    }
}

async function deleteLog(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID log tidak valid');

        const log = await AdvocacyLog.findByPk(id);
        if (!log) return sendError(res, 404, 'Log tidak ditemukan');
        if (log.is_draft === 0) {
            return sendError(res, 403, 'Log resmi bersifat append-only dan tidak dapat dihapus');
        }
        if (log.handler_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan pembuat draf log ini');
        }

        await log.destroy();
        return sendSuccess(res, 200, 'Log draf berhasil dihapus');
    } catch (error) {
        return next(error);
    }
}

module.exports = { getLogs, createLog, updateLog, deleteLog };