// utils/cron.js
import cron from "node-cron";
import { Patient } from "../models/patient.model.js";

export const startCron = () => {
    cron.schedule("0 0 * * *", async () => {
        await Patient.deleteMany({});
        console.log("Daily reset done");
    });
};