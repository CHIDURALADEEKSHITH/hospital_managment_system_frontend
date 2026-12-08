import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage, getLocalDateString } from "../services/api";
import "./doctor.css";

const Availability = () => {

    const navigate = useNavigate();
    const { user } = useAuth();
    const today = getLocalDateString();

    const [formData, setFormData] = useState({
        date: "",
        startTime: "",
        endTime: "",
        slotDuration: "30"
    });

    const [slots, setSlots] = useState([]);
    const [loadingSlots, setLoadingSlots] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const loadSlots = async () => {
        if (!user?.userId) return;
        try {
            setLoadingSlots(true);
            const response = await api.get(`/doctor/${user.userId}/availability`);
            setSlots(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            console.error(err);
            setSlots([]);
        } finally {
            setLoadingSlots(false);
        }
    };

    useEffect(() => {
        loadSlots();
    }, [user?.userId]);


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

        if (formData.endTime <= formData.startTime) {
            setError("End time must be after start time.");
            return;
        }

        try {

            setLoading(true);

            const data = {
                doctorId: user?.userId,
                date: formData.date,
                startTime: formData.startTime,
                endTime: formData.endTime,
                slotDuration: Number(formData.slotDuration)
            };

            await api.post(
                `/doctor/${user?.userId}/availability`,
                data
            );

            setMessage(
                "Availability has been added successfully."
            );

            setFormData({
                date: "",
                startTime: "",
                endTime: "",
                slotDuration: "30"
            });

            await loadSlots();

        } catch (err) {

            console.error(err);

            setError(
                getErrorMessage(err, "Unable to save availability.")
            );

        } finally {

            setLoading(false);

        }
    };

    const handleDelete = async (availabilityId) => {
        setMessage("");
        setError("");
        try {
            await api.delete(`/doctor/${user?.userId}/availability/${availabilityId}`);
            setMessage("Availability slot removed.");
            await loadSlots();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to delete availability slot."));
        }
    };


    return (

        <div className="doctor-page">

            <div className="doctor-page-header">

                <div>
                    <h1>Doctor Availability</h1>
                    <p>Manage your consultation time slots</p>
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

                    <h2>Add Availability</h2>

                    <p>
                        Define the date and time when patients can
                        book appointments with you.
                    </p>

                </div>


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

                            <label>Date</label>

                            <input
                                type="date"
                                name="date"
                                min={today}
                                value={formData.date}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        <div className="doctor-form-group">

                            <label>Slot Duration</label>

                            <select
                                name="slotDuration"
                                value={formData.slotDuration}
                                onChange={handleChange}
                            >
                                <option value="15">
                                    15 minutes
                                </option>

                                <option value="30">
                                    30 minutes
                                </option>

                                <option value="45">
                                    45 minutes
                                </option>

                                <option value="60">
                                    60 minutes
                                </option>
                            </select>

                        </div>


                        <div className="doctor-form-group">

                            <label>Start Time</label>

                            <input
                                type="time"
                                name="startTime"
                                value={formData.startTime}
                                onChange={handleChange}
                                required
                            />

                        </div>


                        <div className="doctor-form-group">

                            <label>End Time</label>

                            <input
                                type="time"
                                name="endTime"
                                value={formData.endTime}
                                onChange={handleChange}
                                required
                            />

                        </div>

                    </div>


                    <button
                        type="submit"
                        className="doctor-primary-button"
                        disabled={loading}
                    >
                        {loading
                            ? "Saving..."
                            : "Save Availability"}
                    </button>

                </form>

            </div>

            <div className="doctor-table-card" style={{ marginTop: "24px" }}>
                <div className="doctor-form-title" style={{ padding: "20px 20px 0" }}>
                    <h2>Published Availability Schedule</h2>
                    <p>Patients can only book appointments inside these published slots</p>
                </div>

                {loadingSlots ? (
                    <div className="doctor-loading">Loading schedule...</div>
                ) : slots.length === 0 ? (
                    <div className="doctor-empty">
                        <h3>No Availability Slots Published</h3>
                        <p>Add your consultation date and hours above.</p>
                    </div>
                ) : (
                    <div className="doctor-table-wrapper">
                        <table className="doctor-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Start Time</th>
                                    <th>End Time</th>
                                    <th>Slot Duration</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {slots.map((slot) => (
                                    <tr key={slot.id}>
                                        <td><strong>{slot.availableDate || "-"}</strong></td>
                                        <td>{slot.startTime || "-"}</td>
                                        <td>{slot.endTime || "-"}</td>
                                        <td>{slot.slotDuration ? `${slot.slotDuration} mins` : "30 mins"}</td>
                                        <td>
                                            <span className="doctor-status-badge status-confirmed">
                                                {slot.available === false ? "UNAVAILABLE" : "AVAILABLE"}
                                            </span>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className="doctor-secondary-button"
                                                onClick={() => handleDelete(slot.id)}
                                            >
                                                Delete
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

export default Availability;