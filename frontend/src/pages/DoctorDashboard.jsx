// src/pages/DoctorDashboard.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import { API, SERVER_URL } from "../services/api";

import QueueList from "../components/QueueList";
import Alerts from "../components/Alerts";
import VitalsChart from "../components/VitalsChart";

const socket = io(SERVER_URL);

export default function DoctorDashboard() {
  const [queue, setQueue] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitals, setVitals] = useState([]);
  const [error, setError] = useState("");
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [isAdvancing, setIsAdvancing] = useState(false);

  const doctorId = localStorage.getItem("doctorId");
  const token = localStorage.getItem("token");
  const doctorName = localStorage.getItem("doctorName");
  const nav = useNavigate();
  const readyPatients = queue.filter((patient) => patient.status === "waiting" && patient.step === "done");

  const formatVital = (vital) => ({
    id: vital._id,
    timestamp: vital.updatedAt || vital.createdAt,
    time: new Date(vital.updatedAt || vital.createdAt).toLocaleTimeString(),
    temperature: vital.temperature,
    heartRate: vital.heartRate
  });

  const fetchVitals = async (patientId) => {
    try {
      const res = await API.get(`/patient/vitals/${patientId}`);

      setVitals(res.data.map(formatVital));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load vitals");
    }
  };

  const handleSelect = (patient) => {
    setSelectedPatient(patient);
    fetchVitals(patient._id);
  };

  const nextPatient = async () => {
    try {
      setIsAdvancing(true);
      setError("");
      await API.post("/patient/next", {}, {
        headers: { Authorization: token }
      });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to move to next patient");
    } finally {
      setIsAdvancing(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("doctorId");
    localStorage.removeItem("doctorName");
    nav("/");
  };

  useEffect(() => {
    if (!doctorId || !token) {
      nav("/");
      return;
    }

    const loadQueue = async () => {
      try {
        setError("");
        setIsLoadingQueue(true);
        const res = await API.get("/patient/queue", {
          headers: { Authorization: token }
        });
        setQueue(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load queue");
      } finally {
        setIsLoadingQueue(false);
      }
    };

    loadQueue();
    socket.emit("joinDoctorRoom", doctorId);

    const handleQueueUpdated = (data) => {
      setQueue(data);

      if (selectedPatient) {
        const updatedPatient = data.find((item) => item._id === selectedPatient._id);
        if (updatedPatient) {
          setSelectedPatient(updatedPatient);
        }
      }
    };

    const handleAlert = (data) => {
      setAlerts((prev) => [data, ...prev].slice(0, 10));
    };

    const handleVitalsUpdated = (data) => {
      if (!selectedPatient || data?.patientId !== selectedPatient._id || !data?.vitals) {
        return;
      }

      setVitals((prev) => {
        const nextPoint = formatVital(data.vitals);

        if (!prev.length) {
          return [nextPoint];
        }

        const last = prev[prev.length - 1];
        if (last.id && last.id === nextPoint.id) {
          const next = [...prev];
          next[next.length - 1] = nextPoint;
          return next;
        }

        return [...prev, nextPoint];
      });
    };

    const handleProgressUpdated = (data) => {
      if (!selectedPatient || data?.patientId !== selectedPatient._id || !data?.patient) {
        return;
      }

      setSelectedPatient(data.patient);
    };

    socket.on("queueUpdated", handleQueueUpdated);
    socket.on("alert", handleAlert);
    socket.on("patientVitalsUpdated", handleVitalsUpdated);
    socket.on("patientProgressUpdated", handleProgressUpdated);

    return () => {
      socket.off("queueUpdated", handleQueueUpdated);
      socket.off("alert", handleAlert);
      socket.off("patientVitalsUpdated", handleVitalsUpdated);
      socket.off("patientProgressUpdated", handleProgressUpdated);
    };
  }, [doctorId, token, nav, selectedPatient]);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#F2EAE0_0%,#EAE1EC_48%,#DDEBEE_100%)] px-4 py-6 text-[#44385F] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 overflow-hidden rounded-[2rem] border border-white/50 bg-white/50 shadow-[0_25px_60px_rgba(68,56,95,0.12)] backdrop-blur-xl">
          <div className="flex flex-col gap-5 bg-[linear-gradient(120deg,#9B8EC7,#BDA6CE,#B4D3D9)] px-6 py-6 text-[#F2EAE0] md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-[#F2EAE0]/75">Doctor Workspace</p>
              <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Patient Flow Dashboard</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#F2EAE0]/85">
                {doctorName ? `Signed in as Dr. ${doctorName}.` : "Manage queue, vitals, and alerts."} Track
                submissions, review vitals, and advance the consultation line with a single control panel.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={nextPatient}
                disabled={isAdvancing || !readyPatients.length}
                className="rounded-full bg-[#F2EAE0] px-5 py-3 text-sm font-semibold text-[#44385F] transition hover:bg-white disabled:cursor-not-allowed disabled:bg-[#E8DDEA]"
              >
                {isAdvancing ? "Updating..." : "Next Patient"}
              </button>

              <button
                onClick={logout}
                className="rounded-full border border-white/35 px-5 py-3 text-sm font-semibold text-[#F2EAE0] transition hover:bg-white/10"
              >
                Logout
              </button>
            </div>
          </div>

          {error ? (
            <div className="mx-6 mt-6 rounded-2xl border border-[#BDA6CE]/45 bg-[#F2EAE0] px-4 py-3 text-sm text-[#6D3E63]">
              {error}
            </div>
          ) : null}

          <div className="grid gap-6 p-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[1.75rem] border border-white/60 bg-[#F2EAE0]/85 p-5 shadow-[0_16px_35px_rgba(68,56,95,0.08)]">
              <h2 className="mb-4 text-xl font-semibold text-[#44385F]">Queue</h2>
              <p className="mb-4 text-sm text-[#6E6485]">
                Ready for doctor: {readyPatients.length}
              </p>
              {isLoadingQueue ? (
                <p className="text-sm text-[#6E6485]">Loading queue...</p>
              ) : (
                <QueueList
                  queue={queue}
                  onSelect={handleSelect}
                  selectedPatientId={selectedPatient?._id}
                />
              )}
            </div>

            <div className="rounded-[1.75rem] border border-white/60 bg-[#B4D3D9]/45 p-5 shadow-[0_16px_35px_rgba(68,56,95,0.08)]">
              <h2 className="mb-4 text-xl font-semibold text-[#44385F]">Alerts</h2>
              <Alerts alerts={alerts} />
            </div>
          </div>

          {selectedPatient ? (
            <div className="px-6 pb-6">
              <div className="rounded-[1.75rem] border border-white/60 bg-white/75 p-5 shadow-[0_16px_35px_rgba(68,56,95,0.08)]">
                <h2 className="text-xl font-semibold text-[#44385F]">Vitals for {selectedPatient.name}</h2>
                <p className="mt-2 text-sm text-[#6E6485]">
                  Queue #{selectedPatient.queueNo} | Status: {selectedPatient.status} | Step: {selectedPatient.step}
                </p>
                <div className="mt-5">
                  <VitalsChart data={vitals} />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
