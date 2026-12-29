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

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
    return sendSuccess(res, 200, 'Server LaporASA API berjalan normal');
});

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/evidences', evidenceRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/logs', logRoutes);
app.use('/api', resourceRoutes);

app.use((req, res) => {
    return sendError(res, 404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`);
});

app.use(errorHandler);

async function startServer() {
    try {
        await connectDatabase();
        app.listen(PORT, () => {
            console.log(`[SERVER] LaporASA API aktif di http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('[SERVER] Gagal memulai server:', error.message);
        process.exit(1);
    }
}

startServer();