const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { getAllBookings, getMyBookings, createBooking, cancelBooking } = require("../controllers/bookingController");

router.post('/',protect, createBooking);
router.get('/',protect, adminOnly, getAllBookings);
router.get('/my', getMyBookings);
router.put('/:id/cancel', protect, cancelBooking);

module.exports = router;