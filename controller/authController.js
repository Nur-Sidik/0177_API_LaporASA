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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function register(req, res, next) {
    try {
    const nim = typeof req.body.nim === 'string' ? req.body.nim.trim() : '';
    const nama_lengkap = typeof req.body.nama_lengkap === 'string' ? req.body.nama_lengkap.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    const errors = {};
    if (!nim) errors.nim = 'NIM wajib diisi';
    if (!nama_lengkap) errors.nama_lengkap = 'Nama lengkap wajib diisi';
    if (!email || !EMAIL_REGEX.test(email)) errors.email = 'Format email tidak valid';
    if (!password || password.length < 8) errors.password = 'Password minimal 8 karakter';
    } catch (error) {
        return next(error);
    }
}
