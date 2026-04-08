import { Doctor } from "../models/doctor.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email, and password are required" });
        }

        const existingDoctor = await Doctor.findOne({ email });
        if (existingDoctor) {
            return res.status(409).json({ message: "Doctor already exists" });
        }

        const hash = await bcrypt.hash(password, 10);
        const doc = await Doctor.create({ name, email, password: hash });

        res.status(201).json({
            doctor: {
                _id: doc._id,
                name: doc.name,
                email: doc.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Unable to register doctor" });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const doc = await Doctor.findOne({ email });
        if (!doc) {
            return res.status(404).json({ message: "Doctor not found" });
        }

        const ok = await bcrypt.compare(password, doc.password);
        if (!ok) return res.status(400).json({ message: "Wrong password" });

        const token = jwt.sign({ _id: doc._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

        res.json({
            token,
            doctor: {
                _id: doc._id,
                name: doc.name,
                email: doc.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: "Unable to login" });
    }
};

export const listDoctors = async (req, res) => {
    try {
        const doctors = await Doctor.find({}, { name: 1, email: 1 }).sort({ name: 1 });
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: "Unable to fetch doctors" });
    }
};
