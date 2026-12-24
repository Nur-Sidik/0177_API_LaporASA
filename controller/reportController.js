const { Op } = require('sequelize');
const { sequelize, Report, User, Evidence, AdvocacyLog } = require('../models');
const { generateTicketCode, maskReporter } = require('../utils/masking');
const { parsePagination } = require('../utils/pagination');
const { sendSuccess, sendError } = require('../utils/response');

const VALID_STATUSES = ['submitted', 'verified', 'in_investigation', 'resolved', 'escalated'];
const STATUS_ORDER = {
    submitted: 0,
    verified: 1,
    in_investigation: 2,
    resolved: 3,
    escalated: 3,
};

function formatReportForRole(report, role) {
    const json = report.toJSON();
    if (role === 'satgas_bem' && json.reporter) {
        json.reporter = maskReporter(json.reporter, Boolean(json.is_anonymous));
    }
    return json;
}

async function createReport(req, res, next) {
    try {
        const { judul, kategori, tanggal_kejadian, lokasi_kejadian, kronologi } = req.body;
        const is_anonymous = req.body.is_anonymous === undefined ? 1 : Number(Boolean(req.body.is_anonymous));

        const errors = {};
        if (!judul?.trim()) errors.judul = 'Judul aduan wajib diisi';
        if (!kategori?.trim()) errors.kategori = 'Kategori wajib diisi';
        if (!tanggal_kejadian?.trim()) errors.tanggal_kejadian = 'Tanggal kejadian wajib diisi (YYYY-MM-DD)';
        if (!lokasi_kejadian?.trim()) errors.lokasi_kejadian = 'Lokasi kejadian wajib diisi';
        if (!kronologi?.trim()) errors.kronologi = 'Kronologi wajib diisi';

        if (Object.keys(errors).length > 0) {
            return sendError(res, 400, 'Data aduan tidak valid', errors);
        }

        const report = await Report.create({
            ticket_code: generateTicketCode(),
            reporter_id: req.user.id,
            handler_id: null,
            judul: judul.trim(),
            kategori: kategori.trim(),
            tanggal_kejadian: tanggal_kejadian.trim(),
            lokasi_kejadian: lokasi_kejadian.trim(),
            kronologi: kronologi.trim(),
            is_anonymous,
            status: 'submitted',
        });

        return sendSuccess(res, 201, 'Aduan berhasil dikirim', report);
    } catch (error) {
        return next(error);
    }
}

async function getReports(req, res, next) {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
        const { page, limit, offset } = parsePagination(req.query);

        const where = {};
        if (req.user.role === 'mahasiswa') {
            where.reporter_id = req.user.id;
        } else {
            where[Op.or] = [{ handler_id: null }, { handler_id: req.user.id }];
        }

        if (status) {
            if (!VALID_STATUSES.includes(status)) {
                return sendError(res, 400, 'Filter status tidak valid');
            }
            where.status = status;
        }

        if (q) {
            const searchCond = [
                { ticket_code: { [Op.like]: `%${q}%` } },
                { judul: { [Op.like]: `%${q}%` } },
                { kategori: { [Op.like]: `%${q}%` } },
                { lokasi_kejadian: { [Op.like]: `%${q}%` } },
            ];
            where[Op.and] = [{ [Op.or]: searchCond }];
        }

        const { count, rows } = await Report.findAndCountAll({
            where,
            include: [
                { model: User, as: 'reporter', attributes: ['id', 'nama_lengkap', 'inisial'] },
                { model: User, as: 'handler', attributes: ['id', 'nama_lengkap', 'inisial'] },
            ],
            order: [['created_at', 'DESC']],
            limit,
            offset,
            distinct: true,
        });

        const data = rows.map((r) => formatReportForRole(r, req.user.role));
        return sendSuccess(res, 200, 'Daftar aduan berhasil dimuat', data, {
            page,
            limit,
            total_data: count,
            total_pages: Math.ceil(count / limit) || 1,
        });
    } catch (error) {
        return next(error);
    }
}

async function getReportById(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const report = await Report.findByPk(id, {
            include: [
                { model: User, as: 'reporter', attributes: ['id', 'nama_lengkap', 'inisial'] },
                { model: User, as: 'handler', attributes: ['id', 'nama_lengkap', 'inisial'] },
                { model: Evidence, as: 'evidences' },
            ],
        });

        if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');

        if (req.user.role === 'mahasiswa' && report.reporter_id !== req.user.id) {
            return sendError(res, 403, 'Anda tidak memiliki akses ke aduan ini');
        }
        if (req.user.role === 'satgas_bem' && report.handler_id !== null && report.handler_id !== req.user.id) {
            return sendError(res, 403, 'Kasus ini sedang ditangani staf advokasi lain');
        }

        return sendSuccess(res, 200, 'Detail aduan berhasil dimuat', formatReportForRole(report, req.user.role));
    } catch (error) {
        return next(error);
    }
}

async function updateReport(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const report = await Report.findByPk(id);
        if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');
        if (report.reporter_id !== req.user.id) {
            return sendError(res, 403, 'Anda bukan pemilik aduan ini');
        }
        if (report.status !== 'submitted') {
            return sendError(res, 403, 'Aduan yang sudah diproses tidak dapat diubah');
        }

        const updates = {};
        if (typeof req.body.judul === 'string' && req.body.judul.trim()) updates.judul = req.body.judul.trim();
        if (typeof req.body.kategori === 'string' && req.body.kategori.trim()) updates.kategori = req.body.kategori.trim();
        if (typeof req.body.tanggal_kejadian === 'string' && req.body.tanggal_kejadian.trim()) {
            updates.tanggal_kejadian = req.body.tanggal_kejadian.trim();
        }
        if (typeof req.body.lokasi_kejadian === 'string' && req.body.lokasi_kejadian.trim()) {
            updates.lokasi_kejadian = req.body.lokasi_kejadian.trim();
        }
        if (typeof req.body.kronologi === 'string' && req.body.kronologi.trim()) updates.kronologi = req.body.kronologi.trim();
        if (req.body.is_anonymous !== undefined) updates.is_anonymous = Number(Boolean(req.body.is_anonymous));

        await report.update(updates);
        return sendSuccess(res, 200, 'Aduan berhasil diperbarui', report);
    } catch (error) {
        return next(error);
    }
}

async function claimReport(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const claimed = await sequelize.transaction(async (t) => {
            const report = await Report.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
            if (!report) {
                const err = new Error('Aduan tidak ditemukan');
                err.statusCode = 404;
                throw err;
            }
            if (report.handler_id !== null) {
                const err = new Error('Kasus sudah diklaim oleh staf advokasi lain');
                err.statusCode = 409;
                throw err;
            }

            await report.update({ handler_id: req.user.id, status: 'verified' }, { transaction: t });

            await AdvocacyLog.create(
                {
                    report_id: report.id,
                    handler_id: req.user.id,
                    action_taken: 'Klaim Kasus & Verifikasi Awal',
                    notes: 'Kasus diklaim dari antrean dan status diubah menjadi VERIFIED.',
                    is_draft: 0,
                },
                { transaction: t }
            );

            return report;
        });

        return sendSuccess(res, 200, 'Kasus berhasil diklaim', claimed);
    } catch (error) {
        return next(error);
    }
}

async function updateReportStatus(req, res, next) {
    try {
        const id = Number(req.params.id);
        const targetStatus = typeof req.body.status === 'string' ? req.body.status.trim().toLowerCase() : '';
        const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : '';

        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID aduan tidak valid');
        if (!['in_investigation', 'resolved', 'escalated'].includes(targetStatus)) {
            return sendError(res, 400, 'Status harus in_investigation, resolved, atau escalated');
        }
        if (!notes) {
            return sendError(res, 400, 'Alasan/catatan perubahan status wajib diisi');
        }

        const updated = await sequelize.transaction(async (t) => {
            const report = await Report.findByPk(id, { transaction: t, lock: t.LOCK.UPDATE });
            if (!report) {
                const err = new Error('Aduan tidak ditemukan');
                err.statusCode = 404;
                throw err;
            }
            if (report.handler_id !== req.user.id) {
                const err = new Error('Anda bukan staf penangan kasus ini');
                err.statusCode = 403;
                throw err;
            }
            if (STATUS_ORDER[targetStatus] < STATUS_ORDER[report.status]) {
                const err = new Error('Status penanganan tidak dapat dimundurkan');
                err.statusCode = 409;
                throw err;
            }

            await report.update({ status: targetStatus }, { transaction: t });

            await AdvocacyLog.create(
                {
                    report_id: report.id,
                    handler_id: req.user.id,
                    action_taken: `Perubahan status ke ${targetStatus.toUpperCase()}`,
                    notes,
                    is_draft: 0,
                },
                { transaction: t }
            );

            return report;
        });

        return sendSuccess(res, 200, 'Status aduan berhasil diperbarui', updated);
    } catch (error) {
        return next(error);
    }
}

async function deleteReport(req, res, next) {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) return sendError(res, 400, 'ID aduan tidak valid');

        const report = await Report.findByPk(id);
        if (!report) return sendError(res, 404, 'Aduan tidak ditemukan');

        if (req.user.role !== 'mahasiswa' || report.reporter_id !== req.user.id || report.status !== 'submitted') {
            return sendError(
                res,
                403,
                'Hanya pelapor pemilik aduan berstatus submitted yang dapat membatalkan aduan'
            );
        }

        await report.destroy();
        return sendSuccess(res, 200, 'Aduan berhasil dibatalkan');
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    createReport,
    getReports,
    getReportById,
    updateReport,
    claimReport,
    updateReportStatus,
    deleteReport,
};