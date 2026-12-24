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
