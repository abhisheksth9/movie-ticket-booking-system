const jwt = require('jsonwebtoken');
const { User } = require('../models')
const asyncHandler = require('express-async-handler');

exports.protect = asyncHandler(async (req, res, next) => {    
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Not authorized, no token" });

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
        console.error(err.name);
        console.error(err.message);
        return res.status(401).json({ message: "Invalid or expired token" });
        console.log(err)
    }
    
    const user = await User.findByPk(decoded.id, {
        attributes: {exclude: ['password']}
    });

    if (!user) return res.status(401).json({ message: "User not found" });

    req.user = user;
    next();
});

exports.adminOnly = (req, res, next) => {
    if (req.user && req.user.role === 'admin'){
        next()
    }
    else {
        res.status(403).json({message: "Access Denied. Admin Only"});
    }
}