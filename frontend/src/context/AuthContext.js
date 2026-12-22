import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "@/lib/api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        const token = localStorage.getItem("cet_token");
        if (!token) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const { data } = await api.get("/auth/me");
            setUser(data);
        } catch {
            localStorage.removeItem("cet_token");
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const login = async (identificador, senha) => {
        const { data } = await api.post("/auth/login", { identificador, senha });
        localStorage.setItem("cet_token", data.token);
        setUser(data.agente);
        return data.agente;
    };

    const register = async (nome, rg, email, senha) => {
        const { data } = await api.post("/auth/register", { nome, rg, email, senha });
        localStorage.setItem("cet_token", data.token);
        setUser(data.agente);
        return data.agente;
    };

    const logout = () => {
        localStorage.removeItem("cet_token");
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
            {children}
        </AuthContext.Provider>
    );
}
