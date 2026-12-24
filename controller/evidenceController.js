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
