const bcrypt = require('bcrypt');
require('dotenv').config();
const {
    sequelize,
    connectDatabase,
    User,
    EmergencyHotline,
    EducationArticle,
} = require('../models');

async function seed() {
    try {
        await connectDatabase();

        await sequelize.transaction(async (t) => {
            // 1. Akun Staf Advokasi (SATGAS_BEM)
            const satgasEmail = 'satgas@laporasa.umy.ac.id';
            const satgasHash = await bcrypt.hash('Satgas12345!', 10);
            const [satgas] = await User.findOrCreate({
                where: { email: satgasEmail },
                defaults: {
                    nim: 'BEM2026001',
                    nama_lengkap: 'Staf Advokasi BEM KM UMY',
                    inisial: 'STG-01',
                    email: satgasEmail,
                    password_hash: satgasHash,
                    role: 'satgas_bem',
                },
                transaction: t,
            });

            // 2. Akun Mahasiswa uji coba
            const mhsEmail = 'mahasiswa@umy.ac.id';
            const mhsHash = await bcrypt.hash('Mahasiswa123!', 10);
            await User.findOrCreate({
                where: { email: mhsEmail },
                defaults: {
                    nim: '20240140177',
                    nama_lengkap: 'Nur Sidik Zainu Ahmad',
                    inisial: 'NS-01',
                    email: mhsEmail,
                    password_hash: mhsHash,
                    role: 'mahasiswa',
                },
                transaction: t,
            });

            // 3. Data awal Kontak Darurat
            const hotlineCount = await EmergencyHotline.count({ transaction: t });
            if (hotlineCount === 0) {
                await EmergencyHotline.bulkCreate(
                    [
                        {
                            unit_name: 'Satgas PPKS UMY',
                            kategori: 'Advokasi',
                            phone_number: '0274387656',
                            operational_hours: '08:00 - 16:00 WIB',
                            updated_by: satgas.id,
                        },
                        {
                            unit_name: 'Pos Keamanan Kampus UMY',
                            kategori: 'Keamanan',
                            phone_number: '081123456789',
                            operational_hours: '24 Jam',
                            updated_by: satgas.id,
                        },
                        {
                            unit_name: 'Klinik Pratama UMY',
                            kategori: 'Medis',
                            phone_number: '0274387660',
                            operational_hours: '24 Jam',
                            updated_by: satgas.id,
                        },
                    ],
                    { transaction: t }
                );
            }

            // 4. Data awal Artikel Edukasi PPKS
            const articleCount = await EducationArticle.count({ transaction: t });
            if (articleCount === 0) {
                await EducationArticle.bulkCreate(
                    [
                        {
                            judul: 'Mengenal Hak Korban Berdasarkan Permendikbudristek No. 30 Tahun 2021',
                            kategori: 'Regulasi',
                            konten: 'Setiap mahasiswa berhak atas perlindungan identitas, pendampingan psikologis, bantuan hukum, serta jaminan keberlanjutan studi selama proses penanganan kasus kekerasan seksual.',
                            author_id: satgas.id,
                        },
                        {
                            judul: 'Panduan Menyimpan Bukti Digital Secara Aman',
                            kategori: 'Alur Pelaporan',
                            konten: 'Simpan tangkapan layar percakapan beserta tanggal dan nomor pengirim asli dalam format JPG, PNG, atau PDF sebelum mengajukan laporan pada aplikasi LaporASA.',
                            author_id: satgas.id,
                        },
                    ],
                    { transaction: t }
                );
            }

            console.log('[SEED] Berhasil sync & seed 8 tabel LaporASA.');
            console.log(`       SATGAS_BEM : ${satgasEmail} / Satgas12345!`);
            console.log(`       MAHASISWA  : ${mhsEmail} / Mahasiswa123!`);
        });
    } catch (error) {
        console.error('[SEED] Gagal menjalankan seed:', error);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

seed();