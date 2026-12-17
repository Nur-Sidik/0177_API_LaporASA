const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const EmergencyHotline = sequelize.define(
    'EmergencyHotline',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        unit_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        kategori: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        phone_number: {
            type: DataTypes.STRING(25),
            allowNull: false,
        },
        operational_hours: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        updated_by: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        tableName: 'emergency_hotlines',
        timestamps: true,
        createdAt: false,
        updatedAt: 'updated_at',
        indexes: [{ name: 'idx_hotlines_updated_by', fields: ['updated_by'] }],
    }
);

module.exports = EmergencyHotline;