const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ConsultationMessage = sequelize.define(
    'ConsultationMessage',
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
        sender_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        is_auto_reply: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0,
        },
        message_text: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        is_read: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0,
        },
        is_deleted: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0,
        },
    },
    {
        tableName: 'consultation_messages',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [
            { name: 'idx_messages_report_id', fields: ['report_id'] },
            { name: 'idx_messages_sender_id', fields: ['sender_id'] },
        ],
    }
);

module.exports = ConsultationMessage;