import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./patient.css";

const AdmissionDetails = () => {
    const navigate = useNavigate();
    const { logout: clearAuth } = useAuth();

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const patientId = user.userId;

    const [admissions, setAdmissions] = useState([]);
    const [surgeries, setSurgeries] = useState([]);
    const [selectedSummary, setSelectedSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (patientId) {
            loadAdmissions();
        }
    }, [patientId]);

    const loadAdmissions = async () => {
        try {
            setLoading(true);
            const [admRes, surgRes] = await Promise.allSettled([
                api.get(`/patient/${patientId}/admissions`),
                api.get(`/patient/${patientId}/surgeries`)
            ]);

            if (admRes.status === "fulfilled") {
                const data = admRes.value.data;
                setAdmissions(
                    Array.isArray(data)
                        ? data
                        : Array.isArray(data?.admissions)
                            ? data.admissions
                            : data
                                ? [data]
                                : []
                );
            } else {
                setError(getErrorMessage(admRes.reason, "Unable to load admission details."));
            }

            if (surgRes.status === "fulfilled") {
                setSurgeries(Array.isArray(surgRes.value.data) ? surgRes.value.data : []);
            }
        } catch (err) {
            console.error(err);
            setError(getErrorMessage(err, "Unable to load admission details."));
        } finally {
            setLoading(false);
        }
    };

    const viewDischargeSummary = async (admissionId) => {
        try {
            const res = await api.get(`/patient/admission/${admissionId}/discharge-summary`);
            setSelectedSummary(res.data || null);
        } catch (err) {
            setError(getErrorMessage(err, "Discharge summary is not available yet for this admission."));
        }
    };

    const logout = () => {
        clearAuth();
        navigate("/");
    };

    const activeAdmissions = admissions.filter((admission) =>
        !["DISCHARGED", "CANCELLED"].includes(
            String(admission.status || admission.admissionStatus || "")
                .toUpperCase()
        )
    ).length;

    return (
        <div className="patient-page">

            <aside className="patient-sidebar">

                <div className="patient-logo">
                    <div className="patient-logo-icon">+</div>

                    <div>
                        <h2>HMS</h2>
                        <span>Patient Portal</span>
                    </div>
                </div>

                <nav className="patient-nav">

                    <button onClick={() => navigate("/patient")}>
                        <span>▣</span>
                        Dashboard
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/profile")
                        }
                    >
                        <span>👤</span>
                        My Profile
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/book-appointment")
                        }
                    >
                        <span>➕</span>
                        Book Appointment
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/appointments")
                        }
                    >
                        <span>📅</span>
                        My Appointments
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/medical-history")
                        }
                    >
                        <span>📋</span>
                        Medical History
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/prescriptions")
                        }
                    >
                        <span>💊</span>
                        Prescriptions
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/lab-reports")
                        }
                    >
                        <span>🧪</span>
                        Lab Reports
                    </button>

                    <button
                        onClick={() =>
                            navigate("/patient/bills")
                        }
                    >
                        <span>💳</span>
                        Bills
                    </button>

                    <button className="active">
                        <span>🏥</span>
                        Admission
                    </button>

                </nav>

                <button
                    className="patient-logout"
                    onClick={logout}
                >
                    Logout
                </button>

            </aside>

            <main className="patient-main">

                <header className="patient-header">

                    <div>
                        <p className="patient-label">
                            PATIENT CARE
                        </p>

                        <h1>Admission Details</h1>

                        <p>
                            View your current and previous hospital admissions.
                        </p>
                    </div>

                </header>

                <section className="patient-stats">

                    <div className="patient-stat-card">

                        <div className="patient-stat-icon blue">
                            🏥
                        </div>

                        <div>
                            <span>Total Admissions</span>
                            <strong>
                                {admissions.length}
                            </strong>
                        </div>

                    </div>

                    <div className="patient-stat-card">

                        <div className="patient-stat-icon green">
                            🛏️
                        </div>

                        <div>
                            <span>Active Admissions</span>
                            <strong>
                                {activeAdmissions}
                            </strong>
                        </div>

                    </div>

                </section>

                <section className="patient-section">

                    {loading ? (
                        <div className="patient-empty">
                            Loading admission details...
                        </div>
                    ) : error ? (
                        <div className="patient-error">
                            {error}
                        </div>
                    ) : admissions.length === 0 ? (
                        <div className="patient-empty">
                            No admission records available.
                        </div>
                    ) : (

                        <div className="patient-table-wrapper">

                            <table className="patient-table">

                                <thead>
                                    <tr>
                                        <th>Admission ID</th>
                                        <th>Admission Date</th>
                                        <th>Doctor</th>
                                        <th>Assigned Nurse</th>
                                        <th>Ward</th>
                                        <th>Room / Bed</th>
                                        <th>Status</th>
                                        <th>Summary</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {admissions.map(
                                        (admission, index) => (

                                            <tr
                                                key={
                                                    admission.id ||
                                                    admission.admissionId ||
                                                    index
                                                }
                                            >

                                                <td>
                                                    {admission.admissionId ||
                                                        admission.id ||
                                                        "-"}
                                                </td>

                                                <td>
                                                    {admission.admissionDate ||
                                                        admission.date ||
                                                        "-"}
                                                </td>

                                                <td>
                                                    {admission.doctor?.fullName ||
                                                        admission.doctorName ||
                                                        admission.doctor?.name ||
                                                        "-"}
                                                </td>

                                                <td>
                                                    {admission.assignedNurse?.fullName ||
                                                        "Unassigned"}
                                                </td>

                                                <td>
                                                    {admission.bed?.wardName ||
                                                        admission.ward ||
                                                        admission.wardName ||
                                                        "-"}
                                                </td>

                                                <td>
                                                    {admission.bed?.roomNumber ||
                                                        admission.room?.roomNumber ||
                                                        admission.roomNumber ||
                                                        "-"}
                                                    {admission.bed?.bedNumber ||
                                                        admission.bedNumber
                                                        ? ` / ${admission.bed?.bedNumber || admission.bedNumber}`
                                                        : ""}
                                                </td>

                                                <td>
                                                    <span className="patient-status">
                                                        {admission.status ||
                                                            admission.admissionStatus ||
                                                            "ADMITTED"}
                                                    </span>
                                                </td>

                                                <td>
                                                    {String(admission.status || "").toUpperCase() === "DISCHARGED" ? (
                                                        <button
                                                            type="button"
                                                            className="patient-secondary-btn"
                                                            onClick={() => viewDischargeSummary(admission.id)}
                                                        >
                                                            View Summary
                                                        </button>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

                {selectedSummary && (
                    <section className="patient-section" style={{ marginTop: "20px" }}>
                        <div className="section-heading">
                            <div>
                                <h2>Discharge Summary ({selectedSummary.dischargeDate || "-"})</h2>
                                <p>Clinical summary provided by {selectedSummary.doctor?.fullName || "your doctor"}</p>
                            </div>
                            <button
                                type="button"
                                className="patient-secondary-btn"
                                onClick={() => setSelectedSummary(null)}
                            >
                                Close
                            </button>
                        </div>
                        <p><strong>Diagnosis:</strong> {selectedSummary.diagnosis || "-"}</p>
                        <p><strong>Treatment Summary:</strong> {selectedSummary.treatmentSummary || "-"}</p>
                        <p><strong>Medicines:</strong> {selectedSummary.medicines || "-"}</p>
                        <p><strong>Advice:</strong> {selectedSummary.doctorAdvice || selectedSummary.advice || "-"}</p>
                        <p><strong>Follow-up:</strong> {selectedSummary.followUp || "-"}</p>
                    </section>
                )}

                <section className="patient-section" style={{ marginTop: "20px" }}>
                    <div className="section-heading">
                        <div>
                            <h2>My Surgeries & Operations ({surgeries.length})</h2>
                            <p>Track recommended or scheduled surgical procedures</p>
                        </div>
                    </div>

                    {surgeries.length === 0 ? (
                        <div className="patient-empty">
                            No surgical procedures recorded.
                        </div>
                    ) : (
                        <div className="patient-table-wrapper">
                            <table className="patient-table">
                                <thead>
                                    <tr>
                                        <th>Surgery</th>
                                        <th>Doctor</th>
                                        <th>Scheduled Date</th>
                                        <th>Time</th>
                                        <th>OT Room</th>
                                        <th>Est. Cost</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {surgeries.map((s) => (
                                        <tr key={s.id}>
                                            <td><strong>{s.surgeryName}</strong></td>
                                            <td>{s.doctor?.fullName || "-"}</td>
                                            <td>{s.scheduledDate || "Pending Schedule"}</td>
                                            <td>{s.scheduledTime || "-"}</td>
                                            <td>{s.operationTheater || "-"}</td>
                                            <td>{s.estimatedCost != null ? `₹${Number(s.estimatedCost).toLocaleString("en-IN")}` : "-"}</td>
                                            <td><span className="patient-status">{s.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

            </main>

        </div>
    );
};

export default AdmissionDetails;