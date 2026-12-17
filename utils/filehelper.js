const fs = require('fs');
const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, '..');

function deleteFileIfExists(relativeWebPath) {
    if (!relativeWebPath || typeof relativeWebPath !== 'string') return;
    const cleanPath = relativeWebPath.replace(/^\/+/, '');
    const fullPath = path.join(PROJECT_ROOT, cleanPath);

    if (!fullPath.startsWith(path.join(PROJECT_ROOT, 'uploads'))) return;

    fs.unlink(fullPath, (err) => {
        if (err && err.code !== 'ENOENT') {
            console.error(`[FILE] Gagal menghapus file ${cleanPath}:`, err.message);
        }
    });
}

module.exports = { deleteFileIfExists };