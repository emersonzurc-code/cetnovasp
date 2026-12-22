import asyncio
import logging
import os
import random
import re
from contextlib import suppress
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated, List, Optional

import bcrypt
import httpx
import jwt as pyjwt
from bson import ObjectId
from dotenv import load_dotenv
import uuid

from fastapi import APIRouter, Depends, FastAPI, File, HTTPException, Response, UploadFile
from starlette.concurrency import run_in_threadpool
from storage import APP_NAME, get_object, put_object
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, BeforeValidator, ConfigDict, Field
from pymongo import ASCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ.get("JWT_SECRET", "cet-novasp-dev-secret")
JWT_ALG = "HS256"
CARGOS = [
    "Agente Júnior",
    "Agente Operacional",
    "Agente Especial 1ª Classe",
    "Supervisor de Tráfego",
    "Diretor Operacional",
]

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("cet-novasp")

# ---------------- MongoDB models ----------------

PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    def to_mongo(self) -> dict:
        data = self.model_dump(by_alias=True, exclude_none=True)
        if data.get("_id"):
            data["_id"] = ObjectId(data["_id"])
        return data

    @classmethod
    def from_mongo(cls, doc: dict):
        return cls(**doc)


class Agente(BaseDocument):
    nome: str
    rg: str
    email: str
    senha_hash: str
    role: str = "agente"
    cargo: str = "Agente Júnior"
    matricula: str = ""
    ativo: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    def public(self) -> dict:
        d = self.model_dump()
        d.pop("senha_hash", None)
        return d


class Multa(BaseDocument):
    codigo: str
    placa: str
    veiculo: str = ""
    infrator_nome: str = ""
    infrator_rg: str = ""
    artigo: str
    gravidade: str = "Média"
    pontos: int = 3
    valor: float = 0.0
    local: str = ""
    descricao: str = ""
    prova: str = ""
    provas: List[dict] = Field(default_factory=list)
    status: str = "pendente"
    motivo: str = ""
    agente_id: str = ""
    agente_nome: str = ""
    agente_rg: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


# ---------------- Input models ----------------


class RegisterInput(BaseModel):
    nome: str
    rg: str
    email: str
    senha: str


class LoginInput(BaseModel):
    identificador: str
    senha: str


class CargoInput(BaseModel):
    cargo: str


class MultaInput(BaseModel):
    placa: str
    artigo: str
    veiculo: str = ""
    infrator_nome: str = ""
    infrator_rg: str = ""
    gravidade: str = "Média"
    pontos: int = 3
    valor: float = 0.0
    local: str = ""
    descricao: str = ""
    provas: List[str] = Field(default_factory=list)
    notificar: bool = True


class StatusInput(BaseModel):
    status: str
    motivo: str = ""


# ---------------- Helpers ----------------

security = HTTPBearer(auto_error=False)


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode("utf-8"), h.encode("utf-8"))
    except ValueError:
        return False


def create_token(agente: Agente) -> str:
    payload = {
        "sub": agente.id,
        "role": agente.role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def _oid(v: str) -> ObjectId:
    try:
        return ObjectId(v)
    except Exception:
        raise HTTPException(400, "Identificador inválido")


def _norm(v) -> str:
    return (v or "").strip()


def _placa(v: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", (v or "").upper())


async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)) -> Agente:
    if not creds:
        raise HTTPException(401, "Autenticação necessária")
    try:
        payload = pyjwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALG])
    except pyjwt.PyJWTError:
        raise HTTPException(401, "Sessão inválida ou expirada")
    doc = await db.agentes.find_one({"_id": _oid(payload["sub"])})
    if not doc or not doc.get("ativo", True):
        raise HTTPException(401, "Credencial revogada")
    return Agente.from_mongo(doc)


async def require_admin(user: Agente = Depends(get_current_user)) -> Agente:
    if user.role != "admin":
        raise HTTPException(403, "Acesso restrito à diretoria")
    return user


# ---------------- Discord webhook ----------------


async def send_discord(title: str, description: str, fields: list, color: int = 0xFFCC00) -> bool:
    url = os.environ.get("DISCORD_WEBHOOK_URL", "")
    if not url:
        logger.warning("DISCORD_WEBHOOK_URL não configurado — notificação ignorada")
        return False
    embed = {
        "title": title,
        "description": description,
        "color": color,
        "fields": fields,
        "footer": {"text": "CET NovaSP • Companhia de Engenharia de Tráfego"},
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    try:
        async with httpx.AsyncClient(timeout=10) as http:
            resp = await http.post(url, json={"username": "CET NovaSP", "embeds": [embed]})
            if resp.status_code not in (200, 204):
                logger.error("Discord webhook recusou o payload: %s", resp.status_code)
                return False
            return True
    except Exception:
        logger.exception("Falha ao disparar webhook do Discord")
        return False


# ---------------- Routes ----------------

app = FastAPI(title="CET NovaSP API")
api_router = APIRouter(prefix="/api")

INDEXES: dict[str, list[IndexModel]] = {
    "agentes": [
        IndexModel([("email", ASCENDING)], name="email", unique=True),
        IndexModel([("rg", ASCENDING)], name="rg", unique=True),
    ],
    "provas": [
        IndexModel([("storage_path", ASCENDING)], name="storage_path"),
    ],
    "multas": [
        IndexModel([("created_at", ASCENDING)], name="created_at"),
        IndexModel([("codigo", ASCENDING)], name="codigo"),
        IndexModel([("placa", ASCENDING)], name="placa"),
        IndexModel([("infrator_rg", ASCENDING)], name="infrator_rg"),
        IndexModel([("status", ASCENDING)], name="status"),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


@api_router.get("/")
async def root():
    return {"message": "CET NovaSP API online", "status": "ok"}


# ---- auth ----


@api_router.post("/auth/register")
async def register(input: RegisterInput):
    nome, rg, email = _norm(input.nome), _norm(input.rg).upper(), _norm(input.email).lower()
    if len(nome) < 3:
        raise HTTPException(400, "Informe o nome completo")
    if len(rg) < 4:
        raise HTTPException(400, "Informe um RG válido")
    if "@" not in email:
        raise HTTPException(400, "Informe um e-mail")
    if len(input.senha) < 4:
        raise HTTPException(400, "A senha precisa de no mínimo 4 caracteres")
    if await db.agentes.find_one({"email": email}):
        raise HTTPException(400, "E-mail já credenciado")
    if await db.agentes.find_one({"rg": rg}):
        raise HTTPException(400, "RG já credenciado")
    total = await db.agentes.count_documents({})
    primeiro = total == 0
    agente = Agente(
        nome=nome,
        rg=rg,
        email=email,
        senha_hash=hash_password(input.senha),
        role="admin" if primeiro else "agente",
        cargo="Diretor Operacional" if primeiro else "Agente Júnior",
        matricula=f"NSP-{1000 + total + 1}",
    )
    res = await db.agentes.insert_one(agente.to_mongo())
    agente.id = str(res.inserted_id)
    token = create_token(agente)
    asyncio.create_task(
        send_discord(
            "[CET NovaSP] Novo Agente Credenciado",
            f"**{nome}** recebeu a matrícula `{agente.matricula}` e ingressou como **{agente.cargo}**.",
            [{"name": "Matrícula", "value": f"`{agente.matricula}`", "inline": True},
             {"name": "RG", "value": f"`{rg}`", "inline": True},
             {"name": "Cargo", "value": agente.cargo, "inline": True}],
        )
    )
    return {"token": token, "agente": agente.public()}


@api_router.post("/auth/login")
async def login(input: LoginInput):
    ident = _norm(input.identificador)
    doc = await db.agentes.find_one({"$or": [{"email": ident.lower()}, {"rg": ident.upper()}]})
    if not doc or not verify_password(input.senha, doc.get("senha_hash", "")):
        raise HTTPException(401, "Credenciais inválidas")
    agente = Agente.from_mongo(doc)
    return {"token": create_token(agente), "agente": agente.public()}


@api_router.get("/auth/me")
async def me(user: Agente = Depends(get_current_user)):
    return user.public()


# ---- agentes ----


@api_router.get("/agentes")
async def listar_agentes(user: Agente = Depends(get_current_user)):
    docs = await db.agentes.find({}).sort("created_at", 1).to_list(500)
    return [Agente.from_mongo(d).public() for d in docs]


@api_router.patch("/agentes/{agente_id}/cargo")
async def alterar_cargo(agente_id: str, input: CargoInput, admin: Agente = Depends(require_admin)):
    if input.cargo not in CARGOS:
        raise HTTPException(400, "Cargo inválido")
    if agente_id == admin.id and input.cargo != "Diretor Operacional":
        raise HTTPException(400, "Você não pode remover a própria diretoria")
    doc = await db.agentes.find_one({"_id": _oid(agente_id)})
    if not doc:
        raise HTTPException(404, "Agente não encontrado")
    role = "admin" if input.cargo == "Diretor Operacional" else "agente"
    await db.agentes.update_one({"_id": doc["_id"]}, {"$set": {"cargo": input.cargo, "role": role}})
    return {"ok": True, "cargo": input.cargo, "role": role}


@api_router.delete("/agentes/{agente_id}")
async def revogar_credencial(agente_id: str, admin: Agente = Depends(require_admin)):
    if agente_id == admin.id:
        raise HTTPException(400, "Você não pode revogar a própria credencial")
    doc = await db.agentes.find_one({"_id": _oid(agente_id)})
    if not doc:
        raise HTTPException(404, "Agente não encontrado")
    await db.agentes.update_one({"_id": doc["_id"]}, {"$set": {"ativo": False}})
    return {"ok": True, "revogado": True}


# ---- multas ----


def novo_codigo() -> str:
    return f"M-{datetime.now(timezone.utc).strftime('%y%m')}-{random.randint(1000, 9999)}{random.choice('ABCDEF')}"


@api_router.post("/multas")
async def criar_multa(input: MultaInput, user: Agente = Depends(get_current_user)):
    placa = _placa(input.placa)
    if not re.fullmatch(r"[A-Z]{3}[0-9][A-Z0-9][0-9]{2}", placa):
        raise HTTPException(400, "Placa inválida (ex.: ABC1D23 ou ABC1234)")
    if not _norm(input.artigo):
        raise HTTPException(400, "Informe o artigo CTB")
    provas = []
    for path in input.provas[:MAX_PROVAS]:
        rec = await db.provas.find_one({"storage_path": path, "owner_id": user.id, "is_deleted": False})
        if not rec:
            raise HTTPException(400, "Prova anexada não encontrada — envie o arquivo novamente")
        provas.append({k: rec[k] for k in ("storage_path", "content_type", "original_filename", "size")})
    multa = Multa(
        codigo=novo_codigo(),
        placa=placa,
        veiculo=_norm(input.veiculo),
        infrator_nome=_norm(input.infrator_nome),
        infrator_rg=_norm(input.infrator_rg).upper(),
        artigo=_norm(input.artigo),
        gravidade=input.gravidade,
        pontos=input.pontos,
        valor=input.valor,
        local=_norm(input.local),
        descricao=_norm(input.descricao),
        provas=provas,
        agente_id=user.id,
        agente_nome=user.nome,
        agente_rg=user.rg,
    )
    res = await db.multas.insert_one(multa.to_mongo())
    multa.id = str(res.inserted_id)
    if input.notificar:
        fields = [
            {"name": "Placa", "value": f"`{multa.placa}`", "inline": True},
            {"name": "Artigo CTB", "value": multa.artigo, "inline": True},
            {"name": "Valor", "value": f"R$ {multa.valor:.2f}", "inline": True},
            {"name": "Gravidade / Pontos", "value": f"{multa.gravidade} • {multa.pontos} pts", "inline": True},
            {"name": "Local", "value": multa.local or "—", "inline": True},
            {"name": "Infrator", "value": f"{multa.infrator_nome or '—'} (RG {multa.infrator_rg or '—'})", "inline": True},
            {"name": "Provas anexadas", "value": f"{len(provas)} arquivo(s)" if provas else "—", "inline": True},
            {"name": "Agente", "value": f"{user.nome} • Matr. `{user.matricula}`", "inline": False},
        ]
        asyncio.create_task(
            send_discord(
                f"[CET NovaSP] Infração {multa.codigo} registrada",
                "Nova multa lavrada nas vias públicas de NovaSP.",
                fields,
                color=0xE02424,
            )
        )
    return multa.model_dump()


@api_router.get("/multas")
async def listar_multas(
    user: Agente = Depends(get_current_user),
    status: str = "",
    placa: str = "",
    rg: str = "",
    codigo: str = "",
    agente_id: str = "",
    limit: int = 200,
):
    query = {}
    if status:
        query["status"] = status
    if placa:
        query["placa"] = {"$regex": re.escape(_placa(placa)), "$options": "i"}
    if rg:
        query["infrator_rg"] = {"$regex": re.escape(rg.strip().upper()), "$options": "i"}
    if codigo:
        query["codigo"] = {"$regex": re.escape(codigo.strip().upper()), "$options": "i"}
    if agente_id:
        query["agente_id"] = agente_id
    docs = await db.multas.find(query).sort("created_at", -1).limit(limit).to_list(limit)
    return [Multa.from_mongo(d).model_dump() for d in docs]


@api_router.patch("/multas/{multa_id}/status")
async def alterar_status_multa(multa_id: str, input: StatusInput, user: Agente = Depends(get_current_user)):
    if input.status not in ("pendente", "paga", "cancelada"):
        raise HTTPException(400, "Status inválido")
    doc = await db.multas.find_one({"_id": _oid(multa_id)})
    if not doc:
        raise HTTPException(404, "Multa não encontrada")
    if input.status == "cancelada" and user.role != "admin" and doc.get("agente_id") != user.id:
        raise HTTPException(403, "Somente a diretoria ou o agente autor podem cancelar")
    update = {"status": input.status, "motivo": _norm(input.motivo)}
    await db.multas.update_one({"_id": doc["_id"]}, {"$set": update})
    if input.status == "cancelada":
        asyncio.create_task(
            send_discord(
                f"[CET NovaSP] Multa {doc.get('codigo')} cancelada",
                _norm(input.motivo) or "Cancelamento registrado no sistema.",
                [{"name": "Placa", "value": f"`{doc.get('placa')}`", "inline": True},
                 {"name": "Cancelada por", "value": f"{user.nome} ({user.matricula})", "inline": True}],
                color=0x64748B,
            )
        )
    return {"ok": True, **update}


@api_router.get("/ficha")
async def ficha_infrator(placa: str = "", rg: str = "", user: Agente = Depends(get_current_user)):
    placa, rg = _placa(placa), (rg or "").strip().upper()
    if not placa and not rg:
        raise HTTPException(400, "Informe a placa ou o RG")
    query = {"placa": placa} if placa else {"infrator_rg": rg}
    docs = await db.multas.find(query).sort("created_at", -1).limit(300).to_list(300)
    multas = [Multa.from_mongo(d).model_dump() for d in docs]
    validas = [m for m in multas if m["status"] != "cancelada"]
    limite = (datetime.now(timezone.utc) - timedelta(days=365)).isoformat()
    pontos_12m = sum(m["pontos"] for m in validas if m["created_at"] >= limite)
    artigos = {}
    for m in validas:
        artigos[m["artigo"]] = artigos.get(m["artigo"], 0) + 1
    return {
        "tipo": "placa" if placa else "rg",
        "chave": placa or rg,
        "multas": multas,
        "total": len(multas),
        "validas": len(validas),
        "reincidente": len(validas) >= 2,
        "pontos_12m": pontos_12m,
        "valor_pendente": round(sum(m["valor"] for m in validas if m["status"] in ("pendente", "em_recurso")), 2),
        "nomes": sorted({m["infrator_nome"] for m in multas if m["infrator_nome"]}),
        "placas": sorted({m["placa"] for m in multas if m["placa"]}),
        "rgs": sorted({m["infrator_rg"] for m in multas if m["infrator_rg"]}),
        "artigos": sorted(({"artigo": a, "n": n} for a, n in artigos.items()), key=lambda x: -x["n"]),
    }


@api_router.get("/stats")
async def stats(user: Agente = Depends(get_current_user)):
    valor = 0.0
    async for row in db.multas.aggregate([
        {"$match": {"status": {"$ne": "cancelada"}}},
        {"$group": {"_id": None, "total": {"$sum": "$valor"}}},
    ]):
        valor = row["total"]
    return {
        "multas": await db.multas.count_documents({}),
        "pendentes": await db.multas.count_documents({"status": "pendente"}),
        "pagas": await db.multas.count_documents({"status": "paga"}),
        "canceladas": await db.multas.count_documents({"status": "cancelada"}),
        "em_recurso": await db.multas.count_documents({"status": "em_recurso"}),
        "valor_total": round(valor, 2),
        "agentes": await db.agentes.count_documents({}),
    }


@api_router.get("/stats/agentes")
async def stats_por_agente(mes: str = "", user: Agente = Depends(get_current_user)):
    mes = mes or datetime.now(timezone.utc).strftime("%Y-%m")
    if not re.fullmatch(r"\d{4}-\d{2}", mes):
        raise HTTPException(400, "Mês inválido (use AAAA-MM)")
    contagem = {}
    async for row in db.multas.aggregate([
        {"$match": {"created_at": {"$regex": f"^{mes}"}, "agente_id": {"$ne": ""}}},
        {"$group": {"_id": "$agente_id", "total": {"$sum": 1}, "valor": {"$sum": "$valor"},
                    "canceladas": {"$sum": {"$cond": [{"$eq": ["$status", "cancelada"]}, 1, 0]}}}},
    ]):
        contagem[row["_id"]] = row
    agentes = await db.agentes.find({}).to_list(500)
    linhas = []
    for d in agentes:
        a = Agente.from_mongo(d)
        c = contagem.get(a.id, {})
        if not a.ativo and not c:
            continue
        linhas.append({
            "agente_id": a.id, "nome": a.nome, "matricula": a.matricula, "cargo": a.cargo,
            "multas": c.get("total", 0), "canceladas": c.get("canceladas", 0),
            "valor": round(c.get("valor", 0.0), 2),
        })
    linhas.sort(key=lambda r: (-r["multas"], r["nome"]))
    return {"mes": mes, "agentes": linhas, "total": sum(r["multas"] for r in linhas)}


MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho",
         "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"]


def _brl(v: float) -> str:
    return "R$ " + f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


async def montar_relatorio(mes: str, user: Agente) -> dict:
    ranking = await stats_por_agente(mes, user)
    filtro = {"created_at": {"$regex": f"^{mes}"}}
    por_status = {}
    async for row in db.multas.aggregate([
        {"$match": filtro},
        {"$group": {"_id": "$status", "n": {"$sum": 1}, "valor": {"$sum": "$valor"}}},
    ]):
        por_status[row["_id"]] = row
    artigos = [r async for r in db.multas.aggregate([
        {"$match": filtro},
        {"$group": {"_id": "$artigo", "n": {"$sum": 1}}},
        {"$sort": {"n": -1}},
        {"$limit": 3},
    ])]
    novos = await db.agentes.count_documents(filtro)
    total = sum(r["n"] for r in por_status.values())
    get = lambda s, k: por_status.get(s, {}).get(k, 0)
    ativos = [a for a in ranking["agentes"] if a["multas"] > 0]
    y, m = mes.split("-")
    titulo = f"Relatório da Diretoria — {MESES[int(m) - 1]} de {y}"

    linhas = [f"**🚦 CET NovaSP • {titulo}**", ""]
    linhas += [
        "**📊 Balanço do mês**",
        f"• Multas lavradas: **{total}**",
        f"• Pagas: **{get('paga', 'n')}** ({_brl(get('paga', 'valor'))})",
        f"• Pendentes: **{get('pendente', 'n')}** ({_brl(get('pendente', 'valor'))})",
        f"• Canceladas: **{get('cancelada', 'n')}**",
        f"• Novos agentes credenciados: **{novos}**",
        "",
        "**🏆 Destaques do efetivo**",
    ]
    medalhas = ["🥇", "🥈", "🥉"]
    if ativos:
        for i, a in enumerate(ativos[:10]):
            marca = medalhas[i] if i < 3 else f"{i + 1}."
            linhas.append(f"{marca} {a['nome']} (`{a['matricula']}`) — **{a['multas']}** multa(s) • {_brl(a['valor'])}")
    else:
        linhas.append("Nenhuma multa lavrada neste mês.")
    if artigos:
        linhas += ["", "**📜 Infrações mais frequentes**"]
        linhas += [f"• {r['_id']} — {r['n']}x" for r in artigos]
    linhas += ["", f"_Emitido por {user.nome} ({user.matricula}) • Diretoria Operacional CET NovaSP_"]
    return {"mes": mes, "titulo": titulo, "texto": "\n".join(linhas), "total": total}


@api_router.get("/relatorio")
async def relatorio(mes: str = "", admin: Agente = Depends(require_admin)):
    mes = mes or datetime.now(timezone.utc).strftime("%Y-%m")
    if not re.fullmatch(r"\d{4}-\d{2}", mes):
        raise HTTPException(400, "Mês inválido (use AAAA-MM)")
    return await montar_relatorio(mes, admin)


class RelatorioEnvio(BaseModel):
    mes: str = ""


@api_router.post("/relatorio/enviar")
async def enviar_relatorio(input: RelatorioEnvio, admin: Agente = Depends(require_admin)):
    mes = input.mes or datetime.now(timezone.utc).strftime("%Y-%m")
    if not re.fullmatch(r"\d{4}-\d{2}", mes):
        raise HTTPException(400, "Mês inválido (use AAAA-MM)")
    rel = await montar_relatorio(mes, admin)
    corpo = rel["texto"].split("\n", 2)[-1][:4000]
    ok = await send_discord(f"[CET NovaSP] {rel['titulo']}", corpo, [])
    if not ok:
        raise HTTPException(400, "Webhook do Discord não configurado — copie o texto e poste manualmente")
    return {"ok": True}


# ---- provas (upload de fotos e clipes) ----

MAX_PROVAS = 6
MAX_PROVA_BYTES = 25 * 1024 * 1024
PROVA_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png", "webp": "image/webp", "gif": "image/gif",
    "mp4": "video/mp4", "webm": "video/webm", "mov": "video/quicktime",
}


@api_router.post("/provas")
async def upload_prova(file: UploadFile = File(...), user: Agente = Depends(get_current_user)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in (file.filename or "") else ""
    if ext not in PROVA_TYPES:
        raise HTTPException(400, "Formato não aceito — envie foto (JPG, PNG, WEBP, GIF) ou clipe (MP4, WEBM, MOV)")
    data = await file.read()
    if len(data) > MAX_PROVA_BYTES:
        raise HTTPException(413, "Arquivo acima de 25 MB — corte o clipe ou reduza a foto")
    content_type = PROVA_TYPES[ext]
    path = f"{APP_NAME}/provas/{user.id}/{uuid.uuid4()}.{ext}"
    try:
        result = await run_in_threadpool(put_object, path, data, content_type)
    except Exception as exc:
        code = getattr(getattr(exc, "response", None), "status_code", None)
        logger.error("Falha no upload de prova (status %s)", code)
        if code in (402, 439):
            raise HTTPException(503, "Armazenamento sem saldo ou cota — avise a diretoria")
        raise HTTPException(502, "Falha ao enviar o arquivo — tente novamente")
    record = {
        "storage_path": result["path"], "owner_id": user.id, "original_filename": file.filename,
        "content_type": content_type, "size": result.get("size", len(data)), "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.provas.insert_one(dict(record))
    return {k: record[k] for k in ("storage_path", "content_type", "original_filename", "size")}


@api_router.get("/provas/{path:path}")
async def baixar_prova(path: str, user: Agente = Depends(get_current_user)):
    rec = await db.provas.find_one({"storage_path": path, "is_deleted": False})
    if not rec:
        raise HTTPException(404, "Prova não encontrada")
    try:
        data, ctype = await run_in_threadpool(get_object, path)
    except Exception:
        logger.exception("Falha ao baixar prova")
        raise HTTPException(502, "Falha ao carregar a prova")
    return Response(content=data, media_type=rec.get("content_type", ctype))


@api_router.post("/webhook/test")
async def test_webhook(admin: Agente = Depends(require_admin)):
    ok = await send_discord(
        "[CET NovaSP] Teste de Integração",
        "Webhook operacional — central de despachos conectada ao canal da diretoria.",
        [{"name": "Status", "value": "Conexão confirmada", "inline": True},
         {"name": "Solicitado por", "value": f"{admin.nome} ({admin.matricula})", "inline": True}],
    )
    if not ok:
        raise HTTPException(400, "Webhook não configurado ou indisponível — verifique DISCORD_WEBHOOK_URL")
    return {"ok": True}


# ---------------- seed de demonstração ----------------

SAMPLE_MULTAS = [
    {
        "codigo": "M-2601-A117",
        "placa": "BRA2E19",
        "veiculo": "Elegy RH8 — Preto Fosco",
        "infrator_nome": "Douglas Rivera",
        "infrator_rg": "35.842-1",
        "artigo": "Art. 218 — Excesso de velocidade acima de 50%",
        "gravidade": "Gravíssima",
        "pontos": 7,
        "valor": 950.0,
        "local": "Marginal NovaSP, km 12 — sentido Centro",
        "descricao": "Captura por radar fixo 07: 187 km/h em via de 90 km/h.",
        "prova": "",
        "status": "pendente",
        "motivo": "",
        "agente_id": "",
        "agente_nome": "Radar Fixo 07",
        "agente_rg": "CET-R07",
        "created_at": "2026-01-12T09:32:00+00:00",
    },
    {
        "codigo": "M-2601-B243",
        "placa": "NSP2026",
        "veiculo": "Sultan RS — Prata",
        "infrator_nome": "Marina Duarte",
        "infrator_rg": "22.107-8",
        "artigo": "Art. 208 — Avanço de sinal vermelho",
        "gravidade": "Gravíssima",
        "pontos": 7,
        "valor": 293.47,
        "local": "Av. Central, esquina com Rua 9 de Julho",
        "descricao": "Registro por câmera de semáforo inteligente.",
        "prova": "",
        "status": "paga",
        "motivo": "",
        "agente_id": "",
        "agente_nome": "Radar Fixo 03",
        "agente_rg": "CET-R03",
        "created_at": "2026-01-10T18:47:00+00:00",
    },
    {
        "codigo": "M-2601-C388",
        "placa": "GTA7788",
        "veiculo": "Bison — Azul",
        "infrator_nome": "Rafael Nogueira",
        "infrator_rg": "18.554-0",
        "artigo": "Art. 230 — Estacionar em local proibido",
        "gravidade": "Média",
        "pontos": 4,
        "valor": 130.16,
        "local": "Praça da Sé — faixa amarela",
        "descricao": "Veículo obstruindo faixa de rolamento.",
        "prova": "",
        "status": "pendente",
        "motivo": "",
        "agente_id": "",
        "agente_nome": "Patrulha 03",
        "agente_rg": "CET-P03",
        "created_at": "2026-01-14T11:05:00+00:00",
    },
]


async def seed_sample_data():
    try:
        if await db.multas.count_documents({}) == 0:
            await db.multas.insert_many([dict(m) for m in SAMPLE_MULTAS])
            logger.info("Multas de demonstração inseridas para consulta pública")
    except Exception:
        logger.exception("Falha no seed de demonstração")


app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    app.state.seed_task = asyncio.create_task(seed_sample_data())


@app.on_event("shutdown")
async def shutdown_db_client():
    for name in ("index_task", "seed_task"):
        task = getattr(app.state, name, None)
        if task:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task
    client.close()
