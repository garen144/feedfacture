import re
from typing import Dict, Optional

def parse_rc_number(rc_input: str) -> Dict[str, Optional[str]]:
    """
    Extrait les composants d'un RC Algérien selon la structure officielle:
    
    Format Standard: 16/00-98A123456
    16 -> Wilaya
    00 -> Branche commerciale
    98 -> Année d'émission
    A  -> Forme (Type de commerçant: A = Physique, B = Société)
    123456 -> Numéro de document (Serial)
    """
    # On enlève tous les espaces pour faciliter le parsing
    rc_clean = re.sub(r'\s+', '', rc_input.upper())
    
    result = {
        "original": rc_input,
        "clean": rc_clean,
        "wilaya": None,
        "branche": None,
        "annee": None,
        "forme": None,
        "serial": None
    }

    # FORMAT 1: Modèle Officiel "16/00-98A123456"
    # Groupes: (Wilaya) / (Branche) - (Annee) (Forme) (Serial)
    match_standard = re.match(r'^(\d{2})/(\d{2})-(\d{2})([A-Z])(\d+)$', rc_clean)
    if match_standard:
        result.update({
            "wilaya": match_standard.group(1),
            "branche": match_standard.group(2),
            "annee": match_standard.group(3),
            "forme": match_standard.group(4),
            "serial": match_standard.group(5)
        })
        return result

    # FORMAT 2: Ancien format inversé "05 A 4223104 - 01/46" -> "05A4223104-01/46"
    # Ici, 05 = Année, A = Forme, 4223104 = Serial, 01 = Branche, 46 = Wilaya
    # Groupes: (Annee) (Forme) (Serial) - (Branche) / (Wilaya)
    match_legacy = re.match(r'^(\d{2})([A-Z])(\d+)[-/]?(\d{2})/(\d{2})$', rc_clean)
    if match_legacy:
        result.update({
            "annee": match_legacy.group(1),
            "forme": match_legacy.group(2),
            "serial": match_legacy.group(3),
            "branche": match_legacy.group(4),
            "wilaya": match_legacy.group(5)
        })
        return result

    # FORMAT 3: Modèle avec série, forme et année inversés "02/00 - 0907490 B 23" -> "02/00-0907490B23"
    # Groupes: (Wilaya) / (Branche) - (Serial) (Forme) (Annee)
    match_reversed_annee = re.match(r'^(\d{2})/(\d{2})-(\d+)([A-Z])(\d{2})$', rc_clean)
    if match_reversed_annee:
        result.update({
            "wilaya": match_reversed_annee.group(1),
            "branche": match_reversed_annee.group(2),
            "serial": match_reversed_annee.group(3),
            "forme": match_reversed_annee.group(4),
            "annee": match_reversed_annee.group(5)
        })
        return result

    # FORMAT 5: Year Forme Serial Branche/Wilaya "11 D 3840023 02/44" -> "11D384002302/44"
    # Groupes: (Annee) (Forme) (Serial) (Branche) / (Wilaya)
    match_yfsbw = re.match(r'^(\d{2})([A-Z])(\d+)(\d{2})/(\d{2})$', rc_clean)
    if match_yfsbw:
        result.update({
            "annee": match_yfsbw.group(1),
            "forme": match_yfsbw.group(2),
            "serial": match_yfsbw.group(3),
            "branche": match_yfsbw.group(4),
            "wilaya": match_yfsbw.group(5)
        })
        return result

    # FORMAT 6: Simple format "05A4223104"
    match_simple = re.match(r'^(\d{2})([A-Z])(\d+)$', rc_clean)
    if match_simple:
        result.update({
            "annee": match_simple.group(1), # Ou peut être wilaya ? Difficile à dire sans suffixe
            "forme": match_simple.group(2),
            "serial": match_simple.group(3)
        })
        return result

    # FORMAT 7: (Serial:7)(Forme:1)(Annee:2) "0742812 B 20" -> "0742812B20"
    match_sfa = re.match(r'^(\d{7})([A-Z])(\d{2})$', rc_clean)
    if match_sfa:
        result.update({
            "serial": match_sfa.group(1),
            "forme": match_sfa.group(2),
            "annee": match_sfa.group(3)
        })
        return result

    # FORMAT 8: (Forme:1)(Annee:2)(Serial:7) "b20 0742812" -> "B200742812"
    match_fas = re.match(r'^([A-Z])(\d{2})(\d{7})$', rc_clean)
    if match_fas:
        result.update({
            "forme": match_fas.group(1),
            "annee": match_fas.group(2),
            "serial": match_fas.group(3)
        })
        return result

    # FORMAT 9: (Annee:2)(Forme:1)(Serial:7) "20b0742812" -> "20B0742812"
    match_afs = re.match(r'^(\d{2})([A-Z])(\d{7})$', rc_clean)
    if match_afs:
        result.update({
            "annee": match_afs.group(1),
            "forme": match_afs.group(2),
            "serial": match_afs.group(3)
        })
        return result

    return result

def get_forme_code(f: str) -> str:
    """Mappe la lettre de forme au code numérique CNRC."""
    m = {
        "A": "00", "B": "01", "C": "02", "D": "03", "E": "04", 
        "G": "05", "J": "06", "K": "07", "L": "08", "M": "09", 
        "N": "10", "P": "11", "R": "12"
    }
    return m.get(f, "00")

def format_as_matricule(parsed: dict) -> str:
    """Formats for the WW.FF.SSSSSSS search style."""
    if parsed["wilaya"] and parsed["serial"] and parsed["forme"]:
        f_code = get_forme_code(parsed["forme"])
        # Serial often needs to be 7 digits (padded with 0)
        serial_padded = parsed["serial"].zfill(7)
        return f"{parsed['wilaya']}.{f_code}.{serial_padded}"
    return parsed["clean"]

def format_for_search(parsed: dict) -> str:
    """Formats the parsed structure into the most reliable string for searching."""
    # We will prioritize the matricule format now as it's more precise
    return format_as_matricule(parsed)
