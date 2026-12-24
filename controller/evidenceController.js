const { Op } = require('sequelize');
const { Evidence, Report } = require('../models');
const { deleteFileIfExists } = require('../utils/filehelper');
const { sendSuccess, sendError } = require('../utils/response');

async function uploadEvidenceItem(req, res, next) {
    const uploadedPath = req.file ? `/uploads/evidences/${req.file.filename}` : null;
    try {
        const report_id = Number(req.body.report_id);
        const deskripsi = typeof req.body.deskripsi === 'string' ? req.body.deskripsi.trim() : null;

        if (!Number.isInteger(report_id) || report_id <= 0) {
            deleteFileIfExists(uploadedPath);
            return sendError(res, 400, 'report_id tidak valid');
        }
        if (!req.file) {
            return sendError(res, 400, 'Berkas bukti (JPG, PNG, atau PDF) wajib diunggah');
        }

        const report = await Report.findByPk(report_id);
        if (!report) {
            deleteFileIfExists(uploadedPath);
            return sendError(res, 404, 'Aduan tidak ditemukan');
        }
        if (report.reporter_id !== req.user.id) {
            deleteFileIfExists(uploadedPath);
            return sendError(res, 403, 'Anda hanya dapat mengunggah bukti pada aduan milik sendiri');
        }

        const file_type = req.file.mimetype === 'application/pdf' ? 'document' : 'image';

        const evidence = await Evidence.create({
            report_id,
            file_name: req.file.originalname.slice(0, 150),
            file_path: uploadedPath,
            file_type,
            deskripsi,
        });

        return sendSuccess(res, 201, 'Bukti digital berhasil diunggah', evidence);
    } catch (error) {
        deleteFileIfExists(uploadedPath);
        return next(error);
    }
}

async function getEvidences(req, res, next) {
    try {
        const report_id = req.query.report_id ? Number(req.query.report_id) : null;
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

        const where = {};
        if (report_id) {
            if (!Number.isInteger(report_id) || report_id <= 0) {
                return sendError(res, 400, 'report_id tidak valid');
            }
            const report = await Report.findByPk(report_id);
            if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');
            if (req.user.role === 'mahasiswa' && report.reporter_id !== req.user.id) {
                return sendError(res, 403, 'Akses ditolak');
            }
            where.report_id = report_id;
        } else if (req.user.role === 'mahasiswa') {
            const myReports = await Report.findAll({
                where: { reporter_id: req.user.id },
                attributes: ['id'],
            });
            where.report_id = { [Op.in]: myReports.map((r) => r.id) };
        }

        if (q) {
            where[Op.or] = [
                { deskripsi: { [Op.like]: `%${q}%` } },
                { file_name: { [Op.like]: `%${q}%` } },
                { file_type: { [Op.like]: `%${q}%` } },
            ];
        }

        const rows = await Evidence.findAll({ where, order: [['uploaded_at', 'DESC']] });
        return sendSuccess(res, 200, 'Daftar bukti berhasil dimuat', rows);
    } catch (error) {
        return next(error);
    }
}

async function updateEvidence(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID bukti tidak valid');

        const evidence = await Evidence.findByPk(id, {
            include: [{ model: Report, as: 'report' }],
        });
        if (!evidence || !evidence.report) return sendError(res, 404, 'Bukti tidak ditemukan');
        if (evidence.report.reporter_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan pemilik bukti ini');
        }
        if (!['submitted', 'verified'].includes(evidence.report.status)) {
            return sendError(res, 403, 'Bukti tidak dapat diubah pada tahap investigasi atau akhir');
        }

        const deskripsi = typeof req.body.deskripsi === 'string' ? req.body.deskripsi.trim() : evidence.deskripsi;
        await evidence.update({ deskripsi });
        return sendSuccess(res, 200, 'Deskripsi bukti berhasil diperbarui', evidence);
    } catch (error) {
        return next(error);
    }
}

async function deleteEvidence(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID bukti tidak valid');

        const evidence = await Evidence.findByPk(id, {
            include: [{ model: Report, as: 'report' }],
        });
        if (!evidence || !evidence.report) return sendError(res, 404, 'Bukti tidak ditemukan');
        if (evidence.report.reporter_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan pemilik bukti ini');
        }
        if (evidence.report.status !== 'submitted') {
            return sendError(res, 403, 'Bukti hanya dapat dihapus saat status aduan masih submitted');
        }

        const filePath = evidence.file_path;
        await evidence.destroy();
        deleteFileIfExists(filePath);
        return sendSuccess(res, 200, 'Bukti digital berhasil dihapus');
    } catch (error) {
        return next(error);
    }
}

module.exports = { uploadEvidenceItem, getEvidences, updateEvidence, deleteEvidence };