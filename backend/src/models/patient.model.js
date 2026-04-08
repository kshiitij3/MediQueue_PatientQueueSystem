// models/patient.model.js
import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor" },
    queueNo: Number,
    name: String,
    age: Number,
    gender: String,
    deviceId: String,

    status: {
        type: String,
        enum: ["waiting", "in-progress", "completed"],
        default: "waiting"
    },

    step: {
        type: String,
        enum: ["form", "temperature", "heartrate", "done"],
        default: "form"
    }
}, { timestamps: true });

export const Patient = mongoose.model("Patient", patientSchema);
