// src/server.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import app from "./app.js";
import { startCron } from "./utils/cron.js";

dotenv.config();

const port = Number(process.env.PORT) || 8001;

const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" }
});

app.set("io", io);

io.on("connection", (socket) => {
    socket.on("joinDoctorRoom", (doctorId) => {
        socket.join(doctorId);
    });

    socket.on("joinPatientRoom", (patientId) => {
        socket.join(patientId);
    });
});

mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log("MongoDB Connected");

    startCron();

    server.listen(port, () => {
        console.log(`Server running on port ${port}`);
    });
})
.catch((error) => {
    console.error("MongoDB connection failed:", error.message);
});

server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use. Update backend/.env or stop the process using that port.`);
        return;
    }

    console.error("Server failed to start:", error);
});
