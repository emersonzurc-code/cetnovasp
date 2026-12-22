import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";

export const Header = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);

    const go = (e, to) => {
        e.preventDefault();
        setOpen(false);
        navigate(to);
    };

    const btnCls =
        "font-display font-bold uppercase tracking-wide text-sm px-5 py-2.5 transition-colors inline-flex items-center gap-2";

    return (
        <header className="fixed top-0 inset-x-0 z-50 bg-[#0B0F12]/90 backdrop-blur-xl border-b border-asphalt-line">
            <div className="max-w-7xl mx-auto px-5 lg:px-10 h-[72px] flex items-center justify-between gap-4">
                <a href="/" onClick={(e) => go(e, "/")}>
                    <Logo />
                </a>

                <div className="hidden lg:flex items-center gap-3">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-emerald-400 border border-signal/40 bg-signal/10 px-2.5 py-1.5 flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        NOVASP RP ONLINE
                    </span>
                    {user ? (
                        <>
                            <a href="/painel" data-testid="header-painel-link" onClick={(e) => go(e, "/painel")} className={`${btnCls} border border-asphalt-line text-white hover:border-vy hover:text-vy`}>
                                Painel
                            </a>
                            <button
                                data-testid="header-logout-button"
                                onClick={() => { logout(); navigate("/"); }}
                                className={`${btnCls} border border-asphalt-line text-slate-300 hover:text-infr hover:border-infr/60`}
                                title="Sair"
                            >
                                <LogOut size={15} />
                            </button>
                        </>
                    ) : (
                        <a href="/" data-testid="header-acesso-agente" onClick={(e) => go(e, "/")} className={`${btnCls} bg-vy text-asphalt hover:bg-vy-hover`}>
                            Acesso Agente
                        </a>
                    )}
                </div>

                <button className="lg:hidden text-white p-2" onClick={() => setOpen(!open)} data-testid="header-mobile-toggle">
                    {open ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="lg:hidden overflow-hidden bg-[#0B0F12]/95 backdrop-blur-xl border-b border-asphalt-line"
                    >
                        <div className="px-5 py-6 flex flex-col gap-1">
                            {user ? (
                                <>
                                    <a href="/painel" onClick={(e) => go(e, "/painel")} className="bg-vy text-asphalt font-display font-bold uppercase tracking-wide text-center px-5 py-3">
                                        Painel do Agente
                                    </a>
                                    <button onClick={() => { logout(); navigate("/"); }} className="mt-2 border border-asphalt-line text-slate-300 font-display font-bold uppercase tracking-wide text-center px-5 py-3 hover:text-infr hover:border-infr/60 transition-colors">
                                        Sair
                                    </button>
                                </>
                            ) : (
                                <a href="/" onClick={(e) => go(e, "/")} className="bg-vy text-asphalt font-display font-bold uppercase tracking-wide text-center px-5 py-3">
                                    Acesso Agente
                                </a>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
};

export default Header;
