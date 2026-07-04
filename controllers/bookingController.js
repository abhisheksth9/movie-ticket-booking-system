const asyncHandler = require('express-async-handler');
const { Booking, Showtime, Seat, BookingSeat, User, WalletTransaction } = require('../models');
const { sequelize } = require('../models');
const { Op } = require('sequelize');
const { notify, notifyAdmin } = require('../utils/notify');

const createBooking = asyncHandler(async(req, res) => {
    const {showtimeId, seatIds, status} = req.body;

    if (!showtimeId || !Array.isArray(seatIds) || seatIds.length === 0) {
        res.status(400);
        throw new Error('ShowtimeId and seatIds required.');
    }

    const showtime = await Showtime.findByPk(showtimeId);
    if (!showtime) return res.status(404).json({ message: "Showtime not found"});

    const seats = await Seat.findAll({where: {id: seatIds}});

    if (seats.length !== seatIds.length) {
        return res.status(404).json({ message: "One or more seats not found"});
    }

    const alreadyBooked = await BookingSeat.findAll({
        include: [{
            model: Booking,
            where: {
                showtimeId,
                status: {[Op.ne]: 'cancelled'},
            },
            attributes: [],
        }],
        where: {
            seatId: { [Op.in]: seatIds},
        },
    });

    if(alreadyBooked.length > 0) {
        const bookedSeatIds = alreadyBooked.map(b => b.seatId);
        return res.status(400).json({
            message: "One or more seats are already booked",
            bookedSeatIds,
        });
    }

    const totalPrice = parseFloat(showtime.price) * seatIds.length;
    const user = await User.findByPk(req.user.id);
    const userBalance = parseFloat(user.balance);

    if (userBalance < totalPrice) {
        return res.status(400).json({
            message: "Insufficient Balance",
            requiredAmount: totalPrice,
            currentBalance: userBalance,
            shortfall: parseFloat((totalPrice - userBalance).toFixed(2)),
        });
    }

    const result = await sequelize.transaction(async(t) => {
        const balanceBefore = userBalance;
        const balanceAfter = parseFloat((userBalance - totalPrice).toFixed(2));

        await user.update({balance: balanceAfter}, {transaction: t});

        await WalletTransaction.create({
            userId: user.id,
            type: 'payment',
            amount: totalPrice,
            description: `Payment for ${seatIds.length} seat(s)`,
            balanceBefore,
            balanceAfter,
        }, {transaction: t});

        const booking = await Booking.create({
            userId: req.user.id,
            showtimeId, 
            status: 'confirmed',
            totalPrice,
        }, {transaction: t});

        await booking.addSeats(seats, {transaction: t});

        return booking;
    });

    const bookingWithSeats = await Booking.findByPk(result.id, {
        include: [{model: Seat, through: {attributes: []}, attributes: ['id', 'seatNumber', 'type'] }],
    });
    
    const io = req.app.get('io');

    notify(io, req.user.id, {
        type: 'booking_confirmed',
        message: `Your booking for ${seatIds.length} seat(s) has been confirmed!`,
        data: {
            bookingId: result.id,
            totalPrice: bookingWithSeats.totalPrice,
            seatIds: bookingWithSeats.Seats,
        },
    });

    notifyAdmin(io, {
        type: 'new_booking',
        message: `${req.user.name} booked ${seatIds.length} seat(s) for showtime #${showtimeId}`,
        data: {
            bookingId: result.id,
            userId: req.user.id,
            userName: req.user.name,
        },
    });

    res.status(201).json({
        message: 'Booking created successfully',
        booking: bookingWithSeats,
        amountDeducted: totalPrice,
        remainingBalance: parseFloat((parseFloat(req.user.balance) - totalPrice).toFixed(2)),
    });

});

const getAllBookings = asyncHandler(async(req, res) => {
    const bookings = await Booking.findAll({
        include: [{
            model: Seat,
            through: {attributes: []},
            attributes: ['id','seatNumber', 'type'],
        }],
    });
    res.status(200).json(bookings);
})

const getMyBookings = asyncHandler(async (req, res) => {
    const booking = await Booking.findAll({
        include: [{
            model: Seat,
            through: {attributes: []},
            attributes: ['id', 'seatNumber', 'type'],
        }],
    });

    if (booking.length === 0) {
        return res.status(404).json({ message: 'Booking not found' });
    }

    res.status(200).json(booking);
});

const cancelBooking = asyncHandler(async (req, res) => {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (booking.userId !== req.user.id) {
        return res.status(403).json({ message: "Not authorized to cancel this booking" });
    }

    if (booking.status === 'cancelled') {
        return res.status(400).json({ message: "Booking is already cancelled" });
    }

    await sequelize.transaction(async (t) => {
        const user          = await User.findByPk(req.user.id, { transaction: t });
        const balanceBefore = parseFloat(user.balance);
        const refundAmount  = parseFloat(booking.totalPrice);
        const balanceAfter  = parseFloat((balanceBefore + refundAmount).toFixed(2));

        await user.update(
            { balance: balanceAfter },
            { transaction: t }
        );

        await WalletTransaction.create({
            userId:        req.user.id,
            type:          'refund',
            amount:        refundAmount,
            description:   `Refund for cancelled booking #${booking.id}`,
            balanceBefore,
            balanceAfter,
        }, { transaction: t });

        await booking.update(
            { status: 'cancelled' },
            { transaction: t }
        );
    });

    const io = req.app.get('io');

    notify(io, req.user.id, {
        type: 'booking_cancelled',
        message: `Booking #${booking.id} cancelled. Rs ${booking.totalPrice} refunded`,
        data: {
            bookingId: booking.id,
            refundAmount: parseFloat(booking.totalPrice),
        },
    });

    res.json({
        message:         "Booking cancelled and amount refunded successfully",
        bookingId:       booking.id,
        refundedAmount:  parseFloat(booking.totalPrice),
    });
});

module.exports = {createBooking, getAllBookings, getMyBookings, cancelBooking}