import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StaffProfile from "../common/StaffProfile";
import "./receptionist.css";

const ReceptionistProfile = () => {
    const navigate = useNavigate();
    const { logout: clearAuth } = useAuth();

    const logout = () => {
        clearAuth();
        navigate("/");
    };

    return (
        <div className="receptionist-page">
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
                    <button onClick={() => navigate("/receptionist/discharge")}>
                        <span>🚪</span>
                        Discharge
                    </button>
                    <button onClick={() => navigate("/receptionist/billing")}>
                        <span>💳</span>
                        Billing
                    </button>
                    <button className="active">
                        <span>👤</span>
                        My Profile
                    </button>
                </nav>

                <button className="receptionist-logout" onClick={logout}>
                    Logout
                </button>
            </aside>

            <main className="receptionist-main">
                <StaffProfile dashboardPath="/receptionist" portalTitle="Receptionist Profile" />
            </main>
        </div>
    );
};

export default ReceptionistProfile;
