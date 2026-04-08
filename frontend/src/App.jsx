// src/App.jsx
import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

const Login = lazy(() => import("./pages/Login"));
const DoctorDashboard = lazy(() => import("./pages/DoctorDashboard"));
const PatientKiosk = lazy(() => import("./pages/PatientKiosk"));
const SensorDisplay = lazy(() => import("./pages/SensorDisplay"));
const TVDisplay = lazy(() => import("./pages/TVDisplay"));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/doctor" element={<DoctorDashboard />} />
          <Route path="/kiosk" element={<PatientKiosk />} />
          <Route path="/kiosk/sensor/:patientId" element={<SensorDisplay />} />
          <Route path="/tv" element={<TVDisplay />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
