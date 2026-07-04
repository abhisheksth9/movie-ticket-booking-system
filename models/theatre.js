'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
    class Theater extends Model {
        static associate(models) {
            Theater.hasMany(models.Seat,     { foreignKey: 'theaterId' });
            Theater.hasMany(models.Showtime, { foreignKey: 'theaterId' });
        }
    }

    Theater.init({
        name:       { type: DataTypes.STRING,  allowNull: false },
        location:   { type: DataTypes.STRING,  allowNull: false },
        totalSeats: { type: DataTypes.INTEGER, allowNull: false },
    }, {
        sequelize,
        modelName: 'Theater',
        tableName: 'theaters',
    });

    return Theater;
};