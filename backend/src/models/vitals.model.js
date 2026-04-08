// models/vitals.model.js
import mongoose from "mongoose";

const vitalsSchema = new mongoose.Schema({
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient" },
    temperature: Number,
    heartRate: Number
}, { timestamps: true });

export const Vitals = mongoose.model("Vitals", vitalsSchema);