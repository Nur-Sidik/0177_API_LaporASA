const { Op } = require('sequelize');
const { sequelize, Report, User, Evidence, AdvocacyLog } = require('../models');
const { generateTicketCode, maskReporter } = require('../utils/masking');
const { parsePagination } = require('../utils/pagination');
const { sendSuccess, sendError } = require('../utils/response');

const VALID_STATUSES = ['submitted', 'verified', 'in_investigation', 'resolved', 'escalated'];
const ALLOWED_TRANSITIONS = {
    verified: ['in_investigation'],
    in_investigation: ['resolved', 'escalated'],
    resolved: [],
    escalated: [],
};

const KATEGORI_ADUAN = [
    'Pelecehan Verbal',
    'Pelecehan Fisik',
    'Pelecehan Siber',
    'Kekerasan Seksual',
    'Lainnya',
];

const MIN_JUDUL_ADUAN = 5;
const MAKS_JUDUL_ADUAN = 150;
const MAKS_KATEGORI_ADUAN = 60;
const MIN_LOKASI_ADUAN = 3;
const MAKS_LOKASI_ADUAN = 200;
const MAKS_KRONOLOGI_BYTE = 60000;
const MIN_HURUF_KRONOLOGI = 15;
const MIN_KATA_KRONOLOGI = 3;
const TAHUN_MIN_KEJADIAN = 2020;

const REGEX_FORMAT_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_SPAM_HURUF = /([a-z])\1{4,}/i;

const hasField = (obj, key) =>
    Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined;

const hitungHuruf = (teks) => (teks.match(/[A-Za-z]/g) || []).length;

const hitungKataBerhuruf = (teks) =>
    teks.split(/\s+/).filter((k) => /[A-Za-z]/.test(k)).length;

function getTanggalHariIniWib() {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year').value;
    const month = parts.find((p) => p.type === 'month').value;
    const day = parts.find((p) => p.type === 'day').value;
    return `${year}-${month}-${day}`;
}

function parseIsAnonymous(value, fallback = 1) {
    if (value === undefined) return fallback;
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (typeof value === 'number') return value === 0 ? 0 : 1;
    if (typeof value === 'string') {
        const lower = value.trim().toLowerCase();
        if (lower === 'false' || lower === '0') return 0;
        if (lower === 'true' || lower === '1') return 1;
    }
    return Number(Boolean(value));
}

function validasiAduan(body = {}, { partial = false } = {}) {
    const errors = {};
    const values = {};

    if (!partial || hasField(body, 'judul')) {
        const judul = typeof body.judul === 'string' ? body.judul.trim() : '';
        if (!judul) {
            errors.judul = 'Judul aduan wajib diisi';
        } else if (judul.length < MIN_JUDUL_ADUAN) {
            errors.judul = `Judul aduan minimal ${MIN_JUDUL_ADUAN} karakter`;
        } else if (judul.length > MAKS_JUDUL_ADUAN) {
            errors.judul = `Judul aduan maksimal ${MAKS_JUDUL_ADUAN} karakter`;
        } else if (hitungHuruf(judul) < 3) {
            errors.judul = 'Judul aduan harus mengandung huruf yang jelas, bukan angka atau simbol saja';
        } else if (REGEX_SPAM_HURUF.test(judul)) {
            errors.judul = 'Judul aduan tidak valid';
        } else {
            values.judul = judul;
        }
    }

    if (!partial || hasField(body, 'kategori')) {
        const kategori = typeof body.kategori === 'string' ? body.kategori.trim() : '';
        if (!kategori) {
            errors.kategori = 'Kategori wajib dipilih';
        } else if (kategori.length > MAKS_KATEGORI_ADUAN) {
            errors.kategori = `Kategori maksimal ${MAKS_KATEGORI_ADUAN} karakter`;
        } else if (!KATEGORI_ADUAN.includes(kategori)) {
            errors.kategori = `Pilih kategori: ${KATEGORI_ADUAN.join(', ')}`;
        } else {
            values.kategori = kategori;
        }
    }

    if (!partial || hasField(body, 'tanggal_kejadian')) {
        const tanggal_kejadian = typeof body.tanggal_kejadian === 'string' ? body.tanggal_kejadian.trim() : '';
        const hariIniWib = getTanggalHariIniWib();
        const tahunSekarang = Number(hariIniWib.slice(0, 4));

        if (!tanggal_kejadian) {
            errors.tanggal_kejadian = 'Tanggal kejadian wajib dipilih';
        } else if (!REGEX_FORMAT_TANGGAL.test(tanggal_kejadian)) {
            errors.tanggal_kejadian = 'Format tanggal harus YYYY-MM-DD';
        } else {
            const [yy, mm, dd] = tanggal_kejadian.split('-').map(Number);
            const dt = new Date(Date.UTC(yy, mm - 1, dd));
            const tanggalValid =
                dt.getUTCFullYear() === yy &&
                dt.getUTCMonth() === mm - 1 &&
                dt.getUTCDate() === dd;

            if (!tanggalValid) {
                errors.tanggal_kejadian = 'Tanggal kejadian tidak valid';
            } else if (yy < TAHUN_MIN_KEJADIAN) {
                errors.tanggal_kejadian = `Tahun kejadian harus antara ${TAHUN_MIN_KEJADIAN} sampai ${tahunSekarang}`;
            } else if (tanggal_kejadian > hariIniWib) {
                errors.tanggal_kejadian = 'Tanggal kejadian tidak boleh di masa depan';
            } else {
                values.tanggal_kejadian = tanggal_kejadian;
            }
        }
    }

    if (!partial || hasField(body, 'lokasi_kejadian')) {
        const lokasi_kejadian = typeof body.lokasi_kejadian === 'string' ? body.lokasi_kejadian.trim() : '';
        if (!lokasi_kejadian) {
            errors.lokasi_kejadian = 'Lokasi kejadian wajib diisi';
        } else if (lokasi_kejadian.length < MIN_LOKASI_ADUAN) {
            errors.lokasi_kejadian = `Lokasi kejadian minimal ${MIN_LOKASI_ADUAN} karakter`;
        } else if (lokasi_kejadian.length > MAKS_LOKASI_ADUAN) {
            errors.lokasi_kejadian = `Lokasi kejadian maksimal ${MAKS_LOKASI_ADUAN} karakter`;
        } else if (hitungHuruf(lokasi_kejadian) < 2) {
            errors.lokasi_kejadian = 'Lokasi kejadian harus mengandung huruf yang jelas';
        } else if (REGEX_SPAM_HURUF.test(lokasi_kejadian)) {
            errors.lokasi_kejadian = 'Lokasi kejadian tidak valid';
        } else {
            values.lokasi_kejadian = lokasi_kejadian;
        }
    }

    if (!partial || hasField(body, 'kronologi')) {
        const kronologi = typeof body.kronologi === 'string' ? body.kronologi.trim() : '';
        const byteKronologi = Buffer.byteLength(kronologi, 'utf8');
        if (!kronologi) {
            errors.kronologi = 'Kronologi kejadian wajib diisi';
        } else if (byteKronologi > MAKS_KRONOLOGI_BYTE) {
            errors.kronologi = `Kronologi melebihi batas ${MAKS_KRONOLOGI_BYTE} byte (saat ini ${byteKronologi} byte)`;
        } else if (hitungHuruf(kronologi) < MIN_HURUF_KRONOLOGI || hitungKataBerhuruf(kronologi) < MIN_KATA_KRONOLOGI) {
            errors.kronologi = `Kronologi terlalu singkat. Tuliskan minimal ${MIN_KATA_KRONOLOGI} kata dan ${MIN_HURUF_KRONOLOGI} huruf agar dapat ditindaklanjuti`;
        } else {
            values.kronologi = kronologi;
        }
    }

    return { errors, values };
}

function formatReportForRole(report, role) {
    const json = report.toJSON();
    if (role === 'satgas_bem' && json.reporter) {
        json.reporter = maskReporter(json.reporter, Boolean(json.is_anonymous));
    }
    return json;
}

async function createReport(req, res, next) {
    try {
        const body = req.body || {};
        const { errors, values } = validasiAduan(body);

        if (Object.keys(errors).length > 0) {
            return sendError(res, 400, 'Data aduan tidak valid', errors);
        }

        const is_anonymous = parseIsAnonymous(body.is_anonymous, 1);

        const report = await Report.create({
            ticket_code: generateTicketCode(),
            reporter_id: req.user.id,
            handler_id: null,
            ...values,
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

        const body = req.body || {};
        const { errors, values } = validasiAduan(body, { partial: true });

        if (Object.keys(errors).length > 0) {
            return sendError(res, 400, 'Data aduan tidak valid', errors);
        }

        const updates = { ...values };
        if (body.is_anonymous !== undefined) {
            updates.is_anonymous = parseIsAnonymous(body.is_anonymous, report.is_anonymous);
        }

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
        const body = req.body || {};
        const id = Number(req.params.id);
        const targetStatus = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
        const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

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

            const allowed = ALLOWED_TRANSITIONS[report.status] || [];
            if (!allowed.includes(targetStatus)) {
                const err = new Error('Perubahan status tidak diizinkan dari kondisi saat ini');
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