import jwt from 'jsonwebtoken';
import env from 'dotenv';
import crypto from 'crypto';
import RefreshToken from '../models/refreshToken.js';

env.config();

// genrate access token and refresh token , having their email unique and id to identify the user and also set the expiry time for access token and refresh token or password ko bnha pr hi encrypt kar diya tha 
export const generateToken = async(user) => {

    const accessToken = jwt.sign(
        { id: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
    );

    // no user activity no move cursor than need to refresh token

    const refreshTokenValue = crypto.randomBytes(64).toString('hex');

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await RefreshToken.create({
        token: refreshTokenValue,
        user: user._id,
        expiresAt,
    });

    return { accessToken, refreshToken: refreshTokenValue };
};