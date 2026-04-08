import express from "express";
import { Patient } from "../models/patient.model.js";

const router = express.Router();

router.delete("/reset", async (req, res) => {
    await Patient.deleteMany({});
    res.json({ message: "Reset done" });
});

export default router;
