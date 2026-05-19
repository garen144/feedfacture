import os
import re
import time
import html
import logging
import requests
from typing import Optional
from bs4 import BeautifulSoup
from dotenv import load_dotenv

# Ensure credentials are loaded
load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

logger = logging.getLogger("sidjilcom_session")

# ── Constants ─────────────────────────────────────────────────────────────────
EMAIL = os.getenv("SIDJILCOM_LOGIN")
PASSWORD = os.getenv("SIDJILCOM_PASSWORD")

BASE_URL = "https://sidjilcom.cnrc.dz"
LOGIN_PAGE = f"{BASE_URL}/web/sidjilcom/login"
SEARCH_URL = f"{BASE_URL}/en/group/sidjilcom/simple-merchant-search"
PORTLET_ID = "dz_cnrc_sidjilcom_recherchedetaillee_portlet_RechercheDetailleePortlet_INSTANCE_yxIgukiX3JGK"
PORTLET_PREFIX = f"_{PORTLET_ID}_"
HTTP_TIMEOUT = 30

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7,ar;q=0.6",
    "sec-ch-ua": '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
}

# ── Helpers ───────────────────────────────────────────────────────────────────

def _extract_auth_token(html_text: str) -> Optional[str]:
    """Extrait le token Anti-CSRF (p_auth) de la page HTML Liferay."""
    m = re.search(r"Liferay\.authToken\s*=\s*['\"]([^'\"]+)['\"]", html_text)
    return m.group(1) if m else None

def _soup(html_text: str) -> BeautifulSoup:
    return BeautifulSoup(html_text, "html.parser")


# ── Core Session Class ────────────────────────────────────────────────────────

class SidjilcomSession:
    """
    Session HTTP persistante vers sidjilcom.cnrc.dz.
    Gère l'authentification et les helpers HTTP de base.
    """

    def __init__(self):
        self._session: Optional[requests.Session] = None
        self._logged_in: bool = False
        self._auth_token: Optional[str] = None

    # ── Context manager ───────────────────────────────────────────────────────

    def __enter__(self):
        self._session = requests.Session()
        self._session.headers.update(HEADERS)
        return self

    def __exit__(self, *_):
        if self._session:
            self._session.close()
        self._session = None
        self._logged_in = False

    # ── Internal helpers ──────────────────────────────────────────────────────

    def _get(self, url: str, **kwargs) -> requests.Response:
        kwargs.setdefault("timeout", HTTP_TIMEOUT)
        kwargs.setdefault("allow_redirects", True)
        if not self._session: raise RuntimeError("Session not active. Use with 'with' block.")
        resp = self._session.get(url, **kwargs)
        resp.raise_for_status()
        return resp

    def _post(self, url: str, data: dict, **kwargs) -> requests.Response:
        kwargs.setdefault("timeout", HTTP_TIMEOUT)
        kwargs.setdefault("allow_redirects", True)
        if not self._session: raise RuntimeError("Session not active. Use with 'with' block.")
        resp = self._session.post(url, data=data, **kwargs)
        resp.raise_for_status()
        return resp

    # ── Login ─────────────────────────────────────────────────────────────────

    def _login(self) -> bool:
        """
        Authentification sur Sidjilcom via le formulaire Liferay.
        Retourne True si réussie.
        """
        if not EMAIL or not PASSWORD:
            logger.error("SID_LOGIN / SID_PASSWORD manquants dans .env")
            return False

        logger.info("Chargement de la page de login Sidjilcom…")
        try:
            resp = self._get(LOGIN_PAGE)
        except requests.RequestException as e:
            logger.error(f"Impossible d'atteindre Sidjilcom : {e}")
            return False

        html_text = resp.text
        token = _extract_auth_token(html_text)
        if not token:
            logger.error("Token p_auth introuvable — la structure de la page a peut-être changé")
            return False

        soup = _soup(html_text)
        login_form = (
            soup.find("form", id=re.compile(r"login", re.I))
            or soup.find("form", action=re.compile(r"login", re.I))
        )
        if not login_form:
            logger.error("Formulaire de login introuvable")
            return False

        action = login_form.get("action", "")
        if not action.startswith("http"):
            action = BASE_URL + action

        payload: dict = {"p_auth": token}
        for inp in login_form.find_all("input"):
            name = inp.get("name")
            if not name:
                continue
            itype = inp.get("type", "text").lower()
            val = inp.get("value", "")

            fname = name.lower()
            if "password" in fname:
                payload[name] = PASSWORD
            elif "login" in fname or "email" in fname:
                payload[name] = EMAIL
            elif itype not in ("submit", "button", "image"):
                payload[name] = val

        logger.info(f"Soumission des identifiants → {action}")
        try:
            self._session.headers.update({"Referer": LOGIN_PAGE})
            resp2 = self._post(action, payload)
            self._session.headers.pop("Referer", None)
        except requests.RequestException as e:
            logger.error(f"Échec du POST de login : {e}")
            return False

        success_markers = [
            "isSignedIn:function(){return true}",
            "Se déconnecter",
            "Sign Out",
            "sarllazregfeed",
        ]
        if any(m in resp2.text for m in success_markers):
            self._auth_token = _extract_auth_token(resp2.text) or token
            self._logged_in = True
            logger.info("✅ Login Sidjilcom réussi")
            return True

        logger.error("❌ Login Sidjilcom échoué — vérifier les identifiants")
        return False

    def ensure_auth(self) -> bool:
        """Vérifie l'état de la connexion. Tente un re-login si nécessaire."""
        if self._logged_in:
            return True
        return self._login()

    def invalidate(self):
        """Force la déconnexion locale."""
        self._logged_in = False
