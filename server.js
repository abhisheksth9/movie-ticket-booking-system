require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require('socket.io');
const { v4: uuidv4 } = require("uuid");

const swaggerUi = require("swagger-ui-express");
const fs = require('fs');
const YAML = require('yaml')

const sequelize = require("./config/sequelize");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }});

//Swagger definition
const swaggerFile = fs.readFileSync('./swagger.yaml', 'utf-8');
const swaggerDocs = YAML.parse(swaggerFile);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true}));

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// Request Logger
app.use((req, res, next) => {
    req.requestId = uuidv4();
    req.startTime = Date.now();

    console.log(`[Request] [${new Date().toTimeString()}]`,{
        requestId: req.requestId,
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        body: req.method !== "GET" ? req.body : undefined,
    });

    res.setHeader("X-Request-ID", req.requestId);
    next();
});

// Socket.io
app.set('io', io); 
require('./socket')(io);

// Routes
const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theaterRoutes = require("./routes/theaterRoutes");
const showtimeRoutes = require("./routes/showtimeRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const walletRoutes = require("./routes/walletRoutes");

app.get("/", (req, res) => res.send("Home Page") )
app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/theaters", theaterRoutes);
app.use("/api/showtime", showtimeRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/wallet", walletRoutes);

// Response Handler
app.use((req, res, next) => {
    const originalJson = res.json.bind(res);
    const originalSend = res.send.bind(res);

    res.json = (body) => {
        res.locals.responseBody = body;
        res.setHeader("X-Response-Time", `${Date.now() - req.startTime}ms`);
        return originalJson(body);
    };

    res.send = (body) => {
        res.locals.responseBody = body;
        res.setHeader("X-Response-Time", `${Date.now() - req.startTime}ms`);
        return originalSend(body);
    };

    res.on("finish", () => {
        console.log(`[Response] [${new Date().toISOString()}]`,{
            requestId: req.requestId,
            method: req.method,
            url: req.originalUrl,
            statusCode: res.statusCode,
            durationMs: Date.now() - req.startTime,
            body: res.locals.responseBody,
        });
    });
    next();
})


// Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});


// Start Server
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