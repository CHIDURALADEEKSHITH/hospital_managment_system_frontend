import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./common.css";

const emptyForm = {
    fullName: "",
    email: "",
    mobile: "",
    department: "",
    oldPassword: "",
    newPassword: "",
    confirmNewPassword: ""
};

const StaffProfile = ({ dashboardPath = "/", portalTitle = "Staff Profile" }) => {
    const navigate = useNavigate();
    const { user, updateUser } = useAuth();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [form, setForm] = useState(emptyForm);

    const loadProfile = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await api.get("/auth/profile");
            setProfile(res.data);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load profile."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    const startEditing = () => {
        setForm({
            fullName: profile?.fullName || "",
            email: profile?.email || "",
            mobile: profile?.mobile || "",
            department: profile?.department || "",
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

    const handleSave = async (e) => {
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
                department: form.department.trim(),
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
            setProfile((prev) => ({
                ...(prev || {}),
                ...res.data,
                fullName: res.data.fullName || form.fullName.trim()
            }));
            setEditing(false);
            setSuccess("Profile updated successfully.");
        } catch (err) {
            setError(getErrorMessage(err, "Unable to update profile."));
        } finally {
            setSaving(false);
        }
    };

    const cardStyle = {
        background: "#fff",
        borderRadius: "16px",
        padding: "24px",
        border: "1px solid #e2e8f0",
        boxShadow: "0 8px 24px rgba(15, 23, 42, 0.04)"
    };

    const inputStyle = {
        width: "100%",
        padding: "10px 12px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "14px",
        boxSizing: "border-box"
    };

    const primaryBtn = {
        padding: "10px 18px",
        borderRadius: "8px",
        border: "none",
        background: "#0284c7",
        color: "#fff",
        fontWeight: 600,
        cursor: "pointer"
    };

    const secondaryBtn = {
        padding: "10px 18px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        background: "#fff",
        color: "#0f172a",
        fontWeight: 600,
        cursor: "pointer"
    };

    return (
        <div style={{ padding: "24px", maxWidth: "960px" }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginBottom: "20px"
                }}
            >
                <div>
                    <h1 style={{ margin: 0 }}>{portalTitle}</h1>
                    <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "14px" }}>
                        View and update your staff account details and password
                    </p>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                    {!editing && profile && (
                        <button type="button" style={primaryBtn} onClick={startEditing}>
                            ✏️ Edit Profile
                        </button>
                    )}
                    <button
                        type="button"
                        style={secondaryBtn}
                        onClick={() => navigate(dashboardPath)}
                    >
                        ← Dashboard
                    </button>
                </div>
            </div>

            {success && (
                <div
                    style={{
                        background: "#dcfce7",
                        color: "#166534",
                        border: "1px solid #86efac",
                        padding: "12px 14px",
                        borderRadius: "8px",
                        marginBottom: "16px"
                    }}
                >
                    {success}
                </div>
            )}

            {error && (
                <div
                    style={{
                        background: "#fee2e2",
                        color: "#991b1b",
                        border: "1px solid #fca5a5",
                        padding: "12px 14px",
                        borderRadius: "8px",
                        marginBottom: "16px"
                    }}
                >
                    {error}
                </div>
            )}

            {loading ? (
                <div style={cardStyle}>Loading profile...</div>
            ) : editing ? (
                <div style={cardStyle}>
                    <h2 style={{ marginTop: 0 }}>Edit Profile</h2>
                    <form onSubmit={handleSave}>
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                                gap: "16px"
                            }}
                        >
                            <div>
                                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                    Full Name *
                                </label>
                                <input
                                    style={inputStyle}
                                    type="text"
                                    name="fullName"
                                    value={form.fullName}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                    Email *
                                </label>
                                <input
                                    style={inputStyle}
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                    Mobile *
                                </label>
                                <input
                                    style={inputStyle}
                                    type="text"
                                    name="mobile"
                                    value={form.mobile}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div>
                                <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                    Department
                                </label>
                                <input
                                    style={inputStyle}
                                    type="text"
                                    name="department"
                                    value={form.department}
                                    onChange={handleChange}
                                    placeholder="e.g. Emergency, ICU, Front Desk"
                                />
                            </div>
                        </div>

                        <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                            <strong style={{ display: "block", marginBottom: "10px" }}>
                                Change Password (Optional)
                            </strong>
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                                    gap: "16px"
                                }}
                            >
                                <div>
                                    <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                        Current Password
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="password"
                                        name="oldPassword"
                                        value={form.oldPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                        New Password
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="password"
                                        name="newPassword"
                                        value={form.newPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "13px", fontWeight: 600, marginBottom: "6px" }}>
                                        Confirm New Password
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="password"
                                        name="confirmNewPassword"
                                        value={form.confirmNewPassword}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                            <button type="submit" style={primaryBtn} disabled={saving}>
                                {saving ? "Saving..." : "Save Profile"}
                            </button>
                            <button
                                type="button"
                                style={secondaryBtn}
                                onClick={() => setEditing(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            ) : profile ? (
                <div style={cardStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
                        <div
                            style={{
                                width: "56px",
                                height: "56px",
                                borderRadius: "50%",
                                background: "#0284c7",
                                color: "#fff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "22px",
                                fontWeight: 700
                            }}
                        >
                            {profile.fullName?.charAt(0)?.toUpperCase() || "S"}
                        </div>
                        <div>
                            <h2 style={{ margin: 0 }}>{profile.fullName || user?.name}</h2>
                            <span
                                style={{
                                    display: "inline-block",
                                    marginTop: "4px",
                                    padding: "3px 10px",
                                    borderRadius: "999px",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    background: "#e0f2fe",
                                    color: "#0369a1"
                                }}
                            >
                                {profile.role || user?.role}
                            </span>
                        </div>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                            gap: "16px",
                            paddingTop: "16px",
                            borderTop: "1px solid #e2e8f0"
                        }}
                    >
                        <div>
                            <small style={{ color: "#64748b", display: "block" }}>Staff ID</small>
                            <strong>{profile.id || user?.userId || "-"}</strong>
                        </div>
                        <div>
                            <small style={{ color: "#64748b", display: "block" }}>Email</small>
                            <strong>{profile.email || "-"}</strong>
                        </div>
                        <div>
                            <small style={{ color: "#64748b", display: "block" }}>Mobile</small>
                            <strong>{profile.mobile || "-"}</strong>
                        </div>
                        <div>
                            <small style={{ color: "#64748b", display: "block" }}>Department</small>
                            <strong>{profile.department || "-"}</strong>
                        </div>
                        <div>
                            <small style={{ color: "#64748b", display: "block" }}>Account Status</small>
                            <strong>{profile.status || "ACTIVE"}</strong>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
};

export default StaffProfile;
