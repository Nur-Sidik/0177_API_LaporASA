const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Evidence = sequelize.define(
    'Evidence',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        report_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        file_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        file_path: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        file_type: {
            type: DataTypes.ENUM('image', 'document'),
            allowNull: false,
        },
        deskripsi: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
    },
    {
        tableName: 'evidences',
        timestamps: true,
        createdAt: 'uploaded_at',
        updatedAt: false,
        indexes: [{ name: 'idx_evidences_report_id', fields: ['report_id'] }],
    }
);

module.exports = Evidence;