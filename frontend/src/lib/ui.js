export const inputCls =
    "w-full bg-asphalt-surface border border-asphalt-line px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-vy transition-colors rounded-none";

export const labelCls =
    "font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 block mb-2";

export const GRAVIDADE_STYLE = {
    "Gravíssima": "bg-infr/15 text-[#FF7A7A] border-infr/40",
    "Grave": "bg-viario/15 text-viario border-viario/40",
    "Média": "bg-vy/15 text-vy border-vy/40",
    "Leve": "bg-slate-400/10 text-slate-300 border-slate-400/30",
};

export const STATUS_STYLE = {
    pendente: "bg-viario/15 text-viario border-viario/40",
    paga: "bg-signal/20 text-emerald-400 border-signal/50",
    em_recurso: "bg-sky-400/10 text-sky-300 border-sky-400/30",
    cancelada: "bg-slate-500/10 text-slate-400 border-slate-500/30",
};

export const STATUS_LABEL = {
    pendente: "Pendente",
    paga: "Paga",
    em_recurso: "Em Recurso",
    cancelada: "Cancelada",
};

export const Badge = ({ tone = "", children }) => (
    <span
        className={`inline-block font-mono text-[10px] font-bold uppercase tracking-[0.14em] border px-2 py-0.5 ${tone}`}
    >
        {children}
    </span>
);

export const ARTIGOS = [
    { artigo: "Art. 218 — Excesso de velocidade acima de 50%", gravidade: "Gravíssima", pontos: 7, valor: 950.0 },
    { artigo: "Art. 220 — Excesso de velocidade até 50%", gravidade: "Grave", pontos: 5, valor: 195.23 },
    { artigo: "Art. 208 — Avanço de sinal vermelho", gravidade: "Gravíssima", pontos: 7, valor: 293.47 },
    { artigo: "Art. 165 — Condução sob influência de álcool", gravidade: "Gravíssima", pontos: 7, valor: 1467.64 },
    { artigo: "Art. 175 — Participar de racha ou drift ilegal", gravidade: "Gravíssima", pontos: 7, valor: 1467.64 },
    { artigo: "Art. 167 — Direção perigosa", gravidade: "Grave", pontos: 5, valor: 195.23 },
    { artigo: "Art. 162 — Dirigir sem CNH", gravidade: "Gravíssima", pontos: 7, valor: 586.14 },
    { artigo: "Art. 251 — Não usar cinto de segurança", gravidade: "Grave", pontos: 5, valor: 195.23 },
    { artigo: "Art. 230 — Estacionar em local proibido", gravidade: "Média", pontos: 4, valor: 130.16 },
    { artigo: "Art. 190 — Desobedecer ordem de agente", gravidade: "Gravíssima", pontos: 7, valor: 950.0 },
];
