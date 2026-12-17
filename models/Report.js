const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Report = sequelize.define(
    'Report',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        ticket_code: {
            type: DataTypes.STRING(25),
            allowNull: false,
            unique: 'uq_reports_ticket_code',
        },
        reporter_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        handler_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        judul: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        kategori: {
            type: DataTypes.STRING(60),
            allowNull: false,
        },
        tanggal_kejadian: {
            type: DataTypes.DATEONLY,
            allowNull: false,
        },
        lokasi_kejadian: {
            type: DataTypes.STRING(200),
            allowNull: false,
        },
        kronologi: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        is_anonymous: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1,
        },
        status: {
            type: DataTypes.ENUM(
                'submitted',
                'verified',
                'in_investigation',
                'resolved',
                'escalated'
            ),
            allowNull: false,
            defaultValue: 'submitted',
        },
    },
    {
        tableName: 'reports',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { name: 'idx_reports_reporter_id', fields: ['reporter_id'] },
            { name: 'idx_reports_handler_id', fields: ['handler_id'] },
            { name: 'idx_reports_status', fields: ['status'] },
        ],
    }
);

module.exports = Report;