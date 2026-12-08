import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./doctor.css";

const DoctorAdmissions = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [admissions, setAdmissions] = useState([]);
    const [pendingRecommendations, setPendingRecommendations] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [requestApptId, setRequestApptId] = useState("");
    const [requestReason, setRequestReason] = useState("");
    const [requestNotes, setRequestNotes] = useState("");
    const [requesting, setRequesting] = useState(false);

    const [clearingAdmissionId, setClearingAdmissionId] = useState(null);
    const [dischargeNotes, setDischargeNotes] = useState("");
    const [submittingId, setSubmittingId] = useState(null);

    const loadData = async () => {
        if (!user?.userId) return;
        try {
            setLoading(true);
            setError("");
            const [admRes, recRes, apptRes] = await Promise.all([
                api.get(`/doctor/${user.userId}/admissions`),
                api.get(`/doctor/${user.userId}/recommended-admissions`),
                api.get(`/doctor/${user.userId}/appointments`)
            ]);
            setAdmissions(Array.isArray(admRes.data) ? admRes.data : []);
            setPendingRecommendations(Array.isArray(recRes.data) ? recRes.data : []);
            setAppointments(Array.isArray(apptRes.data) ? apptRes.data : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load admissions."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [user?.userId]);

    const activeAdmissions = admissions.filter(
        (a) => String(a.status || "").toUpperCase() === "ADMITTED"
    );
    const pastAdmissions = admissions.filter(
        (a) => String(a.status || "").toUpperCase() === "DISCHARGED"
    );
    const readyToDischargeCount = activeAdmissions.filter(
        (a) => a.dischargeRecommended
    ).length;

    const handleRecommendAdmission = async (e) => {
        e.preventDefault();
        if (!requestApptId || !requestReason.trim()) {
            setError("Please select an appointment and enter the admission reason / diagnosis.");
            return;
        }
        try {
            setRequesting(true);
            setError("");
            setMessage("");
            await api.post(`/doctor/${user.userId}/recommend-admission`, {
                appointmentId: Number(requestApptId),
                diagnosis: requestReason.trim(),
                notes: requestNotes.trim() || undefined
            });
            setRequestApptId("");
            setRequestReason("");
            setRequestNotes("");
            setMessage(
                "Inpatient admission recommended! It now appears in Receptionist → Doctor Recommended Admissions."
            );
            await loadData();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to recommend admission."));
        } finally {
            setRequesting(false);
        }
    };

    const admittedAppointmentIds = new Set(
        admissions.map((a) => String(a.appointment?.id || ""))
    );
    const pendingRecAppointmentIds = new Set(
        pendingRecommendations.map((c) => String(c.appointment?.id || ""))
    );
    const eligibleAppointments = appointments.filter(
        (appt) =>
            appt.id &&
            !admittedAppointmentIds.has(String(appt.id)) &&
            !pendingRecAppointmentIds.has(String(appt.id)) &&
            String(appt.status || "").toUpperCase() !== "CANCELLED"
    );

    const handleRecommendDischarge = async (admissionId) => {
        try {
            setSubmittingId(admissionId);
            setError("");
            setMessage("");
            await api.put(`/doctor/admission/${admissionId}/recommend-discharge`, {
                notes: dischargeNotes
            });
            setClearingAdmissionId(null);
            setDischargeNotes("");
            setMessage(
                "Discharge recommended. Write and save the Discharge Summary next so Receptionist can complete discharge."
            );
            await loadData();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to recommend discharge."));
        } finally {
            setSubmittingId(null);
        }
    };

    const badgeStyle = (bg, color) => ({
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: "999px",
        fontSize: "12px",
        fontWeight: 600,
        backgroundColor: bg,
        color
    });

    const formatBed = (bed) => {
        if (!bed) return "Pending Bed";
        return `${bed.wardName || "Ward"} • Rm ${bed.roomNumber || "-"} • Bed ${bed.bedNumber || "-"}`;
    };

    return (
        <div className="doctor-page">
            <div className="doctor-page-header">
                <div>
                    <h1>Inpatient Admissions &amp; Discharge</h1>
                    <p>
                        Monitor your admitted patients, track pending admission requests, and clear patients for discharge
                    </p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                        className="doctor-secondary-button"
                        onClick={() => navigate("/doctor/consultation")}
                    >
                        + Recommend via Consultation
                    </button>
                    <button
                        className="doctor-back-button"
                        onClick={() => navigate("/doctor")}
                    >
                        ← Dashboard
                    </button>
                </div>
            </div>

            {message && <div className="doctor-success" style={{ marginBottom: "16px" }}>{message}</div>}
            {error && <div className="doctor-error" style={{ marginBottom: "16px" }}>{error}</div>}

            {/* RECOMMEND INPATIENT ADMISSION FORM */}
            <div className="doctor-form-card" style={{ marginBottom: "24px" }}>
                <div className="doctor-form-title">
                    <h2>Recommend Inpatient Admission</h2>
                    <p>
                        Select a patient appointment (after nurse vitals) to queue them in Receptionist → Doctor Recommended Admissions
                    </p>
                </div>

                <form onSubmit={handleRecommendAdmission}>
                    <div className="doctor-form-grid">
                        <div className="doctor-form-group">
                            <label>Patient Appointment *</label>
                            <select
                                value={requestApptId}
                                onChange={(e) => setRequestApptId(e.target.value)}
                                required
                            >
                                <option value="">Choose patient appointment...</option>
                                {eligibleAppointments.map((appt) => (
                                    <option key={appt.id} value={appt.id}>
                                        {appt.patient?.fullName || `Patient ${appt.patient?.id}`} —{" "}
                                        {appt.appointmentId || `#${appt.id}`} ({appt.appointmentDate} {appt.status})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="doctor-form-group">
                            <label>Admission Reason / Diagnosis *</label>
                            <input
                                type="text"
                                placeholder="e.g. High fever requiring IV antibiotics & observation"
                                value={requestReason}
                                onChange={(e) => setRequestReason(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="doctor-form-group">
                        <label>Clinical / Ward Instructions (Optional)</label>
                        <textarea
                            rows="2"
                            placeholder="Suggested ward (General / ICU), monitoring instructions..."
                            value={requestNotes}
                            onChange={(e) => setRequestNotes(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        className="doctor-primary-button"
                        disabled={requesting || eligibleAppointments.length === 0}
                    >
                        {requesting ? "Recommending Admission..." : "Recommend Inpatient Admission"}
                    </button>
                </form>
            </div>

            {/* SUMMARY METRICS */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "16px",
                    marginBottom: "24px"
                }}
            >
                <div className="doctor-form-card" style={{ padding: "18px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>ACTIVE INPATIENTS</small>
                    <h2 style={{ margin: "6px 0 0", fontSize: "28px" }}>{activeAdmissions.length}</h2>
                </div>
                <div className="doctor-form-card" style={{ padding: "18px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>AWAITING RECEPTIONIST ADMISSION</small>
                    <h2 style={{ margin: "6px 0 0", fontSize: "28px" }}>{pendingRecommendations.length}</h2>
                </div>
                <div className="doctor-form-card" style={{ padding: "18px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>DISCHARGE RECOMMENDED</small>
                    <h2 style={{ margin: "6px 0 0", fontSize: "28px" }}>{readyToDischargeCount}</h2>
                </div>
                <div className="doctor-form-card" style={{ padding: "18px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>DISCHARGED PATIENTS</small>
                    <h2 style={{ margin: "6px 0 0", fontSize: "28px" }}>{pastAdmissions.length}</h2>
                </div>
            </div>

            {/* ACTIVE ADMISSIONS */}
            <div className="doctor-table-card">
                <div className="doctor-form-title" style={{ padding: "20px 20px 0" }}>
                    <h2>Active Admitted Patients ({activeAdmissions.length})</h2>
                    <p>
                        Receptionist cannot discharge a patient until you both Recommend Discharge and save a Discharge Summary
                    </p>
                </div>

                {loading ? (
                    <div className="doctor-loading">Loading inpatient admissions...</div>
                ) : activeAdmissions.length === 0 ? (
                    <div className="doctor-empty">
                        <h3>No Active Inpatients</h3>
                        <p>Patients admitted under your care (or emergency admissions assigned to you) will appear here.</p>
                    </div>
                ) : (
                    <div className="doctor-table-wrapper">
                        <table className="doctor-table">
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Type</th>
                                    <th>Ward / Bed</th>
                                    <th>Assigned Nurse</th>
                                    <th>Admitted On</th>
                                    <th>Discharge Readiness</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {activeAdmissions.map((adm) => {
                                    const isEmergency =
                                        String(adm.admissionType || "").toUpperCase() === "EMERGENCY";
                                    const showClearBox = clearingAdmissionId === adm.id;

                                    return (
                                        <tr key={adm.id}>
                                            <td>
                                                <strong>{adm.patient?.fullName || `Patient #${adm.patient?.id}`}</strong>
                                                <div style={{ fontSize: "12px", color: "#64748b" }}>
                                                    {adm.patient?.uhid ? `UHID: ${adm.patient.uhid}` : ""}
                                                    {adm.reason ? ` • ${adm.reason}` : ""}
                                                </div>
                                            </td>
                                            <td>
                                                <span
                                                    style={
                                                        isEmergency
                                                            ? badgeStyle("#fee2e2", "#991b1b")
                                                            : badgeStyle("#dbeafe", "#1e40af")
                                                    }
                                                >
                                                    {isEmergency ? "EMERGENCY" : "RECOMMENDED"}
                                                </span>
                                            </td>
                                            <td>{formatBed(adm.bed)}</td>
                                            <td>{adm.assignedNurse?.fullName || "Unassigned"}</td>
                                            <td>{adm.admissionDate || "-"}</td>
                                            <td>
                                                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                                    <span
                                                        style={
                                                            adm.dischargeRecommended
                                                                ? badgeStyle("#dcfce7", "#166534")
                                                                : badgeStyle("#fef3c7", "#92400e")
                                                        }
                                                    >
                                                        {adm.dischargeRecommended
                                                            ? "✓ Discharge Cleared"
                                                            : "⏳ Under Observation"}
                                                    </span>
                                                    <span
                                                        style={
                                                            adm.dischargeSummaryReady
                                                                ? badgeStyle("#dcfce7", "#166534")
                                                                : badgeStyle("#f1f5f9", "#475569")
                                                        }
                                                    >
                                                        {adm.dischargeSummaryReady
                                                            ? "✓ Summary Saved"
                                                            : "📄 Summary Needed"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                                        <button
                                                            type="button"
                                                            className="doctor-primary-button"
                                                            onClick={() => navigate(`/doctor/admissions/${adm.id}`)}
                                                        >
                                                            {adm.dischargeRecommended
                                                                ? "Review Clinical Condition"
                                                                : "Verify Condition & Clear"}
                                                        </button>

                                                        {!adm.dischargeRecommended && (
                                                            <button
                                                                type="button"
                                                                className="doctor-secondary-button"
                                                                onClick={() => {
                                                                    setClearingAdmissionId(
                                                                        showClearBox ? null : adm.id
                                                                    );
                                                                    setDischargeNotes(adm.dischargeNotes || "");
                                                                }}
                                                            >
                                                                Quick Clear
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            className="doctor-secondary-button"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/doctor/discharge/${adm.patient?.id}/${adm.id}`
                                                                )
                                                            }
                                                        >
                                                            {adm.dischargeSummaryReady
                                                                ? "Edit Summary"
                                                                : "Write Discharge Summary"}
                                                        </button>

                                                        {adm.patient?.id && (
                                                            <button
                                                                type="button"
                                                                className="doctor-back-button"
                                                                onClick={() =>
                                                                    navigate(`/doctor/patient/${adm.patient.id}`)
                                                                }
                                                            >
                                                                Patient Chart
                                                            </button>
                                                        )}
                                                    </div>

                                                    {showClearBox && (
                                                        <div
                                                            style={{
                                                                padding: "10px",
                                                                borderRadius: "8px",
                                                                border: "1px solid #cbd5e1",
                                                                background: "#f8fafc"
                                                            }}
                                                        >
                                                            <textarea
                                                                rows="2"
                                                                placeholder="Optional discharge clearance notes for Receptionist / Nurse..."
                                                                value={dischargeNotes}
                                                                onChange={(e) => setDischargeNotes(e.target.value)}
                                                                style={{ width: "100%", marginBottom: "8px" }}
                                                            />
                                                            <div style={{ display: "flex", gap: "8px" }}>
                                                                <button
                                                                    type="button"
                                                                    className="doctor-primary-button"
                                                                    disabled={submittingId === adm.id}
                                                                    onClick={() => handleRecommendDischarge(adm.id)}
                                                                >
                                                                    {submittingId === adm.id
                                                                        ? "Clearing..."
                                                                        : "Confirm Discharge Clearance"}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="doctor-back-button"
                                                                    onClick={() => {
                                                                        setClearingAdmissionId(null);
                                                                        setDischargeNotes("");
                                                                    }}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* PENDING ADMISSION RECOMMENDATIONS */}
            <div className="doctor-table-card" style={{ marginTop: "24px" }}>
                <div className="doctor-form-title" style={{ padding: "20px 20px 0" }}>
                    <h2>Pending Admission Requests ({pendingRecommendations.length})</h2>
                    <p>Consultations where you recommended inpatient admission, awaiting Receptionist intake &amp; bed allocation</p>
                </div>

                {pendingRecommendations.length === 0 ? (
                    <div className="doctor-empty">
                        <h3>No Pending Admission Requests</h3>
                        <p>All admission recommendations have been admitted, or none have been requested yet.</p>
                    </div>
                ) : (
                    <div className="doctor-table-wrapper">
                        <table className="doctor-table">
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Appointment ID</th>
                                    <th>Diagnosis</th>
                                    <th>Treatment Plan</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pendingRecommendations.map((c) => (
                                    <tr key={c.id}>
                                        <td>
                                            <strong>{c.patient?.fullName || "Patient"}</strong>
                                            <div style={{ fontSize: "12px", color: "#64748b" }}>
                                                {c.patient?.uhid || ""}
                                            </div>
                                        </td>
                                        <td>{c.appointment?.appointmentId || `#${c.appointment?.id || "-"}`}</td>
                                        <td>{c.diagnosis || "-"}</td>
                                        <td>{c.treatmentPlan || "-"}</td>
                                        <td>
                                            <span style={badgeStyle("#fef3c7", "#92400e")}>
                                                Awaiting Receptionist
                                            </span>
                                        </td>
                                        <td>
                                            {c.patient?.id && (
                                                <button
                                                    type="button"
                                                    className="doctor-secondary-button"
                                                    onClick={() => navigate(`/doctor/patient/${c.patient.id}`)}
                                                >
                                                    View Patient
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* DISCHARGED HISTORY */}
            <div className="doctor-table-card" style={{ marginTop: "24px" }}>
                <div className="doctor-form-title" style={{ padding: "20px 20px 0" }}>
                    <h2>Past Discharged Admissions ({pastAdmissions.length})</h2>
                </div>

                {pastAdmissions.length === 0 ? (
                    <div className="doctor-empty">
                        <h3>No Past Discharges</h3>
                        <p>Completed inpatient stays will be recorded here.</p>
                    </div>
                ) : (
                    <div className="doctor-table-wrapper">
                        <table className="doctor-table">
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Type</th>
                                    <th>Ward / Bed</th>
                                    <th>Admitted</th>
                                    <th>Discharged</th>
                                    <th>Summary</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pastAdmissions.map((adm) => (
                                    <tr key={adm.id}>
                                        <td>{adm.patient?.fullName || `Patient #${adm.patient?.id}`}</td>
                                        <td>
                                            {String(adm.admissionType || "").toUpperCase() === "EMERGENCY"
                                                ? "EMERGENCY"
                                                : "RECOMMENDED"}
                                        </td>
                                        <td>{formatBed(adm.bed)}</td>
                                        <td>{adm.admissionDate || "-"}</td>
                                        <td>{adm.dischargeDate || "-"}</td>
                                        <td>
                                            <span
                                                style={
                                                    adm.dischargeSummaryReady
                                                        ? badgeStyle("#dcfce7", "#166534")
                                                        : badgeStyle("#f1f5f9", "#475569")
                                                }
                                            >
                                                {adm.dischargeSummaryReady ? "Saved" : "Not Found"}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="doctor-secondary-button"
                                                onClick={() =>
                                                    navigate(`/doctor/discharge/${adm.patient?.id}/${adm.id}`)
                                                }
                                            >
                                                View / Edit Summary
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorAdmissions;
