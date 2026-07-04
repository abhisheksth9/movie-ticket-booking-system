const express = require("express");
const { getAllTheaters, getTheaterById, createTheater, getSeats } = require("../controllers/theaterController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const router = express.Router();

router.get("/", getAllTheaters)
router.get("/:id", getTheaterById)
router.post("/create", protect, adminOnly, createTheater)
router.get("/:id/seats", protect, adminOnly, getSeats);

module.exports = router;