const crypto = require('crypto');

// Membuat kode inisial pelapor otomatis (contoh: "Nur Sidik" -> "NS-48")
function generateInisial(namaLengkap = '') {
    const words = namaLengkap
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    const letters = words
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('') || 'AN';
    const rand = crypto.randomInt(10, 99);
    return `${letters}-${rand}`;
}

// Membuat kode tiket unik laporan (contoh: ASA-2026-A3F9)
function generateTicketCode() {
    const year = new Date().getFullYear();
    const hex = crypto.randomBytes(2).toString('hex').toUpperCase();
    return `ASA-${year}-${hex}`;
}

// Menyamarkan data pelapor saat dikembalikan ke satgas_bem
function maskReporter(userObj, isAnonymous = true) {
    if (!userObj) return null;
    if (!isAnonymous) {
        return {
            id: userObj.id,
            inisial: userObj.inisial,
            nama_lengkap: userObj.nama_lengkap,
        };
    }
    return {
        id: userObj.id,
        inisial: userObj.inisial,
        nama_lengkap: `Pelapor ${userObj.inisial}`,
    };
}

module.exports = { generateInisial, generateTicketCode, maskReporter };