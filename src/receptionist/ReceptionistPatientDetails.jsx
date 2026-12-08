import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./receptionist.css";

const ReceptionistPatientDetails = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const { logout: clearAuth } = useAuth();

    const [patient, setPatient] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [admissions, setAdmissions] = useState([]);
    const [bills, setBills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadPatientOverview = async () => {
        if (!id) return;
        try {
            setLoading(true);
            setError("");
            const [patRes, apptRes, admRes, billRes] = await Promise.allSettled([
                api.get(`/receptionist/patient/${id}`),
                api.get(`/receptionist/patient/${id}/appointments`),
                api.get(`/receptionist/patient/${id}/admissions`),
                api.get(`/receptionist/patient/${id}/billing`)
            ]);

            if (patRes.status === "fulfilled") {
                setPatient(patRes.value.data);
            } else {
                setPatient(null);
                setError(getErrorMessage(patRes.reason, "Patient not found."));
            }

            setAppointments(apptRes.status === "fulfilled" && Array.isArray(apptRes.value.data) ? apptRes.value.data : []);
            setAdmissions(admRes.status === "fulfilled" && Array.isArray(admRes.value.data) ? admRes.value.data : []);
            setBills(billRes.status === "fulfilled" && Array.isArray(billRes.value.data) ? billRes.value.data : []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPatientOverview();
    }, [id]);

    const logout = () => {
        clearAuth();
        navigate("/");
    };

    return (
        <div className="receptionist-layout">
            <aside className="receptionist-sidebar">
                <div className="receptionist-logo">
                    <div className="receptionist-logo-icon">✚</div>
                    <div>
                        <h2>HMS</h2>
                        <span>Receptionist Portal</span>
                    </div>
                </div>

                <nav className="receptionist-menu">
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist")}>
                        <span>▣</span>
                        Dashboard
                    </button>
                    <button className="receptionist-menu-item active" onClick={() => navigate("/receptionist/patients")}>
                        <span>🔍</span>
                        Patient Search
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/appointments")}>
                        <span>📅</span>
                        Appointments
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/walk-in")}>
                        <span>🚶</span>
                        Walk-In Appointment
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/admissions")}>
                        <span>🏥</span>
                        Admissions
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/discharge")}>
                        <span>🚪</span>
                        Discharge
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/billing")}>
                        <span>💳</span>
                        Billing
                    </button>
                    <button className="receptionist-menu-item" onClick={() => navigate("/receptionist/profile")}>
                        <span>👤</span>
                        My Profile
                    </button>
                </nav>

                <div className="receptionist-sidebar-bottom">
                    <button className="receptionist-menu-item logout-item" onClick={logout}>
                        <span>↪</span>
                        Logout
                    </button>
                </div>
            </aside>

            <main className="receptionist-main">
                <div className="receptionist-page-header">
                    <div>
                        <h1>Patient Details</h1>
                        <p>Profile, appointments, admissions and billing summary</p>
                    </div>
                    <button
                        className="receptionist-secondary-btn"
                        onClick={() => navigate("/receptionist/patients")}
                    >
                        ← Patient Search
                    </button>
                </div>

                {error && <div className="receptionist-error">{error}</div>}

                {loading ? (
                    <div className="receptionist-empty">Loading patient details...</div>
                ) : !patient ? (
                    <div className="receptionist-empty">Patient record unavailable.</div>
                ) : (
                    <>
                        <section className="receptionist-section">
                            <h2>{patient.fullName} ({patient.uhid || `ID: ${patient.id}`})</h2>
                            <p style={{ marginTop: "8px", color: "#536976" }}>
                                Mobile: {patient.mobile || "-"} | Email: {patient.email || "-"} | Gender:{" "}
                                {patient.gender || "-"} | DOB: {patient.dateOfBirth || "-"}
                            </p>
                            <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
                                <button
                                    className="receptionist-primary-btn"
                                    onClick={() => navigate("/receptionist/walk-in")}
                                >
                                    Book Walk-In
                                </button>
                                <button
                                    className="receptionist-secondary-btn"
                                    onClick={() => navigate("/receptionist/admissions")}
                                >
                                    Manage Admission
                                </button>
                                <button
                                    className="receptionist-secondary-btn"
                                    onClick={() => navigate("/receptionist/billing")}
                                >
                                    Generate Bill
                                </button>
                            </div>
                        </section>

                        <section className="receptionist-section">
                            <h3>Appointments ({appointments.length})</h3>
                            {appointments.length === 0 ? (
                                <p>No appointments found.</p>
                            ) : (
                                <div className="receptionist-table-wrapper">
                                    <table className="receptionist-table">
                                        <thead>
                                            <tr>
                                                <th>Ref</th>
                                                <th>Doctor</th>
                                                <th>Date</th>
                                                <th>Time</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {appointments.map((a) => (
                                                <tr key={a.id}>
                                                    <td>{a.appointmentId || a.id}</td>
                                                    <td>{a.doctor?.fullName || "-"}</td>
                                                    <td>{a.appointmentDate || "-"}</td>
                                                    <td>{a.appointmentTime || "-"}</td>
                                                    <td><span className="receptionist-status-badge">{a.status}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        <section className="receptionist-section">
                            <h3>Admissions ({admissions.length})</h3>
                            {admissions.length === 0 ? (
                                <p>No admission records.</p>
                            ) : (
                                <div className="receptionist-table-wrapper">
                                    <table className="receptionist-table">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Admission Date</th>
                                                <th>Discharge Date</th>
                                                <th>Ward / Bed</th>
                                                <th>Assigned Nurse</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {admissions.map((adm) => (
                                                <tr key={adm.id}>
                                                    <td>#{adm.id}</td>
                                                    <td>{adm.admissionDate || "-"}</td>
                                                    <td>{adm.dischargeDate || "-"}</td>
                                                    <td>
                                                        {adm.bed
                                                            ? `${adm.bed.wardName || "-"} / ${adm.bed.bedNumber || "-"}`
                                                            : adm.wardName || "-"}
                                                    </td>
                                                    <td>{adm.assignedNurse?.fullName || "-"}</td>
                                                    <td><span className="receptionist-status-badge">{adm.status}</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>

                        <section className="receptionist-section">
                            <h3>Hospital Bills ({bills.length})</h3>
                            {bills.length === 0 ? (
                                <p>No hospital bills generated yet.</p>
                            ) : (
                                <div className="receptionist-table-wrapper">
                                    <table className="receptionist-table">
                                        <thead>
                                            <tr>
                                                <th>Bill No</th>
                                                <th>Total</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {bills.map((b) => (
                                                <tr key={b.id}>
                                                    <td>{b.billNumber || b.id}</td>
                                                    <td>₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}</td>
                                                    <td><span className="receptionist-status-badge">{b.paymentStatus}</span></td>
                                                    <td>{b.billDate ? new Date(b.billDate).toLocaleDateString("en-IN") : "-"}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default ReceptionistPatientDetails;
