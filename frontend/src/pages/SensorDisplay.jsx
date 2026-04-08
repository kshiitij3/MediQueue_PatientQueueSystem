// src/pages/SensorDisplay.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { io } from "socket.io-client";
import { API, SERVER_URL } from "../services/api";

const socket = io(SERVER_URL);

const sensorGlow = {
  temperature: "shadow-[0_0_0_18px_rgba(180,211,217,0.12),0_0_60px_rgba(180,211,217,0.35)]",
  heartrate: "shadow-[0_0_0_18px_rgba(155,142,199,0.14),0_0_60px_rgba(155,142,199,0.4)]",
  done: "shadow-[0_0_0_18px_rgba(189,166,206,0.14),0_0_60px_rgba(189,166,206,0.4)]"
};

const mergeLatestVitals = (currentVitals, incomingVitals) => {
  if (!incomingVitals) {
    return currentVitals;
  }

  return {
    ...currentVitals,
    ...incomingVitals
  };
};

export default function SensorDisplay() {
  const { patientId } = useParams();
  const [searchParams] = useSearchParams();
  const nav = useNavigate();
  const queue = searchParams.get("queue");

  const [patient, setPatient] = useState(null);
  const [latestVitals, setLatestVitals] = useState(null);
  const [error, setError] = useState("");
  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    if (!patientId) {
      nav("/kiosk");
      return;
    }

    let isCancelled = false;

    const pollProgress = async () => {
      try {
        setError("");
        setIsPolling(true);
        const res = await API.get(`/patient/progress/${patientId}`);
        if (isCancelled) {
          return;
        }

        setPatient(res.data.patient);
        setLatestVitals((currentVitals) => mergeLatestVitals(currentVitals, res.data.vitals));
      } catch (err) {
        if (!isCancelled) {
          setError(err.response?.data?.message || "Unable to fetch patient progress");
        }
      } finally {
        if (!isCancelled) {
          setIsPolling(false);
        }
      }
    };

    pollProgress();
    socket.emit("joinPatientRoom", patientId);

    const handleProgressUpdated = (data) => {
      if (data?.patientId !== patientId) {
        return;
      }

      setPatient(data.patient);
      setLatestVitals((currentVitals) => mergeLatestVitals(currentVitals, data.vitals));
      setError("");
      setIsPolling(false);
    };

    const handleVitalsUpdated = (data) => {
      if (data?.patientId !== patientId) {
        return;
      }

      if (data.vitals) {
        setLatestVitals((currentVitals) => mergeLatestVitals(currentVitals, data.vitals));
      }
    };

    socket.on("patientProgressUpdated", handleProgressUpdated);
    socket.on("patientVitalsUpdated", handleVitalsUpdated);

    const intervalId = setInterval(pollProgress, 8000);

    return () => {
      isCancelled = true;
      clearInterval(intervalId);
      socket.off("patientProgressUpdated", handleProgressUpdated);
      socket.off("patientVitalsUpdated", handleVitalsUpdated);
    };
  }, [patientId, nav]);

  const stage = useMemo(() => {
    if (!patient) {
      return {
        mode: "temperature",
        title: "Preparing Sensor Guidance",
        subtitle: "Loading patient session...",
        hint: "Please wait while the kiosk syncs with the database.",
        valueLabel: "Queue",
        value: queue || "--"
      };
    }

    if (patient.step === "temperature") {
      return {
        mode: "temperature",
        title: "Stand In Front Of The Temperature Sensor",
        subtitle: "Hold still for a moment so the infrared reading can be captured.",
        hint: latestVitals?.temperature != null
          ? `Temperature captured: ${latestVitals.temperature} deg F`
          : "The screen will update automatically as soon as the sensor posts the reading.",
        valueLabel: "Queue",
        value: queue || patient.queueNo
      };
    }

    if (patient.step === "heartrate") {
      return {
        mode: "heartrate",
        title: "Place Your Wrist On The Heart Sensor",
        subtitle: "Keep your wrist steady until your pulse reading appears.",
        hint: latestVitals?.heartRate != null
          ? `Heart rate captured: ${latestVitals.heartRate} bpm`
          : `Temperature captured: ${latestVitals?.temperature ?? "--"} deg F`,
        valueLabel: "Heart Rate",
        value: latestVitals?.heartRate != null ? `${latestVitals.heartRate}` : "--"
      };
    }

    return {
      mode: "done",
      title: "Vitals Capture Complete",
      subtitle: "Your readings have been saved and sent to the doctor dashboard.",
      hint: `Temperature ${latestVitals?.temperature ?? "--"} deg F | Heart rate ${latestVitals?.heartRate ?? "--"} bpm`,
      valueLabel: "Queue",
      value: queue || patient.queueNo
    };
  }, [patient, latestVitals, queue]);

  const indicatorClass = patient?.step === "heartrate"
    ? "before:bg-[#9B8EC7]"
    : patient?.step === "done"
      ? "before:bg-[#BDA6CE]"
      : "before:bg-[#B4D3D9]";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#F2EAE0_0%,#E6EEF0_30%,#BDA6CE_62%,#9B8EC7_100%)] px-4 py-6 text-[#44385F]">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-6xl flex-col justify-between rounded-[2.5rem] border border-white/60 bg-white/30 p-6 shadow-[0_28px_90px_rgba(68,56,95,0.2)] backdrop-blur-xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.38em] text-[#6E6485]">Sensor Guidance</p>
            <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">{stage.title}</h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-[#5D5375]">{stage.subtitle}</p>
          </div>

          <div className="rounded-[1.75rem] border border-white/60 bg-[#F2EAE0]/70 px-5 py-4 text-right">
            <div className="text-xs uppercase tracking-[0.35em] text-[#6E6485]">Patient</div>
            <div className="mt-2 text-2xl font-semibold">{patient?.name || "Loading"}</div>
            <div className="mt-2 text-sm text-[#6E6485]">
              {queue || patient?.queueNo ? `Queue #${queue || patient?.queueNo}` : "Queue pending"}
            </div>
          </div>
        </div>

        <div className="grid gap-8 py-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="relative overflow-hidden rounded-[2.25rem] border border-white/60 bg-[linear-gradient(160deg,rgba(242,234,224,0.92),rgba(180,211,217,0.45),rgba(189,166,206,0.4))] px-6 py-8 shadow-[0_18px_45px_rgba(68,56,95,0.12)]">
            <div className="absolute right-6 top-6 rounded-full bg-white/60 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#6E6485]">
              {isPolling ? "Live Sync" : "Waiting"}
            </div>

            <div className="mt-6 flex flex-col items-center text-center">
              <div className={`relative flex h-56 w-56 items-center justify-center rounded-full bg-white/55 before:absolute before:inset-4 before:rounded-full before:content-[''] ${indicatorClass} animate-pulse ${sensorGlow[stage.mode]}`}>
                <div className="relative z-10 flex h-36 w-36 items-center justify-center rounded-full bg-white/90 text-5xl font-semibold text-[#44385F]">
                  {stage.value}
                </div>
              </div>

              <div className="mt-8 text-sm uppercase tracking-[0.35em] text-[#6E6485]">{stage.valueLabel}</div>
              <div className="mt-4 max-w-2xl text-2xl leading-10 text-[#4F4569] sm:text-3xl">
                {stage.hint}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-[1.5rem] border border-white/60 bg-white/55 px-5 py-4">
                <div className="text-xs uppercase tracking-[0.3em] text-[#6E6485]">Temperature</div>
                <div className="mt-3 text-3xl font-semibold text-[#44385F]">
                  {latestVitals?.temperature != null ? `${latestVitals.temperature} deg F` : "--"}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-white/60 bg-white/55 px-5 py-4">
                <div className="text-xs uppercase tracking-[0.3em] text-[#6E6485]">Heart Rate</div>
                <div className="mt-3 text-3xl font-semibold text-[#44385F]">
                  {latestVitals?.heartRate != null ? `${latestVitals.heartRate} bpm` : "--"}
                </div>
              </div>
            </div>

            {[
              {
                title: "1. Register",
                detail: "Patient details are captured and a queue number is generated.",
                complete: Boolean(patient)
              },
              {
                title: "2. Temperature",
                detail: "The patient stands in front of the MLX90614 temperature sensor.",
                complete: patient?.step === "heartrate" || patient?.step === "done"
              },
              {
                title: "3. Heart Rate",
                detail: "The patient places their wrist on the heart sensor for pulse capture.",
                complete: patient?.step === "done"
              },
              {
                title: "4. Doctor Ready",
                detail: "Vitals are linked to the visit and shown on the dashboard for analysis.",
                complete: patient?.step === "done"
              }
            ].map((item) => (
              <div
                key={item.title}
                className={`rounded-[1.5rem] border px-5 py-4 ${
                  item.complete
                    ? "border-[#9B8EC7]/35 bg-[#BDA6CE]/24"
                    : "border-white/60 bg-white/55"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold">{item.title}</h2>
                    <p className="mt-1 text-sm leading-6 text-[#6E6485]">{item.detail}</p>
                  </div>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${
                    item.complete ? "bg-[#9B8EC7] text-[#F2EAE0]" : "bg-[#F2EAE0] text-[#6E6485]"
                  }`}>
                    {item.complete ? "OK" : "..."}
                  </div>
                </div>
              </div>
            ))}

            {error ? (
              <div className="rounded-[1.5rem] border border-[#BDA6CE]/40 bg-[#F2EAE0]/80 px-5 py-4 text-sm text-[#6D3E63]">
                {error}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-[1.75rem] border border-white/60 bg-white/40 px-5 py-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div>
            <div className="text-sm font-semibold">Device ID: {patient?.deviceId || "--"}</div>
            <div className="mt-1 text-sm text-[#6E6485]">
              This screen updates automatically when the ESP32 posts temperature and heart-rate readings.
            </div>
          </div>

          {patient?.step === "done" ? (
            <button
              onClick={() => nav("/kiosk")}
              className="rounded-full bg-[#9B8EC7] px-5 py-3 text-sm font-semibold text-[#F2EAE0] transition hover:bg-[#8d7fc0]"
            >
              Start New Patient
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
