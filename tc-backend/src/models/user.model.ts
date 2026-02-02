import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      minlength: 5,
      maxlength: 254,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please use a valid email address",
      ],
    },

    passwordHash: {
      type: String,
      required: true,
      select: false, // never return by default
      minlength: 60, // bcrypt hashes are usually 60 chars
    },

    // future use
    binanceApiKey: {
      type: String,
      trim: true,
      select: false, // sensitive
      minlength: 10,
    },

    binanceSecret: {
      type: String,
      trim: true,
      select: false, // very sensitive
      minlength: 10,
    },

    twoFAEnabled: {
      type: Boolean,
      default: false,
    },

    twoFASecret: {
      type: String,
      select: false, // sensitive
      minlength: 16,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const User = mongoose.model("User", userSchema);

export default User;