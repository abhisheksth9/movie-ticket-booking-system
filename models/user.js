'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class User extends Model {
        static associate(models) {
            User.hasMany(models.Booking, { foreignKey: 'userId' });
            User.hasMany(models.WalletTransaction, {foreignKey: 'userId'});
        }
    }

    User.init({
        name:     { type: DataTypes.STRING, allowNull: false },
        email:    { type: DataTypes.STRING, allowNull: false, unique: true },
        password: { type: DataTypes.STRING, allowNull: false },
        role:     { type: DataTypes.ENUM('user', 'admin'), defaultValue: 'user' },
        balance:  { type: DataTypes.DECIMAL(10,2), defaultValue: 0.00},
    }, {
        sequelize,
        modelName: 'User',
        tableName: 'users',
    });

    return User;
};