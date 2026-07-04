const express = require('express');
const { getAllShowtimes, getShowtimebyId, createShowtime, deleteShowtime } = require('../controllers/showtimeController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', getAllShowtimes);
router.get('/:id', getShowtimebyId);
router.post('/create', protect, adminOnly, createShowtime);
router.delete('/del/:id', protect, adminOnly, deleteShowtime)

module.exports = router;