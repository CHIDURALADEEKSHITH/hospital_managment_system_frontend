import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api";

const STAFF_ROLES = [
    "DOCTOR",
    "NURSE",
    "RECEPTIONIST",
    "PHARMACIST",
    "LAB_INCHARGE",
    "BED_INCHARGE"
];

const EditStaffModal = ({ staffMember, onClose, onSaved }) => {
    const [form, setForm] = useState({
        fullName: "",
        email: "",
        mobile: "",
        role: "",
        department: "",
        qualification: "",
        specialization: "",
        experience: "",
        medicalRegistrationNumber: ""
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!staffMember) return;
        setForm({
            fullName: staffMember.fullName || "",
            email: staffMember.email || "",
            mobile: staffMember.mobile || "",
            role: staffMember.role || "",
            department: staffMember.department || "",
            qualification: staffMember.qualification || "",
            specialization: staffMember.specialization || "",
            experience:
                staffMember.experience !== null && staffMember.experience !== undefined
                    ? String(staffMember.experience)
                    : "",
            medicalRegistrationNumber: staffMember.medicalRegistrationNumber || ""
        });
        setError("");
    }, [staffMember]);

    if (!staffMember) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        try {
            setSaving(true);
            const payload = {
                fullName: form.fullName.trim(),
                email: form.email.trim(),
                mobile: form.mobile.trim(),
                role: form.role,
                department: form.department.trim() || null,
                qualification: form.qualification.trim() || null,
                specialization: form.specialization.trim() || null,
                experience: form.experience.trim() === "" ? null : Number(form.experience),
                medicalRegistrationNumber: form.medicalRegistrationNumber.trim() || null
            };
            const res = await api.put(`/admin/staff/${staffMember.id}`, payload);
            onSaved(res.data);
        } catch (err) {
            setError(getErrorMessage(err, "Unable to update staff member."));
        } finally {
            setSaving(false);
        }
    };

    const isDoctor = String(form.role || "").toUpperCase() === "DOCTOR";

    const inputStyle = {
        width: "100%",
        padding: "9px 11px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "14px",
        boxSizing: "border-box"
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: "fixed",
                inset: 0,
                background: "rgba(15, 23, 42, 0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
                zIndex: 1000
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: "#fff",
                    borderRadius: "14px",
                    maxWidth: "600px",
                    width: "100%",
                    padding: "22px",
                    boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
                    maxHeight: "90vh",
                    overflowY: "auto"
                }}
            >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                    <div>
                        <h3 style={{ margin: 0 }}>Edit Staff #{staffMember.id}</h3>
                        <small style={{ color: "#64748b" }}>Update staff account details</small>
                    </div>
                    <button
                        type="button"
                        className="action-btn view-btn"
                        onClick={onClose}
                    >
                        ✕
                    </button>
                </div>

                {error && (
                    <div className="admin-error" style={{ marginBottom: "12px" }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "12px"
                        }}
                    >
                        <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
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
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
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
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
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
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                Role
                            </label>
                            <select
                                style={inputStyle}
                                name="role"
                                value={form.role}
                                onChange={handleChange}
                            >
                                {STAFF_ROLES.map((r) => (
                                    <option key={r} value={r}>
                                        {r}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                Department
                            </label>
                            <input
                                style={inputStyle}
                                type="text"
                                name="department"
                                value={form.department}
                                onChange={handleChange}
                            />
                        </div>

                        {isDoctor && (
                            <>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                        Qualification
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="text"
                                        name="qualification"
                                        value={form.qualification}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                        Specialization
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="text"
                                        name="specialization"
                                        value={form.specialization}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                        Experience (Years)
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="number"
                                        min="0"
                                        name="experience"
                                        value={form.experience}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                                        Medical Registration No.
                                    </label>
                                    <input
                                        style={inputStyle}
                                        type="text"
                                        name="medicalRegistrationNumber"
                                        value={form.medicalRegistrationNumber}
                                        onChange={handleChange}
                                    />
                                </div>
                            </>
                        )}
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "18px" }}>
                        <button
                            type="button"
                            className="action-btn view-btn"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="action-btn approve-btn"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditStaffModal;
