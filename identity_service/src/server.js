import express from 'express';
import router from './routes/identity-service.js';
import { errorHandler } from './middleware/error_handler.js';
import { connectDB } from './lib/db_connect.js';
import logger from './utils/logger.js';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import Redis from 'ioredis';
import { RedisStore } from 'rate-limit-redis';

dotenv.config();


const redisClient = new Redis(process.env.REDIS_URL);


const app = express();
// basically helmet are used to set various http headers for security
app.use(helmet());
app.use(express.json());
app.use(cors({

    origin: 'http://localhost:3000', // Replace with your frontend URL
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // Allow cookies to be sent with requests
}));
// basically this middleware is used to log the incoming requests, it helps us to keep track of the requests and debug any issues that may arise.

app.use((req, res, next) => {
    logger.info(`Received ${req.method} request for ${req.url}`);
    next();
});


// Rate Limiting Middleware for perticular user not an api or endpoint
const rateLimiter = rateLimit({

  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

app.use(rateLimiter);

// ip based on sensitive endpoints like register and login , it is for api and endpoint based rate limiter, it is used to limit the number of request to perticular endpoint, it helps us to prevent any potential abuse of our API and keep our application running smoothly. For example, if a user tries to register more than 5 times in 10 minutes, it will block him for 10 minutes, it helps us to prevent any potential abuse of our API and keep our application running smoothly.

const SensitiveEndpointsLimiter =  rateLimit({
windowMs: 10 * 60 * 1000, // 10 minutes
max: 5, // Limit each IP to 5 requests per windowMs
message: 'Too many attempts, please try again after 10 minutes.',
standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
legacyHeaders: false, // Disable the `X-RateLimit-*` headers
// handler is used to log the ip of the user who send too many request and block him for 10 minutes
handler: (req, res) => {
    logger.warn(`Too many attempts from IP: ${req.ip} on endpoint: ${req.originalUrl}`);
    res.status(429).json({ message: 'Too many attempts, please try again after 10 minutes.' });
},
// store is used to store the number of request for each ip in redis, it helps us to keep track of the number of request and block the user if he send too many request

store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
}),
});

// apply this SensitiveEndpointsLimiter middleware to the register and login endpoint


// app.use('/api/auth', SensitiveEndpointsLimiter);
app.use('/api/auth', router);




// Connect to MongoDB
connectDB();

// Routes
app.use('/api/auth', router);

// Error handling middleware
app.use(errorHandler); 






const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    logger.info(`Identity Service is running on port ${PORT}`);
    console.log(`Identity Service is running on port : http://localhost:${PORT}`);
});
// unhandled promise
process.on('unhandledRejection', (reason, promise) => {
    logger.error(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
    // Application specific logging, throwing an error, or other logic here
});