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
    } catch (error) {
        return next(error);
    }
}
