
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import AuthBackdrop, { HOSPITAL_SLIDES } from "./AuthBackdrop";
import "./auth.css";

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [loginValue, setLoginValue] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [slideIdx, setSlideIdx] = useState(0);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        if (!loginValue || !password) {
            setError("Please enter email/mobile and password");
            return;
        }

        try {
            setLoading(true);

            const data = loginValue.includes("@")
                ? { email: loginValue, password }
                : { mobile: loginValue, password };

            const response = await api.post("/auth/login", data);

            login(response.data);

            const role = response.data.role;

            switch (role) {
                case "ADMIN":
                    navigate("/admin");
                    break;
                case "DOCTOR":
                    navigate("/doctor");
                    break;
                case "NURSE":
                    navigate("/nurse");
                    break;
                case "RECEPTIONIST":
                    navigate("/receptionist");
                    break;
                case "PATIENT":
                    navigate("/patient");
                    break;
                case "PHARMACIST":
                    navigate("/pharmacist");
                    break;
                case "LAB_INCHARGE":
                    navigate("/lab");
                    break;
                case "BED_INCHARGE":
                    navigate("/bed");
                    break;
                default:
                    setError("Unknown user role");
            }
        } catch (err) {
            setError(getErrorMessage(err, "Login failed. Unable to connect to server."));
        } finally {
            setLoading(false);
        }
    };

    const currentSlide = HOSPITAL_SLIDES[slideIdx] || HOSPITAL_SLIDES[0];

    return (
        <div className="auth-page">
            <AuthBackdrop onSlideChange={setSlideIdx} />

            <div className="auth-shell">
                <section className="auth-showcase">
                    <div className="auth-brand-pill">
                        <span className="auth-pulse-dot" />
                        Multi-Specialty Clinical Portal • Live
                    </div>

                    <h2 className="auth-showcase-title">
                        Integrated Hospital Operations From Intake to Discharge
                    </h2>

                    <p className="auth-showcase-subtitle">
                        Unified role-based platform connecting Reception, Nursing Triage, Physicians, Bed Control, Laboratories, Pharmacy, and Patients in real time.
                    </p>

                    <div className="auth-feature-stack">
                        <div className="auth-feature-tile">
                            <div className="auth-feature-icon">🩺</div>
                            <div>
                                <strong>Gated OPD &amp; Clinical Consultations</strong>
                                <small>Verified check-ins, nurse triage vitals, e-prescriptions &amp; lab orders</small>
                            </div>
                        </div>

                        <div className="auth-feature-tile">
                            <div className="auth-feature-icon">🛏️</div>
                            <div>
                                <strong>Inpatient Wards, Beds &amp; OT Control</strong>
                                <small>Emergency &amp; recommended admissions, live bed transfers &amp; OT scheduling</small>
                            </div>
                        </div>

                        <div className="auth-feature-tile">
                            <div className="auth-feature-icon">📄</div>
                            <div>
                                <strong>Verified Clearance &amp; Transparent Billing</strong>
                                <small>Doctor discharge clearance, medical summaries &amp; itemized bills</small>
                            </div>
                        </div>
                    </div>

                    <div className="auth-slide-caption">
                        <div className="auth-slide-dots">
                            {HOSPITAL_SLIDES.map((s, idx) => (
                                <span
                                    key={s.title}
                                    className={idx === slideIdx ? "active" : ""}
                                />
                            ))}
                        </div>
                        <div>
                            <strong>{currentSlide.title}</strong>
                            <small>{currentSlide.subtitle}</small>
                        </div>
                    </div>
                </section>

                <div className="auth-card">
                    <h1>Hospital Management System</h1>
                    <h2>Sign in to your clinical or patient workspace</h2>

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label>Email or Mobile Number</label>
                            <input
                                type="text"
                                placeholder="Enter registered email or mobile number"
                                value={loginValue}
                                onChange={(e) =>
                                    setLoginValue(e.target.value)
                                }
                            />
                        </div>

                        <div className="form-group">
                            <label>Password</label>
                            <div className="auth-password-wrap">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                />
                                <button
                                    type="button"
                                    className="auth-eye-btn"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    onClick={() => setShowPassword((prev) => !prev)}
                                >
                                    {showPassword ? "🙈" : "👁️"}
                                </button>
                            </div>
                        </div>

                        <div style={{
                            textAlign: "right",
                            marginBottom: "15px"
                        }}>
                            <button
                                type="button"
                                onClick={() => navigate("/forgot-password")}
                                style={{
                                    background: "none",
                                    border: "none",
                                    color: "#2563eb",
                                    cursor: "pointer",
                                    padding: 0,
                                    fontSize: "13.5px",
                                    fontWeight: 600
                                }}
                            >
                                Forgot Password?
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="auth-button"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign In"}
                        </button>
                    </form>

                    <div className="auth-links">
                        <button
                            type="button"
                            onClick={() => navigate("/staff-register")}
                        >
                            Staff Registration
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/patient-register")}
                        >
                            Patient Registration
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
