const asyncHandler = require('express-async-handler');
const {Movie} = require('../models');
const { notifyAdmin } = require('../utils/notify');

const getAllMovies = asyncHandler(async(req, res) => {
    const movies = await Movie.findAll();
    res.status(200).json(movies);
});

const getMovieById = asyncHandler(async(req, res) => {
    const movie = await Movie.findByPk(req.params.id);
    
    if (!movie) return res.status(404).json({message: "Movie not found"});

    res.status(200).json(movie);
})

const createMovie = asyncHandler(async(req, res) => {
    const {title, description, duration, genre, language} = req.body;

    if(!title || !duration) {
        res.status(400);
        throw new Error("title and duration required");
    }

    const movieExists = await Movie.findOne({where: {title}})
    if (movieExists) {
        res.status(400)
        throw new Error("Movie Already Exists")
    }

    const movie = await Movie.create({
        title,
        description,
        duration,
        genre,
        language
    });

    const io = req.app.get('io');

    notifyAdmin(io, {
        type: 'movie_created',
        message: `New movie added: "${movie.title}"`,
        data:    { movieId: movie.id, title: movie.title, duration: movie.duration }

    })
    res.status(201).json(movie);
})

const updateMovie = asyncHandler(async(req, res) => {
    const movie = await Movie.findByPk(req.params.id);

    if (!movie) return res.status(404).json({message: "Movie not found"});

    const {title, description, duration, genre, language } = req.body

    await movie.update({
        title:       title       || movie.title,
        description: description || movie.description,
        duration:    duration    || movie.duration,
        genre:       genre       || movie.genre,
        language:    language    || movie.language,
    });

    const io = req.app.get('io');

    notifyAdmin(io, {
        type: 'movie_updated',
        message: `Movie "${movie.title}" has been updated`,
        data:    { movieId: movie.id, title: movie.title }    
    });

    res.status(200).json(movie);
})

const deleteMovie = asyncHandler(async(req, res) => {
    const movie = await Movie.findByPk(req.params.id);

    if(!movie) return res.status(404).json({message: "Movie not found"});

    await movie.destroy();
    
    const io = req.app.get('io');

    notifyAdmin(io, {
        type:    'movie_deleted',
        message: `Movie "${movie.title}" has been deleted`,
        data:    { movieId: movie.id, title: movie.title }
    });

    await movie.destroy();
    res.status(200).json({message: "Movie deleted successfully"})
})

module.exports = {getAllMovies, getMovieById,createMovie, updateMovie, deleteMovie}