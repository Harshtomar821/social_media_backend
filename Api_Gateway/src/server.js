import env from 'dotenv';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/error_Handler.js';
import logger from './utils/logger.js';
import Redis from "ioredis";
import helmet from 'helmet';
import ratelimiter from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import proxy from 'express-http-proxy';

env.config();

const app = express()
app.use(helmet())
const Port = process.env.PORT || 3000;

const redisClient = new Redis(process.env.REDIS_URL);

app.use(cors())
app.use(express.json())
app.use(errorHandler)

const SensitiveEndpointsLimiter = ratelimiter({
windowMs: 10 * 60 * 1000, // 10 minutes
max: 100, // Limit each IP to 100 requests per windowMs
message: 'Too many attempts, please try again after 10 minutes.',
standardHeaders: true,
legacyHeaders: false,

handler: (req, res) => {
    logger.warn(`Too many attempts from IP: ${req.ip} on endpoint: ${req.originalUrl}`);
    res.status(429).json({ message: 'Too many attempts, please try again after 10 minutes.' });
},

store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
}),
});

app.use(SensitiveEndpointsLimiter);

// request logger
app.use((req, res, next) => {

    logger.info(`${req.method} ${req.originalUrl}`);
    logger.info(`Request Body: ${JSON.stringify(req.body)}`);
    next();
});

// create the proxy

const proxyOptions = {
    proxyReqPathResolver: (req) => {
        return req.originalUrl.replace(/^\/v1\/auth/, '/api/auth');
    },

    proxyErrorHandler: (err, res, next) => {
        logger.error(`Proxy error: ${err.message}`);
        res.status(500).json({ error: 'Proxy error' });
    }
};

app.use('/v1/auth/', proxy(process.env.IDENTITY_SERVICE_URL, proxyOptions));
// app.use('/v1/posts/', proxy(process.env.POST_SERVICE_URL, proxyOptions));

app.listen(Port, () => {
logger.info(`API Gateway is running on port ${Port}`);
console.log(`API Gateway is running on port : http://localhost:${Port}`);
logger.info(`identity service are running at port ${process.env.IDENTITY_SERVICE_URL}`);
logger.info(`Redis is running at ${process.env.REDIS_URL}`);
});