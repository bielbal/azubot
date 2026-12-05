import { model, Schema } from "mongoose";

const userSchema = new Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
  },
  staff: {
    type: Boolean,
    default: false,
  },
  coins: {
    type: Number,
    default: 0,
    index: true,
  },
  lastDaily: {
    type: Date,
    default: null,
  },
});

export const userModel = model("user", userSchema);
