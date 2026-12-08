    import { useEffect, useState } from "react";
    import {
        useLocation,
        useNavigate,
        useParams
    } from "react-router-dom";

    import api, { getErrorMessage } from "../services/api";
    import { useAuth } from "../context/AuthContext";
    import "./doctor.css";


    const PatientDetails = () => {

        const navigate = useNavigate();
        const location = useLocation();
        const { user } = useAuth();


        // =========================================================
        // URL PARAMETERS
        // =========================================================

        const {
            patientId,
            appointmentId
        } = useParams();


        // =========================================================
        // APPOINTMENT FROM NAVIGATION STATE
        // =========================================================

        const appointment =
            location.state?.appointment || null;


        // =========================================================
        // PATIENT STATE
        // =========================================================

        const [patient, setPatient] = useState(
            location.state?.patient || null
        );


        const [loading, setLoading] = useState(
            !location.state?.patient
        );


        const [error, setError] = useState("");
        const [clinicalLoading, setClinicalLoading] = useState(false);
        const [vitals, setVitals] = useState([]);
        const [appointmentVitals, setAppointmentVitals] = useState([]);
        const [notes, setNotes] = useState([]);
        const [consultations, setConsultations] = useState([]);
        const [prescriptions, setPrescriptions] = useState([]);
        const [labTests, setLabTests] = useState([]);
        const [surgeries, setSurgeries] = useState([]);
        const [summaries, setSummaries] = useState([]);

        const loadClinicalHistory = async (targetPatientId) => {
            if (!targetPatientId || targetPatientId === "undefined") return;
            try {
                setClinicalLoading(true);
                const apptIdToCheck = appointmentId || appointment?.id;
                const results = await Promise.allSettled([
                    api.get(`/doctor/patient/${targetPatientId}/vitals`),
                    api.get(`/doctor/patient/${targetPatientId}/notes`),
                    api.get(`/doctor/patient/${targetPatientId}/consultations`),
                    api.get(`/doctor/patient/${targetPatientId}/prescriptions`),
                    api.get(`/lab/patient/${targetPatientId}/tests`),
                    api.get(`/doctor/patient/${targetPatientId}/surgeries`),
                    api.get(`/doctor/patient/${targetPatientId}/discharge-summaries`),
                    apptIdToCheck
                        ? api.get(`/doctor/appointment/${apptIdToCheck}/vitals`)
                        : Promise.resolve({ data: [] })
                ]);
                setVitals(results[0].status === "fulfilled" && Array.isArray(results[0].value.data) ? results[0].value.data : []);
                setNotes(results[1].status === "fulfilled" && Array.isArray(results[1].value.data) ? results[1].value.data : []);
                setConsultations(results[2].status === "fulfilled" && Array.isArray(results[2].value.data) ? results[2].value.data : []);
                setPrescriptions(results[3].status === "fulfilled" && Array.isArray(results[3].value.data) ? results[3].value.data : []);
                setLabTests(results[4].status === "fulfilled" && Array.isArray(results[4].value.data) ? results[4].value.data : []);
                setSurgeries(results[5].status === "fulfilled" && Array.isArray(results[5].value.data) ? results[5].value.data : []);
                setSummaries(results[6].status === "fulfilled" && Array.isArray(results[6].value.data) ? results[6].value.data : []);
                setAppointmentVitals(results[7].status === "fulfilled" && Array.isArray(results[7].value.data) ? results[7].value.data : []);
            } finally {
                setClinicalLoading(false);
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
                alert(getErrorMessage(err, "Unable to open PDF lab report."));
            }
        };


        // =========================================================
        // LOAD PATIENT
        // =========================================================

        useEffect(() => {

            console.log(
                "PatientDetails - patientId:",
                patientId
            );

            console.log(
                "PatientDetails - appointmentId:",
                appointmentId
            );

            console.log(
                "PatientDetails - appointment:",
                appointment
            );


            // -----------------------------------------------------
            // IF PATIENT WAS PASSED FROM APPOINTMENTS
            // -----------------------------------------------------

            if (location.state?.patient) {

                setPatient(
                    location.state.patient
                );

                setLoading(false);

                loadClinicalHistory(location.state.patient.id || patientId);

                return;

            }


            // -----------------------------------------------------
            // CHECK PATIENT ID
            // -----------------------------------------------------

            if (
                !patientId ||
                patientId === "undefined" ||
                patientId === "null"
            ) {

                setError(
                    "Patient ID is missing."
                );

                setLoading(false);

                return;

            }


            // -----------------------------------------------------
            // LOAD PATIENT FROM BACKEND
            // -----------------------------------------------------

            loadPatient();

        }, [
            patientId,
            appointmentId,
            location.state
        ]);


        // =========================================================
        // GET PATIENT FROM BACKEND
        // =========================================================

        const loadPatient = async () => {

            try {

                setLoading(true);
                setError("");

                console.log(
                    "Loading patient with ID:",
                    patientId
                );


                const response = await api.get(
                    `/doctor/patient/${patientId}`
                );


                console.log(
                    "Patient response:",
                    response.data
                );


                setPatient(
                    response.data
                );

                await loadClinicalHistory(response.data?.id || patientId);

            } catch (err) {

                console.error(
                    "Patient details error:",
                    err
                );


                setError(
                    getErrorMessage(err, "Unable to load patient details.")
                );

            } finally {

                setLoading(false);

            }

        };


        // =========================================================
        // LOADING SCREEN
        // =========================================================

        if (loading) {

            return (

                <div className="doctor-page">

                    <div className="doctor-loading">

                        Loading patient information...

                    </div>

                </div>

            );

        }


        // =========================================================
        // ERROR SCREEN
        // =========================================================

        if (error || !patient) {

            return (

                <div className="doctor-page">

                    <div className="doctor-error">

                        {error ||
                            "Patient information not found."}

                    </div>


                    <button
                        className="doctor-back-button"
                        onClick={() =>
                            navigate(
                                "/doctor/appointments"
                            )
                        }
                    >

                        ← Appointments

                    </button>

                </div>

            );

        }


        // =========================================================
        // CURRENT PATIENT ID
        // =========================================================

        const currentPatientId =
            patient?.id || patientId;


        // =========================================================
        // CURRENT APPOINTMENT ID
        // =========================================================

        /*
        * appointmentId comes from the URL.
        *
        * appointment?.id is used as fallback
        * when navigating with state.
        */

        const currentAppointmentId =
            appointmentId ||
            appointment?.id;


        // =========================================================
        // PAGE
        // =========================================================

        return (

            <div className="doctor-page">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="doctor-page-header">

                    <div>

                        <h1>
                            Patient Details
                        </h1>

                        <p>
                            Patient information and clinical details
                        </p>

                    </div>


                    <button
                        className="doctor-back-button"
                        onClick={() =>
                            navigate(
                                "/doctor/appointments"
                            )
                        }
                    >

                        ← Appointments

                    </button>

                </div>


                {/* =================================================
                    PATIENT PROFILE
                ================================================= */}

                <div className="patient-profile-card">


                    {/* PATIENT HEADER */}

                    <div className="patient-profile-header">

                        <div className="patient-large-avatar">

                            {
                                patient.fullName
                                    ?.charAt(0)
                                    ?.toUpperCase() ||
                                "P"
                            }

                        </div>


                        <div>

                            <h2>

                                {
                                    patient.fullName ||
                                    "Patient"
                                }

                            </h2>


                            <span className="patient-uhid">

                                UHID:{" "}

                                {
                                    patient.uhid ||
                                    "-"
                                }

                            </span>

                        </div>

                    </div>


                    {/* =================================================
                        PATIENT INFORMATION
                    ================================================= */}

                    <div className="doctor-details-grid">


                        {/* PATIENT ID */}

                        <div className="doctor-detail">

                            <label>
                                Patient ID
                            </label>

                            <strong>

                                {
                                    currentPatientId ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* UHID */}

                        <div className="doctor-detail">

                            <label>
                                UHID
                            </label>

                            <strong>

                                {
                                    patient.uhid ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* DATABASE APPOINTMENT ID */}

                        <div className="doctor-detail">

                            <label>
                                Appointment ID
                            </label>

                            <strong>

                                {
                                    currentAppointmentId ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* BUSINESS APPOINTMENT ID */}

                        <div className="doctor-detail">

                            <label>
                                Appointment Reference
                            </label>

                            <strong>

                                {
                                    appointment?.appointmentId ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* MOBILE */}

                        <div className="doctor-detail">

                            <label>
                                Mobile
                            </label>

                            <strong>

                                {
                                    patient.mobile ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* EMAIL */}

                        <div className="doctor-detail">

                            <label>
                                Email
                            </label>

                            <strong>

                                {
                                    patient.email ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* DATE OF BIRTH */}

                        <div className="doctor-detail">

                            <label>
                                Date of Birth
                            </label>

                            <strong>

                                {
                                    patient.dateOfBirth ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* GENDER */}

                        <div className="doctor-detail">

                            <label>
                                Gender
                            </label>

                            <strong>

                                {
                                    patient.gender ||
                                    "-"
                                }

                            </strong>

                        </div>


                        {/* ACCOUNT STATUS */}

                        <div className="doctor-detail">

                            <label>
                                Account Status
                            </label>

                            <strong>

                                {
                                    patient.status ||
                                    "ACTIVE"
                                }

                            </strong>

                        </div>

                    </div>

                </div>


                {/* =================================================
                    PATIENT ACTIONS
                ================================================= */}

                {currentAppointmentId && !clinicalLoading && appointmentVitals.length === 0 && (
                    <div className="doctor-error" style={{ marginBottom: "16px" }}>
                        Vitals are not available for this appointment yet. Nurse must record patient vitals before starting consultation.
                    </div>
                )}

                <div className="doctor-patient-actions">


                    {/* =================================================
                        START CONSULTATION
                    ================================================= */}

                    <button
                        className="doctor-primary-button"
                        disabled={!clinicalLoading && Boolean(currentAppointmentId) && appointmentVitals.length === 0}
                        style={{
                            opacity: !clinicalLoading && currentAppointmentId && appointmentVitals.length === 0 ? 0.55 : 1,
                            cursor: !clinicalLoading && currentAppointmentId && appointmentVitals.length === 0 ? "not-allowed" : "pointer"
                        }}
                        title={
                            appointmentVitals.length > 0
                                ? "Start or update consultation"
                                : "Vitals must be recorded by a nurse first"
                        }
                        onClick={() => {

                            if (!currentAppointmentId) {

                                alert(
                                    "Appointment ID is missing."
                                );

                                return;

                            }

                            if (appointmentVitals.length === 0) {

                                alert(
                                    "Vitals are not available for this appointment yet. Please ask the nurse to record vitals first."
                                );

                                return;

                            }


                            navigate(
                                `/doctor/consultation/${currentPatientId}/${currentAppointmentId}`
                            );

                        }}
                    >

                        🩺 Start Consultation

                    </button>


                    {/* =================================================
                        PRESCRIPTIONS
                    ================================================= */}

                    <button
                        className="doctor-secondary-button"
                        onClick={() => {

                            if (!currentAppointmentId) {

                                alert(
                                    "Appointment ID is missing."
                                );

                                return;

                            }


                            navigate(
                                `/doctor/prescriptions/${currentPatientId}/${currentAppointmentId}`
                            );

                        }}
                    >

                        💊 Prescriptions

                    </button>


                    {/* =================================================
                        LAB ORDERS
                    ================================================= */}

                    <button
                        className="doctor-secondary-button"
                        onClick={() => {

                            if (!currentAppointmentId) {

                                alert(
                                    "Appointment ID is missing."
                                );

                                return;

                            }


                            navigate(
                                `/doctor/lab-orders/${currentPatientId}/${currentAppointmentId}`
                            );

                        }}
                    >

                        🧪 Lab Orders

                    </button>


                    {/* =================================================
                        BACK TO APPOINTMENTS
                    ================================================= */}

                    <button
                        className="doctor-secondary-button"
                        onClick={() =>
                            navigate("/doctor/surgeries")
                        }
                    >
                        🏥 Surgeries
                    </button>

                    <button
                        className="doctor-secondary-button"
                        onClick={async () => {
                            if (!currentAppointmentId || !user?.userId) {
                                navigate("/doctor/admissions");
                                return;
                            }
                            try {
                                await api.post(`/doctor/${user.userId}/recommend-admission`, {
                                    appointmentId: Number(currentAppointmentId),
                                    diagnosis: consultations[0]?.diagnosis || "Doctor recommended inpatient admission"
                                });
                                alert("Admission recommended! Patient added to Receptionist → Doctor Recommended Admissions.");
                                navigate("/doctor/admissions");
                            } catch (err) {
                                alert(getErrorMessage(err, "Unable to recommend admission."));
                            }
                        }}
                    >
                        🛏️ Recommend Admission
                    </button>

                    <button
                        className="doctor-secondary-button"
                        onClick={() =>
                            navigate(`/doctor/discharge/${currentPatientId}`)
                        }
                    >
                        📄 Discharge Summary
                    </button>

                    <button
                        className="doctor-secondary-button"
                        onClick={() =>
                            navigate(
                                "/doctor/appointments"
                            )
                        }
                    >

                        📅 Appointments

                    </button>

                </div>

                {/* CLINICAL RECORD SUMMARY */}
                <div className="doctor-form-card" style={{ marginTop: "24px" }}>
                    <div className="doctor-form-title">
                        <h2>Patient Clinical History</h2>
                        <p>
                            {clinicalLoading
                                ? "Loading patient vitals, notes, prescriptions, labs and surgeries..."
                                : "Complete clinical view across nurse vitals, consultations, lab reports, prescriptions and surgeries"}
                        </p>
                    </div>

                    <h3 style={{ marginTop: "12px" }}>❤️ Recorded Vitals ({vitals.length})</h3>
                    {vitals.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No vitals recorded yet.</p>
                    ) : (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Recorded</th>
                                        <th>BP</th>
                                        <th>Temp</th>
                                        <th>Pulse</th>
                                        <th>SpO2</th>
                                        <th>Weight</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {vitals.map((v) => (
                                        <tr key={v.id}>
                                            <td>{v.recordedAt ? new Date(v.recordedAt).toLocaleString("en-IN") : "-"}</td>
                                            <td>{v.bloodPressure || "-"}</td>
                                            <td>{v.temperature || "-"}</td>
                                            <td>{v.pulseRate || v.heartRate || "-"}</td>
                                            <td>{v.oxygenSaturation || v.spo2 || "-"}</td>
                                            <td>{v.weight || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3>🩺 Consultations ({consultations.length})</h3>
                    {consultations.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No consultation records yet.</p>
                    ) : (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Symptoms</th>
                                        <th>Diagnosis</th>
                                        <th>Treatment Plan</th>
                                        <th>Recommendation</th>
                                        <th>Follow-up</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {consultations.map((c) => (
                                        <tr key={c.id}>
                                            <td>{c.consultationDate ? new Date(c.consultationDate).toLocaleDateString("en-IN") : "-"}</td>
                                            <td>{c.symptoms || "-"}</td>
                                            <td><strong>{c.diagnosis || "-"}</strong></td>
                                            <td>{c.treatmentPlan || "-"}</td>
                                            <td>
                                                {c.admissionRecommended
                                                    ? "Admission Recommended"
                                                    : c.operationRecommended
                                                    ? "Operation Recommended"
                                                    : c.dischargeRecommended
                                                    ? "Discharge Recommended"
                                                    : "None"}
                                            </td>
                                            <td>{c.followUpDate || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3>💊 Prescriptions ({prescriptions.length})</h3>
                    {prescriptions.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No prescriptions issued yet.</p>
                    ) : (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Medicine</th>
                                        <th>Dosage</th>
                                        <th>Frequency</th>
                                        <th>Duration</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {prescriptions.map((p) => (
                                        <tr key={p.id}>
                                            <td><strong>{p.medicine}</strong></td>
                                            <td>{p.dosage}</td>
                                            <td>{p.frequency}</td>
                                            <td>{p.duration}</td>
                                            <td>{p.status || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3>🧪 Laboratory Orders ({labTests.length})</h3>
                    {labTests.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No lab tests ordered yet.</p>
                    ) : (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Test Name</th>
                                        <th>Priority</th>
                                        <th>Status</th>
                                        <th>Result</th>
                                        <th>Report</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {labTests.map((t) => (
                                        <tr key={t.id}>
                                            <td><strong>{t.testName}</strong></td>
                                            <td>{t.priority || "NORMAL"}</td>
                                            <td>{t.status || "-"}</td>
                                            <td>{t.result || "-"}</td>
                                            <td>
                                                {t.reportFilePath ? (
                                                    <button
                                                        type="button"
                                                        className="doctor-secondary-button"
                                                        onClick={() => openLabReport(t.id)}
                                                    >
                                                        View PDF
                                                    </button>
                                                ) : (
                                                    "-"
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3>📝 Nursing Notes ({notes.length})</h3>
                    {notes.length === 0 ? (
                        <p style={{ color: "#647481", fontSize: "13px" }}>No nursing notes recorded yet.</p>
                    ) : (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "20px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Recorded</th>
                                        <th>Nurse</th>
                                        <th>Note</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {notes.map((n) => (
                                        <tr key={n.id}>
                                            <td>{n.createdAt ? new Date(n.createdAt).toLocaleString("en-IN") : "-"}</td>
                                            <td>{n.nurse?.fullName || "-"}</td>
                                            <td>{n.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3>🏥 Surgeries ({surgeries.length}) & Discharge Summaries ({summaries.length})</h3>
                    {surgeries.length > 0 && (
                        <div className="doctor-table-wrapper" style={{ marginBottom: "14px" }}>
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Surgery</th>
                                        <th>Type</th>
                                        <th>Scheduled</th>
                                        <th>OT Room</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {surgeries.map((s) => (
                                        <tr key={s.id}>
                                            <td><strong>{s.surgeryName}</strong></td>
                                            <td>{s.surgeryType || "-"}</td>
                                            <td>{s.scheduledDate ? `${s.scheduledDate} ${s.scheduledTime || ""}` : "Pending OT Schedule"}</td>
                                            <td>{s.operationTheater || "-"}</td>
                                            <td>{s.status || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {summaries.length > 0 && (
                        <p style={{ fontSize: "13px", color: "#344e59" }}>
                            Latest Discharge Summary ({summaries[0].dischargeDate}): {summaries[0].diagnosis}
                        </p>
                    )}
                </div>

            </div>

        );

    };


    export default PatientDetails;