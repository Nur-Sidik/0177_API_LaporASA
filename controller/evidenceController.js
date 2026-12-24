const { Op } = require('sequelize');
const { Evidence, Report } = require('../models');
const { deleteFileIfExists } = require('../utils/filehelper');
const { sendSuccess, sendError } = require('../utils/response');
