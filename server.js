const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { connectDatabase } = require('./models');
const authRoutes = require('./routes/authRoutes');
const reportRoutes = require('./routes/reportRoutes');
const evidenceRoutes = require('./routes/evidenceRoutes');
const messageRoutes = require('./routes/messageRoutes');
const logRoutes = require('./routes/logRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const errorHandler = require('./middlewares/errorHandler');
const { sendSuccess, sendError } = require('./utils/response');
