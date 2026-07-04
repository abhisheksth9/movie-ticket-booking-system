const notify = (io, userId, data) => {
    io.to(`user_${userId}`).emit('notification', {
        ...data,
        timestamp: new Date(),
        });
};

const notifyAdmin = (io, data) => {
    io.to('admin').emit('notification', {
        ...data,
        timestamp: new Date(),
    })
}

module.exports = {notify, notifyAdmin};