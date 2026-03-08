import express from 'express';
import { registerUser } from '../controllers/identity_controller.js';

const router = express.Router();
express.json(); // Middleware to parse JSON bodies


// Route for user registration
router.post('/register', registerUser);


export default router;