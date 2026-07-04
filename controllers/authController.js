const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const asyncHandler = require("express-async-handler");
const { User } = require("../models");
const { notify, notifyAdmin } = require("../utils/notify");

const generateAccessToken = (id) => {
    return jwt.sign({ id }, process.env.ACCESS_TOKEN_SECRET, {expiresIn: process.env.ACCESS_TOKEN_EXPIRY}); 
};

const generateRefreshToken = (id) => {
    return jwt.sign({ id }, process.env.REFRESH_TOKEN_SECRET, {expiresIn: process.env.REFRESH_TOKEN_EXPIRY});
};

const registerAdmin = asyncHandler(async (req, res) => {
    const { name, email, password} = req.body;

    if (!name || !email || !password) {
        res.status(400);
        throw new Error("Please add credentials");
    }

    const userExists = await User.findOne({where: {email}});
    if (userExists) {
        res.status(400);
        throw new Error("Email already exists");
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({name, email, password:hashedPassword, role:'admin'});

    const io = req.app.get('io');

    notifyAdmin(io, {
        type: 'admin_registered',
        message: 'New Admin Registered'
    })

    res.status(201).json({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        accessToken: generateAccessToken(admin.id),
        refreshToken: generateRefreshToken(admin.id),
    });
});

const loginAdmin = asyncHandler(async (req, res) => {
    const { email, password} = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Please add credentials");
    }

    const admin = await User.findOne({ where: {email, role: 'admin'}});
    if(!admin) {
        res.status(403);
        throw new Error("Not an admin account");
    }

    if (!(await bcrypt.compare(password, admin.password))){
        res.status(400);
        throw new Error("Invalid Credentials");
    }

    const io = req.app.get('io');

    notifyAdmin(io, {
        type: 'admin_login',
        message: 'Admin Logged in'
    })

    res.json({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        accessToken: generateAccessToken(admin.id),
        refreshToken: generateRefreshToken(admin.id),
    })
    
})

const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        res.status(400);
        throw new Error("Please add credentials");
    }

    const userExists = await User.findOne({where : {email}});
    if (userExists) {
        res.status(400);
        throw new Error("User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({name, email, password: hashedPassword, role:'user'});

    const io = req.app.get('io');

    notify(io, user.id, {
        type: 'user_register',
        message: `New User ${user.id} registered.`
    })

    notifyAdmin(io, {
        type: 'new_user',
        message: `New user has been created.`
    })

    res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessToken: generateAccessToken(user.id),
        refreshToken: generateRefreshToken(user.id),
    });
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        res.status(400);
        throw new Error("Please add credentials");
    }

    const user = await User.findOne({where: {email, role: 'user'}});
    if(!user) {
        res.status(403);
        throw new Error("Not a user account");
    }

    if (! (await bcrypt.compare(password, user.password))) {
        res.status(400);
        throw new Error("Invalid Credentials");
    }

    const io = req.app.get('io');
    notify(io, user.id, {
        type: 'user_login',
        message: `User ${user.id} Logged in`,
    })

    notifyAdmin(io, {
        type: 'new_user',
        message: `New user:${user.id} just logged in`
    });

    res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessToken: generateAccessToken(user.id),
        refreshToken: generateRefreshToken(user.id),
    });
});

const refreshToken = asyncHandler(async (req, res) => {
    const { token } = req.body;

    if (!token) return res.status(401).json({message: "No refresh token provided"});

    let decoded;
    try{
        decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET); //use of this line?
    } catch (err) {
        return res.status(403).json({ message: "Invalid or expired Refresh Token"})
    }

    const user = await User.findByPk(decoded.id);
    if (!user) return res.status(401).json({message: "User not found"});

    res.json({ accessToken: generateAccessToken(user.id)})
})

const getUser = asyncHandler(async (req, res) => {
    const user = await User.findByPk(req.params.id, {
        attributes: { exclude: ['password'] }
    });
    if (!user) return res.status(404).json({ message: "User Not Found" });
    res.status(200).json(user);
});

const getAllUsers = asyncHandler(async(req, res) =>{
    const users = await User.findAll({
        attributes: {exclude: ['password']}
    });

    res.status(200).json(users)
})

const deleteUser = asyncHandler(async (req, res) => {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const io = req.app.get('io');

    notifyAdmin(io, {
        type: 'user_deleted',
        message: `User ${user.id} deleted` 
    })

    await user.destroy();
    res.json({ message: "User deleted successfully" });
});

module.exports = { 
    registerUser, loginUser, refreshToken, getUser, getAllUsers, deleteUser,loginAdmin, registerAdmin
};