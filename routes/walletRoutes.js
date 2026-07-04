const express = require('express');
const { topUpWallet, getBalance, getTransactionHistory } = require('../controllers/walletController');
const {protect, adminOnly } = require('../middleware/authMiddleware');
const router = express.Router();

router.post('/topup',protect, adminOnly, topUpWallet);
router.get('/balance',protect, getBalance);
router.get('/history',protect, getTransactionHistory);

module.exports = router;