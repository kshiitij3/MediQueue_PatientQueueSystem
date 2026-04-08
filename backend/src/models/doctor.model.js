// models/doctor.model.js
import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String
}, { timestamps: true });

export const Doctor = mongoose.model("Doctor", doctorSchema);
