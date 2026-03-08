import joi from 'joi';

// Validation schema for user registration

// basically ye check karta hai ki username, email, password sahi format me hai ya nahi, aur required fields hai ya nahi. Agar validation fail hota hai to error throw karega, warna aage badhne dega.



// apan isko controller mai bhi likh skte hai, lekin alag file me rakhna better hota hai for separation of concerns. Isse code clean aur maintainable rehta hai.


export const registerSchema = joi.object({
    username: joi.string().alphanum().min(3).max(30).required(),
    email: joi.string().email().required(),
    password: joi.string().min(6).required(),
});

