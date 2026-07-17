import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // `sparse` even though it's required now - protects the unique index
    // from colliding on any pre-existing users saved before this field
    // existed (they'd otherwise all violate uniqueness on a shared `null`).
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      unique: true,
      sparse: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 5,
      select: false,
    },
    // Set whenever the password changes (see `userSchema.pre("save")` below).
    // `protect` (auth.middleware.js) rejects any JWT issued before this
    // timestamp - the actual mechanism behind "logout from other devices",
    // since JWTs are otherwise stateless and can't be revoked individually.
    passwordChangedAt: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

// Hash the password before saving, but only when it's new/changed - so
// re-saving a user for unrelated fields doesn't re-hash an already-hashed
// password.
//
// NOTE: Mongoose 9's pre/post save hooks are promise-based only - there's
// no `next` callback passed in anymore. Just return (or let the async
// function resolve) instead of calling `next()`.
userSchema.pre("save", async function hashPassword() {
  //To avoid unnecessarily re-hashing the password when updating other fields (like name or email)
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);

  // Covers every path that changes a password (profile update, forgot-password
  // reset) in one place, instead of each controller remembering to set this
  // itself. Skipped on initial creation - a brand new account has no prior
  // session to invalidate, and "changed" shouldn't describe the first set.
  
  
  // isNew is a Mongoose property
  if (!this.isNew) {
    this.passwordChangedAt = new Date();
  }
});

/** Compares a plaintext password against this user's stored hash. */
userSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", userSchema);
