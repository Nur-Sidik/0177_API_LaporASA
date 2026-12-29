const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { User, RefreshToken } = require('../models');
const {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    hashToken,
    getRefreshTokenExpiryDate,
} = require('../utils/jwt');
const { generateInisial } = require('../utils/masking');
const { sendSuccess, sendError } = require('../utils/response');

const NIM_REGEX = /^\d{11}$/;
const NAMA_REGEX = /^[A-Za-z]+(?:(?:\.\s*|['’-]\s*|\s+)[A-Za-z]+)*\.?$/;
const EMAIL_REGEX =
    /^[A-Za-z0-9_%+-]+(?:\.[A-Za-z0-9_%+-]+)*@[A-Za-z0-9]+(?:-+[A-Za-z0-9]+)*(?:\.[A-Za-z0-9]+(?:-+[A-Za-z0-9]+)*)*\.[A-Za-z]{2,}$/;

async function register(req, res, next) {
    try {
        const body = req.body || {};
        const nim = typeof body.nim === 'string' ? body.nim.trim() : '';
        const nama_lengkap = typeof body.nama_lengkap === 'string' ? body.nama_lengkap.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        const errors = {};

        if (!nim) {
            errors.nim = 'NIM wajib diisi';
        } else if (!NIM_REGEX.test(nim)) {
            errors.nim = 'NIM harus terdiri dari 11 digit angka';
        }

        const jumlahHurufNama = (nama_lengkap.match(/[A-Za-z]/g) || []).length;
        if (!nama_lengkap) {
            errors.nama_lengkap = 'Nama lengkap wajib diisi';
        } else if (nama_lengkap.length > 100) {
            errors.nama_lengkap = 'Nama lengkap maksimal 100 karakter';
        } else if (jumlahHurufNama < 2 || !NAMA_REGEX.test(nama_lengkap)) {
            errors.nama_lengkap =
                'Nama lengkap hanya boleh berisi huruf, spasi, titik, apostrof, atau tanda hubung';
        }

        if (!email) {
            errors.email = 'Email wajib diisi';
        } else if (email.length > 120) {
            errors.email = 'Email maksimal 120 karakter';
        } else if (!EMAIL_REGEX.test(email)) {
            errors.email = 'Format email tidak valid';
        }

        if (!password.trim()) {
            errors.password = 'Password wajib diisi';
        } else if (password.length < 8) {
            errors.password = 'Password minimal 8 karakter';
        } else if (Buffer.byteLength(password, 'utf8') > 72) {
            errors.password = 'Password maksimal 72 byte';
        } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            errors.password = 'Password harus mengandung kombinasi huruf dan angka';
        }

        if (Object.keys(errors).length > 0) {
            return sendError(res, 400, 'Data registrasi tidak valid', errors);
        }

        const existing = await User.findOne({
            where: { [Op.or]: [{ email }, { nim }] },
        });
        if (existing) {
            return sendError(res, 409, 'Email atau NIM sudah terdaftar');
        }

        const password_hash = await bcrypt.hash(password, 10);
        const inisial = generateInisial(nama_lengkap);

        const newUser = await User.create({
            nim,
            nama_lengkap,
            inisial,
            email,
            password_hash,
            role: 'mahasiswa',
        });

        return sendSuccess(res, 201, 'Registrasi akun berhasil', {
            user: {
                id: newUser.id,
                nim: newUser.nim,
                nama_lengkap: newUser.nama_lengkap,
                inisial: newUser.inisial,
                email: newUser.email,
                role: newUser.role,
            },
        });
    } catch (error) {
        return next(error);
    }
}

async function login(req, res, next) {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!email || !password) {
            return sendError(res, 400, 'Email dan password wajib diisi');
        }

        const user = await User.findOne({ where: { email } });
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return sendError(res, 401, 'Email atau password salah');
        }

        const access_token = generateAccessToken(user);
        const refresh_token = generateRefreshToken(user);

        await RefreshToken.create({
            user_id: user.id,
            token_hash: hashToken(refresh_token),
            expires_at: getRefreshTokenExpiryDate(),
            revoked: 0,
        });

        return sendSuccess(res, 200, 'Login berhasil', {
            access_token,
            refresh_token,
            token_type: 'Bearer',
            expires_in: 900,
            user: {
                id: user.id,
                nim: user.nim,
                nama_lengkap: user.nama_lengkap,
                inisial: user.inisial,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        return next(error);
    }
}

async function refresh(req, res, next) {
    try {
        const refresh_token = typeof req.body.refresh_token === 'string' ? req.body.refresh_token.trim() : '';
        if (!refresh_token) {
            return sendError(res, 401, 'Refresh token wajib disertakan');
        }

        let decoded;
        try {
            decoded = verifyRefreshToken(refresh_token);
        } catch (err) {
            return sendError(res, 401, 'Refresh token tidak sah atau telah kedaluwarsa');
        }

        if (decoded.type !== 'refresh') {
            return sendError(res, 401, 'Tipe token tidak valid');
        }

        const stored = await RefreshToken.findOne({
            where: {
                user_id: Number(decoded.sub),
                token_hash: hashToken(refresh_token),
                revoked: 0,
            },
        });

        if (!stored || new Date(stored.expires_at) <= new Date()) {
            return sendError(res, 401, 'Sesi berakhir, silakan login kembali');
        }

        const user = await User.findByPk(Number(decoded.sub));
        if (!user) {
            return sendError(res, 401, 'Akun pengguna tidak ditemukan');
        }

        return sendSuccess(res, 200, 'Access token berhasil diperbarui', {
            access_token: generateAccessToken(user),
            token_type: 'Bearer',
            expires_in: 900,
        });
    } catch (error) {
        return next(error);
    }
}

async function logout(req, res, next) {
    try {
        const refresh_token = typeof req.body?.refresh_token === 'string' ? req.body.refresh_token.trim() : '';
        const where = { user_id: req.user.id, revoked: 0 };
        if (refresh_token) where.token_hash = hashToken(refresh_token);

        await RefreshToken.update({ revoked: 1 }, { where });
        return sendSuccess(res, 200, 'Logout berhasil');
    } catch (error) {
        return next(error);
    }
}

module.exports = { register, login, refresh, logout };