import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Search, UserSearch, X } from "lucide-react";
import api, { errDetail, fmtBRL, fmtData } from "@/lib/api";
import { Badge, STATUS_LABEL, STATUS_STYLE, inputCls } from "@/lib/ui";

const PLACA_RE = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/;
const LIMITE_PONTOS = 20;

const Chip = ({ children, onClick, testid }) => (
    <button
        type="button"
        onClick={onClick}
        data-testid={testid}
        className="font-mono text-[11px] tracking-[0.14em] uppercase border border-asphalt-line bg-asphalt-surface text-slate-200 px-2.5 py-1 hover:border-vy hover:text-vy transition-colors"
    >
        {children}
    </button>
);

const Resumo = ({ label, value, alert }) => (
    <div className={`border p-4 ${alert ? "border-infr/50 bg-infr/10" : "border-asphalt-line bg-asphalt-surface"}`}>
        <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400">{label}</p>
        <p className={`font-display font-black text-2xl leading-none mt-2 ${alert ? "text-[#FF7A7A]" : "text-white"}`}>{value}</p>
    </div>
);

export const FichaInfrator = ({ inicial, onClose }) => {
    const [termo, setTermo] = useState(inicial?.chave || "");
    const [busca, setBusca] = useState(inicial || null);
    const [ficha, setFicha] = useState(null);
    const [erro, setErro] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!busca) return undefined;
        let alive = true;
        setLoading(true);
        setErro("");
        api.get("/ficha", { params: { [busca.tipo]: busca.chave } })
            .then((r) => alive && setFicha(r.data))
            .catch((err) => alive && setErro(errDetail(err, "Falha ao carregar a ficha")))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, [busca]);

    const buscar = (e) => {
        e.preventDefault();
        const t = termo.trim().toUpperCase();
        if (!t) return;
        const placa = t.replace(/[^A-Z0-9]/g, "");
        setBusca(PLACA_RE.test(placa) ? { tipo: "placa", chave: placa } : { tipo: "rg", chave: t });
    };

    const abrir = (tipo, chave) => {
        setTermo(chave);
        setBusca({ tipo, chave });
    };

    const multas = Array.isArray(ficha?.multas) ? ficha.multas : [];
    const pontosAlerta = (ficha?.pontos_12m ?? 0) >= LIMITE_PONTOS;

    return (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-4" data-testid="ficha-modal">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
            <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-asphalt-card border border-asphalt-line"
                data-lenis-prevent
            >
                <div className="sticky top-0 z-10 bg-asphalt-card border-b border-asphalt-line px-5 sm:px-8 py-5">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <UserSearch size={20} className="text-vy" />
                            <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">Ficha do Infrator</h3>
                        </div>
                        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors" data-testid="ficha-close"><X size={20} /></button>
                    </div>
                    <form onSubmit={buscar} className="flex mt-4 border border-asphalt-line focus-within:border-vy bg-asphalt-surface transition-colors">
                        <input
                            value={termo}
                            onChange={(e) => setTermo(e.target.value.toUpperCase())}
                            placeholder="PLACA (ABC1D23) OU RG (00.000-0)"
                            data-testid="ficha-search-input"
                            className="flex-1 min-w-0 bg-transparent px-4 py-3 font-mono text-sm tracking-[0.14em] text-white placeholder:text-slate-600 focus:outline-none uppercase"
                        />
                        <button type="submit" data-testid="ficha-search-button" className="bg-vy text-asphalt px-5 flex items-center gap-2 font-display font-bold uppercase hover:bg-vy-hover active:scale-95 transition-all">
                            <Search size={16} /> <span className="hidden sm:inline">Buscar</span>
                        </button>
                    </form>
                </div>

                <div className="px-5 sm:px-8 py-6">
                    {!busca && <p className="text-slate-400 text-sm">Digite uma placa ou RG para ver todo o histórico de infrações.</p>}
                    {loading && <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-400 animate-pulse">Consultando registros...</p>}
                    {erro && <p className="text-[#FF7A7A] text-sm">{erro}</p>}

                    {ficha && !loading && !erro && (
                        <div data-testid="ficha-resultado">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="font-mono font-black tracking-[0.2em] text-xl uppercase px-3 py-1 border-2 border-white/70 text-white" data-testid="ficha-chave">
                                    {ficha.chave}
                                </span>
                                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">{ficha.tipo === "placa" ? "Placa" : "RG"}</span>
                                {ficha.total > 0 && (ficha.reincidente ? (
                                    <span data-testid="ficha-reincidente" className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] border border-infr/50 bg-infr/15 text-[#FF7A7A] px-2.5 py-1">
                                        <AlertTriangle size={13} /> Reincidente
                                    </span>
                                ) : (
                                    <span data-testid="ficha-primario" className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] border border-signal/50 bg-signal/15 text-emerald-400 px-2.5 py-1">
                                        <CheckCircle2 size={13} /> Sem reincidência
                                    </span>
                                ))}
                            </div>

                            {ficha.total === 0 ? (
                                <div className="border border-dashed border-asphalt-line py-14 text-center mt-6">
                                    <p className="font-display font-bold uppercase text-2xl text-white">Nenhuma multa registrada</p>
                                    <p className="text-slate-500 text-sm mt-2 font-mono uppercase tracking-[0.14em]">Ficha limpa</p>
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
                                        <Resumo label="Multas válidas" value={ficha.validas} alert={ficha.reincidente} />
                                        <Resumo label="Pontos (12 meses)" value={ficha.pontos_12m} alert={pontosAlerta} />
                                        <Resumo label="Valor em aberto" value={fmtBRL(ficha.valor_pendente)} />
                                        <Resumo label="Canceladas" value={ficha.total - ficha.validas} />
                                    </div>

                                    {pontosAlerta && (
                                        <p data-testid="ficha-alerta-pontos" className="mt-4 flex items-start gap-2 border border-infr/50 bg-infr/10 text-[#FF9A9A] text-sm p-3">
                                            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                                            Atingiu {LIMITE_PONTOS} pontos ou mais em 12 meses — sujeito à suspensão do direito de dirigir.
                                        </p>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
                                        {[
                                            { titulo: "Nomes registrados", itens: ficha.nomes, tipo: null },
                                            { titulo: "Placas vinculadas", itens: ficha.placas, tipo: "placa" },
                                            { titulo: "RGs vinculados", itens: ficha.rgs, tipo: "rg" },
                                        ].map((g) => (
                                            <div key={g.titulo}>
                                                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400 mb-2">{g.titulo}</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {g.itens?.length ? g.itens.map((v) => g.tipo ? (
                                                        <Chip key={v} onClick={() => abrir(g.tipo, v)} testid={`ficha-link-${g.tipo}`}>{v}</Chip>
                                                    ) : (
                                                        <span key={v} className="text-sm text-slate-200">{v}</span>
                                                    )) : <span className="text-slate-600 text-sm">—</span>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {ficha.artigos?.length > 0 && (
                                        <div className="mt-6">
                                            <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400 mb-2">Infrações recorrentes</p>
                                            <ul className="space-y-1.5">
                                                {ficha.artigos.map((a) => (
                                                    <li key={a.artigo} className="flex justify-between gap-4 text-sm border-b border-asphalt-line/60 pb-1.5">
                                                        <span className="text-slate-200">{a.artigo}</span>
                                                        <span className={`font-mono shrink-0 ${a.n > 1 ? "text-[#FF7A7A]" : "text-slate-400"}`}>{a.n}x</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-slate-400 mt-8 mb-3">Histórico completo</p>
                                    <div className="space-y-2" data-testid="ficha-historico">
                                        {multas.map((m) => (
                                            <div key={m.id} data-testid="ficha-multa-row" className="border border-asphalt-line bg-asphalt-surface p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-xs text-vy">{m.codigo}</span>
                                                        <span className="font-mono text-xs font-bold text-white tracking-[0.14em]">{m.placa}</span>
                                                        <Badge tone={STATUS_STYLE[m.status] || ""}>{STATUS_LABEL[m.status] || m.status}</Badge>
                                                    </div>
                                                    <p className={`text-sm mt-1.5 ${m.status === "cancelada" ? "text-slate-500 line-through" : "text-slate-200"}`}>{m.artigo}</p>
                                                    <p className="font-mono text-[10px] text-slate-500 mt-1">{fmtData(m.created_at)} • {m.local || "—"} • {m.agente_nome}</p>
                                                </div>
                                                <div className="sm:text-right">
                                                    <p className="font-display font-black text-xl text-white leading-none">{fmtBRL(m.valor)}</p>
                                                    <p className="font-mono text-[10px] text-slate-400 mt-1">{m.pontos} pts</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );
};

export default FichaInfrator;
