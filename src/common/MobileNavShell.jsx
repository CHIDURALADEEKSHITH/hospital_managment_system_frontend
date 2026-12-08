import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AUTH_PATHS = new Set([
    "/",
    "/login",
    "/staff-register",
    "/patient-register",
    "/forgot-password",
    "/verify-otp",
    "/reset-password"
]);

const PORTAL_LABELS = {
    ADMIN: "Admin Portal",
    DOCTOR: "Doctor Portal",
    NURSE: "Nurse Portal",
    RECEPTIONIST: "Reception Desk",
    PATIENT: "Patient Portal",
    LAB_INCHARGE: "Laboratory Portal",
    BED_INCHARGE: "Bed & Ward Portal"
};

const MobileNavShell = () => {
    const { user, isLoggedIn } = useAuth();
    const location = useLocation();
    const [drawerOpen, setDrawerOpen] = useState(false);

    const role = String(user?.role || "").toUpperCase();
    const isPharmacist =
        role === "PHARMACIST" || location.pathname.startsWith("/pharmacist");
    const isAuthRoute = AUTH_PATHS.has(location.pathname);
    const active = Boolean(isLoggedIn && user && !isAuthRoute && !isPharmacist);

    useEffect(() => {
        setDrawerOpen(false);
    }, [location.pathname, location.search]);

    useEffect(() => {
        if (!active) {
            document.body.classList.remove("hms-mobile-shell", "hms-drawer-open");
            return undefined;
        }
        document.body.classList.add("hms-mobile-shell");
        if (drawerOpen) {
            document.body.classList.add("hms-drawer-open");
        } else {
            document.body.classList.remove("hms-drawer-open");
        }
        return () => {
            document.body.classList.remove("hms-mobile-shell", "hms-drawer-open");
        };
    }, [active, drawerOpen]);

    useEffect(() => {
        if (!drawerOpen) return undefined;

        const onKeyDown = (e) => {
            if (e.key === "Escape") {
                setDrawerOpen(false);
            }
        };

        const onDocumentClick = (e) => {
            const target = e.target;
            if (!(target instanceof Element)) return;
            const navAction = target.closest(
                'aside[class$="-sidebar"]:not(.pharmacist-sidebar) button, aside[class$="-sidebar"]:not(.pharmacist-sidebar) a, .common-sidebar button, .common-sidebar a'
            );
            if (navAction) {
                setTimeout(() => setDrawerOpen(false), 40);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        document.addEventListener("click", onDocumentClick);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.removeEventListener("click", onDocumentClick);
        };
    }, [drawerOpen]);

    if (!active) {
        return null;
    }

    const portalLabel = PORTAL_LABELS[role] || "Hospital Portal";
    const displayName = user?.fullName || "User";
    const initial = displayName.trim().charAt(0).toUpperCase() || "U";

    return (
        <>
            <header className="hms-mobile-topbar" role="banner">
                <div className="hms-mobile-topbar-left">
                    <button
                        type="button"
                        className="hms-mobile-menu-btn"
                        aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
                        aria-expanded={drawerOpen}
                        onClick={() => setDrawerOpen((prev) => !prev)}
                    >
                        <span className={`hms-hamburger ${drawerOpen ? "is-open" : ""}`} aria-hidden="true">
                            <span />
                            <span />
                            <span />
                        </span>
                    </button>

                    <div className="hms-mobile-brand">
                        <span className="hms-mobile-brand-mark">+</span>
                        <div className="hms-mobile-brand-text">
                            <strong>HMS</strong>
                            <span>{portalLabel}</span>
                        </div>
                    </div>
                </div>

                <div className="hms-mobile-user-chip" title={displayName}>
                    <span className="hms-mobile-user-avatar">{initial}</span>
                    <span className="hms-mobile-user-name">{displayName.split(" ")[0]}</span>
                </div>
            </header>

            {drawerOpen && (
                <div
                    className="hms-mobile-backdrop"
                    aria-hidden="true"
                    onClick={() => setDrawerOpen(false)}
                />
            )}
        </>
    );
};

export default MobileNavShell;
