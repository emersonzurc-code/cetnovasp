import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, BarChart3, Download, FileText, List, Paperclip, ShieldCheck, Trash2, UserSearch, Webhook, X } from "lucide-react";
import { toast } from "sonner";
import api, { errDetail, fmtBRL, fmtData } from "@/lib/api";
import {
    ARTIGOS,
    Badge,
    GRAVIDADE_STYLE,
    STATUS_LABEL,
    STATUS_STYLE,
    inputCls,
    labelCls,
} from "@/lib/ui";
import { Header } from "@/components/Header";
import { ProvasUpload } from "@/components/ProvasUpload";
import { ProvaViewer } from "@/components/ProvaViewer";
import { HistoricoTab } from "@/components/HistoricoTab";
import { FichaInfrator } from "@/components/FichaInfrator";
import { RelatorioCard } from "@/components/RelatorioCard";
import { Eyebrow, Reveal, easeOut } from "@/components/Reveal";
import { useAuth } from "@/context/AuthContext";

const CARGOS = [
    "Agente Júnior",
    "Agente Operacional",
    "Agente Especial 1ª Classe",
    "Supervisor de Tráfego",
    "Diretor Operacional",
];

const EMPTY_MULTA = {
    placa: "",
    veiculo: "",
    infrator_nome: "",
    infrator_rg: "",
    artigo: ARTIGOS[0].artigo,
    valor: ARTIGOS[0].valor,
    local: "",
    descricao: "",
    provas: [],
    notificar: true,
};

const StatCard = ({ label, value, testid }) => (
    <div className="bg-asphalt-card border border-asphalt-line hover:border-vy/50 transition-colors p-6" data-testid={testid}>
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
        <p className="font-display font-black text-3xl sm:text-4xl text-white leading-none mt-3">{value}</p>
    </div>
);

const TalaoTab = ({ onCreated }) => {
    const [form, setForm] = useState({ ...EMPTY_MULTA });
    const [busy, setBusy] = useState(false);
    const artigoSel = ARTIGOS.find((a) => a.artigo === form.artigo) || ARTIGOS[0];
    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    const pickArtigo = (e) => {
        const a = ARTIGOS.find((x) => x.artigo === e.target.value);
        setForm((f) => ({ ...f, artigo: e.target.value, valor: a ? a.valor : f.valor }));
    };

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
            const payload = { ...form, provas: form.provas.map((p) => p.storage_path), gravidade: artigoSel.gravidade, pontos: artigoSel.pontos };
            const { data } = await api.post("/multas", payload);
            toast.success(`Multa ${data.codigo} registrada no talão eletrônico`);
            setForm({ ...EMPTY_MULTA });
            onCreated();
        } catch (err) {
            toast.error(errDetail(err, "Falha ao registrar multa"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} className="bg-asphalt-card border border-asphalt-line p-6 sm:p-10" data-testid="fine-form">
            <div className="flex items-center gap-3 mb-8">
                <FileText size={20} className="text-vy" />
                <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">
                    Talão Eletrônico — Nova Infração
                </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className={labelCls}>Placa do veículo *</label>
                    <input data-testid="fine-form-plate-input" required maxLength={8} value={form.placa} onChange={(e) => setForm({ ...form, placa: e.target.value.toUpperCase() })} placeholder="ABC1D23" className={`${inputCls} font-mono tracking-[0.2em] uppercase`} />
                </div>
                <div>
                    <label className={labelCls}>Modelo / cor</label>
                    <input data-testid="fine-form-veiculo-input" value={form.veiculo} onChange={set("veiculo")} placeholder="Sultan RS — Prata" className={inputCls} />
                </div>
                <div>
                    <label className={labelCls}>Nome do infrator</label>
                    <input data-testid="fine-form-infrator-nome-input" value={form.infrator_nome} onChange={set("infrator_nome")} placeholder="Nome do condutor" className={inputCls} />
                </div>
                <div>
                    <label className={labelCls}>RG do infrator</label>
                    <input data-testid="fine-form-infrator-rg-input" value={form.infrator_rg} onChange={(e) => setForm({ ...form, infrator_rg: e.target.value.toUpperCase() })} placeholder="00.000-0" className={`${inputCls} font-mono tracking-[0.14em] uppercase`} />
                </div>
                <div className="md:col-span-2">
                    <label className={labelCls}>Artigo CTB *</label>
                    <select data-testid="fine-form-ctb-select" value={form.artigo} onChange={pickArtigo} className={`${inputCls} uppercase`}>
                        {ARTIGOS.map((a) => (
                            <option key={a.artigo} value={a.artigo} className="bg-asphalt-surface">
                                {a.artigo} — {a.gravidade}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:col-span-2">
                    <div className="col-span-2 sm:col-span-1">
                        <label className={labelCls}>Valor (R$) *</label>
                        <input data-testid="fine-form-value-input" required type="number" step="0.01" min="0" value={form.valor} onChange={(e) => setForm({ ...form, valor: parseFloat(e.target.value) || 0 })} className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls}>Gravidade</label>
                        <div className="h-[46px] flex items-center px-4 border border-asphalt-line bg-asphalt-surface">
                            <Badge tone={GRAVIDADE_STYLE[artigoSel.gravidade]}>{artigoSel.gravidade}</Badge>
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Pontos CNH</label>
                        <div className="h-[46px] flex items-center px-4 border border-asphalt-line bg-asphalt-surface font-mono text-sm text-white">{artigoSel.pontos} pts</div>
                    </div>
                </div>
                <div className="md:col-span-2">
                    <label className={labelCls}>Local da infração em NovaSP *</label>
                    <input data-testid="fine-form-location-input" required value={form.local} onChange={set("local")} placeholder="Av. Central, esquina com Rua 9 de Julho" className={inputCls} />
                </div>
                <div className="md:col-span-2">
                    <label className={labelCls}>Observações da abordagem</label>
                    <textarea data-testid="fine-form-descricao-input" rows={3} value={form.descricao} onChange={set("descricao")} placeholder="Circunstâncias, radar, viatura..." className={`${inputCls} resize-none`} />
                </div>
                <div className="md:col-span-2">
                    <ProvasUpload value={form.provas} onChange={(provas) => setForm((f) => ({ ...f, provas }))} />
                </div>
                <label className="md:col-span-2 flex items-center gap-3 cursor-pointer select-none">
                    <input data-testid="fine-form-notificar-checkbox" type="checkbox" checked={form.notificar} onChange={(e) => setForm({ ...form, notificar: e.target.checked })} className="h-4 w-4 accent-[#FFCC00]" />
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-300">
                        Disparar aviso no Discord da NovaSP
                    </span>
                </label>
            </div>
            <button
                type="submit"
                data-testid="fine-form-submit-button"
                disabled={busy}
                className="mt-8 w-full md:w-auto bg-vy text-asphalt font-display font-black uppercase tracking-wide text-lg px-12 py-4 hover:bg-vy-hover active:scale-[0.98] disabled:opacity-50 transition-all"
            >
                {busy ? "Lavrando..." : "Lavar Auto de Infração"}
            </button>
        </form>
    );
};

const MultasTab = ({ multas, refresh }) => {
    const [filtro, setFiltro] = useState("");
    const [busca, setBusca] = useState("");
    const [cancelar, setCancelar] = useState(null);
    const [motivo, setMotivo] = useState("");
    const [verProvas, setVerProvas] = useState(null);
    const [ficha, setFicha] = useState(null);
    const { user } = useAuth();

    const recorrencia = multas.reduce((acc, m) => {
        if (m.status !== "cancelada") acc[m.placa] = (acc[m.placa] || 0) + 1;
        return acc;
    }, {});

    const filtradas = multas.filter((m) => {
        if (filtro && m.status !== filtro) return false;
        const q = busca.toUpperCase();
        if (q && ![m.placa, m.codigo, m.infrator_rg, m.infrator_nome].some((v) => (v || "").toUpperCase().includes(q))) return false;
        return true;
    });

    const marcarPago = async (m) => {
        try {
            await api.patch(`/multas/${m.id}/status`, { status: "paga" });
            toast.success(`Multa ${m.codigo} marcada como paga`);
            refresh();
        } catch (err) {
            toast.error(errDetail(err, "Falha ao atualizar"));
        }
    };

    const confirmarCancelamento = async () => {
        try {
            await api.patch(`/multas/${cancelar.id}/status`, { status: "cancelada", motivo });
            toast.success(`Multa ${cancelar.codigo} cancelada`);
            setCancelar(null);
            setMotivo("");
            refresh();
        } catch (err) {
            toast.error(errDetail(err, "Falha ao cancelar"));
        }
    };

    return (
        <div data-testid="multas-table-container">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <select value={filtro} onChange={(e) => setFiltro(e.target.value)} data-testid="multas-filter-status" className={`${inputCls} sm:max-w-[220px] uppercase font-mono text-xs`}>
                    <option value="" className="bg-asphalt-surface">Todos os status</option>
                    {Object.keys(STATUS_LABEL).map((s) => (
                        <option key={s} value={s} className="bg-asphalt-surface">{STATUS_LABEL[s]}</option>
                    ))}
                </select>
                <input value={busca} onChange={(e) => setBusca(e.target.value.toUpperCase())} placeholder="Buscar por placa, código, RG ou nome..." data-testid="multas-search-input" className={`${inputCls} font-mono uppercase`} />
                <button
                    onClick={() => setFicha({})}
                    data-testid="multas-ficha-button"
                    className="shrink-0 inline-flex items-center justify-center gap-2 border-2 border-vy text-vy font-display font-bold uppercase tracking-wide px-6 py-3 hover:bg-vy hover:text-asphalt active:scale-95 transition-all"
                >
                    <UserSearch size={16} /> Ficha do Infrator
                </button>
            </div>

            {filtradas.length === 0 ? (
                <div className="border border-dashed border-asphalt-line py-16 text-center">
                    <p className="font-display font-bold uppercase text-2xl text-white">Nenhuma multa encontrada</p>
                    <p className="text-slate-500 text-sm mt-2 font-mono uppercase tracking-[0.14em]">Ajuste os filtros ou lave um novo auto</p>
                </div>
            ) : (
                <div className="overflow-x-auto border border-asphalt-line">
                    <table className="w-full min-w-[1000px] text-sm">
                        <thead>
                            <tr className="bg-asphalt-surface border-b border-asphalt-line">
                                {["Código", "Placa", "Infrator", "Artigo CTB", "Valor", "Status", "Data", "Agente", "Provas", "Ações"].map((h) => (
                                    <th key={h} className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500 text-left px-4 py-3">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtradas.map((m) => (
                                <tr key={m.id} data-testid="multas-row" className="border-b border-asphalt-line/60 hover:bg-asphalt-hover/40 transition-colors">
                                    <td className="px-4 py-3.5 font-mono text-xs text-vy whitespace-nowrap">{m.codigo}</td>
                                    <td className="px-4 py-3.5">
                                        <button
                                            onClick={() => setFicha({ tipo: "placa", chave: m.placa })}
                                            data-testid="multa-placa-ficha-link"
                                            title="Abrir ficha da placa"
                                            className="flex items-center gap-1.5 font-mono font-bold text-white tracking-[0.14em] hover:text-vy underline-offset-4 hover:underline transition-colors"
                                        >
                                            {m.placa}
                                            {recorrencia[m.placa] > 1 && (
                                                <span data-testid="multa-reincidente-badge" className="font-mono text-[9px] font-bold border border-infr/50 bg-infr/15 text-[#FF7A7A] px-1.5 py-0.5 no-underline" title="Reincidente">
                                                    {recorrencia[m.placa]}x
                                                </span>
                                            )}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3.5 max-w-[170px]">
                                        {m.infrator_rg ? (
                                            <button
                                                onClick={() => setFicha({ tipo: "rg", chave: m.infrator_rg })}
                                                data-testid="multa-rg-ficha-link"
                                                title="Abrir ficha do RG"
                                                className="text-left hover:text-vy transition-colors group"
                                            >
                                                <span className="block text-slate-200 text-xs truncate group-hover:text-vy">{m.infrator_nome || "—"}</span>
                                                <span className="block font-mono text-[10px] text-slate-500 group-hover:text-vy">RG {m.infrator_rg}</span>
                                            </button>
                                        ) : (
                                            <span className="text-slate-400 text-xs truncate block">{m.infrator_nome || "—"}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5 text-slate-300 max-w-[240px] truncate">{m.artigo}</td>
                                    <td className="px-4 py-3.5 font-mono text-white">{fmtBRL(m.valor)}</td>
                                    <td className="px-4 py-3.5"><Badge tone={STATUS_STYLE[m.status] || ""}>{STATUS_LABEL[m.status] || m.status}</Badge></td>
                                    <td className="px-4 py-3.5 font-mono text-xs text-slate-400">{fmtData(m.created_at)}</td>
                                    <td className="px-4 py-3.5 text-slate-400 text-xs max-w-[140px] truncate">{m.agente_nome}</td>
                                    <td className="px-4 py-3.5">
                                        {(m.provas?.length > 0 || m.prova) ? (
                                            <button data-testid="multa-ver-provas-button" onClick={() => setVerProvas(m)} className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] border border-vy/40 text-vy px-2.5 py-1.5 hover:bg-vy hover:text-asphalt transition-colors">
                                                <Paperclip size={12} /> {m.provas?.length || 1}
                                            </button>
                                        ) : (
                                            <span className="text-slate-600 text-xs">—</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <div className="flex gap-2">
                                            {m.status === "pendente" && (
                                                <button data-testid="multa-pagar-button" onClick={() => marcarPago(m)} className="font-mono text-[10px] uppercase tracking-[0.12em] border border-signal/50 text-emerald-400 px-2.5 py-1.5 hover:bg-signal/20 transition-colors">Pagar</button>
                                            )}
                                            {m.status !== "cancelada" && (user?.role === "admin" || m.agente_id === user?.id) && (
                                                <button data-testid="multa-cancelar-button" onClick={() => setCancelar(m)} className="font-mono text-[10px] uppercase tracking-[0.12em] border border-infr/50 text-[#FF7A7A] px-2.5 py-1.5 hover:bg-infr/15 transition-colors">Cancelar</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {verProvas && <ProvaViewer multa={verProvas} onClose={() => setVerProvas(null)} />}
            {ficha && <FichaInfrator inicial={ficha.chave ? ficha : null} onClose={() => setFicha(null)} />}

            {cancelar && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setCancelar(null)} />
                    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="relative w-full max-w-md bg-asphalt-card border-2 border-infr/50 p-8">
                        <button onClick={() => setCancelar(null)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={18} /></button>
                        <h3 className="font-display font-bold uppercase text-2xl text-white">Cancelar {cancelar.codigo}</h3>
                        <p className="text-slate-400 text-sm mt-2">Placa {cancelar.placa} — informe o motivo do cancelamento.</p>
                        <textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} data-testid="multa-cancelar-motivo" placeholder="Motivo institucional..." className={`${inputCls} resize-none mt-5`} />
                        <div className="flex gap-3 mt-6">
                            <button onClick={() => setCancelar(null)} className="flex-1 border border-asphalt-line text-slate-300 font-display font-bold uppercase py-3 hover:text-white transition-colors">Voltar</button>
                            <button onClick={confirmarCancelamento} data-testid="multa-cancelar-confirm" className="flex-1 bg-infr text-white font-display font-bold uppercase py-3 hover:brightness-110 active:scale-95 transition-all">Confirmar</button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

const AdminTab = ({ refresh }) => {
    const [agentes, setAgentes] = useState([]);
    const [webhookBusy, setWebhookBusy] = useState(false);

    const load = useCallback(async () => {
        const { data } = await api.get("/agentes");
        setAgentes(data);
    }, []);
    useEffect(() => { load().catch(() => toast.error("Falha ao listar agentes")); }, [load]);

    const mover = async (a, dir) => {
        const i = CARGOS.indexOf(a.cargo);
        const ni = Math.min(CARGOS.length - 1, Math.max(0, i + dir));
        if (ni === i) return;
        try {
            await api.patch(`/agentes/${a.id}/cargo`, { cargo: CARGOS[ni] });
            toast.success(`${a.nome} agora é ${CARGOS[ni]}`);
            load();
            refresh();
        } catch (err) {
            toast.error(errDetail(err, "Falha ao alterar cargo"));
        }
    };

    const revogar = async (a) => {
        if (!window.confirm(`Revogar a credencial de ${a.nome}? O agente perderá o acesso ao sistema.`)) return;
        try {
            await api.delete(`/agentes/${a.id}`);
            toast.success(`Credencial de ${a.nome} revogada`);
            load();
            refresh();
        } catch (err) {
            toast.error(errDetail(err, "Falha ao revogar credencial"));
        }
    };

    const testWebhook = async () => {
        setWebhookBusy(true);
        try {
            await api.post("/webhook/test");
            toast.success("Teste disparado — confira o canal do Discord");
        } catch (err) {
            toast.error(errDetail(err, "Webhook não configurado"));
        } finally {
            setWebhookBusy(false);
        }
    };

    return (
        <div className="space-y-8" data-testid="admin-panel-container">
            <RelatorioCard />

            <div className="bg-asphalt-card border border-asphalt-line p-6 sm:p-8 grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-center" data-testid="admin-brasao-card">
                <div className="bg-asphalt-surface border border-asphalt-line p-5 flex items-center justify-center">
                    <img src="/brasao-cet-novasp.png" alt="Brasão oficial CET NovaSP" className="w-full max-w-[160px] h-auto object-contain" />
                </div>
                <div>
                    <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">Brasão Oficial</h3>
                    <p className="text-slate-400 text-sm leading-relaxed max-w-xl mt-2">
                        Arquivo PNG em alta resolução com fundo transparente, pronto para texturas de
                        viaturas, adesivos de porta e patches de uniforme no FiveM.
                    </p>
                    <a href="/brasao-cet-novasp.png" download="brasao-cet-novasp.png" data-testid="admin-brasao-download" className="mt-5 inline-flex items-center gap-2 border-2 border-vy text-vy font-display font-bold uppercase tracking-wide px-6 py-3 hover:bg-vy hover:text-asphalt active:scale-95 transition-all">
                        <Download size={16} /> Baixar PNG
                    </a>
                </div>
            </div>

            <div className="bg-asphalt-card border border-asphalt-line p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-2">
                    <Webhook size={20} className="text-vy" />
                    <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">Integração Discord</h3>
                </div>
                <p className="text-slate-400 text-sm leading-relaxed max-w-xl">
                    Toda multa lavrada com o aviso habilitado dispara um embed oficial no canal
                    da diretoria. O endereço do webhook é configurado no ambiente do sistema
                    (DISCORD_WEBHOOK_URL).
                </p>
                <button onClick={testWebhook} data-testid="admin-webhook-test-btn" disabled={webhookBusy} className="mt-6 bg-vy text-asphalt font-display font-bold uppercase tracking-wide px-8 py-3 hover:bg-vy-hover active:scale-95 disabled:opacity-50 transition-all">
                    {webhookBusy ? "Disparando..." : "Enviar teste"}
                </button>
            </div>

            <div className="overflow-x-auto border border-asphalt-line">
                <table className="w-full min-w-[820px] text-sm">
                    <thead>
                        <tr className="bg-asphalt-surface border-b border-asphalt-line">
                            {["Agente", "Matrícula", "RG", "E-mail", "Cargo", "Ações"].map((h) => (
                                <th key={h} className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500 text-left px-4 py-3">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {agentes.map((a) => (
                            <tr key={a.id} data-testid="admin-agent-row" className="border-b border-asphalt-line/60 hover:bg-asphalt-hover/40 transition-colors">
                                <td className="px-4 py-3.5 text-white font-semibold">
                                    {a.nome}
                                    {!a.ativo && <Badge tone="bg-infr/15 text-[#FF7A7A] border-infr/40 ml-2">Revogado</Badge>}
                                </td>
                                <td className="px-4 py-3.5 font-mono text-xs text-vy">{a.matricula}</td>
                                <td className="px-4 py-3.5 font-mono text-xs text-slate-400">{a.rg}</td>
                                <td className="px-4 py-3.5 text-slate-400 text-xs">{a.email}</td>
                                <td className="px-4 py-3.5 text-slate-200 text-xs">{a.cargo}</td>
                                <td className="px-4 py-3.5">
                                    <div className="flex gap-2">
                                        <button data-testid="admin-promote-agent-btn" onClick={() => mover(a, 1)} disabled={a.cargo === CARGOS[CARGOS.length - 1]} className="border border-signal/50 text-emerald-400 p-1.5 hover:bg-signal/20 disabled:opacity-25 transition-colors" title="Promover"><ArrowUp size={14} /></button>
                                        <button data-testid="admin-demote-agent-btn" onClick={() => mover(a, -1)} disabled={a.cargo === CARGOS[0]} className="border border-viario/50 text-viario p-1.5 hover:bg-viario/20 disabled:opacity-25 transition-colors" title="Rebaixar"><ArrowDown size={14} /></button>
                                        <button data-testid="admin-revoke-agent-btn" onClick={() => revogar(a)} disabled={!a.ativo} className="border border-infr/50 text-[#FF7A7A] p-1.5 hover:bg-infr/20 disabled:opacity-25 transition-colors" title="Revogar credencial"><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const TABS = [
    { id: "talao", label: "Nova Multa", icon: FileText },
    { id: "multas", label: "Multas", icon: List },
    { id: "historico", label: "Histórico", icon: BarChart3 },
    { id: "admin", label: "Administração", icon: ShieldCheck, adminOnly: true },
];

export default function PainelPage() {
    const { user } = useAuth();
    const [tab, setTab] = useState("talao");
    const [stats, setStats] = useState(null);
    const [multas, setMultas] = useState([]);

    const loadAll = useCallback(async () => {
        const [s, m] = await Promise.all([api.get("/stats"), api.get("/multas")]);
        setStats(s.data);
        setMultas(m.data);
    }, []);

    useEffect(() => {
        loadAll().catch(() => toast.error("Falha ao carregar dados operacionais"));
    }, [loadAll]);

    const tabsVisiveis = TABS.filter((t) => !t.adminOnly || user?.role === "admin");

    return (
        <main className="bg-asphalt min-h-screen">
            <Header />
            <section className="max-w-7xl mx-auto px-5 lg:px-10 pt-32 pb-24" data-testid="agent-dashboard-container">
                <Eyebrow>Painel Operacional — Talão Eletrônico</Eyebrow>
                <Reveal delay={0.06}>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mt-4">
                        <h1 className="font-display font-black uppercase text-white text-4xl sm:text-5xl leading-[0.92]">
                            Bem-vindo, <span className="text-vy">{user?.nome?.split(" ")[0]}</span>
                        </h1>
                        <div className="flex flex-wrap gap-3">
                            <Badge tone="border-vy/50 bg-vy/10 text-vy">Matr. {user?.matricula}</Badge>
                            <Badge tone="border-asphalt-line bg-asphalt-card text-slate-300">{user?.cargo}</Badge>
                        </div>
                    </div>
                </Reveal>

                <Reveal delay={0.12}>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
                        <StatCard label="Multas registradas" value={stats ? stats.multas : "—"} testid="stat-multas-total" />
                        <StatCard label="Pendentes de pagamento" value={stats ? stats.pendentes : "—"} testid="stat-multas-pendentes" />
                        <StatCard label="Autos pagos" value={stats ? stats.pagas : "—"} testid="stat-multas-pagas" />
                        <StatCard label="Valor em autos ativos" value={stats ? fmtBRL(stats.valor_total) : "—"} testid="stat-valor-total" />
                    </div>
                </Reveal>

                <div className="flex gap-1 mt-12 border-b border-asphalt-line overflow-x-auto">
                    {tabsVisiveis.map((t) => (
                        <button
                            key={t.id}
                            data-testid={`painel-tab-${t.id}`}
                            onClick={() => setTab(t.id)}
                            className={`flex items-center gap-2 px-6 py-4 font-display font-bold uppercase tracking-wide text-sm border-b-2 -mb-px whitespace-nowrap transition-colors ${
                                tab === t.id ? "border-vy text-vy" : "border-transparent text-slate-500 hover:text-slate-300"
                            }`}
                        >
                            <t.icon size={15} />
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="mt-10">
                    {tab === "talao" && <TalaoTab onCreated={loadAll} />}
                    {tab === "multas" && <MultasTab multas={multas} refresh={loadAll} />}
                    {tab === "historico" && <HistoricoTab />}
                    {tab === "admin" && user?.role === "admin" && <AdminTab refresh={loadAll} />}
                </div>
            </section>
        </main>
    );
}
