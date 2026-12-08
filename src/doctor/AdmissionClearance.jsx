import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import "./doctor.css";

const AdmissionClearance = () => {
    const { admissionId } = useParams();
    const navigate = useNavigate();

    const [admission, setAdmission] = useState(null);
    const [vitals, setVitals] = useState([]);
    const [notes, setNotes] = useState([]);
    const [consultations, setConsultations] = useState([]);
    const [prescriptions, setPrescriptions] = useState([]);
    const [labTests, setLabTests] = useState([]);
    const [surgeries, setSurgeries] = useState([]);
    const [summaries, setSummaries] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dischargeNotes, setDischargeNotes] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadAdmissionCase = async () => {
        if (!admissionId) return;
        try {
            setLoading(true);
            setError("");

            const admRes = await api.get(`/doctor/admission/${admissionId}`);
            const adm = admRes.data;
            setAdmission(adm);
            setDischargeNotes(adm?.dischargeNotes || "");

            const patientId = adm?.patient?.id;
            if (!patientId) {
                setLoading(false);
                return;
            }

            const results = await Promise.allSettled([
                api.get(`/doctor/patient/${patientId}/vitals`),
                api.get(`/doctor/patient/${patientId}/notes`),
                api.get(`/doctor/patient/${patientId}/consultations`),
                api.get(`/doctor/patient/${patientId}/prescriptions`),
                api.get(`/lab/patient/${patientId}/tests`),
                api.get(`/doctor/patient/${patientId}/surgeries`),
                api.get(`/doctor/patient/${patientId}/discharge-summaries`)
            ]);

            setVitals(results[0].status === "fulfilled" && Array.isArray(results[0].value.data) ? results[0].value.data : []);
            setNotes(results[1].status === "fulfilled" && Array.isArray(results[1].value.data) ? results[1].value.data : []);
            setConsultations(results[2].status === "fulfilled" && Array.isArray(results[2].value.data) ? results[2].value.data : []);
            setPrescriptions(results[3].status === "fulfilled" && Array.isArray(results[3].value.data) ? results[3].value.data : []);
            setLabTests(results[4].status === "fulfilled" && Array.isArray(results[4].value.data) ? results[4].value.data : []);
            setSurgeries(results[5].status === "fulfilled" && Array.isArray(results[5].value.data) ? results[5].value.data : []);
            setSummaries(results[6].status === "fulfilled" && Array.isArray(results[6].value.data) ? results[6].value.data : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load admitted patient record."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAdmissionCase();
    }, [admissionId]);

    const handleGiveClearance = async () => {
        if (!admission) return;
        try {
            setSaving(true);
            setError("");
            setMessage("");
            await api.put(`/doctor/admission/${admission.id}/recommend-discharge`, {
                notes: dischargeNotes
            });
            setMessage(
                "Discharge clearance granted. Complete or verify the Discharge Summary below so Receptionist can finalize discharge & billing."
            );
            await loadAdmissionCase();
        } catch (err) {
            setError(getErrorMessage(err, "Failed to save discharge clearance."));
        } finally {
            setSaving(false);
        }
    };

    const openLabReport = async (testId) => {
        try {
            const res = await api.get(`/lab/test/${testId}/report`, {
                responseType: "blob"
            });
            const url = window.URL.createObjectURL(
                new Blob([res.data], { type: "application/pdf" })
            );
            window.open(url, "_blank", "noopener,noreferrer");
            setTimeout(() => window.URL.revokeObjectURL(url), 60000);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to open PDF lab report."));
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

    if (loading) {
        return (
            <div className="doctor-page">
                <div className="doctor-loading">Loading admitted patient clinical review...</div>
            </div>
        );
    }

    if (!admission) {
        return (
            <div className="doctor-page">
                <div className="doctor-error">{error || "Admission record not found."}</div>
                <button className="doctor-back-button" onClick={() => navigate("/doctor/admissions")}>
                    ← Back to Admissions
                </button>
            </div>
        );
    }

    const patient = admission.patient || {};
    const isEmergency = String(admission.admissionType || "").toUpperCase() === "EMERGENCY";

    const toDateKey = (value) => {
        if (!value) return null;
        if (typeof value === "string") {
            const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
            if (match) return match[1];
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return null;
        return parsed.toISOString().slice(0, 10);
    };

    const admissionStartKey = toDateKey(admission.admissionDate);
    const admissionEndKey = toDateKey(admission.dischargeDate);

    const isWithinAdmissionWindow = (dateCandidates) => {
        const key = dateCandidates.map(toDateKey).find(Boolean);
        if (!key) return false;
        if (admissionStartKey && key < admissionStartKey) return false;
        if (admissionEndKey && key > admissionEndKey) return false;
        return true;
    };

    const belongsToCurrentAdmission = (record, { recordAdmission, recordAppointment, dateCandidates = [] } = {}) => {
        if (recordAdmission?.id) {
            return String(recordAdmission.id) === String(admission.id);
        }
        if (
            admission.appointment?.id &&
            recordAppointment?.id &&
            String(recordAppointment.id) === String(admission.appointment.id)
        ) {
            return true;
        }
        return isWithinAdmissionWindow(dateCandidates);
    };

    const sortLatestFirst = (items, dateSelector) =>
        [...items].sort((a, b) => {
            const ta = dateSelector(a) ? new Date(dateSelector(a)).getTime() : 0;
            const tb = dateSelector(b) ? new Date(dateSelector(b)).getTime() : 0;
            if (!Number.isNaN(tb - ta) && tb !== ta) return tb - ta;
            return Number(b?.id || 0) - Number(a?.id || 0);
        });

    const currentVitals = sortLatestFirst(
        vitals.filter((v) =>
            belongsToCurrentAdmission(v, {
                recordAppointment: v.appointment,
                dateCandidates: [v.recordedAt, v.appointment?.appointmentDate]
            })
        ),
        (v) => v.recordedAt || v.appointment?.appointmentDate
    );

    const admissionNotes = sortLatestFirst(
        notes.filter((n) =>
            belongsToCurrentAdmission(n, {
                recordAdmission: n.admission,
                recordAppointment: n.appointment,
                dateCandidates: [n.createdAt, n.appointment?.appointmentDate]
            })
        ),
        (n) => n.createdAt || n.appointment?.appointmentDate
    );

    const currentLabs = sortLatestFirst(
        labTests.filter((t) =>
            belongsToCurrentAdmission(t, {
                recordAdmission: t.admission,
                recordAppointment: t.appointment,
                dateCandidates: [t.reportDate, t.testDate, t.appointment?.appointmentDate]
            })
        ),
        (t) => t.reportDate || t.testDate || t.appointment?.appointmentDate
    );

    const currentPrescriptions = sortLatestFirst(
        prescriptions.filter((rx) =>
            belongsToCurrentAdmission(rx, {
                recordAppointment: rx.consultation?.appointment,
                dateCandidates: [
                    rx.prescriptionDate,
                    rx.consultation?.consultationDate,
                    rx.consultation?.appointment?.appointmentDate
                ]
            })
        ),
        (rx) => rx.prescriptionDate || rx.consultation?.consultationDate
    );

    const currentSurgeries = sortLatestFirst(
        surgeries.filter((s) =>
            belongsToCurrentAdmission(s, {
                recordAdmission: s.admission,
                recordAppointment: s.appointment || s.consultation?.appointment,
                dateCandidates: [s.createdAt, s.scheduledDate, s.appointment?.appointmentDate]
            })
        ),
        (s) => s.createdAt || s.scheduledDate
    );

    const currentConsultations = sortLatestFirst(
        consultations.filter((c) =>
            belongsToCurrentAdmission(c, {
                recordAppointment: c.appointment,
                dateCandidates: [c.consultationDate, c.appointment?.appointmentDate]
            })
        ),
        (c) => c.consultationDate || c.appointment?.appointmentDate
    );

    const latestVital = currentVitals[0] || null;
    const pendingLabsCount = currentLabs.filter(
        (t) => String(t.status || "").toUpperCase() !== "COMPLETED"
    ).length;
    const pendingSurgeriesCount = currentSurgeries.filter(
        (s) => !["COMPLETED", "CANCELLED"].includes(String(s.status || "").toUpperCase())
    ).length;
    const admissionSummary = summaries.find(
        (s) => String(s.admission?.id) === String(admission.id)
    );

    return (
        <div className="doctor-page">
            <div className="doctor-page-header">
                <div>
                    <h1>Admitted Patient Condition &amp; Discharge Clearance</h1>
                    <p>
                        Verify patient vitals, nursing condition notes, labs, and treatments before granting discharge clearance
                    </p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    {patient.id && (
                        <button
                            className="doctor-secondary-button"
                            onClick={() => navigate(`/doctor/patient/${patient.id}`)}
                        >
                            Full Patient Profile
                        </button>
                    )}
                    <button
                        className="doctor-back-button"
                        onClick={() => navigate("/doctor/admissions")}
                    >
                        ← Back to Admissions
                    </button>
                </div>
            </div>

            {message && <div className="doctor-success" style={{ marginBottom: "16px" }}>{message}</div>}
            {error && <div className="doctor-error" style={{ marginBottom: "16px" }}>{error}</div>}

            {/* PATIENT & ADMISSION SUMMARY CARD */}
            <div className="doctor-form-card" style={{ marginBottom: "20px" }}>
                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "16px",
                        flexWrap: "wrap",
                        marginBottom: "16px"
                    }}
                >
                    <div>
                        <h2 style={{ margin: 0 }}>
                            {patient.fullName || `Patient #${patient.id}`}
                        </h2>
                        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "13px" }}>
                            Admission #{admission.id}
                            {patient.uhid ? ` • UHID: ${patient.uhid}` : ""}
                            {patient.mobile ? ` • Mobile: ${patient.mobile}` : ""}
                            {patient.gender ? ` • ${patient.gender}` : ""}
                        </p>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <span
                            style={
                                isEmergency
                                    ? badgeStyle("#fee2e2", "#991b1b")
                                    : badgeStyle("#dbeafe", "#1e40af")
                            }
                        >
                            {isEmergency ? "EMERGENCY ADMISSION" : "DOCTOR RECOMMENDED"}
                        </span>
                        <span
                            style={
                                admission.status === "DISCHARGED"
                                    ? badgeStyle("#f1f5f9", "#475569")
                                    : badgeStyle("#dcfce7", "#166534")
                            }
                        >
                            {admission.status}
                        </span>
                    </div>
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "12px",
                        paddingTop: "12px",
                        borderTop: "1px solid #e2e8f0"
                    }}
                >
                    <div>
                        <small style={{ color: "#64748b" }}>Ward / Room / Bed</small>
                        <div style={{ fontWeight: 600 }}>
                            {admission.bed
                                ? `${admission.bed.wardName || "Ward"} • Rm ${admission.bed.roomNumber || "-"} • Bed ${admission.bed.bedNumber || "-"}`
                                : admission.recommendedWard
                                ? `${admission.recommendedWard} (Bed Pending)`
                                : "Pending Bed Allocation"}
                        </div>
                    </div>
                    <div>
                        <small style={{ color: "#64748b" }}>Assigned Nurse</small>
                        <div style={{ fontWeight: 600 }}>
                            {admission.assignedNurse?.fullName || "Unassigned"}
                        </div>
                    </div>
                    <div>
                        <small style={{ color: "#64748b" }}>Admitted On</small>
                        <div style={{ fontWeight: 600 }}>{admission.admissionDate || "-"}</div>
                    </div>
                    <div>
                        <small style={{ color: "#64748b" }}>Admission Reason</small>
                        <div style={{ fontWeight: 600 }}>{admission.reason || "-"}</div>
                    </div>
                </div>
            </div>

            {/* CLINICAL READINESS INDICATORS */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                    gap: "14px",
                    marginBottom: "20px"
                }}
            >
                <div className="doctor-form-card" style={{ padding: "16px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>LATEST VITALS RECORDED</small>
                    <h3 style={{ margin: "6px 0 0" }}>
                        {latestVital ? `BP ${latestVital.bloodPressure || "-"} • SpO2 ${latestVital.spo2 ?? "-"}%` : "No Vitals Yet"}
                    </h3>
                </div>
                <div className="doctor-form-card" style={{ padding: "16px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>NURSING CONDITION NOTES</small>
                    <h3 style={{ margin: "6px 0 0" }}>{admissionNotes.length} Note(s)</h3>
                </div>
                <div className="doctor-form-card" style={{ padding: "16px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>PENDING LAB TESTS</small>
                    <h3 style={{ margin: "6px 0 0", color: pendingLabsCount > 0 ? "#b45309" : "#166534" }}>
                        {pendingLabsCount > 0 ? `${pendingLabsCount} Pending` : "All Clear"}
                    </h3>
                </div>
                <div className="doctor-form-card" style={{ padding: "16px" }}>
                    <small style={{ color: "#64748b", fontWeight: 600 }}>ACTIVE SURGERIES</small>
                    <h3 style={{ margin: "6px 0 0", color: pendingSurgeriesCount > 0 ? "#b45309" : "#166534" }}>
                        {pendingSurgeriesCount > 0 ? `${pendingSurgeriesCount} Open` : "None Pending"}
                    </h3>
                </div>
            </div>

            {/* VITALS & NURSING NOTES */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                    gap: "20px",
                    marginBottom: "20px"
                }}
            >
                <div className="doctor-table-card" style={{ padding: "20px" }}>
                    <div className="doctor-form-title" style={{ marginBottom: "12px" }}>
                        <h2>Recent Vitals ({currentVitals.length})</h2>
                        <p>Current admission vitals{admissionStartKey ? ` (from ${admissionStartKey})` : ""}</p>
                    </div>
                    {currentVitals.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "13px" }}>No vitals recorded yet for this admission.</p>
                    ) : (
                        <div className="doctor-table-wrapper">
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Recorded</th>
                                        <th>Temp</th>
                                        <th>BP</th>
                                        <th>Pulse</th>
                                        <th>SpO2</th>
                                        <th>RR</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentVitals.slice(0, 6).map((v) => (
                                        <tr key={v.id}>
                                            <td>{v.recordedAt ? String(v.recordedAt).replace("T", " ").slice(0, 16) : "-"}</td>
                                            <td>{v.temperature != null ? `${v.temperature}°F` : "-"}</td>
                                            <td>{v.bloodPressure || "-"}</td>
                                            <td>{v.pulse != null ? `${v.pulse} bpm` : "-"}</td>
                                            <td>{v.spo2 != null ? `${v.spo2}%` : "-"}</td>
                                            <td>{v.respiratoryRate != null ? `${v.respiratoryRate}/m` : "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="doctor-table-card" style={{ padding: "20px" }}>
                    <div className="doctor-form-title" style={{ marginBottom: "12px" }}>
                        <h2>Nursing Condition Notes ({admissionNotes.length})</h2>
                        <p>Ward nurse observations and bedside condition logs</p>
                    </div>
                    {admissionNotes.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "13px" }}>No nursing notes recorded yet.</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "260px", overflowY: "auto" }}>
                            {admissionNotes.map((n) => (
                                <div
                                    key={n.id}
                                    style={{
                                        padding: "10px 12px",
                                        borderRadius: "8px",
                                        border: "1px solid #e2e8f0",
                                        background: "#f8fafc"
                                    }}
                                >
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b", marginBottom: "4px" }}>
                                        <strong>{n.noteType || "OBSERVATION"} • {n.nurse?.fullName || "Nurse"}</strong>
                                        <span>{n.createdAt ? String(n.createdAt).replace("T", " ").slice(0, 16) : ""}</span>
                                    </div>
                                    <div style={{ fontSize: "13px", color: "#0f172a" }}>{n.note}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* LABS, PRESCRIPTIONS, CONSULTATIONS & SURGERIES */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                    gap: "20px",
                    marginBottom: "20px"
                }}
            >
                <div className="doctor-table-card" style={{ padding: "20px" }}>
                    <div className="doctor-form-title" style={{ marginBottom: "12px" }}>
                        <h2>Lab Investigations ({currentLabs.length})</h2>
                    </div>
                    {currentLabs.length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: "13px" }}>No lab tests ordered for this admission.</p>
                    ) : (
                        <div className="doctor-table-wrapper">
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Test</th>
                                        <th>Status</th>
                                        <th>Result / Report</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentLabs.map((t) => (
                                        <tr key={t.id}>
                                            <td>{t.testName}</td>
                                            <td>
                                                <span
                                                    style={
                                                        String(t.status || "").toUpperCase() === "COMPLETED"
                                                            ? badgeStyle("#dcfce7", "#166534")
                                                            : badgeStyle("#fef3c7", "#92400e")
                                                    }
                                                >
                                                    {t.status}
                                                </span>
                                            </td>
                                            <td>
                                                {t.result || t.notes || "-"}
                                                {String(t.status || "").toUpperCase() === "COMPLETED" && (
                                                    <div>
                                                        <button
                                                            type="button"
                                                            className="doctor-secondary-button"
                                                            style={{ marginTop: "4px", padding: "4px 8px", fontSize: "11px" }}
                                                            onClick={() => openLabReport(t.id)}
                                                        >
                                                            View PDF
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="doctor-table-card" style={{ padding: "20px" }}>
                    <div className="doctor-form-title" style={{ marginBottom: "12px" }}>
                        <h2>Medications &amp; Surgeries</h2>
                    </div>
                    <div style={{ marginBottom: "14px" }}>
                        <strong style={{ fontSize: "13px" }}>Recent Prescriptions ({currentPrescriptions.length})</strong>
                        {currentPrescriptions.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: "13px", margin: "4px 0 0" }}>None recorded for this admission.</p>
                        ) : (
                            <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "13px" }}>
                                {currentPrescriptions.slice(0, 4).map((rx) => (
                                    <li key={rx.id}>
                                        {rx.medicine || rx.medicineName || "Medication"} — {rx.dosage || ""} {rx.frequency || ""} ({rx.duration || ""})
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div style={{ marginBottom: "14px" }}>
                        <strong style={{ fontSize: "13px" }}>Surgeries / Procedures ({currentSurgeries.length})</strong>
                        {currentSurgeries.length === 0 ? (
                            <p style={{ color: "#64748b", fontSize: "13px", margin: "4px 0 0" }}>No surgeries ordered for this admission.</p>
                        ) : (
                            <ul style={{ margin: "6px 0 0", paddingLeft: "18px", fontSize: "13px" }}>
                                {currentSurgeries.map((s) => (
                                    <li key={s.id}>
                                        {s.surgeryName} — <strong>{s.status}</strong>
                                        {s.postOpNotes ? ` (${s.postOpNotes})` : ""}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                    <div>
                        <strong style={{ fontSize: "13px" }}>Latest Consultation Diagnosis</strong>
                        <p style={{ fontSize: "13px", color: "#334155", margin: "4px 0 0" }}>
                            {currentConsultations[0]?.diagnosis || "No consultation diagnosis logged for this admission"}
                        </p>
                    </div>
                </div>
            </div>

            {/* DOCTOR DISCHARGE CLEARANCE ACTION PANEL */}
            <div
                className="doctor-form-card"
                style={{
                    borderLeft: admission.dischargeRecommended ? "4px solid #16a34a" : "4px solid #0284c7"
                }}
            >
                <div className="doctor-form-title">
                    <h2>Doctor Discharge Clearance Decision</h2>
                    <p>
                        Granting discharge clearance notifies Receptionist. Final physical discharge happens in the Receptionist Discharge desk only after your Clearance + Discharge Summary + Final Billing Settlement are complete.
                    </p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px" }}>
                    <span
                        style={
                            admission.dischargeRecommended
                                ? badgeStyle("#dcfce7", "#166534")
                                : badgeStyle("#fef3c7", "#92400e")
                        }
                    >
                        {admission.dischargeRecommended
                            ? "✓ Doctor Discharge Clearance Granted"
                            : "⏳ Clinical Clearance Pending"}
                    </span>
                    <span
                        style={
                            admission.dischargeSummaryReady || admissionSummary
                                ? badgeStyle("#dcfce7", "#166534")
                                : badgeStyle("#f1f5f9", "#475569")
                        }
                    >
                        {admission.dischargeSummaryReady || admissionSummary
                            ? "✓ Discharge Summary Saved"
                            : "📄 Discharge Summary Required"}
                    </span>
                </div>

                {admission.status === "ADMITTED" && (
                    <div className="doctor-form-group">
                        <label>Clinical Discharge Clearance Notes (for Nurse &amp; Receptionist)</label>
                        <textarea
                            rows="3"
                            placeholder="Condition verified stable, vitals within normal range, fit for discharge after summary & final billing..."
                            value={dischargeNotes}
                            onChange={(e) => setDischargeNotes(e.target.value)}
                        />
                    </div>
                )}

                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "12px" }}>
                    {admission.status === "ADMITTED" && (
                        <button
                            type="button"
                            className="doctor-primary-button"
                            disabled={saving}
                            onClick={handleGiveClearance}
                        >
                            {saving
                                ? "Saving Clearance..."
                                : admission.dischargeRecommended
                                ? "Update Discharge Clearance Note"
                                : "Verify Condition & Give Discharge Clearance"}
                        </button>
                    )}

                    <button
                        type="button"
                        className="doctor-secondary-button"
                        onClick={() => navigate(`/doctor/discharge/${patient.id}/${admission.id}`)}
                    >
                        {admission.dischargeSummaryReady || admissionSummary
                            ? "Edit Discharge Summary"
                            : "Write Discharge Summary"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdmissionClearance;
