import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./doctor.css";

const emptyForm = {
    fullName: "",
    email: "",
    mobile: "",
    qualification: "",
    specialization: "",
    department: "",
    experience: "",
    medicalRegistrationNumber: "",
    oldPassword: "",
    newPassword: "",
    confirmNewPassword: ""
};

const DoctorProfile = () => {
    const navigate = useNavigate();
    const { user, updateUser } = useAuth();

    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        if (!user?.userId) {
            setError("Doctor information is not available.");
            setLoading(false);
            return;
        }
        loadProfile();
    }, [user?.userId]);

    const loadProfile = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await api.get(`/doctor/${user.userId}`);
            setDoctor(response.data);
        } catch (err) {
            console.error("Doctor profile error:", err);
            setError(getErrorMessage(err, "Unable to load doctor profile."));
        } finally {
            setLoading(false);
        }
    };

    const startEditing = () => {
        setForm({
            fullName: doctor?.fullName || "",
            email: doctor?.email || "",
            mobile: doctor?.mobile || "",
            qualification: doctor?.qualification || "",
            specialization: doctor?.specialization || "",
            department: doctor?.department || "",
            experience:
                doctor?.experience !== undefined && doctor?.experience !== null
                    ? String(doctor.experience)
                    : "",
            medicalRegistrationNumber: doctor?.medicalRegistrationNumber || "",
            oldPassword: "",
            newPassword: "",
            confirmNewPassword: ""
        });
        setError("");
        setSuccess("");
        setEditing(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        if (!form.fullName.trim()) {
            setError("Full name is required.");
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError("Enter a valid email address.");
            return;
        }
        if (!form.mobile.trim()) {
            setError("Mobile number is required.");
            return;
        }

        const changingPassword =
            form.oldPassword !== "" ||
            form.newPassword !== "" ||
            form.confirmNewPassword !== "";

        if (changingPassword) {
            if (!form.oldPassword || !form.newPassword || !form.confirmNewPassword) {
                setError("Fill in all three password fields to change your password.");
                return;
            }
            if (form.newPassword.length < 8) {
                setError("New password must contain at least 8 characters.");
                return;
            }
            if (form.newPassword !== form.confirmNewPassword) {
                setError("New password and confirmation do not match.");
                return;
            }
        }

        try {
            setSaving(true);
            const payload = {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                mobile: form.mobile.trim(),
                qualification: form.qualification.trim(),
                specialization: form.specialization.trim(),
                department: form.department.trim(),
                experience: form.experience.trim() === "" ? null : Number(form.experience),
                medicalRegistrationNumber: form.medicalRegistrationNumber.trim(),
                ...(changingPassword
                    ? {
                          oldPassword: form.oldPassword,
                          newPassword: form.newPassword,
                          confirmNewPassword: form.confirmNewPassword
                      }
                    : {})
            };

            const res = await api.put("/auth/staff/profile", payload);
            updateUser(res.data);
            setDoctor((prev) => ({
                ...(prev || {}),
                ...res.data,
                fullName: res.data.fullName || form.fullName.trim()
            }));
            setEditing(false);
            setSuccess("Profile updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Unable to update doctor profile."));
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="doctor-page">
                <div className="doctor-loading">Loading profile...</div>
            </div>
        );
    }

    return (
        <div className="doctor-page">
            <div className="doctor-page-header">
                <div>
                    <h1>My Profile</h1>
                    <p>View and update your professional information</p>
                </div>

                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    {!editing && doctor && (
                        <button
                            type="button"
                            className="doctor-primary-button"
                            onClick={startEditing}
                        >
                            ✏️ Edit Profile
                        </button>
                    )}
                    <button
                        type="button"
                        className="doctor-back-button"
                        onClick={() => navigate("/doctor")}
                    >
                        ← Dashboard
                    </button>
                </div>
            </div>

            {success && (
                <div className="doctor-success" style={{ marginBottom: "16px" }}>
                    {success}
                </div>
            )}
            {error && (
                <div className="doctor-error" style={{ marginBottom: "16px" }}>
                    {error}
                </div>
            )}

            {editing ? (
                <div className="doctor-form-card">
                    <div className="doctor-form-title">
                        <h2>Edit Doctor Profile</h2>
                        <p>Update contact details, medical credentials, or change your password</p>
                    </div>

                    <form onSubmit={handleUpdate}>
                        <div className="doctor-form-grid">
                            <div className="doctor-form-group">
                                <label>Full Name *</label>
                                <input
                                    type="text"
                                    name="fullName"
                                    value={form.fullName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Email *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Mobile *</label>
                                <input
                                    type="text"
                                    name="mobile"
                                    value={form.mobile}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Qualification</label>
                                <input
                                    type="text"
                                    name="qualification"
                                    value={form.qualification}
                                    onChange={handleChange}
                                    placeholder="e.g. MBBS, MD"
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Specialization</label>
                                <input
                                    type="text"
                                    name="specialization"
                                    value={form.specialization}
                                    onChange={handleChange}
                                    placeholder="e.g. Cardiology"
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Department</label>
                                <input
                                    type="text"
                                    name="department"
                                    value={form.department}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Experience (Years)</label>
                                <input
                                    type="number"
                                    min="0"
                                    name="experience"
                                    value={form.experience}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="doctor-form-group">
                                <label>Medical Registration Number</label>
                                <input
                                    type="text"
                                    name="medicalRegistrationNumber"
                                    value={form.medicalRegistrationNumber}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>

                        <div style={{ marginTop: "18px", paddingTop: "14px", borderTop: "1px solid #e2e8f0" }}>
                            <strong style={{ display: "block", marginBottom: "10px" }}>
                                Change Password (Optional)
                            </strong>
                            <div className="doctor-form-grid">
                                <div className="doctor-form-group">
                                    <label>Current Password</label>
                                    <input
                                        type="password"
                                        name="oldPassword"
                                        value={form.oldPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="doctor-form-group">
                                    <label>New Password</label>
                                    <input
                                        type="password"
                                        name="newPassword"
                                        value={form.newPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="doctor-form-group">
                                    <label>Confirm New Password</label>
                                    <input
                                        type="password"
                                        name="confirmNewPassword"
                                        value={form.confirmNewPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
                            <button
                                type="submit"
                                className="doctor-primary-button"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save Profile"}
                            </button>
                            <button
                                type="button"
                                className="doctor-secondary-button"
                                onClick={() => setEditing(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            ) : doctor ? (
                <div className="doctor-profile-card">
                    <div className="doctor-profile-header">
                        <div className="doctor-large-avatar">
                            {doctor.fullName?.charAt(0)?.toUpperCase() || "D"}
                        </div>

                        <div>
                            <h2>Dr. {doctor.fullName || user?.name || "Doctor"}</h2>
                            <span className="doctor-role-badge">DOCTOR</span>
                        </div>
                    </div>

                    <div className="doctor-details-grid">
                        <div className="doctor-detail">
                            <label>Doctor ID</label>
                            <strong>{doctor.id || user?.userId || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Email</label>
                            <strong>{doctor.email || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Mobile</label>
                            <strong>{doctor.mobile || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Qualification</label>
                            <strong>{doctor.qualification || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Specialization</label>
                            <strong>{doctor.specialization || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Department</label>
                            <strong>{doctor.department || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Experience</label>
                            <strong>
                                {doctor.experience !== undefined && doctor.experience !== null
                                    ? `${doctor.experience} years`
                                    : "-"}
                            </strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Medical Registration Number</label>
                            <strong>{doctor.medicalRegistrationNumber || "-"}</strong>
                        </div>

                        <div className="doctor-detail">
                            <label>Account Status</label>
                            <strong>{doctor.status || "ACTIVE"}</strong>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
};

export default DoctorProfile;
