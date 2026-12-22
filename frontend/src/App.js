import React, { useEffect } from "react";
import "@/App.css";
import Lenis from "lenis";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import AuthPage from "@/pages/AuthPage";
import PainelPage from "@/pages/Painel";

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }
    componentDidCatch(error) {
        this.setState({ error });
    }
    render() {
        if (this.state.error) {
            return (
                <div className="min-h-screen bg-asphalt flex items-center justify-center p-8">
                    <div className="max-w-md border border-asphalt-line bg-asphalt-card p-8">
                        <p className="font-mono text-xs tracking-[0.2em] text-vy uppercase">CET NovaSP</p>
                        <h1 className="font-display text-2xl font-bold text-white mt-3">
                            Falha na renderização
                        </h1>
                        <p className="text-slate-400 text-sm mt-2">{String(this.state.error)}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="mt-6 bg-vy text-asphalt font-bold px-5 py-2.5 text-sm hover:bg-vy-hover transition-colors"
                        >
                            Recarregar
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
};

const Protected = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return <div className="min-h-screen bg-asphalt" />;
    if (!user) return <Navigate to="/" replace />;
    return children;
};

function App() {
    useEffect(() => {
        const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
        let raf;
        const loop = (t) => {
            lenis.raf(t);
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => {
            cancelAnimationFrame(raf);
            lenis.destroy();
        };
    }, []);

    return (
        <ErrorBoundary>
            <BrowserRouter>
                <ScrollToTop />
                <AuthProvider>
                    <Routes>
                        <Route path="/" element={<AuthPage />} />
                        <Route path="/auth" element={<Navigate to="/" replace />} />
                        <Route
                            path="/painel"
                            element={
                                <Protected>
                                    <PainelPage />
                                </Protected>
                            }
                        />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    <Toaster position="top-right" richColors theme="dark" closeButton />
                </AuthProvider>
            </BrowserRouter>
            <div className="noise-layer" />
        </ErrorBoundary>
    );
}

export default App;
