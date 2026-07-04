require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require('socket.io');
const sequelize = require("./config/sequelize");
const {v4: uuidv4} = require("uuid");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', }});

app.use(express.json());
app.use(express.urlencoded({ extended: true}));

app.set('io', io);
 
require('./socket')(io);

const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theaterRoutes = require("./routes/theaterRoutes");
const showtimeRoutes = require("./routes/showtimeRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const walletRoutes = require("./routes/walletRoutes");

app.use((req, res, next) => {
    req.requestId = uuidv4();

    req.startTime = Date.now();

    console.log(`[Request] [${new Date().toTimeString()}]`,{
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl,
        ip: req.originalUrl,
        userAgent: req.headers["user-agent"],
        body: req.method !== "GET" ? req.body : undefined,
    });

    res.setHeader("X-Request-ID", req.requestId);

    next();
})

app.use((req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = (body) => {
        const duration = Date.now() - req.startTime;

        console.log(`[Response] [${new Date().toISOString()}]`,{
            requestId: req.requestId,
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: duration,
            body
        })

        res.setHeader("X-Response-Time", `${duration}ms`);

        return originalJson(body)
    }
    next();
})

app.get("/", (req, res) => res.send("Home Page") )
app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/theaters", theaterRoutes);
app.use("/api/showtime", showtimeRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/wallet", walletRoutes);

app.use((req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = (body) => {
        res._capturedBody = body;
        res.setHeader("X-Response-Time", `${Date.now() - req.startTime}ms`);
        return originalJson(body);
    }

    res.on("finish", () => {
        const duration = Date.now() - req.startTime;

        console.log(`[Response] [${new Date().toISOString()}]`,{
            requestId: req.requestId,
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: duration,
            body: res._capturedBody,
        })
    })
    next();
})

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

sequelize.authenticate()
    .then(() => {
        console.log("MySQL Connected");
        server.listen(process.env.PORT || 5000, () => {
            console.log(`Server running on Port ${process.env.PORT || 5000}`);
        });
    })
    .catch((err) => {
        console.error("Failed to connect to database: ",err.message);
        process.exit(1);
    });