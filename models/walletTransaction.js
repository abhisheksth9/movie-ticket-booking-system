'use strict';
const {Model} = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class WalletTransaction extends Model {
        static associate(models){
            WalletTransaction.belongsTo(models.User, {foreignKey: 'userId'});
        }
    }

    WalletTransaction.init({
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        type: {
            type: DataTypes.ENUM('topup', 'payment', 'refund'),
            allowNull: false,
        },
        amount: {
            type: DataTypes.DECIMAL(10,2),
            allowNull: false,
        },
        description: {
            type: DataTypes.STRING,
            allowNull: false,
        },
        balanceBefore: {
            type: DataTypes.DECIMAL(10,2),
            allowNull: false
        },
        balanceAfter: {
            type: DataTypes.DECIMAL(10,2),
            allowNull: false
        },
    }, {
        sequelize,
        modelName: 'WalletTransaction',
        tableName: 'wallet_transactions',
    });

    return WalletTransaction;
}