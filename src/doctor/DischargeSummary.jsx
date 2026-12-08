import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage, getLocalDateString } from "../services/api";
import "./doctor.css";

const DischargeSummary = () => {

    const navigate = useNavigate();
    const { patientId: routePatientId, admissionId: routeAdmissionId } = useParams();
    const { user } = useAuth();
    const today = getLocalDateString();

    const [admissions, setAdmissions] = useState([]);
    const [selectedAdmissionId, setSelectedAdmissionId] = useState(
        routeAdmissionId || ""
    );
    const [selectedPatientId, setSelectedPatientId] = useState(
        routePatientId || ""
    );

    const [formData, setFormData] = useState({
        admissionDate: "",
        dischargeDate: today,
        diagnosis: "",
        treatmentSummary: "",
        medicines: "",
        advice: "",
        followUp: "",
        remarks: ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!user?.userId) return;
        api.get(`/doctor/${user.userId}/admissions`)
            .then((res) => {
                const list = Array.isArray(res.data) ? res.data : [];
                setAdmissions(list);
                if (routeAdmissionId) {
                    const matched = list.find(
                        (a) => String(a.id) === String(routeAdmissionId)
                    );
                    if (matched) {
                        setSelectedAdmissionId(String(matched.id));
                        setSelectedPatientId(String(matched.patient?.id || routePatientId || ""));
                        setFormData((prev) => ({
                            ...prev,
                            admissionDate: matched.admissionDate
                                ? String(matched.admissionDate).slice(0, 10)
                                : prev.admissionDate
                        }));
                    }
                } else if (routePatientId) {
                    const matched = list.find(
                        (a) => String(a.patient?.id) === String(routePatientId)
                    );
                    if (matched) {
                        setSelectedAdmissionId(String(matched.id));
                        setFormData((prev) => ({
                            ...prev,
                            admissionDate: matched.admissionDate
                                ? String(matched.admissionDate).slice(0, 10)
                                : prev.admissionDate
                        }));
                    }
                }
            })
            .catch(() => setAdmissions([]));
    }, [user?.userId, routePatientId, routeAdmissionId]);

    const handleAdmissionSelect = (e) => {
        const admId = e.target.value;
        setSelectedAdmissionId(admId);
        const matched = admissions.find((a) => String(a.id) === String(admId));
        if (matched) {
            setSelectedPatientId(String(matched.patient?.id || ""));
            setFormData((prev) => ({
                ...prev,
                admissionDate: matched.admissionDate
                    ? String(matched.admissionDate).slice(0, 10)
                    : ""
            }));
        }
    };


    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData({
            ...formData,
            [name]: value
        });

    };


    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");

        if (!selectedPatientId) {
            setError("Please select an admitted patient first.");
            return;
        }

        try {

            setLoading(true);

            const data = {
                doctorId: Number(user?.userId),
                patientId: Number(selectedPatientId),
                admissionId: selectedAdmissionId ? Number(selectedAdmissionId) : null,
                admission: selectedAdmissionId
                    ? { id: Number(selectedAdmissionId) }
                    : undefined,
                admissionDate: formData.admissionDate || null,
                dischargeDate: formData.dischargeDate || today,
                diagnosis: formData.diagnosis,
                treatmentSummary: formData.treatmentSummary,
                medicines: formData.medicines,
                doctorAdvice: formData.advice,
                advice: formData.advice,
                followUp: formData.followUp,
                finalRemarks: formData.remarks,
                remarks: formData.remarks
            };

            await api.post(
                `/doctor/${user?.userId}/discharge-summary`,
                data
            );

            setMessage(
                "Discharge summary saved successfully."
            );

        } catch (err) {

            console.error(err);

            setError(
                getErrorMessage(err, "Unable to save discharge summary.")
            );

        } finally {

            setLoading(false);

        }
    };


    return (

        <div className="doctor-page">

            <div className="doctor-page-header">

                <div>
                    <h1>Discharge Summary</h1>

                    <p>
                        Prepare the patient's clinical discharge summary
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


            <div className="doctor-form-card">

                <div className="consultation-patient-banner">

                    <div className="consultation-patient-icon">
                        📄
                    </div>

                    <div>
                        <span>Patient</span>
                        <strong>
                            {selectedPatientId
                                ? `Patient ID: ${selectedPatientId}`
                                : "Select patient / admission"}
                        </strong>
                    </div>

                </div>

                {admissions.length > 0 && (
                    <div className="doctor-form-group" style={{ marginBottom: "18px" }}>
                        <label>Select Admitted Patient</label>
                        <select
                            value={selectedAdmissionId}
                            onChange={handleAdmissionSelect}
                        >
                            <option value="">Choose an admission</option>
                            {admissions.map((adm) => (
                                <option key={adm.id} value={adm.id}>
                                    {adm.patient?.fullName || `Patient ${adm.patient?.id}`} — Admission #{adm.id} ({adm.status})
                                </option>
                            ))}
                        </select>
                    </div>
                )}


                {message && (
                    <div className="doctor-success">
                        {message}
                    </div>
                )}


                {error && (
                    <div className="doctor-error">
                        {error}
                    </div>
                )}


                <form onSubmit={handleSubmit}>

                    <div className="doctor-form-grid">

                        <div className="doctor-form-group">

                            <label>Admission Date</label>

                            <input
                                type="date"
                                name="admissionDate"
                                value={formData.admissionDate}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        <div className="doctor-form-group">

                            <label>Discharge Date</label>

                            <input
                                type="date"
                                name="dischargeDate"
                                value={formData.dischargeDate}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>


                    <div className="doctor-form-group">

                        <label>Final Diagnosis</label>

                        <textarea
                            name="diagnosis"
                            value={formData.diagnosis}
                            onChange={handleChange}
                            placeholder="Enter final diagnosis..."
                            rows="4"
                            required
                        />

                    </div>


                    <div className="doctor-form-group">

                        <label>Treatment Summary</label>

                        <textarea
                            name="treatmentSummary"
                            value={formData.treatmentSummary}
                            onChange={handleChange}
                            placeholder="Summarize treatment provided..."
                            rows="5"
                            required
                        />

                    </div>


                    <div className="doctor-form-group">

                        <label>Medicines</label>

                        <textarea
                            name="medicines"
                            value={formData.medicines}
                            onChange={handleChange}
                            placeholder="Enter discharge medicines..."
                            rows="4"
                        />

                    </div>


                    <div className="doctor-form-group">

                        <label>Advice</label>

                        <textarea
                            name="advice"
                            value={formData.advice}
                            onChange={handleChange}
                            placeholder="Enter discharge advice..."
                            rows="4"
                        />

                    </div>


                    <div className="doctor-form-group">

                        <label>Follow-up</label>

                        <textarea
                            name="followUp"
                            value={formData.followUp}
                            onChange={handleChange}
                            placeholder="Enter follow-up instructions..."
                            rows="3"
                        />

                    </div>


                    <div className="doctor-form-group">

                        <label>Remarks</label>

                        <textarea
                            name="remarks"
                            value={formData.remarks}
                            onChange={handleChange}
                            placeholder="Additional remarks..."
                            rows="3"
                        />

                    </div>


                    <button
                        type="submit"
                        className="doctor-primary-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Saving..."
                            : "Save Discharge Summary"}
                    </button>

                </form>

            </div>

        </div>
    );
};

export default DischargeSummary;