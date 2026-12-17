const { sendError } = require('../utils/response');

function authorizeRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return sendError(res, 401, 'Pengguna belum terautentikasi');
        }
        if (!allowedRoles.includes(req.user.role)) {
            return sendError(res, 403, 'Akses ditolak: Anda tidak memiliki hak akses untuk fitur ini');
        }
        return next();
    };
}

module.exports = authorizeRole;