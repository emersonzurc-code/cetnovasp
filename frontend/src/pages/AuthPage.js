import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { errDetail } from "@/lib/api";
import { inputCls, labelCls } from "@/lib/ui";
import { LogoMark } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { MaskLine, easeOut } from "@/components/Reveal";

const IMG_AUTH =
    "https://images.unsplash.com/flagged/photo-1576201845390-a918c67d8618?crop=entropy&cs=srgb&fm=jpg&q=85";

const AuthPage = () => {
    const { user, loading, login, register } = useAuth();
    const navigate = useNavigate();
    const [mode, setMode] = useState("login");
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState({ nome: "", rg: "", email: "", identificador: "", senha: "" });

    if (!loading && user) return <Navigate to="/painel" replace />;

    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            if (mode === "login") {
                const agente = await login(form.identificador, form.senha);
                toast.success(`Bem-vindo de volta, Agente ${agente.nome.split(" ")[0]}`);
            } else {
                const agente = await register(form.nome, form.rg, form.email, form.senha);
                toast.success(`Credencial emitida — Matrícula ${agente.matricula}`);
            }
            navigate("/painel");
        } catch (err) {
            toast.error(errDetail(err, "Não foi possível concluir a operação"));
        } finally {
            setBusy(false);
        }
    };

    const tabCls = (active) =>
        `flex-1 py-4 font-display font-bold uppercase tracking-wide text-sm border-b-2 transition-colors ${
            active ? "border-vy text-vy" : "border-asphalt-line text-slate-500 hover:text-slate-300"
        }`;

    return (
        <main className="min-h-screen bg-asphalt grid lg:grid-cols-2">
            <div className="flex flex-col justify-center px-6 sm:px-14 lg:px-20 py-16 relative">
                <div className="absolute top-8 left-6 sm:left-14 lg:left-20">
                    <div className="flex items-center gap-4">
                        <LogoMark className="h-12 w-12" />
                        <div className="leading-none">
                            <div className="font-display text-3xl font-black tracking-wide text-white">
                                CET <span className="text-vy">NOVASP</span>
                            </div>
                            <div className="font-mono text-[9px] tracking-[0.28em] text-slate-400 uppercase mt-1.5">
                                Companhia de Engenharia de Tráfego
                            </div>
                        </div>
                    </div>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, ease: easeOut }}
                    className="w-full max-w-md mx-auto mt-28"
                >
                    <MaskLine delay={0.1}>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-vy flex items-center gap-3">
                            <ShieldCheck size={14} />
                            Sistema Operacional CET NovaSP
                        </p>
                    </MaskLine>
                    <h1 className="font-display font-black uppercase text-white text-4xl sm:text-5xl leading-[0.92] mt-4">
                        {mode === "login" ? "Acesso do Agente" : "Cadastro de Agente"}
                    </h1>

                    <div className="flex mt-8 border-b border-asphalt-line">
                        <button data-testid="auth-tab-login" className={tabCls(mode === "login")} onClick={() => setMode("login")}>
                            Login
                        </button>
                        <button data-testid="auth-tab-register" className={tabCls(mode === "register")} onClick={() => setMode("register")}>
                            Cadastro
                        </button>
                    </div>

                    <form onSubmit={submit} className="mt-8 space-y-5" data-testid="auth-modal-container">
                        {mode === "register" ? (
                            <>
                                <div>
                                    <label className={labelCls}>Nome completo</label>
                                    <input data-testid="auth-input-nome" required className={inputCls} value={form.nome} onChange={set("nome")} placeholder="Ex.: Ana Carolina Menezes" />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelCls}>RG (RP)</label>
                                        <input data-testid="auth-input-rg" required className={inputCls} value={form.rg} onChange={set("rg")} placeholder="00.000-0" />
                                    </div>
                                    <div>
                                        <label className={labelCls}>E-mail</label>
                                        <input data-testid="auth-input-email" required className={inputCls} value={form.email} onChange={set("email")} placeholder="agente@novasp.rp" />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div>
                                <label className={labelCls}>E-mail ou RG</label>
                                <input data-testid="auth-input-identificador" required className={inputCls} value={form.identificador} onChange={set("identificador")} placeholder="agente@novasp.rp" />
                            </div>
                        )}
                        <div>
                            <label className={labelCls}>Senha</label>
                            <input data-testid="auth-input-password" type="password" required className={inputCls} value={form.senha} onChange={set("senha")} placeholder="••••••••" />
                        </div>

                        <button
                            type="submit"
                            data-testid="auth-submit-button"
                            disabled={busy}
                            className="w-full bg-vy text-asphalt font-display font-black uppercase tracking-wide text-lg py-4 flex items-center justify-center gap-2 hover:bg-vy-hover active:scale-[0.98] disabled:opacity-50 transition-all"
                        >
                            {busy ? (
                                <span className="font-mono text-sm animate-pulse">PROCESSANDO...</span>
                            ) : mode === "login" ? (
                                <>
                                    Entrar no Sistema <ArrowRight size={18} />
                                </>
                            ) : (
                                <>
                                    Emitir Credencial <UserPlus size={18} />
                                </>
                            )}
                        </button>

                        {mode === "register" && (
                            <p className="font-mono text-[10px] leading-relaxed tracking-[0.1em] text-slate-500 uppercase">
                                O primeiro agente credenciado assume automaticamente o cargo de
                                Diretor Operacional, com acesso à administração do efetivo.
                            </p>
                        )}
                    </form>
                </motion.div>
            </div>

            <div className="hidden lg:block relative overflow-hidden">
                <img src={IMG_AUTH} alt="Vias de NovaSP ao entardecer" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-asphalt/45" />
                <div className="absolute bottom-16 left-12 right-12">
                    <img src="/brasao-cet-novasp.png" alt="Brasão CET NovaSP" className="h-36 w-auto object-contain drop-shadow-[0_12px_30px_rgba(0,0,0,0.6)]" data-testid="auth-brasao" />
                    <blockquote className="font-display font-bold uppercase text-white text-3xl leading-tight mt-6 max-w-md">
                        "Trânsito é feito de gente. Nossa missão é que todos cheguem bem."
                    </blockquote>
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-vy mt-5">
                        Diretoria Operacional — CET NovaSP
                    </p>
                </div>
                <div className="hazard-stripes h-2.5 absolute bottom-0 inset-x-0" />
            </div>
        </main>
    );
};

export default AuthPage;
