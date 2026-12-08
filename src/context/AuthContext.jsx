import { createContext, useContext, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("user");

        try {
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            localStorage.removeItem("user");
            return null;
        }
    });

    const login = (loginData) => {

        localStorage.setItem("token", loginData.token);

        const userData = {
            userId: loginData.userId,
            name: loginData.name,
            role: loginData.role,
            uhid: loginData.uhid || null,
            email: loginData.email || null
        };

        localStorage.setItem("user", JSON.stringify(userData));

        setUser(userData);
    };

    const updateUser = (updates = {}) => {
        if (updates.token) {
            localStorage.setItem("token", updates.token);
        }
        setUser((prev) => {
            if (!prev) return prev;
            const updated = {
                ...prev,
                ...(updates.name !== undefined ? { name: updates.name } : {}),
                ...(updates.email !== undefined ? { email: updates.email } : {}),
                ...(updates.uhid !== undefined ? { uhid: updates.uhid } : {})
            };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
        });
    };

    const logout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                login,
                logout,
                updateUser,
                isLoggedIn: !!user
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);