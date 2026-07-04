'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Seat extends Model {
    static associate(models) {
        Seat.belongsTo(models.Theater, { foreignKey: 'theaterId' });
        Seat.belongsToMany(models.Booking, {
            through: 'booking_seats',
            foreignKey: 'seatId',
        });
    }
    }

    Seat.init({
        theaterId:  { type: DataTypes.INTEGER, allowNull: false },
        seatNumber: { type: DataTypes.STRING,  allowNull: false },
        type:       { type: DataTypes.ENUM('standard', 'premium', 'vip'), defaultValue: 'standard' },
    }, {
        sequelize,
        modelName: 'Seat',
        tableName: 'seats',
    });

    return Seat;
};