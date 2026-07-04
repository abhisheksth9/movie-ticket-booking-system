'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Booking extends Model {
        static associate(models) {
            Booking.belongsTo(models.User,     { foreignKey: 'userId' });
            Booking.belongsTo(models.Showtime, { foreignKey: 'showtimeId' });
            Booking.belongsToMany(models.Seat,     { 
                through: 'booking_seats',
                foreignKey: 'bookingId',
            });
        }
    }

    Booking.init({
        userId:     { type: DataTypes.INTEGER,       allowNull: false },
        showtimeId: { type: DataTypes.INTEGER,       allowNull: false },
        status:     { type: DataTypes.ENUM('pending', 'confirmed', 'cancelled'), defaultValue: 'pending' },
        totalPrice: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    }, {
        sequelize,
        modelName: 'Booking',
        tableName: 'bookings',
    });

    class BookingSeat extends Model {
        static associate(models) {
            BookingSeat.belongsTo(models.Booking, {foreignKey: 'bookingId'});
            BookingSeat.belongsTo(models.Seat, {foreignKey: 'seatId'});
        }
    }

    BookingSeat.init({
        bookingId: { type: DataTypes.INTEGER, allowNull: false },
        seatId:    { type: DataTypes.INTEGER, allowNull: false },
    }, {
        sequelize,
        modelName: 'BookingSeat',
        tableName: 'booking_seats',
    });

    sequelize.models.BookingSeat = BookingSeat;

    return Booking;
};