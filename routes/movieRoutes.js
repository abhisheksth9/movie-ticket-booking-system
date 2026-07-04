const express = require('express');
const { getAllMovies, getMovieById, createMovie, updateMovie, deleteMovie } = require('../controllers/movieController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', getAllMovies);
router.get('/get/:id', getMovieById);
router.post('/create', protect, adminOnly, createMovie)
router.put('/update/:id', protect, adminOnly, updateMovie)
router.delete('/del/:id', protect, adminOnly, deleteMovie)

module.exports = router;