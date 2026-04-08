// pages/PatientKiosk.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../services/api";

export default function PatientKiosk() {
  const [form, setForm] = useState({
    name: "",
    age: "",
    gender: "",
    deviceId: "",
    doctorId: ""
  });
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(true);
  const nav = useNavigate();

  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const res = await API.get("/doctor");
        setDoctors(res.data);
        if (res.data.length) {
          setForm((prev) => ({ ...prev, doctorId: res.data[0]._id }));
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load doctors");
      } finally {
        setIsLoadingDoctors(false);
      }
    };

    loadDoctors();
  }, []);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async () => {
    try {
      setError("");
      setIsSubmitting(true);
      const res = await API.post("/patient/create", {
        ...form,
        age: Number(form.age)
      });

      setForm((prev) => ({
        ...prev,
        name: "",
        age: "",
        gender: "",
        deviceId: ""
      }));

      nav(`/kiosk/sensor/${res.data._id}?queue=${res.data.queueNo}`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit patient");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#F2EAE0_0%,#B4D3D9_60%,#BDA6CE_100%)] px-4 py-10">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-white/60 bg-white/45 shadow-[0_30px_70px_rgba(68,56,95,0.16)] backdrop-blur-xl lg:grid lg:grid-cols-[0.9fr_1.1fr]">
        <section className="bg-[#9B8EC7] px-8 py-10 text-[#F2EAE0]">
          <p className="text-xs uppercase tracking-[0.35em] text-[#F2EAE0]/75">Patient Check-In</p>
          <h1 className="mt-3 text-4xl leading-tight">Register a visit in a calm, guided flow.</h1>
          <p className="mt-5 text-sm leading-7 text-[#F2EAE0]/80">
            After registration, the patient is automatically moved to a dedicated sensor display with large live instructions.
          </p>

          <div className="mt-8 space-y-4">
            <div className="rounded-3xl border border-white/20 bg-white/10 p-5">
              Queue number is generated immediately and linked to the selected doctor.
            </div>
            <div className="rounded-3xl border border-white/20 bg-white/10 p-5">
              ESP32 temperature and heart-rate readings continue the visit automatically.
            </div>
          </div>
        </section>

        <section className="bg-[#F2EAE0]/90 px-6 py-8 sm:px-8 sm:py-10">
          <h2 className="text-2xl font-semibold text-[#44385F]">Patient Check-In Form</h2>
          <p className="mt-2 text-sm leading-6 text-[#6E6485]">
            Complete the patient details, then the kiosk will switch to the sensor guidance screen.
          </p>

          {error ? <div className="mt-5 rounded-2xl bg-[#BDA6CE]/30 px-4 py-3 text-sm text-[#6D3E63]">{error}</div> : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-[#44385F] sm:col-span-2">
              Doctor
              <select
                className="mt-2 w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                value={form.doctorId}
                disabled={isLoadingDoctors}
                onChange={(e) => setField("doctorId", e.target.value)}
              >
                {doctors.map((doctor) => (
                  <option key={doctor._id} value={doctor._id}>
                    {doctor.name} ({doctor.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-[#44385F]">
              Name
              <input
                className="mt-2 w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                placeholder="Patient name"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </label>

            <label className="text-sm font-medium text-[#44385F]">
              Age
              <input
                className="mt-2 w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                placeholder="Age"
                type="number"
                min="0"
                value={form.age}
                onChange={(e) => setField("age", e.target.value)}
              />
            </label>

            <label className="text-sm font-medium text-[#44385F]">
              Gender
              <select
                className="mt-2 w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                value={form.gender}
                onChange={(e) => setField("gender", e.target.value)}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>

            <label className="text-sm font-medium text-[#44385F]">
              Device ID
              <input
                className="mt-2 w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                placeholder="Device identifier"
                value={form.deviceId}
                onChange={(e) => setField("deviceId", e.target.value)}
              />
            </label>
          </div>

          <button
            onClick={submit}
            disabled={isSubmitting || isLoadingDoctors || !form.doctorId}
            className="mt-6 w-full rounded-2xl bg-[#9B8EC7] px-4 py-3 text-sm font-semibold text-[#F2EAE0] shadow-[0_12px_24px_rgba(155,142,199,0.35)] transition hover:bg-[#8d7fc0] disabled:cursor-not-allowed disabled:bg-[#BDA6CE]"
          >
            {isSubmitting ? "Submitting..." : "Start Smart Check-In"}
          </button>
        </section>
      </div>
    </div>
  );
}
