import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage, getLocalDateString } from "../services/api";
import "./receptionist.css";

const Admissions = () => {

    const navigate = useNavigate();
    const { logout: clearAuth } = useAuth();

    // =========================================================
    // USER
    // =========================================================

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    // =========================================================
    // PATIENT SEARCH
    // =========================================================

    const [patientSearch, setPatientSearch] =
        useState("");

    const [patient, setPatient] =
        useState(null);

    const [searching, setSearching] =
        useState(false);

    // =========================================================
    // APPOINTMENTS
    // =========================================================

    const [appointments, setAppointments] =
        useState([]);

    const [selectedAppointment, setSelectedAppointment] =
        useState(null);

    const [loadingAppointments, setLoadingAppointments] =
        useState(false);

    // =========================================================
    // ADMISSION FORM
    // =========================================================

    const [admissionDate, setAdmissionDate] =
        useState(getLocalDateString());

    const [reason, setReason] =
        useState("");

    const [recommendedWard, setRecommendedWard] = useState("");
    const [isEmergencyAdmission, setIsEmergencyAdmission] = useState(false);
    const [emergencyDoctorId, setEmergencyDoctorId] = useState("");

    const [selectedNurseId, setSelectedNurseId] = useState("");
    const [nurses, setNurses] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [allAdmissions, setAllAdmissions] = useState([]);
    const [recommendedAdmissions, setRecommendedAdmissions] = useState([]);
    const [recommendedDischarges, setRecommendedDischarges] = useState([]);
    const [surgeries, setSurgeries] = useState([]);
    const [schedulingSurgeryId, setSchedulingSurgeryId] = useState(null);
    const [surgeryScheduleForm, setSurgeryScheduleForm] = useState({
        scheduledDate: "",
        scheduledTime: "",
        operationTheater: "",
        estimatedCost: "",
        status: "SCHEDULED"
    });

    const [saving, setSaving] =
        useState(false);

    const loadOperationalQueues = async () => {
        try {
            const [nurseRes, doctorRes, admRes, recAdmRes, recDisRes, surgRes] = await Promise.allSettled([
                api.get("/receptionist/nurses"),
                api.get("/receptionist/doctors"),
                api.get("/receptionist/admissions"),
                api.get("/receptionist/recommended-admissions"),
                api.get("/receptionist/recommended-discharges"),
                api.get("/receptionist/surgeries")
            ]);

            setNurses(nurseRes.status === "fulfilled" && Array.isArray(nurseRes.value.data) ? nurseRes.value.data : []);
            setDoctors(doctorRes.status === "fulfilled" && Array.isArray(doctorRes.value.data) ? doctorRes.value.data : []);
            setAllAdmissions(admRes.status === "fulfilled" && Array.isArray(admRes.value.data) ? admRes.value.data : []);
            setRecommendedAdmissions(recAdmRes.status === "fulfilled" && Array.isArray(recAdmRes.value.data) ? recAdmRes.value.data : []);
            setRecommendedDischarges(recDisRes.status === "fulfilled" && Array.isArray(recDisRes.value.data) ? recDisRes.value.data : []);
            setSurgeries(surgRes.status === "fulfilled" && Array.isArray(surgRes.value.data) ? surgRes.value.data : []);
        } catch (err) {
            console.error("Failed loading queues:", err);
        }
    };

    useEffect(() => {
        loadOperationalQueues();
    }, []);

    // =========================================================
    // MESSAGES
    // =========================================================

    const [message, setMessage] =
        useState("");

    const [error, setError] =
        useState("");

    // =========================================================
    // SEARCH PATIENT
    // =========================================================

    const searchPatient = async () => {

        setMessage("");
        setError("");

        if (!patientSearch.trim()) {

            setError(
                "Please enter Patient ID or UHID."
            );

            return;
        }

        try {

            setSearching(true);

            const value =
                patientSearch.trim();

            let response;

            if (/^\d{10}$/.test(value)) {
                response = await api.get(`/receptionist/patient/mobile/${encodeURIComponent(value)}`);
            } else if (/^\d+$/.test(value)) {
                try {
                    response = await api.get(`/receptionist/patient/${encodeURIComponent(value)}`);
                } catch {
                    response = await api.get(`/receptionist/patient/uhid/${encodeURIComponent(value)}`);
                }
            } else {
                response = await api.get(`/receptionist/patient/uhid/${encodeURIComponent(value)}`);
            }

            const foundPatient =
                response.data;

            setPatient(
                foundPatient
            );

            await loadAppointments(
                foundPatient.id
            );

        } catch (err) {

            console.error(
                "Patient search failed:",
                err
            );

            // Try mobile
            try {

                const mobileResponse =
                    await api.get(
                        `/receptionist/patient/mobile/${patientSearch.trim()}`
                    );

                const foundPatient =
                    mobileResponse.data;

                setPatient(
                    foundPatient
                );

                await loadAppointments(
                    foundPatient.id
                );

                setError("");

            } catch (mobileError) {

                console.error(
                    "Mobile search failed:",
                    mobileError
                );

                setPatient(null);
                setAppointments([]);
                setSelectedAppointment(null);

                setError(
                    "Patient not found."
                );

            }

        } finally {

            setSearching(false);

        }
    };

    // =========================================================
    // LOAD APPOINTMENTS
    // =========================================================

    const loadAppointments = async (
        patientId
    ) => {

        try {

            setLoadingAppointments(
                true
            );

            const response =
                await api.get(
                    "/receptionist/appointments"
                );

            const allAppointments =
                response.data || [];

            const patientAppointments =
                allAppointments.filter(
                    (appointment) =>
                        Number(
                            appointment.patient?.id
                        ) ===
                        Number(patientId)
                );

            setAppointments(
                patientAppointments
            );

        } catch (err) {

            console.error(
                "Unable to load appointments:",
                err
            );

            setAppointments([]);

            setError(
                "Unable to load appointments."
            );

        } finally {

            setLoadingAppointments(
                false
            );

        }
    };

    // =========================================================
    // SELECT APPOINTMENT
    // =========================================================

    const selectAppointment = (
        appointment
    ) => {

        setSelectedAppointment(
            appointment
        );

        setMessage("");
        setError("");
    };

    // =========================================================
    // CREATE ADMISSION
    // =========================================================

    const selectedAppointmentHasRecommendation = Boolean(
        selectedAppointment &&
            recommendedAdmissions.some(
                (rec) => String(rec.appointment?.id) === String(selectedAppointment.id)
            )
    );

    const createAdmission = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!patient) {
            setError("Please select a patient.");
            return;
        }

        if (!isEmergencyAdmission && !selectedAppointment) {
            setError("Please select a doctor-recommended appointment, or mark this as an Emergency Admission.");
            return;
        }

        if (!isEmergencyAdmission && !selectedAppointmentHasRecommendation) {
            setError(
                "Doctor has not recommended admission for this appointment. Choose from Doctor Recommended Admissions or enable Emergency / Direct Admission."
            );
            return;
        }

        const resolvedDoctorId =
            selectedAppointment?.doctor?.id ||
            (isEmergencyAdmission && emergencyDoctorId ? Number(emergencyDoctorId) : null);

        if (!resolvedDoctorId) {
            setError("Please select an attending doctor for the admission.");
            return;
        }

        if (!reason.trim()) {
            setError(
                isEmergencyAdmission
                    ? "Please enter the emergency admission reason."
                    : "Please enter the admission reason."
            );
            return;
        }

        try {
            setSaving(true);

            const admissionData = {
                patient: {
                    id: Number(patient.id)
                },
                doctor: {
                    id: Number(resolvedDoctorId)
                },
                appointment: selectedAppointment
                    ? { id: Number(selectedAppointment.id) }
                    : null,
                assignedNurse: selectedNurseId
                    ? { id: Number(selectedNurseId) }
                    : null,
                admissionDate,
                admissionType: isEmergencyAdmission ? "EMERGENCY" : "RECOMMENDED",
                recommendedWard: recommendedWard.trim() || null,
                reason: reason.trim(),
                status: "ADMITTED"
            };

            const response = await api.post("/receptionist/admission", admissionData);

            setMessage(
                `${isEmergencyAdmission ? "Emergency admission" : "Admission"} #${response.data.id} created successfully for ${patient.fullName || `Patient #${patient.id}`}.`
            );

            setReason("");
            setRecommendedWard("");
            setSelectedNurseId("");
            setEmergencyDoctorId("");
            setIsEmergencyAdmission(false);
            setSelectedAppointment(null);
            await loadOperationalQueues();
        } catch (err) {
            console.error("Admission creation failed:", err);
            setError(getErrorMessage(err, "Unable to create admission."));
        } finally {
            setSaving(false);
        }
    };

    // =========================================================
    // LOGOUT
    // =========================================================

    const logout = () => {

        clearAuth();

        navigate("/");

    };

    // =========================================================
    // PAGE
    // =========================================================

    const selectRecommendedAdmission = async (consultation) => {
        setMessage("");
        setError("");
        const p = consultation.patient;
        const appt = consultation.appointment;
        if (!p?.id) return;
        setIsEmergencyAdmission(false);
        setEmergencyDoctorId("");
        setPatient(p);
        setPatientSearch(p.uhid || String(p.id));
        await loadAppointments(p.id);
        if (appt) {
            setSelectedAppointment(appt);
        }
        setReason(
            consultation.diagnosis
                ? `Doctor Recommended Admission — ${consultation.diagnosis}`
                : "Doctor Recommended Admission"
        );
    };

    const assignNurse = async (admissionId, nurseId) => {
        if (!nurseId) return;
        setMessage("");
        setError("");
        try {
            await api.put(`/receptionist/admission/${admissionId}/assign-nurse/${nurseId}`);
            setMessage(`Nurse assigned to Admission #${admissionId}.`);
            await loadOperationalQueues();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to assign nurse."));
        }
    };

    const handleDischarge = async (admissionId) => {
        setMessage("");
        setError("");
        try {
            await api.put(`/receptionist/admission/${admissionId}/discharge`);
            setMessage(`Admission #${admissionId} discharged successfully and bed released.`);
            await loadOperationalQueues();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to discharge patient."));
        }
    };

    const startSurgerySchedule = (surgery) => {
        setSchedulingSurgeryId(surgery.id);
        setSurgeryScheduleForm({
            scheduledDate: surgery.scheduledDate || getLocalDateString(),
            scheduledTime: surgery.scheduledTime || "10:00",
            operationTheater: surgery.operationTheater || "OT-1",
            estimatedCost: surgery.estimatedCost != null ? String(surgery.estimatedCost) : "15000",
            status: "SCHEDULED"
        });
    };

    const saveSurgerySchedule = async (e) => {
        e.preventDefault();
        if (!schedulingSurgeryId) return;
        setMessage("");
        setError("");
        try {
            await api.put(`/receptionist/surgery/${schedulingSurgeryId}/schedule`, {
                scheduledDate: surgeryScheduleForm.scheduledDate,
                scheduledTime: surgeryScheduleForm.scheduledTime,
                operationTheater: surgeryScheduleForm.operationTheater,
                estimatedCost: Number(surgeryScheduleForm.estimatedCost || 0),
                status: surgeryScheduleForm.status
            });
            setMessage(`Surgery #${schedulingSurgeryId} scheduled successfully.`);
            setSchedulingSurgeryId(null);
            await loadOperationalQueues();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to schedule surgery."));
        }
    };

    return (

        <div className="receptionist-page">

            {/* =================================================
                SIDEBAR
            ================================================= */}

            <aside className="receptionist-sidebar">

                <div className="receptionist-logo">

                    <div className="receptionist-logo-icon">
                        +
                    </div>

                    <div>

                        <h2>
                            HMS
                        </h2>

                        <span>
                            Receptionist Portal
                        </span>

                    </div>

                </div>

                <nav className="receptionist-nav">

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist"
                            )
                        }
                    >
                        <span>▣</span>
                        Dashboard
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/patients"
                            )
                        }
                    >
                        <span>👥</span>
                        Patient Search
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/appointments"
                            )
                        }
                    >
                        <span>📅</span>
                        Appointments
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/walk-in"
                            )
                        }
                    >
                        <span>🚶</span>
                        Walk-In
                    </button>

                    <button
                        className="active"
                    >
                        <span>🏥</span>
                        Admissions
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/discharge"
                            )
                        }
                    >
                        <span>🚪</span>
                        Discharge
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/billing"
                            )
                        }
                    >
                        <span>💳</span>
                        Billing
                    </button>

                    <button
                        onClick={() =>
                            navigate(
                                "/receptionist/profile"
                            )
                        }
                    >
                        <span>👤</span>
                        My Profile
                    </button>

                </nav>

                <button
                    className="receptionist-logout"
                    onClick={logout}
                >
                    Logout
                </button>

            </aside>

            {/* =================================================
                MAIN
            ================================================= */}

            <main className="receptionist-main">

                <header className="receptionist-header">

                    <div>

                        <p className="receptionist-label">
                            HOSPITAL ADMISSIONS
                        </p>

                        <h1>
                            Admissions
                        </h1>

                        <p>
                            Select the patient's appointment
                            before creating an admission.
                        </p>

                    </div>

                </header>

                {/* =================================================
                    MESSAGES
                ================================================= */}

                {message && (

                    <div className="receptionist-success">

                        {message}

                    </div>

                )}

                {error && (

                    <div className="receptionist-error">

                        {error}

                    </div>

                )}

                {/* =================================================
                    DOCTOR RECOMMENDED ADMISSIONS QUEUE (NORMAL FLOW)
                ================================================= */}

                <section className="receptionist-form-card" style={{ marginBottom: "24px" }}>
                    <div className="receptionist-form-heading">
                        <h2>Doctor Recommended Admissions ({recommendedAdmissions.length})</h2>
                        <p>
                            Consultations where the doctor recommended inpatient admission. Select one to admit directly.
                        </p>
                    </div>

                    {recommendedAdmissions.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>
                            No pending doctor admission recommendations.
                        </p>
                    ) : (
                        <div className="receptionist-table-wrapper">
                            <table className="receptionist-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Doctor</th>
                                        <th>Diagnosis</th>
                                        <th>Appointment</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recommendedAdmissions.map((rec) => (
                                        <tr key={rec.id}>
                                            <td><strong>{rec.patient?.fullName || `Patient ${rec.patient?.id}`}</strong></td>
                                            <td>{rec.doctor?.fullName || "-"}</td>
                                            <td>{rec.diagnosis || "-"}</td>
                                            <td>{rec.appointment?.appointmentId || rec.appointment?.id || "-"}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="receptionist-small-btn"
                                                    onClick={() => selectRecommendedAdmission(rec)}
                                                >
                                                    Select to Admit
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* =================================================
                    1. SEARCH PATIENT
                ================================================= */}

                <section className="receptionist-form-card">

                    <div className="receptionist-form-heading">

                        <h2>
                            1. Search Patient
                        </h2>

                        <p>
                            Search using Patient ID,
                            UHID or mobile number.
                        </p>

                    </div>

                    <div
                        style={{
                            display:
                                "flex",
                            gap:
                                "12px",
                            alignItems:
                                "end"
                        }}
                    >

                        <div
                            className="receptionist-form-group"
                            style={{
                                flex: 1
                            }}
                        >

                            <label>
                                Patient ID / UHID / Mobile
                            </label>

                            <input
                                type="text"
                                value={
                                    patientSearch
                                }
                                onChange={(e) =>
                                    setPatientSearch(
                                        e.target.value
                                    )
                                }
                                placeholder="Example: 10001 / UHID10001"
                            />

                        </div>

                        <button
                            type="button"
                            className="receptionist-primary-btn"
                            onClick={
                                searchPatient
                            }
                            disabled={
                                searching
                            }
                        >

                            {searching
                                ? "Searching..."
                                : "Search Patient"}

                        </button>

                    </div>

                </section>

                {/* =================================================
                    PATIENT DETAILS
                ================================================= */}

                {patient && (

                    <section className="receptionist-form-card">

                        <div className="receptionist-form-heading">

                            <h2>
                                Patient Details
                            </h2>

                        </div>

                        <div
                            className="receptionist-form-grid"
                        >

                            <div className="receptionist-form-group">

                                <label>
                                    Patient ID
                                </label>

                                <input
                                    value={
                                        patient.id ||
                                        ""
                                    }
                                    readOnly
                                />

                            </div>

                            <div className="receptionist-form-group">

                                <label>
                                    UHID
                                </label>

                                <input
                                    value={
                                        patient.uhid ||
                                        ""
                                    }
                                    readOnly
                                />

                            </div>

                            <div className="receptionist-form-group">

                                <label>
                                    Full Name
                                </label>

                                <input
                                    value={
                                        patient.fullName ||
                                        ""
                                    }
                                    readOnly
                                />

                            </div>

                            <div className="receptionist-form-group">

                                <label>
                                    Mobile
                                </label>

                                <input
                                    value={
                                        patient.mobile ||
                                        ""
                                    }
                                    readOnly
                                />

                            </div>

                        </div>

                    </section>

                )}

                {/* =================================================
                    2. APPOINTMENTS
                ================================================= */}

                {patient && (

                    <section className="receptionist-section">

                        <div className="receptionist-section-heading">

                            <div>

                                <h2>
                                    2. Select Appointment
                                </h2>

                                <p>
                                    Admission will be linked
                                    to the selected appointment.
                                </p>

                            </div>

                        </div>

                        {loadingAppointments ? (

                            <div className="receptionist-empty">
                                Loading appointments...
                            </div>

                        ) : appointments.length === 0 ? (

                            <div className="receptionist-empty">
                                No appointments found.
                            </div>

                        ) : (

                            <div
                                style={{
                                    display:
                                        "flex",
                                    flexDirection:
                                        "column",
                                    gap:
                                        "10px"
                                }}
                            >

                                {appointments.map(
                                    (appointment) => {

                                        const selected =
                                            selectedAppointment?.id ===
                                            appointment.id;

                                        return (

                                            <button
                                                key={
                                                    appointment.id
                                                }
                                                type="button"
                                                onClick={() =>
                                                    selectAppointment(
                                                        appointment
                                                    )
                                                }
                                                style={{
                                                    width:
                                                        "100%",
                                                    textAlign:
                                                        "left",
                                                    border:
                                                        selected
                                                            ? "2px solid #14b8a6"
                                                            : "1px solid #dce5e9",
                                                    background:
                                                        selected
                                                            ? "#effcf9"
                                                            : "#fff",
                                                    borderRadius:
                                                        "10px",
                                                    padding:
                                                        "16px",
                                                    cursor:
                                                        "pointer"
                                                }}
                                            >

                                                <div
                                                    style={{
                                                        display:
                                                            "flex",
                                                        justifyContent:
                                                            "space-between"
                                                    }}
                                                >

                                                    <strong>
                                                        {
                                                            appointment.appointmentId
                                                        }
                                                    </strong>

                                                    <span>
                                                        {
                                                            appointment.status
                                                        }
                                                    </span>

                                                </div>

                                                <div
                                                    style={{
                                                        display:
                                                            "grid",
                                                        gridTemplateColumns:
                                                            "repeat(4, 1fr)",
                                                        gap:
                                                            "20px",
                                                        marginTop:
                                                            "10px"
                                                    }}
                                                >

                                                    <div>

                                                        <small>
                                                            Doctor
                                                        </small>

                                                        <div>
                                                            {
                                                                appointment
                                                                    .doctor
                                                                    ?.fullName ||
                                                                "N/A"
                                                            }
                                                        </div>

                                                    </div>

                                                    <div>

                                                        <small>
                                                            Date
                                                        </small>

                                                        <div>
                                                            {
                                                                appointment.appointmentDate
                                                            }
                                                        </div>

                                                    </div>

                                                    <div>

                                                        <small>
                                                            Time
                                                        </small>

                                                        <div>
                                                            {
                                                                appointment.appointmentTime
                                                            }
                                                        </div>

                                                    </div>

                                                    <div>

                                                        <small>
                                                            Reason
                                                        </small>

                                                        <div>
                                                            {
                                                                appointment.reason ||
                                                                "-"
                                                            }
                                                        </div>

                                                    </div>

                                                </div>

                                            </button>

                                        );

                                    }
                                )}

                            </div>

                        )}

                    </section>

                )}

                {/* EMERGENCY EXCEPTION TOGGLE */}
                {patient && (
                    <section
                        className="receptionist-form-card"
                        style={{
                            borderLeft: isEmergencyAdmission ? "4px solid #dc2626" : "4px solid #0284c7",
                            background: isEmergencyAdmission ? "#fef2f2" : "#f8fafc"
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: "16px",
                                flexWrap: "wrap"
                            }}
                        >
                            <div>
                                <strong style={{ color: isEmergencyAdmission ? "#991b1b" : "#0f172a" }}>
                                    {isEmergencyAdmission
                                        ? "Emergency / Direct Admission Mode Active"
                                        : "Normal Admissions Require Doctor Recommendation"}
                                </strong>
                                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#475569" }}>
                                    {isEmergencyAdmission
                                        ? "Use only for urgent ER / critical trauma cases arriving without a prior OPD doctor recommendation."
                                        : "Pick a patient from Doctor Recommended Admissions above, or switch to Emergency Admission for critical walk-in emergencies."}
                                </p>
                            </div>
                            <button
                                type="button"
                                className={
                                    isEmergencyAdmission
                                        ? "receptionist-secondary-btn"
                                        : "receptionist-primary-btn"
                                }
                                style={
                                    isEmergencyAdmission
                                        ? {}
                                        : { background: "#dc2626", borderColor: "#dc2626" }
                                }
                                onClick={() => {
                                    setIsEmergencyAdmission((prev) => !prev);
                                    setMessage("");
                                    setError("");
                                }}
                            >
                                {isEmergencyAdmission
                                    ? "Return to Normal Recommended Flow"
                                    : "Emergency / Direct Admission"}
                            </button>
                        </div>
                    </section>
                )}

                {/* =================================================
                    3. CREATE ADMISSION
                ================================================= */}

                {patient && (selectedAppointment || isEmergencyAdmission) && (

                    <section className="receptionist-form-card">

                        <div className="receptionist-form-heading">

                            <h2>
                                {isEmergencyAdmission
                                    ? "3. Create Emergency / Direct Admission"
                                    : "3. Create Admission"}
                            </h2>

                            <p>
                                {isEmergencyAdmission
                                    ? `Direct emergency admission for ${patient.fullName || `Patient #${patient.id}`}.`
                                    : (
                                        <>
                                            Admission will be created for appointment{" "}
                                            <strong>{selectedAppointment?.appointmentId}</strong>.
                                        </>
                                    )}
                            </p>

                        </div>

                        {!isEmergencyAdmission && (
                            <div
                                style={{
                                    padding: "12px 14px",
                                    borderRadius: "8px",
                                    marginBottom: "16px",
                                    fontSize: "13px",
                                    fontWeight: 500,
                                    background: selectedAppointmentHasRecommendation ? "#dcfce7" : "#fef3c7",
                                    color: selectedAppointmentHasRecommendation ? "#166534" : "#92400e",
                                    border: selectedAppointmentHasRecommendation
                                        ? "1px solid #86efac"
                                        : "1px solid #fcd34d"
                                }}
                            >
                                {selectedAppointmentHasRecommendation
                                    ? "✓ Doctor recommended inpatient admission for this consultation."
                                    : "Doctor has not recommended admission for this appointment yet. Choose a doctor-recommended consultation above, or switch to Emergency / Direct Admission for urgent cases."}
                            </div>
                        )}

                        <form
                            onSubmit={
                                createAdmission
                            }
                        >

                            <div
                                className="receptionist-form-grid"
                            >

                                <div className="receptionist-form-group">

                                    <label>
                                        Appointment ID
                                    </label>

                                    <input
                                        value={
                                            selectedAppointment
                                                ?.appointmentId ||
                                            (isEmergencyAdmission ? "Emergency / Direct (No OPD Slot)" : "")
                                        }
                                        readOnly
                                    />

                                </div>

                                <div className="receptionist-form-group">

                                    <label>
                                        Attending Doctor *
                                    </label>

                                    {selectedAppointment?.doctor ? (
                                        <input
                                            value={selectedAppointment.doctor.fullName || ""}
                                            readOnly
                                        />
                                    ) : (
                                        <select
                                            value={emergencyDoctorId}
                                            onChange={(e) => setEmergencyDoctorId(e.target.value)}
                                            required
                                        >
                                            <option value="">Select Attending Doctor</option>
                                            {doctors.map((doc) => (
                                                <option key={doc.id} value={doc.id}>
                                                    {doc.fullName}
                                                    {doc.specialization ? ` (${doc.specialization})` : ""}
                                                </option>
                                            ))}
                                        </select>
                                    )}

                                </div>

                                <div className="receptionist-form-group">

                                    <label>
                                        Admission Date
                                    </label>

                                    <input
                                        type="date"
                                        value={
                                            admissionDate
                                        }
                                        onChange={(e) =>
                                            setAdmissionDate(
                                                e.target.value
                                            )
                                        }
                                        required
                                    />

                                </div>

                                <div className="receptionist-form-group">

                                    <label>
                                        Assign Nurse (Optional)
                                    </label>

                                    <select
                                        value={selectedNurseId}
                                        onChange={(e) => setSelectedNurseId(e.target.value)}
                                    >
                                        <option value="">Assign nurse later</option>
                                        {nurses.map((nurse) => (
                                            <option key={nurse.id} value={nurse.id}>
                                                {nurse.fullName} (ID: {nurse.id})
                                            </option>
                                        ))}
                                    </select>

                                </div>

                                <div className="receptionist-form-group">
                                    <label>Preferred / Emergency Ward (Optional)</label>
                                    <input
                                        type="text"
                                        value={recommendedWard}
                                        onChange={(e) => setRecommendedWard(e.target.value)}
                                        placeholder={isEmergencyAdmission ? "e.g. Emergency / ICU" : "e.g. General Ward / ICU"}
                                    />
                                </div>

                            </div>

                            <div
                                className="receptionist-form-group full"
                            >

                                <label>
                                    {isEmergencyAdmission ? "Emergency Admission Reason *" : "Admission Reason *"}
                                </label>

                                <textarea
                                    rows="4"
                                    value={
                                        reason
                                    }
                                    onChange={(e) =>
                                        setReason(
                                            e.target.value
                                        )
                                    }
                                    placeholder={
                                        isEmergencyAdmission
                                            ? "Enter urgent clinical reason for emergency admission..."
                                            : "Enter reason for admission..."
                                    }
                                    required
                                />

                            </div>

                            <div
                                className="receptionist-form-actions"
                            >

                                <button
                                    type="button"
                                    className="receptionist-secondary-btn"
                                    onClick={() =>
                                        navigate(
                                            "/receptionist"
                                        )
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="receptionist-primary-btn"
                                    style={
                                        isEmergencyAdmission
                                            ? { background: "#dc2626", borderColor: "#dc2626" }
                                            : {}
                                    }
                                    disabled={
                                        saving ||
                                        (!isEmergencyAdmission && !selectedAppointmentHasRecommendation)
                                    }
                                >

                                    {saving
                                        ? "Creating Admission..."
                                        : isEmergencyAdmission
                                        ? "Create Emergency Admission"
                                        : "Create Admission"}

                                </button>

                            </div>

                        </form>

                    </section>

                )}

                {/* ACTIVE & PAST ADMISSIONS + NURSE ASSIGNMENT + DISCHARGE */}
                <section className="receptionist-form-card" style={{ marginTop: "24px" }}>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "12px",
                            flexWrap: "wrap",
                            marginBottom: "14px"
                        }}
                    >
                        <div className="receptionist-form-heading" style={{ marginBottom: 0 }}>
                            <h2>Hospital Admissions &amp; Nurse Assignment ({allAdmissions.length})</h2>
                            <p>
                                Assign ward nurses and track discharge readiness (full clearance &amp; billing queue available in Discharge Desk)
                            </p>
                        </div>
                        <button
                            type="button"
                            className="receptionist-secondary-btn"
                            onClick={() => navigate("/receptionist/discharge")}
                        >
                            🚪 Open Discharge Desk
                        </button>
                    </div>

                    {allAdmissions.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No admission records available.</p>
                    ) : (
                        <div className="receptionist-table-wrapper">
                            <table className="receptionist-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Type</th>
                                        <th>Patient</th>
                                        <th>Doctor</th>
                                        <th>Ward / Bed</th>
                                        <th>Assigned Nurse</th>
                                        <th>Discharge Clearance</th>
                                        <th>Discharge Summary</th>
                                        <th>Final Bill</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allAdmissions.map((adm) => {
                                        const hasDischargeRec =
                                            Boolean(adm.dischargeRecommended) ||
                                            recommendedDischarges.some(
                                                (d) => String(d.id) === String(adm.id)
                                            );
                                        const hasSummary = Boolean(adm.dischargeSummaryReady);
                                        const billingStatus = String(
                                            adm.billingClearanceStatus || "NO_BILL"
                                        ).toUpperCase();
                                        const hasBillPaid =
                                            Boolean(adm.finalBillSettled) || billingStatus === "PAID";
                                        const canDischarge =
                                            adm.status === "ADMITTED" &&
                                            hasDischargeRec &&
                                            hasSummary &&
                                            hasBillPaid;
                                        const isEmergency =
                                            String(adm.admissionType || "").toUpperCase() === "EMERGENCY";

                                        const missing = [];
                                        if (!hasDischargeRec) missing.push("Doctor Clearance");
                                        if (!hasSummary) missing.push("Summary");
                                        if (!hasBillPaid) missing.push(billingStatus === "PENDING" ? "Bill Payment" : "Final Bill");
                                        const blockReason = missing.length > 0 ? `Needs ${missing.join(", ")}` : "";

                                        return (
                                            <tr key={adm.id}>
                                                <td><strong>#{adm.id}</strong></td>
                                                <td>
                                                    <span
                                                        className="receptionist-status-badge"
                                                        style={
                                                            isEmergency
                                                                ? { background: "#fee2e2", color: "#991b1b" }
                                                                : { background: "#dbeafe", color: "#1e40af" }
                                                        }
                                                    >
                                                        {isEmergency ? "EMERGENCY" : "RECOMMENDED"}
                                                    </span>
                                                </td>
                                                <td>{adm.patient?.fullName || `Patient ${adm.patient?.id}`}</td>
                                                <td>{adm.doctor?.fullName || "-"}</td>
                                                <td>
                                                    {adm.bed
                                                        ? `${adm.bed.wardName || "-"} / ${adm.bed.bedNumber || "-"}`
                                                        : adm.recommendedWard || adm.wardName || "Bed Pending"}
                                                </td>
                                                <td>
                                                    {adm.status === "ADMITTED" ? (
                                                        <select
                                                            value={adm.assignedNurse?.id || ""}
                                                            onChange={(e) => assignNurse(adm.id, e.target.value)}
                                                        >
                                                            <option value="">Assign Nurse</option>
                                                            {nurses.map((nurse) => (
                                                                <option key={nurse.id} value={nurse.id}>
                                                                    {nurse.fullName}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        adm.assignedNurse?.fullName || "-"
                                                    )}
                                                </td>
                                                <td>
                                                    {hasDischargeRec ? (
                                                        <span className="receptionist-status-badge" style={{ background: "#eaf8f1", color: "#16804d" }}>
                                                            ✓ CLEARED
                                                        </span>
                                                    ) : (
                                                        <span className="receptionist-status-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                                                            PENDING
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    {hasSummary ? (
                                                        <span className="receptionist-status-badge" style={{ background: "#eaf8f1", color: "#16804d" }}>
                                                            ✓ SAVED
                                                        </span>
                                                    ) : (
                                                        <span className="receptionist-status-badge" style={{ background: "#f1f5f9", color: "#475569" }}>
                                                            PENDING
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    {hasBillPaid ? (
                                                        <span className="receptionist-status-badge" style={{ background: "#eaf8f1", color: "#16804d" }}>
                                                            ✓ PAID
                                                        </span>
                                                    ) : (
                                                        <span className="receptionist-status-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                                                            {billingStatus === "PENDING" ? "UNPAID" : "NO BILL"}
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="receptionist-status-badge">{adm.status}</span>
                                                </td>
                                                <td>
                                                    {adm.status === "ADMITTED" ? (
                                                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                                            <button
                                                                type="button"
                                                                className="receptionist-small-btn"
                                                                disabled={!canDischarge}
                                                                title={blockReason || "Complete discharge and release bed"}
                                                                style={
                                                                    !canDischarge
                                                                        ? { opacity: 0.5, cursor: "not-allowed" }
                                                                        : {}
                                                                }
                                                                onClick={() => handleDischarge(adm.id)}
                                                            >
                                                                Discharge
                                                            </button>
                                                            {!canDischarge && (
                                                                <small style={{ color: "#92400e", fontSize: "11px" }}>
                                                                    {blockReason}
                                                                </small>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        adm.dischargeDate || "Discharged"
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

                {/* SURGERY OT SCHEDULING */}
                <section className="receptionist-form-card" style={{ marginTop: "24px" }}>
                    <div className="receptionist-form-heading">
                        <h2>Surgery & OT Scheduling ({surgeries.length})</h2>
                        <p>Schedule operation theater room, surgery date/time, and estimated charges</p>
                    </div>

                    {schedulingSurgeryId && (
                        <form onSubmit={saveSurgerySchedule} style={{ marginBottom: "20px", padding: "16px", background: "#f8fbfb", borderRadius: "10px" }}>
                            <h3 style={{ marginTop: 0 }}>Schedule Surgery #{schedulingSurgeryId}</h3>
                            <div className="receptionist-form-grid">
                                <div className="receptionist-form-group">
                                    <label>Surgery Date</label>
                                    <input
                                        type="date"
                                        min={getLocalDateString()}
                                        value={surgeryScheduleForm.scheduledDate}
                                        onChange={(e) => setSurgeryScheduleForm({ ...surgeryScheduleForm, scheduledDate: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="receptionist-form-group">
                                    <label>Surgery Time</label>
                                    <input
                                        type="time"
                                        value={surgeryScheduleForm.scheduledTime}
                                        onChange={(e) => setSurgeryScheduleForm({ ...surgeryScheduleForm, scheduledTime: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="receptionist-form-group">
                                    <label>Operation Theater</label>
                                    <input
                                        type="text"
                                        value={surgeryScheduleForm.operationTheater}
                                        onChange={(e) => setSurgeryScheduleForm({ ...surgeryScheduleForm, operationTheater: e.target.value })}
                                        placeholder="OT-1"
                                        required
                                    />
                                </div>
                                <div className="receptionist-form-group">
                                    <label>Estimated Cost (₹)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={surgeryScheduleForm.estimatedCost}
                                        onChange={(e) => setSurgeryScheduleForm({ ...surgeryScheduleForm, estimatedCost: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                                <button type="submit" className="receptionist-primary-btn">Save Schedule</button>
                                <button type="button" className="receptionist-secondary-btn" onClick={() => setSchedulingSurgeryId(null)}>Cancel</button>
                            </div>
                        </form>
                    )}

                    {surgeries.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No surgery requests currently.</p>
                    ) : (
                        <div className="receptionist-table-wrapper">
                            <table className="receptionist-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Patient</th>
                                        <th>Doctor</th>
                                        <th>Surgery</th>
                                        <th>OT / Schedule</th>
                                        <th>Est. Cost</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {surgeries.map((s) => (
                                        <tr key={s.id}>
                                            <td><strong>#{s.id}</strong></td>
                                            <td>{s.patient?.fullName || `Patient ${s.patient?.id}`}</td>
                                            <td>{s.doctor?.fullName || "-"}</td>
                                            <td>{s.surgeryName}</td>
                                            <td>
                                                {s.scheduledDate
                                                    ? `${s.operationTheater || "-"} | ${s.scheduledDate} ${s.scheduledTime || ""}`
                                                    : "Pending OT Schedule"}
                                            </td>
                                            <td>{s.estimatedCost != null ? `₹${Number(s.estimatedCost).toLocaleString("en-IN")}` : "-"}</td>
                                            <td><span className="receptionist-status-badge">{s.status}</span></td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="receptionist-small-btn"
                                                    onClick={() => startSurgerySchedule(s)}
                                                >
                                                    {s.scheduledDate ? "Reschedule" : "Schedule OT"}
                                                </button>
                                            </td>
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

export default Admissions;