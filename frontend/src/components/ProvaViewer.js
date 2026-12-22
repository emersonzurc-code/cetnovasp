import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import api from "@/lib/api";

const useBlob = (path) => {
    const [state, setState] = useState({ url: null, error: false });
    useEffect(() => {
        let url = null;
        let alive = true;
        setState({ url: null, error: false });
        api.get(`/provas/${path}`, { responseType: "blob" })
            .then((r) => {
                url = URL.createObjectURL(r.data);
                if (alive) setState({ url, error: false });
            })
            .catch(() => alive && setState({ url: null, error: true }));
        return () => {
            alive = false;
            if (url) URL.revokeObjectURL(url);
        };
    }, [path]);
    return state;
};

const Midia = ({ prova }) => {
    const { url, error } = useBlob(prova.storage_path);
    if (error) return <p className="text-[#FF7A7A] font-mono text-xs uppercase tracking-[0.14em]">Não foi possível carregar esta prova</p>;
    if (!url) return <p className="font-mono text-xs uppercase tracking-[0.16em] text-slate-400 animate-pulse">Carregando prova...</p>;
    return prova.content_type.startsWith("video/") ? (
        <video src={url} controls className="max-h-[70vh] w-full object-contain bg-black" data-testid="prova-viewer-video" />
    ) : (
        <img src={url} alt={prova.original_filename} className="max-h-[70vh] w-full object-contain bg-black" data-testid="prova-viewer-image" />
    );
};

export const ProvaViewer = ({ multa, onClose }) => {
    const provas = Array.isArray(multa?.provas) ? multa.provas : [];
    const [i, setI] = useState(0);
    const atual = provas[i];

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" data-testid="prova-viewer-modal">
            <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" onClick={onClose} />
            <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="relative w-full max-w-4xl bg-asphalt-card border border-asphalt-line"
            >
                <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-asphalt-line">
                    <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-vy">Provas — {multa.codigo}</p>
                        <p className="text-sm text-slate-300 truncate mt-1">{atual?.original_filename}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs text-slate-400">{i + 1} / {provas.length}</span>
                        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors" data-testid="prova-viewer-close"><X size={20} /></button>
                    </div>
                </div>
                <div className="relative min-h-[300px] flex items-center justify-center p-4">
                    {atual && <Midia key={atual.storage_path} prova={atual} />}
                    {provas.length > 1 && (
                        <>
                            <button onClick={() => setI((i - 1 + provas.length) % provas.length)} className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/70 border border-asphalt-line p-2 text-white hover:text-vy hover:border-vy transition-colors" data-testid="prova-viewer-prev"><ChevronLeft size={18} /></button>
                            <button onClick={() => setI((i + 1) % provas.length)} className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/70 border border-asphalt-line p-2 text-white hover:text-vy hover:border-vy transition-colors" data-testid="prova-viewer-next"><ChevronRight size={18} /></button>
                        </>
                    )}
                </div>
                {multa.prova && (
                    <a href={multa.prova} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-3 border-t border-asphalt-line font-mono text-[11px] text-vy hover:underline">
                        <ExternalLink size={13} /> Link antigo anexado
                    </a>
                )}
            </motion.div>
        </div>
    );
};

export default ProvaViewer;
