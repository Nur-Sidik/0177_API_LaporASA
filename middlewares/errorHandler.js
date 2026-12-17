const multer = require('multer');
const { sendError } = require('../utils/response');

function errorHandler(err, req, res, next) {
    console.error('[ERROR]', err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return sendError(res, 400, 'Ukuran berkas bukti maksimal 5 MB');
        }
        return sendError(res, 400, `Gagal mengunggah berkas: ${err.message}`);
    }

    if (err.statusCode) {
        return sendError(res, err.statusCode, err.message, err.errors || null);
    }

    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return sendError(res, 400, 'Format body JSON tidak valid');
    }

    if (err.name === 'SequelizeUniqueConstraintError') {
        return sendError(res, 409, 'Data duplikat terdeteksi di sistem');
    }

    if (err.name === 'SequelizeValidationError') {
        const fieldErrors = {};
        for (const item of err.errors) {
            fieldErrors[item.path] = item.message;
        }
        return sendError(res, 400, 'Validasi data gagal', fieldErrors);
    }

    return sendError(res, 500, 'Terjadi kesalahan internal pada server');
}

module.exports = errorHandler;