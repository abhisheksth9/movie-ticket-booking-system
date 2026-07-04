'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('users', 'balance',{ 
      type: Sequelize.DECIMAL(10,2),
      default: 0.00,
      allowNull : false });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('users', 'balance');
  }
};
