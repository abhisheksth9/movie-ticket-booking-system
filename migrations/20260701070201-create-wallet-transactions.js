'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('wallet_transactions', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {model: 'users', key:'id'},
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.ENUM('topup', 'payment','refund'),
        allowNull:false,
      },
      amount: {
        type: Sequelize.DECIMAL(10,2),
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      balanceBefore: {
        type: Sequelize.DECIMAL(10,2),
        allowNull: false,
      },
      balanceAfter: {
        type: Sequelize.DECIMAL(10,2),
        allowNull: false,
      },
      createdAt: {type: Sequelize.DATE, allowNull: false},
      updatedAt: {type: Sequelize.DATE, allowNull: false}
       });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('users');
  }
};
