import { useEffect, useState } from "react";
import { Copy, FileBarChart, Send } from "lucide-react";
import { toast } from "sonner";
import api, { errDetail } from "@/lib/api";
import { inputCls } from "@/lib/ui";

const mesAtual = () => new Date().toISOString().slice(0, 7);

export const RelatorioCard = () => {
    const [mes, setMes] = useState(mesAtual());
    const [rel, setRel] = useState(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        let alive = true;
        setRel(null);
        api.get("/relatorio", { params: { mes } })
            .then((r) => alive && setRel(r.data))
            .catch((err) => toast.error(errDetail(err, "Falha ao gerar o relatório")));
        return () => {
            alive = false;
        };
    }, [mes]);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(rel?.texto ?? "");
            toast.success("Relatório copiado — é só colar no Discord");
        } catch {
            toast.error("Não foi possível copiar — selecione o texto manualmente");
        }
    };

    const enviar = async () => {
        setEnviando(true);
        try {
            await api.post("/relatorio/enviar", { mes });
            toast.success("Relatório postado no Discord da NovaSP");
        } catch (err) {
            toast.error(errDetail(err, "Falha ao enviar ao Discord"));
        } finally {
            setEnviando(false);
        }
    };

    return (
        <div className="bg-asphalt-card border border-asphalt-line p-6 sm:p-8" data-testid="relatorio-card">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <FileBarChart size={20} className="text-vy" />
                        <h3 className="font-display font-bold uppercase text-2xl text-white tracking-wide">Relatório da Diretoria</h3>
                    </div>
                    <p className="text-slate-400 text-sm leading-relaxed max-w-xl mt-2">
                        Resumo mensal do efetivo, já formatado para o Discord: balanço de multas, ranking de agentes e infrações mais frequentes.
                    </p>
                </div>
                <input
                    type="month"
                    value={mes}
                    max={mesAtual()}
                    onChange={(e) => e.target.value && setMes(e.target.value)}
                    data-testid="relatorio-mes-input"
                    className={`${inputCls} sm:max-w-[200px] font-mono [color-scheme:dark]`}
                />
            </div>

            <pre
                data-testid="relatorio-preview"
                className="mt-6 bg-asphalt-surface border border-asphalt-line p-5 font-mono text-xs leading-relaxed text-slate-200 whitespace-pre-wrap break-words max-h-[420px] overflow-y-auto"
            >
                {rel ? rel.texto : "Gerando relatório..."}
            </pre>

            <div className="flex flex-col sm:flex-row gap-3 mt-5">
                <button
                    onClick={copiar}
                    disabled={!rel}
                    data-testid="relatorio-copiar-button"
                    className="inline-flex items-center justify-center gap-2 bg-vy text-asphalt font-display font-bold uppercase tracking-wide px-8 py-3 hover:bg-vy-hover active:scale-95 disabled:opacity-50 transition-all"
                >
                    <Copy size={16} /> Copiar texto
                </button>
                <button
                    onClick={enviar}
                    disabled={!rel || enviando}
                    data-testid="relatorio-enviar-button"
                    className="inline-flex items-center justify-center gap-2 border-2 border-vy text-vy font-display font-bold uppercase tracking-wide px-8 py-3 hover:bg-vy hover:text-asphalt active:scale-95 disabled:opacity-50 transition-all"
                >
                    <Send size={16} /> {enviando ? "Enviando..." : "Postar no Discord"}
                </button>
            </div>
        </div>
    );
};

export default RelatorioCard;
