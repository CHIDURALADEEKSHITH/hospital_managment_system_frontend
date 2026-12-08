import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import BedSidebar from "./BedSidebar";
import "./bed.css";

const BedDashboard = () => {
    const navigate = useNavigate();

    const [summary, setSummary] = useState({
        totalBeds: 0,
        availableBeds: 0,
        occupiedBeds: 0,
        maintenanceBeds: 0
    });
    const [wardSummary, setWardSummary] = useState([]);
    const [pendingAdmissions, setPendingAdmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError("");

            const [sumRes, wardRes, admRes] = await Promise.allSettled([
                api.get("/bed/beds/summary"),
                api.get("/bed/beds/ward-summary"),
                api.get("/bed/admissions")
            ]);

            if (sumRes.status === "fulfilled" && sumRes.value.data) {
                setSummary(sumRes.value.data);
            } else if (sumRes.status === "rejected") {
                setError(getErrorMessage(sumRes.reason, "Unable to load bed summary."));
            }

            if (wardRes.status === "fulfilled") {
                setWardSummary(Array.isArray(wardRes.value.data) ? wardRes.value.data : []);
            }

            if (admRes.status === "fulfilled") {
                const list = Array.isArray(admRes.value.data) ? admRes.value.data : [];
                setPendingAdmissions(
                    list.filter(
                        (a) =>
                            String(a.status || "").toUpperCase() === "ADMITTED" &&
                            (!a.bed || !a.bed.id)
                    )
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    return (
        <div className="bed-layout">
            <BedSidebar />

            <main className="bed-main-content">
                <div className="bed-page-header">
                    <div>
                        <h1>Bed Management Dashboard</h1>
                        <p>Live ward capacity, bed occupancy, and admissions awaiting bed assignment</p>
                    </div>

                    <button className="bed-refresh-btn" onClick={loadDashboard}>
                        ↻ Refresh
                    </button>
                </div>

                {error && (
                    <div className="bed-availability-error" style={{ marginBottom: "18px" }}>
                        {error}
                    </div>
                )}

                <div className="bed-summary-grid" style={{ marginBottom: "24px" }}>
                    <div className="bed-summary-card total">
                        <span>Total Beds</span>
                        <h2>{loading ? "..." : summary.totalBeds}</h2>
                        <small>Registered hospital beds</small>
                    </div>

                    <div className="bed-summary-card available">
                        <span>Available Beds</span>
                        <h2>{loading ? "..." : summary.availableBeds}</h2>
                        <small>Ready for allocation</small>
                    </div>

                    <div className="bed-summary-card occupied">
                        <span>Occupied Beds</span>
                        <h2>{loading ? "..." : summary.occupiedBeds}</h2>
                        <small>Active inpatient occupancy</small>
                    </div>

                    <div className="bed-summary-card maintenance">
                        <span>Maintenance</span>
                        <h2>{loading ? "..." : summary.maintenanceBeds}</h2>
                        <small>Temporarily unavailable</small>
                    </div>
                </div>

                <div className="bed-ward-section" style={{ marginBottom: "24px" }}>
                    <div className="bed-ward-heading">
                        <h3>Admissions Awaiting Bed Allocation ({pendingAdmissions.length})</h3>
                        <button
                            className="table-action primary"
                            onClick={() => navigate("/bed/admissions")}
                        >
                            Allocate Beds →
                        </button>
                    </div>

                    {pendingAdmissions.length === 0 ? (
                        <p className="bed-no-data">All admitted patients currently have a bed assigned.</p>
                    ) : (
                        <div className="table-wrapper">
                            <table className="bed-table">
                                <thead>
                                    <tr>
                                        <th>Admission ID</th>
                                        <th>Type</th>
                                        <th>Patient</th>
                                        <th>Doctor</th>
                                        <th>Requested Ward</th>
                                        <th>Admission Date</th>
                                        <th>Reason</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingAdmissions.map((adm) => {
                                        const isEmergency =
                                            String(adm.admissionType || "").toUpperCase() === "EMERGENCY";
                                        return (
                                            <tr key={adm.id}>
                                                <td><strong>#{adm.id}</strong></td>
                                                <td>
                                                    <span
                                                        style={{
                                                            display: "inline-block",
                                                            padding: "3px 8px",
                                                            borderRadius: "999px",
                                                            fontSize: "11px",
                                                            fontWeight: 700,
                                                            background: isEmergency ? "#fee2e2" : "#dbeafe",
                                                            color: isEmergency ? "#991b1b" : "#1e40af"
                                                        }}
                                                    >
                                                        {isEmergency ? "EMERGENCY" : "RECOMMENDED"}
                                                    </span>
                                                </td>
                                                <td>{adm.patient?.fullName || `Patient ${adm.patient?.id}`}</td>
                                                <td>{adm.doctor?.fullName || "-"}</td>
                                                <td>{adm.recommendedWard || "Any Suitable Ward"}</td>
                                                <td>{adm.admissionDate || "-"}</td>
                                                <td>{adm.reason || "-"}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="bed-ward-section">
                    <div className="bed-ward-heading">
                        <h3>Ward Capacity Overview ({wardSummary.length})</h3>
                        <button
                            className="table-action primary"
                            onClick={() => navigate("/bed/availability")}
                        >
                            Full Availability →
                        </button>
                    </div>

                    {wardSummary.length === 0 ? (
                        <p className="bed-no-data">No ward summary records available.</p>
                    ) : (
                        <div className="table-wrapper">
                            <table className="bed-table">
                                <thead>
                                    <tr>
                                        <th>Ward Name</th>
                                        <th>Total</th>
                                        <th>Available</th>
                                        <th>Occupied</th>
                                        <th>Maintenance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {wardSummary.map((w) => (
                                        <tr key={w.wardName}>
                                            <td><strong>{w.wardName}</strong></td>
                                            <td>{w.totalBeds}</td>
                                            <td>{w.availableBeds}</td>
                                            <td>{w.occupiedBeds}</td>
                                            <td>{w.maintenanceBeds}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default BedDashboard;
