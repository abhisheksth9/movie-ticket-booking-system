const express = require("express");
const router = express.Router();
const {protect, adminOnly} = require("../middleware/authMiddleware");

const {
    registerUser, loginUser,
    registerAdmin, loginAdmin,
    refreshToken,
    getUser, deleteUser, getAllUsers
} = require("../controllers/authController");

router.post('/admin/register', registerAdmin);
router.post('/admin/login', loginAdmin);

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/refresh', refreshToken);

router.get('/get/:id', protect, getUser);
router.get('/get',protect, getAllUsers) 
router.delete('/:id', protect, deleteUser);
module.exports = router;