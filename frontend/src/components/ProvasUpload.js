import { useRef, useState } from "react";
import { Film, ImageIcon, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import api, { errDetail } from "@/lib/api";
import { labelCls } from "@/lib/ui";

const MAX_MB = 25;
const MAX_FILES = 6;
const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";

const compressImage = (file) =>
    new Promise((resolve) => {
        if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size < 1.5 * 1024 * 1024) {
            resolve(file);
            return;
        }
        const img = new Image();
        img.onload = () => {
            const scale = Math.min(1, 1920 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
                (blob) => resolve(blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file),
                "image/jpeg",
                0.85,
            );
            URL.revokeObjectURL(img.src);
        };
        img.onerror = () => resolve(file);
        img.src = URL.createObjectURL(file);
    });

const fmtSize = (b) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

export const ProvasUpload = ({ value, onChange }) => {
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);

    const pick = async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = "";
        if (!files.length) return;
        if (value.length + files.length > MAX_FILES) {
            toast.error(`Máximo de ${MAX_FILES} provas por multa`);
            return;
        }
        setBusy(true);
        const novos = [];
        for (const original of files) {
            const file = await compressImage(original);
            if (file.size > MAX_MB * 1024 * 1024) {
                toast.error(`${original.name}: acima de ${MAX_MB} MB`);
                continue;
            }
            try {
                const fd = new FormData();
                fd.append("file", file);
                const { data } = await api.post("/provas", fd);
                novos.push(data);
            } catch (err) {
                toast.error(`${original.name}: ${errDetail(err, "falha no envio")}`);
            }
        }
        if (novos.length) {
            onChange([...value, ...novos]);
            toast.success(`${novos.length} prova(s) anexada(s)`);
        }
        setBusy(false);
    };

    return (
        <div data-testid="fine-form-provas">
            <label className={labelCls}>Provas (fotos ou clipes do FiveM)</label>
            <button
                type="button"
                data-testid="fine-form-provas-button"
                disabled={busy || value.length >= MAX_FILES}
                onClick={() => inputRef.current?.click()}
                className="w-full border-2 border-dashed border-asphalt-line hover:border-vy bg-asphalt-surface px-5 py-6 flex items-center justify-center gap-3 text-slate-300 hover:text-vy disabled:opacity-50 transition-colors"
            >
                <Paperclip size={18} />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em]">
                    {busy ? "Enviando arquivos..." : `Anexar foto ou clipe — até ${MAX_MB} MB cada`}
                </span>
            </button>
            <input ref={inputRef} type="file" accept={ACCEPT} multiple hidden onChange={pick} data-testid="fine-form-provas-input" />
            {value.length > 0 && (
                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {value.map((p) => (
                        <li key={p.storage_path} data-testid="fine-form-prova-item" className="flex items-center gap-3 border border-asphalt-line bg-asphalt-surface px-3 py-2.5">
                            {p.content_type.startsWith("video/") ? <Film size={16} className="text-vy shrink-0" /> : <ImageIcon size={16} className="text-vy shrink-0" />}
                            <span className="text-sm text-slate-200 truncate flex-1">{p.original_filename}</span>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">{fmtSize(p.size)}</span>
                            <button
                                type="button"
                                onClick={() => onChange(value.filter((x) => x.storage_path !== p.storage_path))}
                                className="text-slate-500 hover:text-infr transition-colors"
                                title="Remover"
                            >
                                <X size={15} />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default ProvasUpload;
