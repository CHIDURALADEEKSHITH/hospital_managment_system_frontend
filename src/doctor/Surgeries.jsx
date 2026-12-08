import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./doctor.css";

const Surgeries = () => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [surgeries, setSurgeries] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        patientId: "",
        appointmentId: "",
        surgeryName: "",
        surgeryType: "",
        preOpNotes: "",
        postOpNotes: "",
        status: "RECOMMENDED"
    });

    const loadData = async () => {
        if (!user?.userId) return;
        try {
            setLoading(true);
            setError("");
            const [surgRes, apptRes] = await Promise.all([
                api.get(`/doctor/${user.userId}/surgeries`),
                api.get(`/doctor/${user.userId}/appointments`)
            ]);
            setSurgeries(Array.isArray(surgRes.data) ? surgRes.data : []);
            setAppointments(Array.isArray(apptRes.data) ? apptRes.data : []);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load surgeries."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [user?.userId]);

    const uniquePatients = Array.from(
        new Map(
            appointments
                .filter((a) => a.patient?.id)
                .map((a) => [a.patient.id, a.patient])
        ).values()
    );

    const resetForm = () => {
        setEditingId(null);
        setFormData({
            patientId: "",
            appointmentId: "",
            surgeryName: "",
            surgeryType: "",
            preOpNotes: "",
            postOpNotes: "",
            status: "RECOMMENDED"
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        try {
            setSaving(true);
            if (editingId) {
                await api.put(`/doctor/surgery/${editingId}`, {
                    surgeryName: formData.surgeryName,
                    surgeryType: formData.surgeryType,
                    preOpNotes: formData.preOpNotes,
                    postOpNotes: formData.postOpNotes,
                    status: formData.status
                });
                setMessage("Surgery details updated successfully.");
            } else {
                if (!formData.patientId || !formData.surgeryName.trim()) {
                    setError("Patient and Surgery Name are required.");
                    setSaving(false);
                    return;
                }
                await api.post("/doctor/surgery", {
                    doctor: { id: Number(user.userId) },
                    patient: { id: Number(formData.patientId) },
                    appointment: formData.appointmentId
                        ? { id: Number(formData.appointmentId) }
                        : undefined,
                    surgeryName: formData.surgeryName.trim(),
                    surgeryType: formData.surgeryType.trim(),
                    preOpNotes: formData.preOpNotes.trim()
                });
                setMessage("Surgery recommended successfully. Receptionist can now schedule the OT & date.");
            }
            resetForm();
            await loadData();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to save surgery."));
        } finally {
            setSaving(false);
        }
    };

    const startEdit = (surgery) => {
        setEditingId(surgery.id);
        setFormData({
            patientId: surgery.patient?.id ? String(surgery.patient.id) : "",
            appointmentId: surgery.appointment?.id ? String(surgery.appointment.id) : "",
            surgeryName: surgery.surgeryName || "",
            surgeryType: surgery.surgeryType || "",
            preOpNotes: surgery.preOpNotes || "",
            postOpNotes: surgery.postOpNotes || "",
            status: surgery.status || "RECOMMENDED"
        });
        setMessage("");
        setError("");
    };

    return (
        <div className="doctor-page">
            <div className="doctor-page-header">
                <div>
                    <h1>Surgery & Operation Management</h1>
                    <p>Recommend operations, update pre/post-op clinical notes, and track surgery status</p>
                </div>

                <button
                    className="doctor-back-button"
                    onClick={() => navigate("/doctor")}
                >
                    ← Dashboard
                </button>
            </div>

            <div className="doctor-form-card">
                <div className="doctor-form-title">
                    <h2>{editingId ? `Update Surgery #${editingId}` : "Recommend New Surgery"}</h2>
                    <p>Recommended surgeries appear in the Receptionist OT scheduling queue</p>
                </div>

                {message && <div className="doctor-success">{message}</div>}
                {error && <div className="doctor-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="doctor-form-grid">
                        {!editingId && (
                            <div className="doctor-form-group">
                                <label>Patient *</label>
                                <select
                                    value={formData.patientId}
                                    onChange={(e) => {
                                        const pid = e.target.value;
                                        const matchingAppt = appointments.find(
                                            (a) => String(a.patient?.id) === String(pid)
                                        );
                                        setFormData({
                                            ...formData,
                                            patientId: pid,
                                            appointmentId: matchingAppt ? String(matchingAppt.id) : ""
                                        });
                                    }}
                                    required
                                >
                                    <option value="">Select a patient</option>
                                    {uniquePatients.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.fullName} (ID: {p.id})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="doctor-form-group">
                            <label>Surgery Name *</label>
                            <input
                                type="text"
                                placeholder="e.g. Appendectomy"
                                value={formData.surgeryName}
                                onChange={(e) => setFormData({ ...formData, surgeryName: e.target.value })}
                                required
                            />
                        </div>

                        <div className="doctor-form-group">
                            <label>Surgery Type</label>
                            <input
                                type="text"
                                placeholder="e.g. Laparoscopic / Orthopedic"
                                value={formData.surgeryType}
                                onChange={(e) => setFormData({ ...formData, surgeryType: e.target.value })}
                            />
                        </div>

                        {editingId && (
                            <div className="doctor-form-group">
                                <label>Status</label>
                                <select
                                    value={formData.status}
                                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                >
                                    <option value="RECOMMENDED">RECOMMENDED</option>
                                    <option value="SCHEDULED">SCHEDULED</option>
                                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                                    <option value="COMPLETED">COMPLETED</option>
                                    <option value="CANCELLED">CANCELLED</option>
                                </select>
                            </div>
                        )}
                    </div>

                    <div className="doctor-form-group">
                        <label>Pre-Op Clinical Notes</label>
                        <textarea
                            rows="3"
                            placeholder="Pre-operative assessment, anesthesia notes, fasting instructions..."
                            value={formData.preOpNotes}
                            onChange={(e) => setFormData({ ...formData, preOpNotes: e.target.value })}
                        />
                    </div>

                    {editingId && (
                        <div className="doctor-form-group">
                            <label>Post-Op Clinical Notes</label>
                            <textarea
                                rows="3"
                                placeholder="Operative findings, post-op recovery instructions..."
                                value={formData.postOpNotes}
                                onChange={(e) => setFormData({ ...formData, postOpNotes: e.target.value })}
                            />
                        </div>
                    )}

                    <div style={{ display: "flex", gap: "10px" }}>
                        <button
                            type="submit"
                            className="doctor-primary-button"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editingId
                                ? "Update Surgery"
                                : "Recommend Surgery"}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                className="doctor-secondary-button"
                                onClick={resetForm}
                            >
                                Cancel Edit
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="doctor-table-card" style={{ marginTop: "24px" }}>
                <div className="doctor-form-title" style={{ padding: "20px 20px 0" }}>
                    <h2>Your Surgeries ({surgeries.length})</h2>
                </div>

                {loading ? (
                    <div className="doctor-loading">Loading surgeries...</div>
                ) : surgeries.length === 0 ? (
                    <div className="doctor-empty">
                        <h3>No Surgeries Recorded</h3>
                        <p>Recommend an operation above or from a patient consultation.</p>
                    </div>
                ) : (
                    <div className="doctor-table-wrapper">
                        <table className="doctor-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Patient</th>
                                    <th>Surgery</th>
                                    <th>Type</th>
                                    <th>Schedule</th>
                                    <th>OT Room</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {surgeries.map((s) => (
                                    <tr key={s.id}>
                                        <td><strong>{s.id}</strong></td>
                                        <td>{s.patient?.fullName || `Patient ${s.patient?.id || "-"}`}</td>
                                        <td>{s.surgeryName}</td>
                                        <td>{s.surgeryType || "-"}</td>
                                        <td>
                                            {s.scheduledDate
                                                ? `${s.scheduledDate} ${s.scheduledTime || ""}`
                                                : "Not scheduled yet"}
                                        </td>
                                        <td>{s.operationTheater || "-"}</td>
                                        <td>
                                            <span className="doctor-status-badge status-confirmed">
                                                {s.status}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="doctor-secondary-button"
                                                onClick={() => startEdit(s)}
                                            >
                                                Edit / Notes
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

export default Surgeries;
