import { Patient } from "../models/patient.model.js";
import { Doctor } from "../models/doctor.model.js";
import { Vitals } from "../models/vitals.model.js";

const emitQueueUpdate = async (app, doctorId) => {
    const queue = await Patient.find({ doctor: doctorId }).sort({ queueNo: 1 });
    app.get("io").to(doctorId.toString()).emit("queueUpdated", queue);
    return queue;
};

export const createPatient = async (req, res) => {
    try {
        const { name, age, gender, deviceId, doctorId } = req.body;
        const resolvedDoctorId = req.user?._id || doctorId;

        if (!resolvedDoctorId) {
            return res.status(400).json({ message: "Doctor is required" });
        }

        if (!name || !age || !gender || !deviceId) {
            return res.status(400).json({ message: "Name, age, gender, and device ID are required" });
        }

        const doctor = await Doctor.findById(resolvedDoctorId);
        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const last = await Patient.findOne({ doctor: resolvedDoctorId }).sort({ queueNo: -1 });
        const queueNo = last ? last.queueNo + 1 : 1;

        const patient = await Patient.create({
            doctor: resolvedDoctorId,
            name,
            age: Number(age),
            gender,
            deviceId,
            queueNo,
            step: "temperature"
        });

        await emitQueueUpdate(req.app, resolvedDoctorId);

        res.status(201).json(patient);
    } catch (error) {
        res.status(500).json({ message: "Unable to create patient" });
    }
};

export const nextPatient = async (req, res) => {
    try {
        const nextReadyPatient = await Patient.findOne({
            doctor: req.user._id,
            status: "waiting",
            step: "done"
        }).sort({ queueNo: 1 });

        if (!nextReadyPatient) {
            return res.status(400).json({
                message: "No patient with completed sensor data is ready yet"
            });
        }

        await Patient.findOneAndUpdate(
            { doctor: req.user._id, status: "in-progress" },
            { status: "completed" }
        );

        const next = await Patient.findByIdAndUpdate(
            nextReadyPatient._id,
            { status: "in-progress" },
            { new: true }
        );

        const queue = await emitQueueUpdate(req.app, req.user._id);

        res.json({ nextPatient: next, queue });
    } catch (error) {
        res.status(500).json({ message: "Unable to advance queue" });
    }
};

export const getDoctorQueue = async (req, res) => {
    try {
        const queue = await Patient.find({ doctor: req.user._id }).sort({ queueNo: 1 });
        res.json(queue);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch queue" });
    }
};

export const getPublicQueue = async (req, res) => {
    try {
        const queue = await Patient.find({ doctor: req.params.doctorId })
            .select("queueNo name status step createdAt")
            .sort({ queueNo: 1 });

        res.json(queue);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch public queue" });
    }
};

export const getPatientProgress = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.patientId)
            .populate("doctor", "name email");

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        const latestVitals = await Vitals.findOne({ patient: patient._id }).sort({ createdAt: -1 });

        res.json({
            patient,
            vitals: latestVitals
        });
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch patient progress" });
    }
};
