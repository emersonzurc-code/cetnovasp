import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import { toast } from "sonner";
import api, { fmtBRL } from "@/lib/api";
import { inputCls } from "@/lib/ui";
import { easeOut } from "@/components/Reveal";
import { useAuth } from "@/context/AuthContext";

const mesAtual = () => new Date().toISOString().slice(0, 7);

const nomeMes = (m) => {
    const [y, mm] = m.split("-").map(Number);
    const s = new Date(y, mm - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
};

export const HistoricoTab = () => {
    const { user } = useAuth();
    const [mes, setMes] = useState(mesAtual());
    const [data, setData] = useState(null);

    useEffect(() => {
        let alive = true;
        api.get("/stats/agentes", { params: { mes } })
            .then((r) => alive && setData(r.data))
            .catch(() => toast.error("Falha ao carregar o histórico"));
        return () => {
            alive = false;
        };
    }, [mes]);

    const linhas = Array.isArray(data?.agentes) ? data.agentes : [];
    const max = Math.max(1, ...linhas.map((l) => l.multas));

    return (
        <div data-testid="historico-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                    <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">
                        Produtividade do efetivo
                    </h3>
                    <p className="text-slate-400 text-sm mt-1">
                        {nomeMes(mes)} — {data?.total ?? 0} multa(s) lavrada(s)
                    </p>
                </div>
                <input
                    type="month"
                    value={mes}
                    max={mesAtual()}
                    onChange={(e) => e.target.value && setMes(e.target.value)}
                    data-testid="historico-mes-input"
                    className={`${inputCls} sm:max-w-[200px] font-mono [color-scheme:dark]`}
                />
            </div>

            {linhas.length === 0 ? (
                <div className="border border-dashed border-asphalt-line py-16 text-center">
                    <p className="font-display font-bold uppercase text-2xl text-white">Nenhum agente ativo</p>
                </div>
            ) : (
                <div className="border border-asphalt-line divide-y divide-asphalt-line/60">
                    {linhas.map((l, i) => (
                        <div
                            key={l.agente_id}
                            data-testid="historico-row"
                            className={`grid grid-cols-[40px_1fr_auto] sm:grid-cols-[48px_1.2fr_2fr_auto] items-center gap-4 px-4 sm:px-6 py-4 ${l.agente_id === user?.id ? "bg-vy/[0.06]" : ""}`}
                        >
                            <span className={`font-display font-black text-2xl ${i === 0 && l.multas > 0 ? "text-vy" : "text-slate-500"}`}>
                                {i === 0 && l.multas > 0 ? <Trophy size={22} /> : String(i + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                                <p className="text-white font-semibold truncate">
                                    {l.nome}
                                    {l.agente_id === user?.id && <span className="font-mono text-[10px] text-vy ml-2 uppercase tracking-[0.14em]">você</span>}
                                </p>
                                <p className="font-mono text-[10px] text-slate-500 uppercase tracking-[0.14em] mt-0.5 truncate">
                                    {l.matricula} • {l.cargo}
                                </p>
                            </div>
                            <div className="hidden sm:block h-2.5 bg-asphalt-surface border border-asphalt-line overflow-hidden">
                                <motion.div
                                    className="h-full bg-vy"
                                    initial={{ width: 0 }}
                                    animate={{ width: `${(l.multas / max) * 100}%` }}
                                    transition={{ duration: 0.8, delay: i * 0.05, ease: easeOut }}
                                />
                            </div>
                            <div className="text-right">
                                <p className="font-display font-black text-3xl text-white leading-none" data-testid="historico-row-total">{l.multas}</p>
                                <p className="font-mono text-[10px] text-slate-400 mt-1">{fmtBRL(l.valor)}</p>
                                {l.canceladas > 0 && <p className="font-mono text-[10px] text-slate-500">{l.canceladas} cancelada(s)</p>}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default HistoricoTab;
