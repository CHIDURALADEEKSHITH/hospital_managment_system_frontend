import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getLocalDateString } from "../services/api";
import "./nurse.css";

const NurseDashboard = () => {
    const navigate = useNavigate();
    const { logout: clearAuthSession } = useAuth();

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const nurseId = user.userId;

    const [patients, setPatients] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [admissions, setAdmissions] = useState([]);
    const [surgeries, setSurgeries] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (nurseId) {
            loadDashboardData();
        }
    }, [nurseId]);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            const [patRes, apptRes, admRes, surgRes] = await Promise.allSettled([
                api.get(`/nurse/${nurseId}/patients`),
                api.get("/nurse/appointments"),
                api.get(`/nurse/${nurseId}/admitted-patients`),
                api.get("/nurse/surgeries")
            ]);

            setPatients(patRes.status === "fulfilled" && Array.isArray(patRes.value.data) ? patRes.value.data : []);
            setAppointments(apptRes.status === "fulfilled" && Array.isArray(apptRes.value.data) ? apptRes.value.data : []);
            setAdmissions(admRes.status === "fulfilled" && Array.isArray(admRes.value.data) ? admRes.value.data : []);
            setSurgeries(surgRes.status === "fulfilled" && Array.isArray(surgRes.value.data) ? surgRes.value.data : []);
        } catch (error) {
            console.error("Unable to load dashboard", error);
            setPatients([]);
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        clearAuthSession();
        navigate("/", { replace: true });
    };

    const today = getLocalDateString();

    const todayAppointments = appointments.filter((appt) => {
        const date = appt.appointmentDate;
        return date && String(date).startsWith(today);
    });

    return (
        <div className="nurse-page">

            <aside className="nurse-sidebar">
                <div className="nurse-logo">
                    <div className="logo-icon">+</div>
                    <div>
                        <h2>HMS</h2>
                        <span>Nurse Portal</span>
                    </div>
                </div>

                <nav className="nurse-nav">
                    <button
                        className="active"
                        onClick={() => navigate("/nurse")}
                    >
                        <span>▣</span>
                        Dashboard
                    </button>

                    <button onClick={() => navigate("/nurse/patients")}>
                        <span>👥</span>
                        Patients
                    </button>

                    <button onClick={() => navigate("/nurse/vitals")}>
                        <span>♥</span>
                        Patient Vitals
                    </button>

                    <button onClick={() => navigate("/nurse/notes")}>
                        <span>📝</span>
                        Nursing Notes
                    </button>

                    <button onClick={() => navigate("/nurse/profile")}>
                        <span>👤</span>
                        My Profile
                    </button>
                </nav>

                <button className="nurse-logout" onClick={logout}>
                    Logout
                </button>
            </aside>

            <main className="nurse-main">

                <header className="nurse-header">
                    <div>
                        <p className="page-label">NURSE PORTAL</p>
                        <h1>Welcome, {user.name || "Nurse"}</h1>
                        <p>Manage patients, vitals and nursing activities.</p>
                    </div>

                    <div className="nurse-user">
                        <div className="nurse-avatar">
                            {(user.name || "N").charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <strong>{user.name || "Nurse"}</strong>
                            <span>Nurse ID: {nurseId}</span>
                        </div>
                    </div>
                </header>

                <section className="nurse-stats">

                    <div className="nurse-stat-card">
                        <div className="stat-icon blue">👥</div>
                        <div>
                            <span>Total Patients</span>
                            <strong>{patients.length}</strong>
                        </div>
                    </div>

                    <div className="nurse-stat-card">
                        <div className="stat-icon green">♥</div>
                        <div>
                            <span>Today's Appointments</span>
                            <strong>{todayAppointments.length}</strong>
                        </div>
                    </div>

                    <div className="nurse-stat-card">
                        <div className="stat-icon orange">🏥</div>
                        <div>
                            <span>Admitted Patients (IPD)</span>
                            <strong>{admissions.length}</strong>
                        </div>
                    </div>

                </section>

                <section className="nurse-section">

                    <div className="section-heading">
                        <div>
                            <h2>Quick Actions</h2>
                            <p>Common nursing activities</p>
                        </div>
                    </div>

                    <div className="nurse-action-grid">

                        <button
                            className="nurse-action-card"
                            onClick={() => navigate("/nurse/patients")}
                        >
                            <div className="action-icon">👥</div>
                            <h3>View Patients</h3>
                            <p>View assigned and available patient information.</p>
                        </button>

                        <button
                            className="nurse-action-card"
                            onClick={() => navigate("/nurse/vitals")}
                        >
                            <div className="action-icon">♥</div>
                            <h3>Record Vitals</h3>
                            <p>Enter temperature, BP, pulse, SpO₂ and other vitals.</p>
                        </button>

                        <button
                            className="nurse-action-card"
                            onClick={() => navigate("/nurse/notes")}
                        >
                            <div className="action-icon">📝</div>
                            <h3>Nursing Notes</h3>
                            <p>Add observations and nursing care notes.</p>
                        </button>

                    </div>
                </section>

                <section className="nurse-section">
                    <div className="section-heading">
                        <div>
                            <h2>Appointment Verification & Vitals Queue ({appointments.length})</h2>
                            <p>Vitals can be entered only after patient verification and receptionist confirmation</p>
                        </div>

                        <button
                            className="view-all-btn"
                            onClick={() => navigate("/nurse/vitals")}
                        >
                            Open Vitals
                        </button>
                    </div>

                    {loading ? (
                        <div className="nurse-empty">Loading appointments...</div>
                    ) : appointments.length === 0 ? (
                        <div className="nurse-empty">No appointments found.</div>
                    ) : (
                        <div className="nurse-table-container">
                            <table className="nurse-table">
                                <thead>
                                    <tr>
                                        <th>Appointment</th>
                                        <th>Patient</th>
                                        <th>Date & Time</th>
                                        <th>Verification Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {appointments.slice(0, 10).map((appt) => {
                                        const st = String(appt.status || "PENDING").toUpperCase();
                                        const readyForVitals =
                                            Boolean(appt.patientVerified) &&
                                            (st === "CONFIRMED" || st === "CHECKED_IN");

                                        let verificationLabel = "Appointment verification has done";
                                        let badgeStyle = { background: "#eaf8f1", color: "#16804d" };

                                        if (!appt.patientVerified) {
                                            verificationLabel = "Appointment verification not done";
                                            badgeStyle = { background: "#fff0f1", color: "#c23b4d" };
                                        } else if (st === "PENDING") {
                                            verificationLabel = "Patient verified — Awaiting Receptionist confirm";
                                            badgeStyle = { background: "#fff6df", color: "#a66a00" };
                                        } else if (st === "COMPLETED") {
                                            verificationLabel = "Appointment verification has done (Completed)";
                                            badgeStyle = { background: "#eef2f5", color: "#475569" };
                                        } else if (st === "CANCELLED" || st === "NO_SHOW") {
                                            verificationLabel = `Closed (${st})`;
                                            badgeStyle = { background: "#fff0f1", color: "#c23b4d" };
                                        }

                                        return (
                                            <tr key={appt.id}>
                                                <td><strong>{appt.appointmentId || `#${appt.id}`}</strong></td>
                                                <td>{appt.patient?.fullName || `Patient ${appt.patient?.id || "-"}`}</td>
                                                <td>{appt.appointmentDate || "-"} {appt.appointmentTime || ""}</td>
                                                <td>
                                                    <span className="status-badge" style={badgeStyle}>
                                                        {verificationLabel}
                                                    </span>
                                                </td>
                                                <td>
                                                    {readyForVitals ? (
                                                        <button
                                                            type="button"
                                                            className="view-all-btn"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/nurse/vitals?patientId=${appt.patient?.id}&appointmentId=${appt.id}`
                                                                )
                                                            }
                                                        >
                                                            Record Vitals
                                                        </button>
                                                    ) : (
                                                        <span style={{ fontSize: "12px", color: "#64748b" }}>
                                                            Locked
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="nurse-section">

                    <div className="section-heading">
                        <div>
                            <h2>Recent Patients</h2>
                            <p>Patients requiring nursing attention</p>
                        </div>

                        <button
                            className="view-all-btn"
                            onClick={() => navigate("/nurse/patients")}
                        >
                            View All
                        </button>
                    </div>

                    {loading ? (
                        <div className="nurse-empty">
                            Loading patients...
                        </div>
                    ) : patients.length === 0 ? (
                        <div className="nurse-empty">
                            No patients available.
                        </div>
                    ) : (
                        <div className="nurse-table-container">
                            <table className="nurse-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>UHID</th>
                                        <th>Appointment</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {patients.slice(0, 8).map((patient, index) => (
                                        <tr key={patient.id || index}>
                                            <td>
                                                <strong>
                                                    {patient.fullName ||
                                                        patient.patientName ||
                                                        "Patient"}
                                                </strong>
                                            </td>

                                            <td>
                                                {patient.uhid || "-"}
                                            </td>

                                            <td>
                                                {patient.appointmentDate
                                                    ? new Date(
                                                          patient.appointmentDate
                                                      ).toLocaleDateString()
                                                    : "-"}
                                            </td>

                                            <td>
                                                <span className="status-badge">
                                                    {patient.status || "Active"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                <section className="nurse-section">
                    <div className="section-heading">
                        <div>
                            <h2>Admitted Inpatients ({admissions.length})</h2>
                            <p>Patients admitted in wards requiring ongoing care</p>
                        </div>
                    </div>

                    {admissions.length === 0 ? (
                        <div className="nurse-empty">
                            No active admitted patients currently.
                        </div>
                    ) : (
                        <div className="nurse-table-container">
                            <table className="nurse-table">
                                <thead>
                                    <tr>
                                        <th>Admission ID</th>
                                        <th>Patient</th>
                                        <th>Ward / Bed</th>
                                        <th>Doctor</th>
                                        <th>Assigned Nurse</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {admissions.map((adm) => (
                                        <tr key={adm.id}>
                                            <td><strong>#{adm.id}</strong></td>
                                            <td>{adm.patient?.fullName || `Patient ${adm.patient?.id}`}</td>
                                            <td>
                                                {adm.bed
                                                    ? `${adm.bed.wardName || "-"} / ${adm.bed.roomNumber || "-"}-${adm.bed.bedNumber || "-"}`
                                                    : adm.wardName || "Bed Pending"}
                                            </td>
                                            <td>{adm.doctor?.fullName || "-"}</td>
                                            <td>{adm.assignedNurse?.fullName || "Unassigned"}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="view-all-btn"
                                                    onClick={() => navigate(`/nurse/notes?patientId=${adm.patient?.id}`)}
                                                >
                                                    Add Note
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {surgeries.length > 0 && (
                    <section className="nurse-section">
                        <div className="section-heading">
                            <div>
                                <h2>Upcoming / Active Surgeries ({surgeries.length})</h2>
                                <p>Pre-op and post-op surgical patients</p>
                            </div>
                        </div>

                        <div className="nurse-table-container">
                            <table className="nurse-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Surgery</th>
                                        <th>Schedule</th>
                                        <th>OT Room</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {surgeries.slice(0, 6).map((s) => (
                                        <tr key={s.id}>
                                            <td><strong>{s.patient?.fullName || "-"}</strong></td>
                                            <td>{s.surgeryName}</td>
                                            <td>{s.scheduledDate ? `${s.scheduledDate} ${s.scheduledTime || ""}` : "Pending Schedule"}</td>
                                            <td>{s.operationTheater || "-"}</td>
                                            <td><span className="status-badge">{s.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

            </main>
        </div>
    );
};

export default NurseDashboard;