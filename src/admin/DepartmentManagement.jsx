import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import "./admin.css";

const DepartmentManagement = () => {
    const navigate = useNavigate();

    const [departments, setDepartments] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        status: "ACTIVE"
    });

    const loadDepartments = async () => {
        try {
            setLoading(true);
            setError("");
            const response = await api.get("/admin/departments");
            setDepartments(Array.isArray(response.data) ? response.data : []);
        } catch (err) {
            setDepartments([]);
            setError(getErrorMessage(err, "Unable to load departments."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDepartments();
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setFormData({
            name: "",
            description: "",
            status: "ACTIVE"
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (!formData.name.trim()) {
            setError("Department name is required.");
            return;
        }

        try {
            setSubmitting(true);
            if (editingId) {
                await api.put(`/admin/department/${editingId}`, formData);
                setMessage("Department updated successfully.");
            } else {
                await api.post("/admin/department", formData);
                setMessage("Department created successfully.");
            }
            resetForm();
            await loadDepartments();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to save department."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = (dept) => {
        setEditingId(dept.id);
        setFormData({
            name: dept.name || "",
            description: dept.description || "",
            status: dept.status || "ACTIVE"
        });
        setMessage("");
        setError("");
    };

    const handleDelete = async (id) => {
        try {
            setError("");
            setMessage("");
            await api.delete(`/admin/department/${id}`);
            setMessage("Department deleted successfully.");
            if (editingId === id) {
                resetForm();
            }
            await loadDepartments();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to delete department."));
        }
    };

    const filtered = departments.filter((dept) => {
        const value = search.toLowerCase().trim();
        if (!value) return true;
        return (
            String(dept.name || "").toLowerCase().includes(value) ||
            String(dept.description || "").toLowerCase().includes(value) ||
            String(dept.status || "").toLowerCase().includes(value)
        );
    });

    return (
        <div className="admin-page">
            <div className="admin-page-header">
                <div>
                    <h1>Department Management</h1>
                    <p>Create, update, and monitor hospital clinical departments</p>
                </div>

                <button
                    className="back-button"
                    onClick={() => navigate("/admin")}
                >
                    ← Dashboard
                </button>
            </div>

            {error && <div className="admin-error">{error}</div>}
            {message && (
                <div
                    className="admin-error"
                    style={{
                        background: "#eaf8f1",
                        color: "#16804d",
                        borderColor: "#bce6cf"
                    }}
                >
                    {message}
                </div>
            )}

            <div className="admin-table-card" style={{ marginBottom: "22px", padding: "22px" }}>
                <h2 style={{ marginTop: 0, marginBottom: "14px", fontSize: "16px", color: "#173f4b" }}>
                    {editingId ? "Edit Department" : "Add Department"}
                </h2>

                <form
                    onSubmit={handleSubmit}
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "14px",
                        alignItems: "end"
                    }}
                >
                    <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#5e727e", marginBottom: "6px" }}>
                            Department Name *
                        </label>
                        <input
                            type="text"
                            className="admin-search-input"
                            style={{ width: "100%", maxWidth: "none" }}
                            placeholder="e.g. Cardiology"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#5e727e", marginBottom: "6px" }}>
                            Description
                        </label>
                        <input
                            type="text"
                            className="admin-search-input"
                            style={{ width: "100%", maxWidth: "none" }}
                            placeholder="Department summary"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#5e727e", marginBottom: "6px" }}>
                            Status
                        </label>
                        <select
                            className="admin-search-input"
                            style={{ width: "100%", maxWidth: "none" }}
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                        </select>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                        <button
                            type="submit"
                            className="view-button"
                            style={{ border: "none", cursor: "pointer", padding: "10px 16px" }}
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : editingId
                                ? "Update Department"
                                : "Create Department"}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                className="back-button"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="admin-toolbar">
                <div className="search-box">
                    <span>🔍</span>
                    <input
                        type="text"
                        placeholder="Search departments by name, description or status..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <button
                    className="refresh-button"
                    onClick={loadDepartments}
                >
                    ↻ Refresh
                </button>
            </div>

            <div className="admin-table-card">
                <div className="table-header">
                    <div>
                        <h2>Departments ({filtered.length})</h2>
                    </div>
                </div>

                {loading ? (
                    <div className="admin-loading">Loading departments...</div>
                ) : filtered.length === 0 ? (
                    <div className="admin-empty">
                        <h3>No Departments Found</h3>
                        <p>Add a department above to organize hospital specialties.</p>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Department</th>
                                    <th>Description</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((dept) => (
                                    <tr key={dept.id}>
                                        <td>{dept.id}</td>
                                        <td><strong>{dept.name}</strong></td>
                                        <td>{dept.description || "-"}</td>
                                        <td>
                                            <span
                                                className={`status-badge ${
                                                    String(dept.status || "ACTIVE").toUpperCase() === "ACTIVE"
                                                        ? "status-approved"
                                                        : "status-rejected"
                                                }`}
                                            >
                                                {String(dept.status || "ACTIVE").toUpperCase()}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="action-buttons" style={{ display: "flex", gap: "8px" }}>
                                                <button
                                                    type="button"
                                                    className="view-button"
                                                    style={{ border: "none", cursor: "pointer" }}
                                                    onClick={() => handleEdit(dept)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="view-button"
                                                    style={{
                                                        border: "none",
                                                        cursor: "pointer",
                                                        background: "#fff0f1",
                                                        color: "#c23b4d"
                                                    }}
                                                    onClick={() => handleDelete(dept.id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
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

export default DepartmentManagement;
