import { Patient } from "../models/patient.model.js";
import { Vitals } from "../models/vitals.model.js";

const TEMP_LIMIT = 100.4;
const HEART_RATE_LIMIT = 120;

const pickValue = (body, keys) => {
    for (const key of keys) {
        if (body[key] !== undefined && body[key] !== null && body[key] !== "") {
            return body[key];
        }
    }
    return undefined;
};

const toNumberOrNull = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
};

const toBoolean = (value, fallback = true) => {
    if (value === undefined || value === null || value === "") {
        return fallback;
    }

    if (typeof value === "boolean") {
        return value;
    }

    if (typeof value === "number") {
        return value !== 0;
    }

    const normalized = String(value).trim().toLowerCase();
    if (["true", "1", "yes"].includes(normalized)) {
        return true;
    }
    if (["false", "0", "no"].includes(normalized)) {
        return false;
    }

    return fallback;
};

const emitPatientState = async (req, patientId) => {
    const patient = await Patient.findById(patientId);
    if (!patient) {
        return null;
    }

    const queue = await Patient.find({ doctor: patient.doctor }).sort({ queueNo: 1 });
    req.app.get("io").to(patient.doctor.toString()).emit("queueUpdated", queue);
    return patient;
};

const emitVitalsUpdate = (req, patient, vitals) => {
    const io = req.app.get("io");
    const payload = {
        patientId: patient._id.toString(),
        doctorId: patient.doctor.toString(),
        vitals
    };

    io.to(patient.doctor.toString()).emit("patientVitalsUpdated", payload);
    io.to(patient._id.toString()).emit("patientVitalsUpdated", payload);
};

const emitProgressUpdate = async (req, patientId) => {
    const patient = await Patient.findById(patientId).populate("doctor", "name email");
    if (!patient) {
        return;
    }

    const vitals = await Vitals.findOne({ patient: patient._id }).sort({ createdAt: -1 });
    const io = req.app.get("io");
    const payload = {
        patientId: patient._id.toString(),
        patient,
        vitals
    };

    io.to(patient.doctor._id.toString()).emit("patientProgressUpdated", payload);
    io.to(patient._id.toString()).emit("patientProgressUpdated", payload);
};

export const addTemperature = async (req, res) => {
    try {
        const deviceId = pickValue(req.body, ["deviceId", "deviceID", "device_id"]);
        const rawTemperature = pickValue(req.body, ["temperature", "temp", "bodyTemp", "body_temp"]);
        const temperature = toNumberOrNull(rawTemperature);

        if (!deviceId || temperature === null) {
            return res.status(400).json({
                message: "Device ID and numeric temperature are required",
                expected: {
                    deviceId: "ESP32 device id",
                    temperature: "number in deg F"
                }
            });
        }

        const patient = await Patient.findOne({ deviceId, step: "temperature", status: "waiting" });
        if (!patient) {
            return res.status(404).json({ message: "No patient waiting for temperature on this device" });
        }

        const vitals = await Vitals.create({ patient: patient._id, temperature });
        emitVitalsUpdate(req, patient, vitals);

        if (temperature > TEMP_LIMIT) {
            req.app.get("io").to(patient.doctor.toString()).emit("alert", {
                patientId: patient._id,
                patientName: patient.name,
                type: "temperature",
                value: temperature
            });
        }

        await Patient.findByIdAndUpdate(patient._id, { step: "heartrate" });
        await emitPatientState(req, patient._id);
        await emitProgressUpdate(req, patient._id);

        res.json({ ok: true, step: "heartrate", vitals });
    } catch (error) {
        res.status(500).json({ message: "Unable to store temperature" });
    }
};

export const addHeartRate = async (req, res) => {
    try {
        const deviceId = pickValue(req.body, ["deviceId", "deviceID", "device_id"]);
        const rawHeartRate = pickValue(req.body, ["heartRate", "heart_rate", "bpm", "pulse"]);
        const heartRate = toNumberOrNull(rawHeartRate);
        const isFinal = toBoolean(pickValue(req.body, ["isFinal", "final", "done"]), true);

        if (!deviceId || heartRate === null) {
            return res.status(400).json({
                message: "Device ID and numeric heart rate are required",
                expected: {
                    deviceId: "ESP32 device id",
                    heartRate: "number in bpm",
                    isFinal: "true/false (optional, default true)"
                }
            });
        }

        const patient = await Patient.findOne({ deviceId, step: "heartrate", status: "waiting" });
        if (!patient) {
            return res.status(404).json({ message: "No patient waiting for heart rate on this device" });
        }

        const latestVitals = await Vitals.findOne({ patient: patient._id }).sort({ createdAt: -1 });
        if (latestVitals) {
            latestVitals.heartRate = heartRate;
            await latestVitals.save();
        } else {
            await Vitals.create({ patient: patient._id, heartRate });
        }

        const refreshedVitals = await Vitals.findOne({ patient: patient._id }).sort({ createdAt: -1 });
        emitVitalsUpdate(req, patient, refreshedVitals);

        if (heartRate > HEART_RATE_LIMIT) {
            req.app.get("io").to(patient.doctor.toString()).emit("alert", {
                patientId: patient._id,
                patientName: patient.name,
                type: "heartRate",
                value: heartRate
            });
        }

        if (isFinal) {
            await Patient.findByIdAndUpdate(patient._id, { step: "done" });
        }

        await emitPatientState(req, patient._id);
        await emitProgressUpdate(req, patient._id);

        res.json({ ok: true, step: isFinal ? "done" : "heartrate", vitals: refreshedVitals });
    } catch (error) {
        res.status(500).json({ message: "Unable to store heart rate" });
    }
};
