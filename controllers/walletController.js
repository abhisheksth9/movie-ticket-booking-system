const asyncHandler = require('express-async-handler');
const { User, WalletTransaction } = require('../models');
const { sequelize } = require('../models');
const { notify, notifyAdmin } = require('../utils/notify');

const topUpWallet = asyncHandler(async(req, res) =>{
    const {userId, amount} = req.body;

    if (!userId || !amount || amount <=0 ) {
        res.status(400)
        throw new Error('Valid UserId and amount are required');
    }

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({message: "User Not found"});

    const result = await sequelize.transaction(async(t) => {
        const balanceBefore = parseFloat(user.balance);
        const balanceAfter  = parseFloat((balanceBefore + parseFloat(amount)).toFixed(2));

        await user.update({balance: balanceAfter}, {transaction: t});

        const record = await WalletTransaction.create({
            userId,
            type: 'topup',
            amount,
            description: `Wallet topped up with Rs. ${amount}`,
            balanceBefore,
            balanceAfter
        }, {transaction: t});

        return {user, record};
    });

    const io = req.app.get('io');

    notify(io, user.id, {
        type: 'balance_topup',
        message: `Rs. ${amount} has been added to your wallet`,
        data: {
            amount,
            balanceBefore: result.record.balanceBefore,
            balanceAfter:  result.record.balanceAfter,
        }
    })

    notifyAdmin(io, {
        type: 'wallet_topup',
        message: `Rs. ${amount} added to ${user.name}'s wallet`,
        data:    { userId, userName: user.name, amount }    
    })

    res.status(200).json({
        message: `Rs. ${amount} added to wallet Successfully`,
        userId: result.user.id,
        name: result.user.name,
        balanceBefore: result.record.balanceBefore,
        balanceAfter: result.record.balanceAfter,
    });
});

const getBalance = asyncHandler(async(req, res) => {
    const user = await User.findByPk(
        req.user.id, {
        attributes: ['id', 'name', 'email', 'balance'],
    });

    if (!user) return res.status(404).json({message: "User not found"});

    res.status(200).json({
        userId: user.id,
        name: user.name,
        balance: parseFloat(user.balance),
    });
});

const getTransactionHistory = asyncHandler(async(req, res) => {
    const transactions = await WalletTransaction.findAll({
        where: {userId: req.user.id},
        order: [['createdAt', 'DESC']],
        attributes: ['id', 'type', 'amount', 'description', 'balanceBefore', 'balanceAfter', 'createdAt'],
    });

    if (transactions.length === 0){
        return res.status(404).json({message: "No transaction found"});
    }
    res.status(200).json(transactions);
})

module.exports = {topUpWallet, getBalance, getTransactionHistory};