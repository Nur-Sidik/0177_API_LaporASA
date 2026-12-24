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
