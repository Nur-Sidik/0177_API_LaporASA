const { verifyAccessToken } = require('../utils/jwt');
const { sendError } = require('../utils/response');

function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return sendError(res, 401, 'Token autentikasi tidak ditemukan atau format tidak valid');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return sendError(res, 401, 'Token autentikasi kosong');
    }

    try {
        const decoded = verifyAccessToken(token);
        req.user = {
            id: Number(decoded.sub),
            email: decoded.email,
            role: decoded.role,
            inisial: decoded.inisial,
        };
        return next();
    } catch (error) {
        return sendError(res, 401, 'Access token tidak sah atau telah kedaluwarsa');
    }
}

module.exports = authMiddleware;