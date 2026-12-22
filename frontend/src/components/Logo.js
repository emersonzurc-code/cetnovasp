export const LogoMark = ({ className = "h-11 w-11" }) => (
    <svg viewBox="0 0 64 64" className={className} aria-label="CET NovaSP">
        <rect width="64" height="64" rx="8" fill="#0B0F12" />
        <rect x="2" y="2" width="60" height="60" rx="7" fill="none" stroke="#283442" strokeWidth="2" />
        <path d="M14 37 L32 16 L50 37" stroke="#FFCC00" strokeWidth="7" fill="none" />
        <path d="M22 50 L32 38 L42 50" stroke="#FFCC00" strokeWidth="5" fill="none" opacity="0.4" />
    </svg>
);

export const Logo = ({ onClick }) => (
    <div className="flex items-center gap-3 cursor-pointer select-none" onClick={onClick}>
        <LogoMark />
        <div className="leading-none">
            <div className="font-display text-2xl font-black tracking-wide text-white">
                CET <span className="text-vy">NOVASP</span>
            </div>
            <div className="font-mono text-[9px] tracking-[0.28em] text-slate-400 uppercase mt-1">
                Engenharia de Tráfego
            </div>
        </div>
    </div>
);

export default Logo;
