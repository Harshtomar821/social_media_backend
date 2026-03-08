import mongoose from "mongoose";
import argon2 from "argon2";

const userSchema = new mongoose.Schema({
  username: { type: String, required: true},

  email: { type: String, required: true, unique: true },


  passwordHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
},
    {
        timestamps: true,
    }

);

// Method to set passwordhash using argon2
userSchema.methods.setPassword = async function (password) {
    this.passwordHash = await argon2.hash(password);
};

// ynha or passowrd ko argon ki help se encrypt karke passwordhash mai store kar diya hai, aur validate password method me argon2 ki help se password ko verify kar rahe hai, isse security badh jati hai kyuki password ko hash karke store karte hai, agar database leak ho jata hai to bhi password safe rahta hai.

userSchema.methods.validatePassword = async function (password) {
    return await argon2.verify(this.passwordHash, password);
};

export default mongoose.model("User", userSchema);
