const { sequelize, connectDatabase } = require('../config/db');
const User = require('./User');
const RefreshToken = require('./RefreshToken');
const Report = require('./Report');
const Evidence = require('./Evidence');
const ConsultationMessage = require('./ConsultationMessage');
const AdvocacyLog = require('./AdvocacyLog');
const EmergencyHotline = require('./EmergencyHotline');
const EducationArticle = require('./EducationArticle');

// User 1:N RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'user_id', as: 'refresh_tokens', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// User 1:N Report (sebagai pelapor)
User.hasMany(Report, { foreignKey: 'reporter_id', as: 'submitted_reports', onDelete: 'CASCADE' });
Report.belongsTo(User, { foreignKey: 'reporter_id', as: 'reporter' });

// User 1:N Report (sebagai staf advokasi / handler)
User.hasMany(Report, { foreignKey: 'handler_id', as: 'handled_reports', onDelete: 'SET NULL' });
Report.belongsTo(User, { foreignKey: 'handler_id', as: 'handler' });

// Report 1:N Evidence
Report.hasMany(Evidence, { foreignKey: 'report_id', as: 'evidences', onDelete: 'CASCADE' });
Evidence.belongsTo(Report, { foreignKey: 'report_id', as: 'report' });

// Report 1:N ConsultationMessage
Report.hasMany(ConsultationMessage, { foreignKey: 'report_id', as: 'messages', onDelete: 'CASCADE' });
ConsultationMessage.belongsTo(Report, { foreignKey: 'report_id', as: 'report' });

// User 1:N ConsultationMessage (nullable untuk auto-reply sistem)
User.hasMany(ConsultationMessage, { foreignKey: 'sender_id', as: 'sent_messages', onDelete: 'SET NULL' });
ConsultationMessage.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });

// Report 1:N AdvocacyLog
Report.hasMany(AdvocacyLog, { foreignKey: 'report_id', as: 'logs', onDelete: 'CASCADE' });
AdvocacyLog.belongsTo(Report, { foreignKey: 'report_id', as: 'report' });

// User 1:N AdvocacyLog
User.hasMany(AdvocacyLog, { foreignKey: 'handler_id', as: 'recorded_logs', onDelete: 'CASCADE' });
AdvocacyLog.belongsTo(User, { foreignKey: 'handler_id', as: 'handler' });

// User 1:N EmergencyHotline
User.hasMany(EmergencyHotline, { foreignKey: 'updated_by', as: 'updated_hotlines', onDelete: 'CASCADE' });
EmergencyHotline.belongsTo(User, { foreignKey: 'updated_by', as: 'updater' });

// User 1:N EducationArticle
User.hasMany(EducationArticle, { foreignKey: 'author_id', as: 'articles', onDelete: 'CASCADE' });
EducationArticle.belongsTo(User, { foreignKey: 'author_id', as: 'author' });

module.exports = {
    sequelize,
    connectDatabase,
    User,
    RefreshToken,
    Report,
    Evidence,
    ConsultationMessage,
    AdvocacyLog,
    EmergencyHotline,
    EducationArticle,
};