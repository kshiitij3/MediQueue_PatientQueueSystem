// src/pages/TVDisplay.jsx
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API, SERVER_URL } from "../services/api";

const socket = io(SERVER_URL);

export default function TVDisplay() {
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [doctorId, setDoctorId] = useState(localStorage.getItem("doctorId") || "");
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState("");
  const lastAnnouncedPatientIdRef = useRef(null);
  const readyQueue = queue.filter((patient) => patient.status === "waiting" && patient.step === "done");

  const playBeep = () => {
    const audio = new Audio("/beep.mp3");

    return new Promise((resolve) => {
      const finish = () => {
        audio.removeEventListener("ended", finish);
        audio.removeEventListener("error", finish);
        resolve();
      };

      audio.addEventListener("ended", finish, { once: true });
      audio.addEventListener("error", finish, { once: true });

      audio.play().catch(() => {
        finish();
      });
    });
  };

  const speak = (num) => {
    const msg = new SpeechSynthesisUtterance(`Token number ${num}, please proceed to doctor`);
    window.speechSynthesis.speak(msg);
  };

  const announceCurrentToken = async (queueNo) => {
    await playBeep();
    speak(queueNo);
  };

  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const res = await API.get("/doctor");
        setDoctors(res.data);

        if (!doctorId && res.data.length) {
          const defaultDoctorId = res.data[0]._id;
          setDoctorId(defaultDoctorId);
          localStorage.setItem("doctorId", defaultDoctorId);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load doctors");
      }
    };

    loadDoctors();
  }, [doctorId]);

  useEffect(() => {
    if (!doctorId) {
      return;
    }

    const fetchQueue = async () => {
      try {
        const res = await API.get(`/patient/queue/public/${doctorId}`);
        setQueue(res.data);

        const active = res.data.find((patient) => patient.status === "in-progress") || null;
        setCurrent(active);
        lastAnnouncedPatientIdRef.current = active?._id || null;
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load queue");
      }
    };

    fetchQueue();
    socket.emit("joinDoctorRoom", doctorId);

    const handleQueueUpdated = (data) => {
      setQueue(data);
      const active = data.find((patient) => patient.status === "in-progress") || null;
      setCurrent(active);

      if (!active) {
        lastAnnouncedPatientIdRef.current = null;
        return;
      }

      if (lastAnnouncedPatientIdRef.current !== active._id) {
        lastAnnouncedPatientIdRef.current = active._id;
        announceCurrentToken(active.queueNo);
      }
    };

    socket.on("queueUpdated", handleQueueUpdated);

    return () => {
      socket.off("queueUpdated", handleQueueUpdated);
    };
  }, [doctorId]);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#BDA6CE_0%,#9B8EC7_30%,#44385F_100%)] px-4 py-8 text-[#F2EAE0]">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col justify-between rounded-[2.5rem] border border-white/15 bg-white/8 p-6 shadow-[0_28px_70px_rgba(34,26,55,0.3)] backdrop-blur-md">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-[#F2EAE0]/70">Live Display</p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">Now Serving</h1>
          </div>

          <div className="w-full max-w-md rounded-[1.75rem] border border-white/15 bg-white/10 p-4">
            <label className="mb-2 block text-sm text-[#F2EAE0]/80">Display queue for doctor</label>
            <select
              className="w-full rounded-2xl border border-white/15 bg-[#F2EAE0]/12 p-3 text-[#F2EAE0] outline-none"
              value={doctorId}
              onChange={(e) => {
                setDoctorId(e.target.value);
                localStorage.setItem("doctorId", e.target.value);
              }}
            >
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id} className="text-[#44385F]">
                  {doctor.name}
                </option>
              ))}
            </select>
            {error ? <p className="mt-2 text-sm text-[#F2EAE0]/85">{error}</p> : null}
          </div>
        </div>

        <div className="my-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="rounded-[2rem] border border-white/15 bg-white/10 p-6">
            <p className="text-sm uppercase tracking-[0.35em] text-[#F2EAE0]/65">Current Token</p>
            <div className="mt-6 text-center text-[7rem] font-semibold leading-none text-[#F2EAE0] drop-shadow-[0_10px_20px_rgba(0,0,0,0.2)] sm:text-[10rem]">
              {current ? current.queueNo : "--"}
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/15 bg-[#F2EAE0]/10 p-6">
              <h2 className="text-2xl font-semibold">Waiting Queue</h2>
            <div className="mt-6 flex flex-wrap gap-3">
              {readyQueue
                .slice(0, 5)
                .map((patient) => (
                  <span
                    key={patient._id}
                    className="rounded-full border border-white/15 bg-white/12 px-5 py-3 text-xl font-medium"
                  >
                    #{patient.queueNo}
                  </span>
                ))}
              {!readyQueue.length ? (
                <p className="text-sm text-[#F2EAE0]/75">No patients are ready for doctor yet.</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-black/10 px-5 py-4 text-center text-sm text-[#F2EAE0]/75">
          Quiet, readable display designed around your custom palette.
        </div>
      </div>
    </div>
  );
}
