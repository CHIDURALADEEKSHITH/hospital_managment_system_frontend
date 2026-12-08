import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage, getLocalDateString } from "../services/api";
import "./doctor.css";

const Consultation = () => {

    const navigate = useNavigate();

    // Get optional Patient ID and Appointment ID from URL
    const { patientId: routePatientId, appointmentId: routeAppointmentId } = useParams();

    const { user } = useAuth();
    const today = getLocalDateString();

    const [appointments, setAppointments] = useState([]);
    const [selectedAppointmentId, setSelectedAppointmentId] = useState(
        routeAppointmentId || ""
    );

    const [existingConsultationId, setExistingConsultationId] = useState(null);
    const [latestVitals, setLatestVitals] = useState(null);
    const [vitalsLoading, setVitalsLoading] = useState(false);
    const [vitalsChecked, setVitalsChecked] = useState(false);

    const [formData, setFormData] = useState({
        symptoms: "",
        examination: "",
        diagnosis: "",
        clinicalNotes: "",
        treatmentPlan: "",
        followUpDate: "",
        recommendation: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (routeAppointmentId) {
            setSelectedAppointmentId(String(routeAppointmentId));
        }
    }, [routeAppointmentId]);

    useEffect(() => {
        if (!user?.userId) return;
        const fetchAppointments = async () => {
            try {
                const res = await api.get(`/doctor/${user.userId}/appointments`);
                setAppointments(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error("Failed loading doctor appointments:", err);
                setAppointments([]);
            }
        };
        fetchAppointments();
    }, [user?.userId]);

    const activeAppointment = appointments.find(
        (appt) => String(appt.id) === String(selectedAppointmentId)
    );

    const activePatientId =
        routePatientId ||
        activeAppointment?.patient?.id ||
        activeAppointment?.patientId ||
        "";

    const activeAppointmentId =
        routeAppointmentId || selectedAppointmentId || "";

    useEffect(() => {
        if (!activeAppointmentId) {
            setExistingConsultationId(null);
            setLatestVitals(null);
            setVitalsChecked(false);
            return;
        }

        const loadExistingConsultationAndVitals = async () => {
            setVitalsLoading(true);
            setVitalsChecked(false);
            try {
                const consultRes = await api.get(
                    `/doctor/consultation/appointment/${activeAppointmentId}`
                );
                const c = consultRes.data;
                if (c && c.id) {
                    setExistingConsultationId(c.id);
                    const rec = c.admissionRecommended
                        ? "ADMISSION"
                        : c.operationRecommended
                        ? "OPERATION"
                        : c.dischargeRecommended
                        ? "DISCHARGE"
                        : "NONE";
                    setFormData({
                        symptoms: c.symptoms || "",
                        examination: c.examination || "",
                        diagnosis: c.diagnosis || "",
                        clinicalNotes: c.clinicalNotes || "",
                        treatmentPlan: c.treatmentPlan || "",
                        followUpDate: c.followUpDate
                            ? String(c.followUpDate).slice(0, 10)
                            : "",
                        recommendation: rec
                    });
                } else {
                    setExistingConsultationId(null);
                }
            } catch {
                setExistingConsultationId(null);
            }

            try {
                const vitalsRes = await api.get(
                    `/doctor/appointment/${activeAppointmentId}/vitals`
                );
                const list = Array.isArray(vitalsRes.data) ? vitalsRes.data : [];
                setLatestVitals(list[0] || null);
            } catch {
                setLatestVitals(null);
            } finally {
                setVitalsLoading(false);
                setVitalsChecked(true);
            }
        };

        loadExistingConsultationAndVitals();
    }, [activeAppointmentId]);

    const handleAppointmentChange = (e) => {
        const apptId = e.target.value;
        setSelectedAppointmentId(apptId);
        setMessage("");
        setError("");
        setExistingConsultationId(null);
        setLatestVitals(null);
        setFormData({
            symptoms: "",
            examination: "",
            diagnosis: "",
            clinicalNotes: "",
            treatmentPlan: "",
            followUpDate: "",
            recommendation: ""
        });
    };


    // Handle form input changes
    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };


    // Save consultation
    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");

        if (!activePatientId) {
            setError("Please select a patient appointment first.");
            return;
        }

        if (!activeAppointmentId) {
            setError("Please select an appointment.");
            return;
        }

        if (!user?.userId) {
            setError("Doctor information is missing. Please login again.");
            return;
        }

        if (!latestVitals) {
            setError("Vitals are not available for this appointment yet. Nurse must record vitals before consultation.");
            return;
        }

        try {

            setLoading(true);

            const rec = (formData.recommendation || "NONE").toUpperCase();

            const data = {
                doctor: {
                    id: Number(user.userId)
                },
                patient: {
                    id: Number(activePatientId)
                },
                appointment: {
                    id: Number(activeAppointmentId)
                },
                symptoms: formData.symptoms,
                examination: formData.examination,
                diagnosis: formData.diagnosis,
                clinicalNotes: formData.clinicalNotes,
                treatmentPlan: formData.treatmentPlan,
                followUpDate: formData.followUpDate || null,
                recommendation: rec,
                admissionRecommended: rec === "ADMISSION",
                operationRecommended: rec === "OPERATION",
                dischargeRecommended: rec === "DISCHARGE"
            };

            const res = await api.post("/doctor/consultation", data);
            if (res.data?.id) {
                setExistingConsultationId(res.data.id);
            }

            setMessage(
                rec === "OPERATION"
                    ? "Consultation saved and Surgery request queued automatically."
                    : existingConsultationId
                    ? "Consultation has been updated successfully."
                    : "Consultation has been saved successfully."
            );

        } catch (err) {

            console.error(
                "Consultation save error:",
                err
            );

            setError(
                getErrorMessage(err, "Unable to save consultation.")
            );

        } finally {

            setLoading(false);
        }
    };


    return (

        <div className="doctor-page">

            {/* ================= HEADER ================= */}

            <div className="doctor-page-header">

                <div>

                    <h1>
                        Patient Consultation
                    </h1>

                    <p>
                        Record clinical findings and treatment plan
                    </p>

                </div>


                <button
                    className="doctor-back-button"
                    onClick={() =>
                        navigate("/doctor/appointments")
                    }
                >
                    ← Appointments
                </button>

            </div>


            {/* ================= FORM CARD ================= */}

            <div className="doctor-form-card">


                {/* ================= PATIENT / APPOINTMENT INFO ================= */}

                <div className="consultation-patient-banner">

                    <div className="consultation-patient-icon">
                        🧑
                    </div>


                    <div>

                        <span>
                            Patient
                        </span>

                        <strong>
                            {activeAppointment?.patient?.fullName
                                ? `${activeAppointment.patient.fullName} (ID: ${activePatientId})`
                                : activePatientId || "Not selected"}
                        </strong>

                    </div>


                    <div>

                        <span>
                            Appointment ID
                        </span>

                        <strong>
                            {activeAppointmentId || "-"}
                        </strong>

                    </div>

                </div>

                {!routeAppointmentId && (
                    <div className="doctor-form-group" style={{ marginBottom: "20px" }}>
                        <label>Select Patient Appointment</label>
                        <select
                            value={selectedAppointmentId}
                            onChange={handleAppointmentChange}
                        >
                            <option value="">Choose an appointment to consult</option>
                            {appointments.map((appt) => (
                                <option key={appt.id} value={appt.id}>
                                    {appt.patient?.fullName || `Patient ${appt.patient?.id}`} —{" "}
                                    {appt.appointmentDate} {appt.appointmentTime} ({appt.status})
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                {activeAppointmentId && vitalsLoading && (
                    <div className="doctor-loading" style={{ marginBottom: "20px" }}>
                        Checking patient vitals for this appointment...
                    </div>
                )}

                {activeAppointmentId && vitalsChecked && !vitalsLoading && !latestVitals && (
                    <div className="doctor-error" style={{ marginBottom: "20px" }}>
                        Vitals are not available for this appointment yet. Please ask the nurse to record patient vitals before starting consultation.
                    </div>
                )}

                {latestVitals && (
                    <div
                        className="consultation-patient-banner"
                        style={{ marginBottom: "20px", background: "#f4fbf9" }}
                    >
                        <div className="consultation-patient-icon">❤️</div>
                        <div>
                            <span>Latest Nurse Vitals</span>
                            <strong>
                                BP: {latestVitals.bloodPressure || "-"} | Temp:{" "}
                                {latestVitals.temperature || "-"} | Pulse:{" "}
                                {latestVitals.pulse ?? latestVitals.pulseRate ?? latestVitals.heartRate ?? "-"} | SpO2:{" "}
                                {latestVitals.spo2 ?? latestVitals.oxygenSaturation ?? "-"}
                            </strong>
                        </div>
                    </div>
                )}


                {/* ================= SUCCESS MESSAGE ================= */}

                {message && (

                    <div className="doctor-success">

                        {message}

                    </div>

                )}


                {/* ================= ERROR MESSAGE ================= */}

                {error && (

                    <div className="doctor-error">

                        {error}

                    </div>

                )}


                {/* ================= CONSULTATION FORM ================= */}

                <form onSubmit={handleSubmit}>


                    {/* ================= SYMPTOMS ================= */}

                    <div className="doctor-form-group">

                        <label>
                            Symptoms
                        </label>

                        <textarea
                            name="symptoms"
                            value={formData.symptoms}
                            onChange={handleChange}
                            placeholder="Enter patient symptoms..."
                            rows="4"
                            required
                        />

                    </div>


                    {/* ================= EXAMINATION ================= */}

                    <div className="doctor-form-group">

                        <label>
                            Examination
                        </label>

                        <textarea
                            name="examination"
                            value={formData.examination}
                            onChange={handleChange}
                            placeholder="Enter examination findings..."
                            rows="4"
                        />

                    </div>


                    {/* ================= DIAGNOSIS ================= */}

                    <div className="doctor-form-group">

                        <label>
                            Diagnosis
                        </label>

                        <textarea
                            name="diagnosis"
                            value={formData.diagnosis}
                            onChange={handleChange}
                            placeholder="Enter diagnosis..."
                            rows="4"
                            required
                        />

                    </div>


                    {/* ================= CLINICAL NOTES ================= */}

                    <div className="doctor-form-group">

                        <label>
                            Clinical Notes
                        </label>

                        <textarea
                            name="clinicalNotes"
                            value={formData.clinicalNotes}
                            onChange={handleChange}
                            placeholder="Enter clinical notes..."
                            rows="4"
                        />

                    </div>


                    {/* ================= TREATMENT PLAN ================= */}

                    <div className="doctor-form-group">

                        <label>
                            Treatment Plan
                        </label>

                        <textarea
                            name="treatmentPlan"
                            value={formData.treatmentPlan}
                            onChange={handleChange}
                            placeholder="Enter treatment plan..."
                            rows="4"
                        />

                    </div>


                    {/* ================= FOLLOW UP + RECOMMENDATION ================= */}

                    <div className="doctor-form-grid">


                        {/* FOLLOW UP DATE */}

                        <div className="doctor-form-group">

                            <label>
                                Follow-up Date
                            </label>

                            <input
                                type="date"
                                name="followUpDate"
                                min={today}
                                value={formData.followUpDate}
                                onChange={handleChange}
                            />

                        </div>


                        {/* RECOMMENDATION */}

                        <div className="doctor-form-group">

                            <label>
                                Recommendation
                            </label>

                            <select
                                name="recommendation"
                                value={formData.recommendation}
                                onChange={handleChange}
                            >

                                <option value="">
                                    Select Recommendation
                                </option>

                                <option value="NONE">
                                    No Special Recommendation
                                </option>

                                <option value="ADMISSION">
                                    Recommend Admission
                                </option>

                                <option value="OPERATION">
                                    Recommend Operation
                                </option>

                                <option value="DISCHARGE">
                                    Recommend Discharge
                                </option>

                            </select>

                            {formData.recommendation === "ADMISSION" && (
                                <small style={{ display: "block", marginTop: "6px", color: "#0369a1", fontWeight: 600 }}>
                                    ✓ Saving this consultation will add the patient to Receptionist → Doctor Recommended Admissions.
                                </small>
                            )}

                        </div>

                    </div>


                    {/* ================= SAVE BUTTON ================= */}

                    <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                        <button
                            type="submit"
                            className="doctor-primary-button"
                            disabled={loading || !activeAppointmentId || vitalsLoading || !latestVitals}
                        >

                            {loading
                                ? "Saving Consultation..."
                                : existingConsultationId
                                ? "Update Consultation"
                                : "Save Consultation"
                            }

                        </button>

                        {activePatientId && activeAppointmentId && (
                            <>
                                <button
                                    type="button"
                                    className="doctor-secondary-button"
                                    onClick={() =>
                                        navigate(
                                            `/doctor/prescriptions/${activePatientId}/${activeAppointmentId}`
                                        )
                                    }
                                >
                                    💊 Prescriptions
                                </button>
                                <button
                                    type="button"
                                    className="doctor-secondary-button"
                                    onClick={() =>
                                        navigate(
                                            `/doctor/lab-orders/${activePatientId}/${activeAppointmentId}`
                                        )
                                    }
                                >
                                    🧪 Lab Orders
                                </button>
                                <button
                                    type="button"
                                    className="doctor-secondary-button"
                                    onClick={() => navigate("/doctor/surgeries")}
                                >
                                    🏥 Surgeries
                                </button>
                            </>
                        )}
                    </div>

                </form>

            </div>

        </div>
    );
};

export default Consultation;