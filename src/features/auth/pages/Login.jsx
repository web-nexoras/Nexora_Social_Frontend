import React, { useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "@features/auth/context/AuthContext";
import { authApi } from "@features/auth";
import { useToast } from "@shared";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import SocialAuthButtons from "../components/SocialAuthButtons";

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendingOtp, setResendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);

  // Show the reason OAuth could not finish (cancelled, callback mismatch...)
  // and clear it from history so a refresh hides it.
  useEffect(() => {
    const incoming = location.state?.oauthError;
    if (!incoming) return;
    setGeneralError(incoming);
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Please enter a valid email address";
    }
    if (!password) {
      errors.password = "Password is required";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleResendAndVerify = async () => {
    const targetEmail = unverifiedEmail || email.trim();
    if (!targetEmail) return;
    setResendingOtp(true);
    try {
      const res = await authApi.resendOtp(targetEmail);
      showToast("OTP sent to your email. Please verify to activate your account.", "info");
      navigate("/verify-otp", { state: { email: targetEmail, devOtp: res.data?.devOtp } });
    } catch (err) {
      const retry = err?.response?.data?.retryAfterSeconds;
      if (err?.response?.status === 429 && retry) {
        showToast(`OTP already sent. Please wait ${retry}s or enter your code.`, "info");
        navigate("/verify-otp", { state: { email: targetEmail } });
      } else {
        showToast(err?.response?.data?.message || "Could not resend OTP", "error");
      }
    } finally {
      setResendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setGeneralError("");
    setUnverifiedEmail("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      showToast("Signed in successfully! Welcome back.", "success");
      navigate("/feed");
    } catch (err) {
      const data = err?.response?.data || {};
      const msg = data.message ||
        (err?.code === "ERR_NETWORK" || !err?.response
          ? "Cannot connect to the server. Check your connection and try again."
          : "Invalid email or password");

      if (data.code === "ACCOUNT_UNVERIFIED" || data.unverified) {
        setUnverifiedEmail(data.email || email.trim());
        setGeneralError(msg);
        showToast("Please verify your email first.", "warning", 5000);
      } else if (msg.toLowerCase().includes("invalid")) {
        setGeneralError("Invalid email or password");
        showToast("Invalid email or password", "error");
      } else {
        setGeneralError(msg);
        showToast(msg, "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign In"
      subtitle="Nexora Social is a realtime social platform — connect with friends, chat instantly, and unlock premium groups with secure subscriptions."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-brand font-semibold hover:underline">
            Sign Up
          </Link>
        </>
      }
    >
      {generalError && (
        <div className="text-rose-600 text-sm mb-4 text-center bg-rose-50 border border-rose-200 rounded-xl py-2.5 px-3.5 leading-relaxed space-y-2">
          <p>{generalError}</p>
          {unverifiedEmail && (
            <button
              type="button"
              onClick={handleResendAndVerify}
              disabled={resendingOtp}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition"
            >
              {resendingOtp ? "Sending OTP..." : "Resend OTP & Verify Email"}
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on" noValidate>
        {/* Email */}
        <div className="space-y-1">
          {fieldErrors.email && (
            <p className="mb-px px-1 text-rose-700 text-xs font-bold">{fieldErrors.email}</p>
          )}
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
              if (generalError) setGeneralError("");
            }}
            autoComplete="email"
            className={`w-full neo-input rounded-xl px-4 py-3 text-slate-700 text-sm transition ${
              fieldErrors.email ? "border-rose-500 bg-rose-50/20 ring-1 ring-rose-400" : ""
            }`}
          />
        </div>

        {/* Password */}
        <PasswordInput
          name="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
            if (generalError) setGeneralError("");
          }}
          placeholder="Password"
          autoComplete="current-password"
          error={fieldErrors.password}
        />

        <div className="flex items-center justify-between text-xs px-1">
          <Link to="/forgot-password" className="text-brand font-medium hover:underline">
            Forgot password?
          </Link>
          <Link to="/reset-password" className="text-slate-500 hover:text-brand hover:underline">
            Reset password
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-brand to-indigo-600 text-black text-sm font-semibold neo-btn disabled:opacity-60 transition shadow-md hover:shadow-lg"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <SocialAuthButtons onError={setGeneralError} disabled={loading} />
    </AuthShell>
  );
}
