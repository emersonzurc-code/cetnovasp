import { Link } from "react-router-dom";
import { LogoMark } from "@/components/Logo";

export const Footer = () => (
    <footer className="relative bg-asphalt border-t-0">
        <div className="hazard-stripes h-2.5" />
        <div className="max-w-7xl mx-auto px-5 lg:px-10 pt-20 pb-10">
            <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-12">
                <div>
                    <div className="flex items-center gap-3">
                        <LogoMark className="h-12 w-12" />
                        <div className="leading-none">
                            <div className="font-display text-3xl font-black text-white">
                                CET <span className="text-vy">NOVASP</span>
                            </div>
                            <div className="font-mono text-[9px] tracking-[0.28em] text-slate-400 uppercase mt-1">
                                Companhia de Engenharia de Tráfego
                            </div>
                        </div>
                    </div>
                    <p className="text-slate-400 text-sm leading-relaxed mt-6 max-w-sm">
                        Autoridade municipal de trânsito do servidor FiveM GTA RP NovaSP.
                        Fiscalização, sinalização e engenharia viária para manter as ruas
                        de NovaSP fluindo — no jogo e no papel.
                    </p>
                    <p className="font-mono text-[10px] tracking-[0.16em] text-slate-500 uppercase mt-6">
                        Prefeitura Municipal de NovaSP • Gestão de Mobilidade Urbana
                    </p>
                </div>
                <div>
                    <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-vy mb-5">
                        Sistema
                    </h4>
                    <ul className="space-y-3">
                        <li>
                            <Link to="/" className="text-slate-400 text-sm hover:text-white transition-colors">
                                Credenciamento de Agente
                            </Link>
                        </li>
                        <li>
                            <Link to="/painel" className="text-slate-400 text-sm hover:text-white transition-colors">
                                Painel Operacional
                            </Link>
                        </li>
                        <li>
                            <Link to="/painel" className="text-slate-400 text-sm hover:text-white transition-colors">
                                Talão Eletrônico
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="mt-16 overflow-hidden select-none" aria-hidden="true">
                <div className="font-display font-black uppercase leading-[0.8] text-[19vw] text-stroke-soft whitespace-nowrap">
                    CET NOVASP
                </div>
            </div>

            <div className="border-t border-asphalt-line mt-4 pt-6 flex flex-col md:flex-row justify-between gap-4">
                <p className="text-slate-500 text-xs leading-relaxed max-w-xl">
                    Este é um site institucional fictício desenvolvido para o servidor de
                    FiveM GTA RP NovaSP. Não possui vínculo com órgãos governamentais reais.
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] text-slate-600 uppercase shrink-0">
                    © 2026 CET NovaSP — Roleplay
                </p>
            </div>
        </div>
    </footer>
);

export default Footer;
