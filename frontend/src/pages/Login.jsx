// pages/Login.jsx
import { useState } from "react";
import { API } from "../services/api";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const nav = useNavigate();

  const handleSubmit = async () => {
    try {
      setError("");
      setMessage("");
      setIsSubmitting(true);

      if (mode === "register") {
        await API.post("/doctor/register", { name, email, password });
        setMessage("Doctor registered successfully. You can sign in now.");
        setMode("login");
        setPassword("");
        return;
      }

      const res = await API.post("/doctor/login", { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("doctorId", res.data.doctor._id);
      localStorage.setItem("doctorName", res.data.doctor.name);
      nav("/doctor");
    } catch (err) {
      setError(err.response?.data?.message || `${mode === "login" ? "Login" : "Registration"} failed`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(242,234,224,0.86),rgba(180,211,217,0.72),rgba(189,166,206,0.76))]" />
      <div className="absolute left-[-6rem] top-12 h-40 w-40 rounded-full bg-[#9B8EC7]/30 blur-3xl" />
      <div className="absolute bottom-10 right-[-4rem] h-56 w-56 rounded-full bg-[#B4D3D9]/45 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/50 bg-white/45 shadow-[0_30px_80px_rgba(68,56,95,0.18)] backdrop-blur-xl lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden bg-[#9B8EC7] px-10 py-12 text-[#F2EAE0] lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="mb-4 text-sm uppercase tracking-[0.35em] text-[#F2EAE0]/80">Mediqueue</p>
            <h1 className="max-w-md text-5xl leading-tight">
              Calm queue management for every care touchpoint.
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-[#F2EAE0]/80">
              One visual language for registration, consultation, and live patient flow.
            </p>
          </div>

          <div className="grid gap-3 text-sm">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
              Patient intake, doctor workspace, and display board all stay connected.
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
              Designed around your palette for a softer and more premium hospital UI.
            </div>
          </div>
        </section>

        <section className="bg-[#F2EAE0]/88 px-6 py-8 sm:px-8 sm:py-10">
          <div className="mb-6 flex rounded-full bg-white/70 p-1 shadow-inner">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === "login" ? "bg-[#9B8EC7] text-[#F2EAE0] shadow-md" : "text-[#6E6485]"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setMessage("");
              }}
              className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                mode === "register" ? "bg-[#9B8EC7] text-[#F2EAE0] shadow-md" : "text-[#6E6485]"
              }`}
            >
              Register
            </button>
          </div>

          <h2 className="text-3xl font-semibold text-[#44385F]">
            {mode === "login" ? "Doctor Login" : "Create Doctor Account"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#6E6485]">
            {mode === "login"
              ? "Sign in to monitor queue movement, alerts, and vitals."
              : "Create a doctor profile so patients can be attached to the right consultation flow."}
          </p>

          <div className="mt-8 space-y-4">
            {mode === "register" ? (
              <input
                className="w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none transition placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
                placeholder="Doctor name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            ) : null}

            <input
              className="w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none transition placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              className="w-full rounded-2xl border border-[#BDA6CE]/40 bg-white/80 px-4 py-3 text-[#44385F] outline-none transition placeholder:text-[#8A7DA3] focus:border-[#9B8EC7] focus:ring-2 focus:ring-[#9B8EC7]/20"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {message ? <p className="mt-4 rounded-2xl bg-[#B4D3D9]/45 px-4 py-3 text-sm text-[#44385F]">{message}</p> : null}
          {error ? <p className="mt-4 rounded-2xl bg-[#BDA6CE]/35 px-4 py-3 text-sm text-[#6D3E63]">{error}</p> : null}

          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="mt-6 w-full rounded-2xl bg-[#9B8EC7] px-4 py-3 text-sm font-semibold text-[#F2EAE0] shadow-[0_12px_24px_rgba(155,142,199,0.35)] transition hover:bg-[#8d7fc0] disabled:cursor-not-allowed disabled:bg-[#BDA6CE]"
          >
            {isSubmitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Login"
                : "Register"}
          </button>

          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <Link
              to="/kiosk"
              className="rounded-2xl border border-[#BDA6CE]/50 bg-white/60 px-4 py-3 text-center font-medium text-[#44385F] transition hover:bg-[#B4D3D9]/45"
            >
              Open Kiosk
            </Link>
            <Link
              to="/tv"
              className="rounded-2xl border border-[#BDA6CE]/50 bg-white/60 px-4 py-3 text-center font-medium text-[#44385F] transition hover:bg-[#B4D3D9]/45"
            >
              Open TV Display
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
