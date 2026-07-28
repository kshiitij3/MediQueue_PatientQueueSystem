# MediQueue

MediQueue is a smart healthcare queue management system that combines a web application, backend API, real-time updates, and ESP32-based sensor hardware. The project helps clinics register patients, assign queue numbers, collect basic vitals, and show live updates to doctors, patients, and queue displays.

## Project Summary

MediQueue is designed to reduce manual queue handling in clinics and hospitals. A patient is registered through the kiosk interface with a device ID. The ESP32 device then captures temperature using an MLX90614 infrared sensor and heart rate using an analog pulse sensor. These readings are sent to the backend, stored in the database, and shown on the doctor dashboard in real time.

The doctor dashboard allows doctors to monitor the patient queue, view temperature and heart-rate readings, receive alerts for abnormal values, and move the next ready patient into consultation. A separate TV display can show queue status publicly, while the patient sensor screen guides the patient through the temperature and heart-rate capture process.

## Main Features

- Patient registration with name, age, gender, doctor, and device ID.
- Automatic queue number generation.
- ESP32 hardware integration for temperature and heart-rate capture.
- Real-time vitals updates using Socket.IO.
- Doctor dashboard for queue control, vitals viewing, and alerts.
- Patient sensor display that guides the patient through each step.
- Public TV queue display for waiting areas.
- MongoDB storage for doctors, patients, and vitals.

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Recharts, Socket.IO Client
- Backend: Node.js, Express, MongoDB, Mongoose, Socket.IO
- Hardware: ESP32, MLX90614 temperature sensor, analog heart-rate sensor
- Communication: HTTP REST APIs and real-time WebSocket events

## Project Structure

```text
Mediqueue/
  backend/    Node.js API, database models, routes, controllers, Socket.IO server
  frontend/   React web app for doctors, kiosk, sensor display, and TV display
  hardware/   ESP32 Arduino firmware for sensor readings
```

## System Flow

1. A patient is registered from the kiosk with a matching ESP32 device ID.
2. The backend creates the patient and assigns a queue number.
3. The ESP32 posts the temperature reading to `/api/device/temperature`.
4. The backend stores the temperature and moves the patient to heart-rate mode.
5. The ESP32 posts the heart-rate reading to `/api/device/heartrate`.
6. The backend marks sensor capture as complete and emits live updates.
7. The doctor dashboard shows the patient vitals and enables the doctor to call the next ready patient.

## Getting Started

### Backend

```bash
cd backend
npm install
npm run dev
```

Create `backend/.env` with:

```env
PORT=8001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend uses the backend URL from `frontend/src/services/api.js` or Vite environment variables:

```env
VITE_SERVER_URL=http://localhost:8001
VITE_API_URL=http://localhost:8001/api
```

### Hardware

Open `hardware/mediqueue_esp32.ino` in the Arduino IDE and configure:

```cpp
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_BASE_URL = "http://YOUR_BACKEND_LAN_IP:8001";
const char* DEVICE_ID = "YOUR_DEVICE_ID";
```

The `DEVICE_ID` must exactly match the device ID entered while registering the patient in the kiosk.

## Hardware Sensors

- MLX90614 infrared temperature sensor
- Analog pulse sensor connected to ESP32 GPIO34

The ESP32 sends readings to the backend as JSON. If stable heart-rate samples are not detected, the current firmware can generate a fallback BPM value in the configured human range.

## API Endpoints Used By Hardware

```text
POST /api/device/temperature
POST /api/device/heartrate
```

Example temperature payload:

```json
{
  "deviceId": "87634521",
  "temperature": 98.6
}
```

Example heart-rate payload:

```json
{
  "deviceId": "87634521",
  "heartRate": 78,
  "isFinal": true
}
```

## Purpose

This project demonstrates how IoT hardware and a full-stack web application can work together to improve patient flow in a healthcare environment. It connects physical sensor readings with live queue management so clinic staff can track patients and vitals more efficiently.
