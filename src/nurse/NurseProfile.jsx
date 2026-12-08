import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import StaffProfile from "../common/StaffProfile";
import "./nurse.css";

const NurseProfile = () => {
    const navigate = useNavigate();
    const { logout: clearAuthSession } = useAuth();

    const logout = () => {
        clearAuthSession();
        navigate("/", { replace: true });
    };

    return (
        <div className="nurse-page">
            <aside className="nurse-sidebar">
                <div className="nurse-logo">
                    <div className="logo-icon">+</div>
                    <div>
                        <h2>HMS</h2>
                        <span>Nurse Portal</span>
                    </div>
                </div>

                <nav className="nurse-nav">
                    <button onClick={() => navigate("/nurse")}>
                        <span>▣</span>
                        Dashboard
                    </button>
                    <button onClick={() => navigate("/nurse/patients")}>
                        <span>👥</span>
                        Patients
                    </button>
                    <button onClick={() => navigate("/nurse/vitals")}>
                        <span>♥</span>
                        Patient Vitals
                    </button>
                    <button onClick={() => navigate("/nurse/notes")}>
                        <span>📝</span>
                        Nursing Notes
                    </button>
                    <button className="active">
                        <span>👤</span>
                        My Profile
                    </button>
                </nav>

                <button className="nurse-logout" onClick={logout}>
                    Logout
                </button>
            </aside>

            <main className="nurse-main">
                <StaffProfile dashboardPath="/nurse" portalTitle="Nurse Profile" />
            </main>
        </div>
    );
};

export default NurseProfile;
