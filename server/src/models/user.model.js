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
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/** Compares a plaintext password against this user's stored hash. */
userSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", userSchema);
