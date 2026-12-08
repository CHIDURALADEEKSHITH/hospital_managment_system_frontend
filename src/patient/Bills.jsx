import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import "./patient.css";

const Bills = () => {

    const navigate = useNavigate();
    const { logout: clearAuth } = useAuth();

    const user = JSON.parse(
        localStorage.getItem("user") || "{}"
    );

    const patientId = user.userId;

    // Hospital bills
    const [bills, setBills] = useState([]);

    // Pharmacy bills
    const [pharmacyBills, setPharmacyBills] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedHospitalBill, setSelectedHospitalBill] = useState(null);
    const [selectedPharmacyBill, setSelectedPharmacyBill] = useState(null);

    // =========================================================
    // LOAD HOSPITAL + PHARMACY BILLS
    // =========================================================
    useEffect(() => {

        if (patientId) {
            loadBills();
        } else {
            setError(
                "Patient information not found. Please login again."
            );
            setLoading(false);
        }

    }, [patientId]);


    const loadBills = async () => {

        try {

            setLoading(true);
            setError("");

            // Load both types of bills
            const [
                hospitalResponse,
                pharmacyResponse
            ] = await Promise.all([

                api.get(
                    `/patient/${patientId}/hospital-bills`
                ),

                api.get(
                    `/patient/${patientId}/pharmacy-bills`
                )

            ]);


            console.log(
                "Hospital bills:",
                hospitalResponse.data
            );

            console.log(
                "Pharmacy bills:",
                pharmacyResponse.data
            );


            // Hospital bills
            const hospitalData =
                Array.isArray(hospitalResponse.data)
                    ? hospitalResponse.data
                    : [];


            // Pharmacy bills
            const pharmacyData =
                Array.isArray(pharmacyResponse.data)
                    ? pharmacyResponse.data
                    : [];


            setBills(hospitalData);

            setPharmacyBills(pharmacyData);


        } catch (err) {

            console.error(
                "Unable to load bills:",
                err
            );

            console.error(
                "Backend response:",
                err.response?.data
            );

            setError(
                "Unable to load billing records."
            );

        } finally {

            setLoading(false);

        }

    };


    // =========================================================
    // COMBINE BOTH TYPES OF BILLS FOR SUMMARY
    // =========================================================

    const allBills = [
        ...bills,
        ...pharmacyBills
    ];


    // Total amount
    const totalAmount = allBills.reduce(
        (sum, bill) =>
            sum + Number(
                bill.totalAmount || 0
            ),
        0
    );


    // Paid bills
    const paidBills = allBills.filter(
        (bill) =>
            bill.paymentStatus === "PAID"
    ).length;


    // =========================================================
    // HOSPITAL BILL TYPE
    // =========================================================

    const getBillCategories = (bill) => [
        { label: "Registration Charges", amount: Number(bill.registrationCharges || 0) },
        { label: "Consultation / Appointment", amount: Number(bill.consultationCharges || 0) },
        { label: "Medical Tests / Laboratory", amount: Number(bill.laboratoryCharges || 0) },
        { label: "Admission Charges", amount: Number(bill.admissionCharges || 0) },
        { label: "Room / Bed Charges", amount: Number(bill.roomCharges || 0) },
        { label: "Surgery / OT Charges", amount: Number(bill.surgeryCharges || 0) },
        { label: "Other Charges", amount: Number(bill.otherCharges || 0) }
    ];

    const getBillType = (bill) => {
        const active = getBillCategories(bill).filter((c) => c.amount > 0);
        if (active.length > 1) {
            return "Itemized / Multiple";
        }
        if (active.length === 1) {
            return active[0].label;
        }
        return "Hospital Service";
    };


    // =========================================================
    // DOCTOR NAME
    // =========================================================

    const getDoctorName = (bill) => {

        if (
            bill.doctor?.fullName
        ) {
            return bill.doctor.fullName;
        }

        return "Not Available";

    };


    // =========================================================
    // BILL DATE
    // =========================================================

    const getBillDate = (bill) => {

        if (!bill.billDate) {
            return "-";
        }

        return new Date(
            bill.billDate
        ).toLocaleString();

    };


    // =========================================================
    // LOGOUT
    // =========================================================

    const logout = () => {
        clearAuth();
        navigate("/");
    };


    return (

        <div className="patient-page">

            {/* =====================================================
                SIDEBAR
            ====================================================== */}

            <aside className="patient-sidebar">

                <div className="patient-logo">

                    <div className="patient-logo-icon">
                        +
                    </div>

                    <div>

                        <h2>HMS</h2>

                        <span>
                            Patient Portal
                        </span>

                    </div>

                </div>


                <nav className="patient-nav">

                    <button
                        onClick={() =>
                            navigate("/patient")
                        }
                    >
                        <span>▣</span>
                        Dashboard
                    </button>


                    <button
                        onClick={() =>
                            navigate("/patient/profile")
                        }
                    >
                        <span>👤</span>
                        My Profile
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/book-appointment"
                            )
                        }
                    >
                        <span>📅</span>
                        Book Appointment
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/appointments"
                            )
                        }
                    >
                        <span>🗓</span>
                        My Appointments
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/medical-history"
                            )
                        }
                    >
                        <span>📋</span>
                        Medical History
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/prescriptions"
                            )
                        }
                    >
                        <span>💊</span>
                        Prescriptions
                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/lab-reports"
                            )
                        }
                    >
                        <span>🧪</span>
                        Lab Reports
                    </button>


                    <button className="active">

                        <span>💳</span>

                        Bills & Payments

                    </button>


                    <button
                        onClick={() =>
                            navigate(
                                "/patient/admission"
                            )
                        }
                    >
                        <span>🏥</span>
                        Admission
                    </button>

                </nav>


                <button
                    className="patient-logout"
                    onClick={logout}
                >
                    Logout
                </button>

            </aside>


            {/* =====================================================
                MAIN CONTENT
            ====================================================== */}

            <main className="patient-main">

                {/* HEADER */}

                <header className="patient-header">

                    <div>

                        <p className="patient-label">
                            FINANCIAL RECORDS
                        </p>

                        <h1>
                            Bills & Payments
                        </h1>

                        <p>
                            View your hospital bills,
                            pharmacy bills, payment
                            status and billing details.
                        </p>

                    </div>

                </header>


                {/* =================================================
                    SUMMARY CARDS
                ================================================== */}

                <section className="patient-stats-grid">

                    {/* Total Bills */}

                    <div className="patient-stat-card">

                        <div className="patient-stat-icon">
                            💳
                        </div>

                        <div>

                            <p>
                                Total Bills
                            </p>

                            <h2>
                                {allBills.length}
                            </h2>

                        </div>

                    </div>


                    {/* Total Amount */}

                    <div className="patient-stat-card">

                        <div className="patient-stat-icon">
                            ₹
                        </div>

                        <div>

                            <p>
                                Total Amount
                            </p>

                            <h2>
                                ₹
                                {totalAmount.toFixed(2)}
                            </h2>

                        </div>

                    </div>


                    {/* Paid Bills */}

                    <div className="patient-stat-card">

                        <div className="patient-stat-icon">
                            ✓
                        </div>

                        <div>

                            <p>
                                Paid Bills
                            </p>

                            <h2>
                                {paidBills}
                            </h2>

                        </div>

                    </div>

                </section>


                {/* =================================================
                    ERROR
                ================================================== */}

                {error && (

                    <div className="patient-error">
                        {error}
                    </div>

                )}


                {/* =================================================
                    HOSPITAL BILLS
                ================================================== */}

                <section className="patient-section">

                    <div className="patient-section-heading">

                        <div>

                            <h2>
                                Hospital Bills
                            </h2>

                            <p>
                                Complete details of your
                                hospital billing records.
                            </p>

                        </div>

                    </div>


                    {loading ? (

                        <div className="patient-empty">

                            Loading billing records...

                        </div>

                    ) : bills.length === 0 ? (

                        <div className="patient-empty">

                            <div className="patient-empty-icon">
                                💳
                            </div>

                            <h3>
                                No Hospital Bills Available
                            </h3>

                            <p>
                                Your hospital bills will
                                appear here after billing
                                is completed.
                            </p>

                        </div>

                    ) : (

                        <div className="patient-table-wrapper">

                            <table className="patient-table">

                                <thead>

                                    <tr>

                                        <th>
                                            Bill ID
                                        </th>

                                        <th>
                                            Bill Number
                                        </th>

                                        <th>
                                            Visited Doctor
                                        </th>

                                        <th>
                                            Doctor ID
                                        </th>

                                        <th>
                                            Type
                                        </th>

                                        <th>
                                            Description
                                        </th>

                                        <th>
                                            Date
                                        </th>

                                        <th>
                                            Total Amount
                                        </th>

                                        <th>
                                            Payment
                                        </th>

                                        <th>
                                            Action
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {bills.map(
                                        (bill) => (

                                            <tr
                                                key={
                                                    `hospital-${bill.id}`
                                                }
                                            >

                                                <td>

                                                    <strong>
                                                        #{bill.id}
                                                    </strong>

                                                </td>


                                                <td>
                                                    {
                                                        bill.billNumber ||
                                                        "-"
                                                    }
                                                </td>


                                                <td>

                                                    <strong>

                                                        {
                                                            getDoctorName(
                                                                bill
                                                            )
                                                        }

                                                    </strong>

                                                </td>


                                                <td>

                                                    {
                                                        bill.doctor?.id ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        getBillType(
                                                            bill
                                                        )
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        bill.description ||
                                                        "-"
                                                    }

                                                </td>


                                                <td>

                                                    {
                                                        getBillDate(
                                                            bill
                                                        )
                                                    }

                                                </td>


                                                <td>

                                                    <strong>

                                                        ₹
                                                        {Number(
                                                            bill.totalAmount ||
                                                            0
                                                        ).toFixed(2)}

                                                    </strong>

                                                </td>


                                                <td>

                                                    <span
                                                        className={
                                                            bill.paymentStatus ===
                                                            "PAID"
                                                                ? "patient-status paid"
                                                                : "patient-status pending"
                                                        }
                                                    >

                                                        {
                                                            bill.paymentStatus ||
                                                            "PENDING"
                                                        }

                                                    </span>

                                                </td>


                                                <td>

                                                    <button
                                                        type="button"
                                                        className="patient-view-btn"
                                                        style={{ padding: "5px 10px", fontSize: "12px" }}
                                                        onClick={() => setSelectedHospitalBill(bill)}
                                                    >
                                                        See Details
                                                    </button>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>


                {/* =================================================
                    PHARMACY BILLS
                ================================================== */}

                <section className="patient-section">

                    <div className="patient-section-heading">

                        <div>

                            <h2>
                                Pharmacy Bills
                            </h2>

                            <p>
                                View your prescription
                                medicine billing and
                                dispensing details.
                            </p>

                        </div>

                    </div>


                    {loading ? (

                        <div className="patient-empty">

                            Loading pharmacy bills...

                        </div>

                    ) : pharmacyBills.length === 0 ? (

                        <div className="patient-empty">

                            <div className="patient-empty-icon">
                                💊
                            </div>

                            <h3>
                                No Pharmacy Bills Available
                            </h3>

                            <p>
                                Your pharmacy bills will
                                appear here after medicines
                                are billed.
                            </p>

                        </div>

                    ) : (

                        <div className="patient-table-wrapper">

                            <table className="patient-table">

                                <thead>

                                    <tr>

                                        <th>
                                            Bill ID
                                        </th>

                                        <th>
                                            Bill Number
                                        </th>

                                        <th>
                                            Medicine
                                        </th>

                                        <th>
                                            Quantity
                                        </th>

                                        <th>
                                            Price / Tablet
                                        </th>

                                        <th>
                                            Total Amount
                                        </th>

                                        <th>
                                            Payment
                                        </th>

                                        <th>
                                            Dispensing
                                        </th>

                                        <th>
                                            Date
                                        </th>

                                        <th>
                                            Action
                                        </th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {pharmacyBills.map(
                                        (bill) => (

                                            <tr
                                                key={
                                                    `pharmacy-${bill.id}`
                                                }
                                            >

                                                {/* Bill ID */}

                                                <td>

                                                    <strong>
                                                        #{bill.id}
                                                    </strong>

                                                </td>


                                                {/* Bill Number */}

                                                <td>

                                                    {
                                                        bill.billNumber ||
                                                        "-"
                                                    }

                                                </td>


                                                {/* Medicine */}

                                                <td>

                                                    <strong>

                                                        {
                                                            bill.medicineName ||
                                                            "-"
                                                        }

                                                    </strong>

                                                </td>


                                                {/* Quantity */}

                                                <td>

                                                    {
                                                        bill.quantity ||
                                                        0
                                                    }

                                                </td>


                                                {/* Price */}

                                                <td>

                                                    ₹
                                                    {Number(
                                                        bill.pricePerTablet ||
                                                        0
                                                    ).toFixed(2)}

                                                </td>


                                                {/* Total */}

                                                <td>

                                                    <strong>

                                                        ₹
                                                        {Number(
                                                            bill.totalAmount ||
                                                            0
                                                        ).toFixed(2)}

                                                    </strong>

                                                </td>


                                                {/* Payment */}

                                                <td>

                                                    <span
                                                        className={
                                                            bill.paymentStatus ===
                                                            "PAID"
                                                                ? "patient-status paid"
                                                                : "patient-status pending"
                                                        }
                                                    >

                                                        {
                                                            bill.paymentStatus ||
                                                            "PENDING"
                                                        }

                                                    </span>

                                                </td>


                                                {/* Dispensing */}

                                                <td>

                                                    <span
                                                        className={
                                                            bill.dispensingStatus ===
                                                            "DISPENSED"
                                                                ? "patient-status paid"
                                                                : "patient-status pending"
                                                        }
                                                    >

                                                        {
                                                            bill.dispensingStatus ||
                                                            "PENDING"
                                                        }

                                                    </span>

                                                </td>


                                                {/* Date */}

                                                <td>

                                                    {
                                                        getBillDate(
                                                            bill
                                                        )
                                                    }

                                                </td>


                                                {/* Details */}

                                                <td>

                                                    <button
                                                        type="button"
                                                        className="patient-view-btn"
                                                        style={{ padding: "5px 10px", fontSize: "12px" }}
                                                        onClick={() => setSelectedPharmacyBill(bill)}
                                                    >
                                                        See Details
                                                    </button>

                                                </td>

                                            </tr>

                                        )
                                    )}

                                </tbody>

                            </table>

                        </div>

                    )}

                </section>

                {/* =================================================
                    HOSPITAL BILL BREAKDOWN MODAL
                ================================================== */}
                {selectedHospitalBill && (
                    <div
                        onClick={() => setSelectedHospitalBill(null)}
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
                                maxWidth: "560px",
                                width: "100%",
                                padding: "22px",
                                boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
                                maxHeight: "90vh",
                                overflowY: "auto"
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                                <div>
                                    <h3 style={{ margin: 0 }}>Hospital Bill Breakdown</h3>
                                    <small style={{ color: "#64748b" }}>
                                        Bill #{selectedHospitalBill.id} • {selectedHospitalBill.billNumber || "-"}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="patient-small-btn"
                                    onClick={() => setSelectedHospitalBill(null)}
                                >
                                    ✕ Close
                                </button>
                            </div>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: "10px",
                                    padding: "12px",
                                    borderRadius: "10px",
                                    background: "#f8fafc",
                                    marginBottom: "16px",
                                    fontSize: "13px"
                                }}
                            >
                                <div>
                                    <small style={{ color: "#64748b", display: "block" }}>Doctor</small>
                                    <strong>{getDoctorName(selectedHospitalBill)}</strong>
                                </div>
                                <div>
                                    <small style={{ color: "#64748b", display: "block" }}>Bill Date</small>
                                    <strong>{getBillDate(selectedHospitalBill)}</strong>
                                </div>
                                <div>
                                    <small style={{ color: "#64748b", display: "block" }}>Linked Visit / Stay</small>
                                    <strong>
                                        {selectedHospitalBill.appointment?.appointmentId
                                            ? `Appt: ${selectedHospitalBill.appointment.appointmentId}`
                                            : selectedHospitalBill.admission?.id
                                            ? `Admission #${selectedHospitalBill.admission.id}`
                                            : "-"}
                                    </strong>
                                </div>
                                <div>
                                    <small style={{ color: "#64748b", display: "block" }}>Payment Status</small>
                                    <strong>
                                        {selectedHospitalBill.paymentStatus || "PENDING"}
                                        {selectedHospitalBill.paymentMethod ? ` (${selectedHospitalBill.paymentMethod})` : ""}
                                    </strong>
                                </div>
                            </div>

                            <table className="patient-table" style={{ marginBottom: "14px" }}>
                                <thead>
                                    <tr>
                                        <th>Charge Category</th>
                                        <th style={{ textAlign: "right" }}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {getBillCategories(selectedHospitalBill).map((cat) => (
                                        <tr
                                            key={cat.label}
                                            style={cat.amount > 0 ? { fontWeight: 600, background: "#f8fafc" } : { color: "#94a3b8" }}
                                        >
                                            <td>{cat.label}</td>
                                            <td style={{ textAlign: "right" }}>₹{cat.amount.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                    <tr style={{ borderTop: "2px solid #cbd5e1", background: "#f0fdf4" }}>
                                        <td><strong>Total Amount</strong></td>
                                        <td style={{ textAlign: "right" }}>
                                            <strong>₹{Number(selectedHospitalBill.totalAmount || 0).toFixed(2)}</strong>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            {selectedHospitalBill.description && (
                                <div style={{ fontSize: "13px", color: "#334155", background: "#f8fafc", padding: "10px 12px", borderRadius: "8px" }}>
                                    <strong>Notes / Description:</strong> {selectedHospitalBill.description}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* =================================================
                    PHARMACY BILL DETAILS MODAL
                ================================================== */}
                {selectedPharmacyBill && (
                    <div
                        onClick={() => setSelectedPharmacyBill(null)}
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
                                maxWidth: "480px",
                                width: "100%",
                                padding: "22px",
                                boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)"
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                                <div>
                                    <h3 style={{ margin: 0 }}>Pharmacy Bill Details</h3>
                                    <small style={{ color: "#64748b" }}>
                                        Bill #{selectedPharmacyBill.id} • {selectedPharmacyBill.billNumber || "-"}
                                    </small>
                                </div>
                                <button
                                    type="button"
                                    className="patient-small-btn"
                                    onClick={() => setSelectedPharmacyBill(null)}
                                >
                                    ✕ Close
                                </button>
                            </div>

                            <table className="patient-table">
                                <tbody>
                                    <tr>
                                        <td><strong>Medicine</strong></td>
                                        <td>{selectedPharmacyBill.medicineName || "-"}</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Quantity</strong></td>
                                        <td>{selectedPharmacyBill.quantity || 0}</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Price / Tablet</strong></td>
                                        <td>₹{Number(selectedPharmacyBill.pricePerTablet || 0).toFixed(2)}</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Payment Status</strong></td>
                                        <td>{selectedPharmacyBill.paymentStatus || "PENDING"}</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Dispensing Status</strong></td>
                                        <td>{selectedPharmacyBill.dispensingStatus || "PENDING"}</td>
                                    </tr>
                                    <tr>
                                        <td><strong>Date</strong></td>
                                        <td>{getBillDate(selectedPharmacyBill)}</td>
                                    </tr>
                                    <tr style={{ background: "#f0fdf4" }}>
                                        <td><strong>Total Amount</strong></td>
                                        <td><strong>₹{Number(selectedPharmacyBill.totalAmount || 0).toFixed(2)}</strong></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </main>

        </div>

    );

};

export default Bills;