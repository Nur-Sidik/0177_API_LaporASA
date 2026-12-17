const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const AdvocacyLog = sequelize.define(
    'AdvocacyLog',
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
        handler_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        action_taken: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        next_schedule: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
        is_draft: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        tableName: 'advocacy_logs',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [
            { name: 'idx_logs_report_id', fields: ['report_id'] },
            { name: 'idx_logs_handler_id', fields: ['handler_id'] },
        ],
    }
);

module.exports = AdvocacyLog;