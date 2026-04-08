import express from "express";
import { addTemperature, addHeartRate } from "../controllers/device.controller.js";

const router = express.Router();

router.post("/temperature", addTemperature);
router.post("/heartrate", addHeartRate);

export default router;
