import express from "express";
import {
    createPatient,
    nextPatient,
    getDoctorQueue,
    getPublicQueue,
    getPatientProgress
} from "../controllers/patient.controller.js";
import { verifyDoctor } from "../middleware/auth.middleware.js";
import { Vitals } from "../models/vitals.model.js";
const router = express.Router();

router.post("/create", createPatient);
router.post("/next", verifyDoctor, nextPatient);
router.get("/queue", verifyDoctor, getDoctorQueue);
router.get("/queue/public/:doctorId", getPublicQueue);
router.get("/progress/:patientId", getPatientProgress);
router.get("/vitals/:patientId", async (req, res) => {
    const data = await Vitals.find({
        patient: req.params.patientId
    }).sort({ createdAt: 1 });

    res.json(data);
});
export default router;
