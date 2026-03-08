import mongoose from 'mongoose';
import dotenv from 'dotenv';
import logger from '../utils/logger.js';
dotenv.config();
export const connectDB = async () => {
    try{
     await mongoose.connect(process.env.MONGODB_URI);
     logger.info('MongoDB connected successfully');
     console.log('MongoDB connected successfully');
    }catch(error){
        logger.error('Error connecting to MongoDB:', error);
        process.exit(1);
    }

    }