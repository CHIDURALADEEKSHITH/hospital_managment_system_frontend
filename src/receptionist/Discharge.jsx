import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { getErrorMessage } from "../services/api";
import "./receptionist.css";

const Discharge = () => {
    const navigate = useNavigate();
    const { logout: clearAuth } = useAuth();

    const [admissions, setAdmissions] = useState([]);
    const [recommendedDischarges, setRecommendedDischarges] = useState([]);
    const [filter, setFilter] = useState("ALL_ACTIVE");
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadDischarges = async () => {
        try {
            setLoading(true);
            setError("");
            const [admRes, recDisRes] = await Promise.allSettled([
                api.get("/receptionist/admissions"),
                api.get("/receptionist/recommended-discharges")
            ]);
            setAdmissions(
                admRes.status === "fulfilled" && Array.isArray(admRes.value.data)
                    ? admRes.value.data
                    : []
            );
            setRecommendedDischarges(
                recDisRes.status === "fulfilled" && Array.isArray(recDisRes.value.data)
                    ? recDisRes.value.data
                    : []
            );
        } catch (err) {
            setError(getErrorMessage(err, "Unable to load discharge queue."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDischarges();
    }, []);

    const handleDischarge = async (admissionId) => {
        setMessage("");
        setError("");
        try {
            setProcessingId(admissionId);
            await api.put(`/receptionist/admission/${admissionId}/discharge`);
            setMessage(
                `Admission #${admissionId} discharged successfully and linked bed released to AVAILABLE.`
            );
            await loadDischarges();
        } catch (err) {
            setError(getErrorMessage(err, "Unable to discharge patient."));
        } finally {
            setProcessingId(null);
        }
    };

    const logout = () => {
        clearAuth();
        navigate("/");
    };

    const evaluateGates = (adm) => {
        const doctorCleared =
            Boolean(adm.dischargeRecommended) ||
            recommendedDischarges.some((d) => String(d.id) === String(adm.id));
        const summaryReady = Boolean(adm.dischargeSummaryReady);
        const billingStatus = String(adm.billingClearanceStatus || "NO_BILL").toUpperCase();
        const billSettled = Boolean(adm.finalBillSettled) || billingStatus === "PAID";
        const canDischarge =
            String(adm.status || "").toUpperCase() === "ADMITTED" &&
            doctorCleared &&
            summaryReady &&
            billSettled;

        const missing = [];
        if (!doctorCleared) missing.push("Doctor Clearance");
        if (!summaryReady) missing.push("Discharge Summary");
        if (!billSettled) {
            missing.push(
                billingStatus === "PENDING" ? "Bill Payment Pending" : "Final Bill Required"
            );
        }

        return { doctorCleared, summaryReady, billingStatus, billSettled, canDischarge, missing };
    };

    const activeAdmissions = admissions.filter(
        (a) => String(a.status || "").toUpperCase() === "ADMITTED"
    );
    const dischargedAdmissions = admissions.filter(
        (a) => String(a.status || "").toUpperCase() === "DISCHARGED"
    );
    const readyCount = activeAdmissions.filter((a) => evaluateGates(a).canDischarge).length;
    const blockedCount = activeAdmissions.length - readyCount;

    const displayedRows =
        filter === "READY"
            ? activeAdmissions.filter((a) => evaluateGates(a).canDischarge)
            : filter === "PENDING"
            ? activeAdmissions.filter((a) => !evaluateGates(a).canDischarge)
            : filter === "DISCHARGED"
            ? dischargedAdmissions
            : activeAdmissions;

    const badgeStyle = (bg, color) => ({
        background: bg,
        color,
        padding: "4px 10px",
        borderRadius: "999px",
        fontSize: "11px",
        fontWeight: 700,
        display: "inline-block"
    });

    return (
        <div className="receptionist-page">
            {/* SIDEBAR */}
            <aside className="receptionist-sidebar">
                <div className="receptionist-logo">
                    <div className="receptionist-logo-icon">+</div>
                    <div>
                        <h2>HMS</h2>
                        <span>Receptionist Portal</span>
                    </div>
                </div>

                <nav className="receptionist-nav">
                    <button onClick={() => navigate("/receptionist")}>
                        <span>▣</span>
                        Dashboard
                    </button>
                    <button onClick={() => navigate("/receptionist/patients")}>
                        <span>👥</span>
                        Patient Search
                    </button>
                    <button onClick={() => navigate("/receptionist/appointments")}>
                        <span>📅</span>
                        Appointments
                    </button>
                    <button onClick={() => navigate("/receptionist/walk-in")}>
                        <span>🚶</span>
                        Walk-In
                    </button>
                    <button onClick={() => navigate("/receptionist/admissions")}>
                        <span>🏥</span>
                        Admissions
                    </button>
                    <button className="active">
                        <span>🚪</span>
                        Discharge
                    </button>
                    <button onClick={() => navigate("/receptionist/billing")}>
                        <span>💳</span>
                        Billing
                    </button>
                    <button onClick={() => navigate("/receptionist/profile")}>
                        <span>👤</span>
                        My Profile
                    </button>
                </nav>

                <button className="receptionist-logout" onClick={logout}>
                    Logout
                </button>
            </aside>

            {/* MAIN */}
            <main className="receptionist-main">
                <header className="receptionist-header">
                    <div>
                        <p className="receptionist-label">INPATIENT DISCHARGE DESK</p>
                        <h1>Discharge Clearance &amp; Settlement</h1>
                        <p>
                            Complete patient discharge once the Doctor grants Discharge Clearance + Discharge Summary and Final Billing is PAID.
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="receptionist-secondary-btn"
                            onClick={() => navigate("/receptionist/billing")}
                        >
                            💳 Go to Billing
                        </button>
                        <button
                            type="button"
                            className="receptionist-primary-btn"
                            onClick={loadDischarges}
                        >
                            ↻ Refresh
                        </button>
                    </div>
                </header>

                {message && <div className="receptionist-success">{message}</div>}
                {error && <div className="receptionist-error">{error}</div>}

                {/* SUMMARY CARDS */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                        gap: "16px",
                        marginBottom: "22px"
                    }}
                >
                    <div className="receptionist-form-card" style={{ padding: "18px" }}>
                        <small style={{ color: "#647481", fontWeight: 600 }}>ACTIVE INPATIENTS</small>
                        <h2 style={{ margin: "6px 0 0" }}>{activeAdmissions.length}</h2>
                    </div>
                    <div className="receptionist-form-card" style={{ padding: "18px", borderLeft: "4px solid #16a34a" }}>
                        <small style={{ color: "#166534", fontWeight: 600 }}>READY FOR DISCHARGE</small>
                        <h2 style={{ margin: "6px 0 0", color: "#166534" }}>{readyCount}</h2>
                    </div>
                    <div className="receptionist-form-card" style={{ padding: "18px", borderLeft: "4px solid #d97706" }}>
                        <small style={{ color: "#92400e", fontWeight: 600 }}>AWAITING CLEARANCE / BILL</small>
                        <h2 style={{ margin: "6px 0 0", color: "#92400e" }}>{blockedCount}</h2>
                    </div>
                    <div className="receptionist-form-card" style={{ padding: "18px" }}>
                        <small style={{ color: "#647481", fontWeight: 600 }}>COMPLETED DISCHARGES</small>
                        <h2 style={{ margin: "6px 0 0" }}>{dischargedAdmissions.length}</h2>
                    </div>
                </div>

                {/* FILTER PILLS + TABLE */}
                <section className="receptionist-form-card">
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "12px",
                            flexWrap: "wrap",
                            marginBottom: "18px"
                        }}
                    >
                        <div className="receptionist-form-heading" style={{ marginBottom: 0 }}>
                            <h2>
                                {filter === "DISCHARGED"
                                    ? `Discharged History (${displayedRows.length})`
                                    : `Discharge Readiness Queue (${displayedRows.length})`}
                            </h2>
                            <p>
                                Every inpatient requires 3 verified approvals before physical discharge &amp; bed release
                            </p>
                        </div>

                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {[
                                { key: "ALL_ACTIVE", label: `All Active (${activeAdmissions.length})` },
                                { key: "READY", label: `Ready (${readyCount})` },
                                { key: "PENDING", label: `Pending (${blockedCount})` },
                                { key: "DISCHARGED", label: `Discharged (${dischargedAdmissions.length})` }
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={
                                        filter === tab.key
                                            ? "receptionist-primary-btn"
                                            : "receptionist-secondary-btn"
                                    }
                                    onClick={() => setFilter(tab.key)}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <div className="receptionist-empty">Loading inpatient discharge queue...</div>
                    ) : displayedRows.length === 0 ? (
                        <div className="receptionist-empty">
                            No records match this filter.
                        </div>
                    ) : (
                        <div className="receptionist-table-wrapper">
                            <table className="receptionist-table">
                                <thead>
                                    <tr>
                                        <th>Admission</th>
                                        <th>Patient</th>
                                        <th>Doctor / Clearance Notes</th>
                                        <th>Ward / Bed</th>
                                        <th>1. Doctor Clearance</th>
                                        <th>2. Summary</th>
                                        <th>3. Final Billing</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayedRows.map((adm) => {
                                        const isEmergency =
                                            String(adm.admissionType || "").toUpperCase() === "EMERGENCY";
                                        const gates = evaluateGates(adm);

                                        return (
                                            <tr key={adm.id}>
                                                <td>
                                                    <strong>#{adm.id}</strong>
                                                    <div style={{ marginTop: "4px" }}>
                                                        <span
                                                            style={
                                                                isEmergency
                                                                    ? badgeStyle("#fee2e2", "#991b1b")
                                                                    : badgeStyle("#dbeafe", "#1e40af")
                                                            }
                                                        >
                                                            {isEmergency ? "EMERGENCY" : "RECOMMENDED"}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <strong>{adm.patient?.fullName || `Patient #${adm.patient?.id}`}</strong>
                                                    <div style={{ fontSize: "12px", color: "#647481" }}>
                                                        {adm.patient?.uhid ? `UHID: ${adm.patient.uhid}` : ""}
                                                        {adm.admissionDate ? ` • In: ${adm.admissionDate}` : ""}
                                                    </div>
                                                </td>
                                                <td>
                                                    <div>{adm.doctor?.fullName || "-"}</div>
                                                    {adm.dischargeNotes && (
                                                        <small style={{ color: "#166534", display: "block", marginTop: "3px" }}>
                                                            “{adm.dischargeNotes}”
                                                        </small>
                                                    )}
                                                </td>
                                                <td>
                                                    {adm.bed
                                                        ? `${adm.bed.wardName || "-"} / Rm ${adm.bed.roomNumber || "-"} / Bed ${adm.bed.bedNumber || "-"}`
                                                        : adm.recommendedWard || "Bed Pending"}
                                                </td>
                                                <td>
                                                    <span
                                                        style={
                                                            gates.doctorCleared
                                                                ? badgeStyle("#eaf8f1", "#16804d")
                                                                : badgeStyle("#fef3c7", "#92400e")
                                                        }
                                                    >
                                                        {gates.doctorCleared ? "✓ CLEARED" : "⏳ PENDING"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span
                                                        style={
                                                            gates.summaryReady
                                                                ? badgeStyle("#eaf8f1", "#16804d")
                                                                : badgeStyle("#f1f5f9", "#475569")
                                                        }
                                                    >
                                                        {gates.summaryReady ? "✓ SAVED" : "📄 NEEDED"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                                        <span
                                                            style={
                                                                gates.billSettled
                                                                    ? badgeStyle("#eaf8f1", "#16804d")
                                                                    : gates.billingStatus === "PENDING"
                                                                    ? badgeStyle("#fee2e2", "#991b1b")
                                                                    : badgeStyle("#fef3c7", "#92400e")
                                                            }
                                                        >
                                                            {gates.billSettled
                                                                ? "✓ PAID"
                                                                : gates.billingStatus === "PENDING"
                                                                ? "💳 UNPAID"
                                                                : "🧾 NO BILL"}
                                                        </span>
                                                        {adm.status === "ADMITTED" && !gates.billSettled && (
                                                            <button
                                                                type="button"
                                                                className="receptionist-small-btn"
                                                                onClick={() => navigate("/receptionist/billing")}
                                                            >
                                                                {gates.billingStatus === "PENDING"
                                                                    ? "Collect Payment"
                                                                    : "Create Final Bill"}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td>
                                                    {adm.status === "ADMITTED" ? (
                                                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                                            <button
                                                                type="button"
                                                                className="receptionist-small-btn"
                                                                disabled={!gates.canDischarge || processingId === adm.id}
                                                                style={
                                                                    !gates.canDischarge
                                                                        ? { opacity: 0.45, cursor: "not-allowed" }
                                                                        : { background: "#16a34a", color: "#fff" }
                                                                }
                                                                onClick={() => handleDischarge(adm.id)}
                                                            >
                                                                {processingId === adm.id
                                                                    ? "Discharging..."
                                                                    : "Complete Discharge"}
                                                            </button>
                                                            {!gates.canDischarge && (
                                                                <small style={{ color: "#92400e", fontSize: "11px" }}>
                                                                    Blocked: {gates.missing.join(", ")}
                                                                </small>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span style={badgeStyle("#eaf8f1", "#16804d")}>
                                                            Discharged {adm.dischargeDate || ""}
                                                        </span>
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
            </main>
        </div>
    );
};

export default Discharge;
