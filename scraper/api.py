# pyre-ignore-all-errors
"""
FEEDFACTURE — Sidjilcom RC Lookup API (v3.0)
=============================================
FastAPI backend utilisant les modules sidjilcom_* (HTTP pur, sans Playwright).
Résultat en ~2-5 secondes au lieu de ~90 secondes.

Endpoints:
  GET  /health                → état du service
  GET  /api/rc/lookup?rc=...  → recherche d'un RC
  POST /api/session/reset     → force une reconnexion
  GET  /api/debug/search?rc=  → debug (résultat brut)
"""

import os
import sys
import logging
import threading
from contextlib import asynccontextmanager
from typing import Optional
from requests import RequestException

from dotenv import load_dotenv  # pyre-ignore[21]
from fastapi import FastAPI, HTTPException, Query  # pyre-ignore[21]
from fastapi.middleware.cors import CORSMiddleware  # pyre-ignore[21]
from pydantic import BaseModel  # pyre-ignore[21]

# ── Path & env setup ─────────────────────────────────────────────────────────
sys.path.insert(0, os.path.dirname(__file__))
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))


def _cors_origins_from_env() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if raw:
        return [origin.strip() for origin in raw.split(",") if origin.strip()]
    return [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "http://192.168.2.29:5173",
        "http://192.168.2.29:3000",
    ]

from sidjilcom_normalizer import parse_rc_number  # pyre-ignore[21]
from sidjilcom_facade import SidjilcomFacade  # pyre-ignore[21]

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("feedfacture_api")

# ── Pydantic response model ───────────────────────────────────────────────────

class RCLookupResponse(BaseModel):
    rc_original: str
    rc_normalise: Optional[str] = None
    forme: Optional[str] = None           # 'PP' ou 'PM'
    nom: Optional[str] = None
    prenom: Optional[str] = None
    raison_sociale: Optional[str] = None
    wilaya: Optional[str] = None
    status: Optional[str] = None          # Conforme, Non conforme, Radié, …
    nif: Optional[str] = None
    nis: Optional[str] = None
    ai: Optional[str] = None
    adresse: Optional[str] = None
    detail_url: Optional[str] = None
    source: str = "sidjilcom"
    found: bool = False


# ── Session Singleton (thread-safe) ──────────────────────────────────────────

_session: Optional[SidjilcomFacade] = None
_session_lock = threading.Lock()


def _get_session() -> SidjilcomFacade:
    """Retourne (ou crée) la session HTTP partagée."""
    global _session
    with _session_lock:
        if _session is None:
            logger.info("Création de la session HTTP Sidjilcom…")
            _session = SidjilcomFacade()
            _session.__enter__()
            logger.info("Session HTTP démarrée")
        return _session


def _close_session() -> None:
    """Ferme proprement la session HTTP."""
    global _session
    with _session_lock:
        if _session is not None:
            try:
                _session.__exit__(None, None, None)
            except Exception as e:
                logger.error(f"Erreur fermeture session : {e}")
            _session = None
            logger.info("Session HTTP fermée")


def reset_session() -> None:
    """Force la réinitialisation complète (reconnexion au prochain appel)."""
    _close_session()
    logger.info("Session réinitialisée")


# ── FastAPI lifespan ──────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 FEEDFACTURE API v3.0 démarrage…")
    _get_session()   # pré-chauffe la session
    yield
    logger.info("🛑 FEEDFACTURE API arrêt…")
    _close_session()


app = FastAPI(
    title="FEEDFACTURE – RC Lookup API",
    description=(
        "Recherche automatisée de Registre de Commerce via Sidjilcom (CNRC Algérie). "
        "Utilise HTTP pur (requests) — pas de navigateur headless."
    ),
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins_from_env(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["System"])
def health():
    """Vérifie l'état du service."""
    sess = _get_session()
    return {
        "status": "ok",
        "service": "feedfacture-rc-api",
        "version": "3.0.0",
        "engine": "requests (no browser)",
        "authenticated": sess.session_manager._logged_in,
    }


@app.get(
    "/api/rc/lookup",
    response_model=RCLookupResponse,
    tags=["RC Lookup"],
)
def rc_lookup(
    rc: str = Query(
        ...,
        description="Numéro RC à rechercher",
        examples=["05 A 4223104 - 01/46"],
    )
):
    """
    Recherche un numéro de Registre de Commerce sur le portail Sidjilcom (CNRC).

    Formats acceptés :
    - `05 A 4223104 - 01/46`
    - `14B0091035`
    - `16/00-0059902B02`
    - `02/00-0907490B23`
    """
    rc = rc.strip()
    if len(rc) < 3:
        raise HTTPException(status_code=400, detail="Numéro RC invalide ou trop court")

    parsed = parse_rc_number(rc)
    logger.info(f"Lookup : {rc!r} → {parsed}")

    if not parsed.get("forme") or not parsed.get("serial"):
        raise HTTPException(
            status_code=422,
            detail=f"Format RC non reconnu : '{rc}'. Vérifiez le format.",
        )

    # ── Recherche via la session HTTP ─────────────────────────────────────────
    try:
        session = _get_session()
        result = session.lookup(rc)
    except RequestException as e:
        logger.error(f"Erreur réseau lors du lookup : {e}", exc_info=True)
        reset_session()
        raise HTTPException(
            status_code=503,
            detail="Erreur réseau lors de la recherche : service distant indisponible",
        )
    except Exception as e:
        logger.error(f"Erreur lors du lookup : {e}", exc_info=True)
        reset_session()
        raise HTTPException(
            status_code=502,
            detail=f"Réponse distante invalide : {str(e)}",
        )

    if not result.get("found"):
        return RCLookupResponse(**{
            "rc_original": rc,
            "rc_normalise": parsed.get("clean"),
            "found": False,
        })

    # ── Résultat formaté ──────────────────────────────────────────────────────
    return RCLookupResponse(**{
        "rc_original": rc,
        "rc_normalise": result.get("rc_normalise") or parsed.get("clean"),
        "forme": result.get("type", "PP"),
        "nom": result.get("nom"),
        "prenom": result.get("prenom"),
        "raison_sociale": result.get("raison_sociale"),
        "wilaya": result.get("wilaya"),
        "status": result.get("status"),
        "nif": result.get("nif"),
        "nis": result.get("nis"),
        "ai": result.get("num_article"),
        "adresse": result.get("adresse"),
        "detail_url": result.get("detail_url"),
        "source": "sidjilcom",
        "found": True,
    })


@app.post("/api/session/reset", tags=["System"])
def session_reset():
    """Force une reconnexion complète (utile si la session a expiré)."""
    reset_session()
    return {
        "status": "reset",
        "message": "Session réinitialisée. Reconnexion au prochain appel.",
    }


@app.get("/api/debug/search", tags=["Debug"])
def debug_search(
    rc: str = Query(
        ...,
        description="Numéro RC brut à tester",
        examples=["05 A 4223104 - 01/46"],
    )
):
    """Debug : affiche le résultat brut pour un RC donné."""
    rc = rc.strip()
    parsed = parse_rc_number(rc)
    if not parsed.get("forme") or not parsed.get("serial"):
        raise HTTPException(status_code=422, detail=f"Format RC non reconnu : '{rc}'")

    try:
        session = _get_session()
        result = session.lookup(rc)
    except RequestException as e:
        logger.error(f"Erreur réseau lors du debug lookup : {e}")
        return {"rc": rc, "parsed": parsed, "error": "Erreur réseau vers le service distant"}
    except Exception as e:
        return {"rc": rc, "parsed": parsed, "error": str(e)}

    return {"rc": rc, "parsed": parsed, "result": result}


# ── Dev entry point ───────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn  # pyre-ignore[21]

    uvicorn.run(
        "api:app",
        host="0.0.0.0",
        port=5000,
        reload=True,
        app_dir=os.path.dirname(__file__),
    )
