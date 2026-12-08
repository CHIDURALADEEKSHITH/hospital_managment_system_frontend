import { useEffect, useState } from "react";
import heroImg from "../assets/hospital-hero.jpg";
import careImg from "../assets/hospital-care.jpg";
import suiteImg from "../assets/hospital-suite.jpg";

export const HOSPITAL_SLIDES = [
    {
        src: heroImg,
        title: "Modern Multi-Specialty Campus",
        subtitle: "24/7 Emergency, OPD, Surgical OT & Critical Care"
    },
    {
        src: careImg,
        title: "Coordinated Clinical Teams",
        subtitle: "Live Vitals, Nursing Notes & Doctor Consultations"
    },
    {
        src: suiteImg,
        title: "Calm Inpatient & Diagnostics Suites",
        subtitle: "Bed Management, Lab Reports & Seamless Discharge"
    }
];

const AuthBackdrop = ({ onSlideChange }) => {
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveIndex((prev) => {
                const next = (prev + 1) % HOSPITAL_SLIDES.length;
                if (onSlideChange) onSlideChange(next);
                return next;
            });
        }, 6000);
        return () => clearInterval(timer);
    }, [onSlideChange]);

    return (
        <div className="auth-backdrop" aria-hidden="true">
            {HOSPITAL_SLIDES.map((slide, idx) => (
                <div
                    key={slide.title}
                    className={`auth-bg-slide ${idx === activeIndex ? "is-active" : ""}`}
                    style={{ backgroundImage: `url(${slide.src})` }}
                />
            ))}

            <div className="auth-bg-scrim" />

            {/* Subtle floating motion orbs */}
            <div className="auth-orb auth-orb-1" />
            <div className="auth-orb auth-orb-2" />
            <div className="auth-orb auth-orb-3" />

            {/* Animated medical heartbeat / ECG SVG waveform */}
            <svg
                className="auth-ecg-wave"
                viewBox="0 0 1200 160"
                preserveAspectRatio="none"
            >
                <path
                    className="auth-ecg-path"
                    d="M0,95 L180,95 L205,95 L220,75 L235,118 L252,32 L268,136 L282,82 L298,95 L520,95 L545,95 L560,72 L575,120 L592,26 L608,138 L622,80 L638,95 L880,95 L905,95 L920,76 L935,116 L952,34 L968,132 L982,82 L998,95 L1200,95"
                />
            </svg>
        </div>
    );
};

export default AuthBackdrop;
