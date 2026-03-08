import express from 'express';
import { registerSchema } from '../utils/validation.js';
import dotenv from 'dotenv';
dotenv.config();
import logger from '../utils/logger.js';
import { generateToken } from '../utils/token.js';
import User from '../models/user.js';
import RefreshToken from '../models/refreshToken.js';

export const registerUser = async (req, res) => {
    try {
        // Validate the request body against the registration schema
        const { error } = registerSchema.validate(req.body);
        if (error){ 
            logger.warn(`Validation error: ${error.details[0].message}`);
            return res.status(400).json({  success: false,  error: error.details[0].message });
        } 

        // If validation passes, proceed with user registration logic
        // For example, you can create a new user in the database here
        const { username, email, password } = req.body;  

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            logger.warn(`User already exists with email: ${email}`);
            return res.status(400).json({ success: false, error: 'User already exists' });
        }

        const user = new User({ username, email });

        // hash password using schema method
        await user.setPassword(password);

        await user.save();

        logger.info(`User registered successfully: ${email}`);

        //rfresg token and access token generate krna hai, access token short time ke liye hota hai aur refresh token long time ke liye hota hai, access token expire hone ke baad refresh token se naya access token generate karte hai, isse user ko baar baar login nahi karna padta hai. Access token me user ki id aur email hoti hai, jisse backend me user ko identify kar sakte hai. Refresh token me bhi user ki id hoti hai, jisse backend me refresh token ko verify kar sakte hai aur naya access token generate kar sakte hai. Access token ka expiry time short rakhna chahiye, jaise 15 minutes, aur refresh token ka expiry time long rakhna chahiye, jaise 7 days. Isse security bhi badh jati hai aur user experience bhi better hota hai.
        const { accessToken, refreshToken } = await generateToken(user);

        // need to store jwt token in cookie
        const cookieOptions = {
            httpOnly: true, // Prevents client-side JavaScript from accessing the cookie
            secure: process.env.NODE_ENV === 'production', // Ensures the cookie is sent over HTTPS in production
            sameSite: 'Strict', // Prevents the cookie from being sent with cross-site requests
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
        };

        res.cookie('accessToken', accessToken, cookieOptions);
        res.cookie('refreshToken', refreshToken, cookieOptions);

        res.status(201).json({ 
            success: true, 
            message: 'User registered successfully', 
            accessToken, 
            refreshToken 
        });

    } catch (err) {
        logger.error(`Error in registerUser: ${err.message}`);
        res.status(500).json({ success: false, error: 'Internal server error'});
    }
};