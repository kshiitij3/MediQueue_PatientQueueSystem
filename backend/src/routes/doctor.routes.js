import express from "express";
import { register, login, listDoctors } from "../controllers/doctor.controller.js";

const router = express.Router();

router.get("/", listDoctors);
router.post("/register", register);
router.post("/login", login);

export default router;
