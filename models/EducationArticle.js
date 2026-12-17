const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const EducationArticle = sequelize.define(
    'EducationArticle',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        judul: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        kategori: {
            type: DataTypes.STRING(60),
            allowNull: false,
        },
        konten: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        author_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
    },
    {
        tableName: 'education_articles',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [{ name: 'idx_articles_author_id', fields: ['author_id'] }],
    }
);

module.exports = EducationArticle;