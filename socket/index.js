const jwt = require('jsonwebtoken');
const { User } = require('../models');

module.exports = (io) => {
    io.use(async(socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
            if (!token) return next(new Error('No token provided'));

            const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
            const user = await User.findByPk(decoded.id, {
                attributes: {exclude: ['password']}
            });

            if (!user) return next(new Error('User not found'));
            
            socket.user = user;
            next();
        } catch(err){
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        console.log(`Socket connected: User ${socket.user.id} (${socket.user.name})`);

        socket.join(`user_${socket.user.id}`);
        console.log(`User ${socket.user.id} joined room: user_${socket.user.id}`);

        if (socket.user.role === 'admin') {
            socket.join('admin');
            console.log(`Admin ${socket.user.id} joined admin room`);
        }

        socket.emit('notification', {
            type: 'welcome',
            message: `Welcome back, ${socket.user.name}`,
        })

        socket.on('disconnect', () => {
            console.log(`Socket disconnected: User ${socket.user.id}`)
        })
    })

    io.to('admin').emit('message', {
        type:    'test',
        message: 'Test!',
    });
}