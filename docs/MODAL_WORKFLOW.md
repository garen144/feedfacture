# 🎬 Flux d'Utilisation - RC Lookup avec Modal

## 📊 Schéma du Flux

```
START: L'utilisateur arrive sur la page
       │
       ├─────────────────────────────────────────┐
       │                                         │
       ▼                                         │
   ┌─────────────────────────┐                  │
   │  ÉTAPE 1: Recherche     │                  │
   │                         │                  │
   │  Entrez: "14B 0091035"  │                  │
   │  Catégorie: Auto-detect │                  │
   │  [🔍 Rechercher]        │                  │
   └────────────┬────────────┘                  │
                │                               │
                ▼                               │
   ┌─────────────────────────┐                  │
   │  APPEL API              │                  │
   │  /api/rc/lookup?rc=... │                  │
   │  Normalization: 14/19...│                  │
   │  Search: Sidjilcom      │                  │
   │  Fallback: Local DB     │                  │
   └────────────┬────────────┘                  │
                │                               │
          ┌─────┴─────┐                         │
          │           │                         │
    FOUND │      NOT FOUND                      │
          │           │                         │
          ▼           ▼                         │
    ┌──────────┐  ┌──────────┐                 │
    │ SUCCESS  │  │  ERROR   │                 │
    │ 200 OK   │  │  404     │                 │
    └────┬─────┘  └──────────┘                 │
         │          Show message               │
         │          "RC not found"             │
         │                                     │
         ▼──────────────────────────────────────┤
   ┌─────────────────────────────────┐         │
   │  ÉTAPE 2: Affichage Rapide     │         │
   │                                 │         │
   │  ✅ SARL MERAD FABRICOM        │         │
   │  RC: 14/19-0091035B01          │         │
   │  Activité: FABRICATION...      │         │
   │  📍 Adresse: DOUARE BARBAS...  │         │
   │                                 │         │
   │  [👁️ Voir tous les détails]     │◄────────┘
   │  [📋 Imprimer]                  │  (Bouton)
   │  [📤 Exporter]                  │  (Futur)
   └────────────┬────────────────────┘
                │
                │ Click sur "Voir tous les détails"
                │
                ▼
   ┌──────────────────────────────────────┐
   │      ÉTAPE 3: MODAL (Fenêtre)       │
   │                                      │
   │  ┌──────────────────────────────┐  │
   │  │ 📋 Détails Complets      ✕   │  │
   │  ├──────────────────────────────┤  │
   │  │ Numéro RC                    │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ 14/19-0091035B01       │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ Raison Sociale               │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ SARL MERAD FABRICOM    │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ Activité                     │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ FABRICATION DES...     │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ Adresse                      │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ DOUARE BARBAS...       │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ NIF                          │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ 00141900910357919001   │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ NIS                          │  │
   │  │ ┌────────────────────────┐   │  │
   │  │ │ 001419280017061        │   │  │
   │  │ └────────────────────────┘   │  │
   │  │                              │  │
   │  │ Source: local_database       │  │
   │  │                              │  │
   │  │              [Fermer]        │  │
   │  └──────────────────────────────┘  │
   │                                      │
   │  ┌─ Actions Possibles ──────────────┐│
   │  │ • Copier les infos              ││
   │  │ • Imprimer les détails          ││
   │  │ • Exporter en PDF               ││
   │  │ • Ajouter au panier             ││
   │  │ • Créer facture                 ││
   │  └─────────────────────────────────┘│
   └──────────────────────────────────────┘
                │
                │ Click Fermer / Click ✕
                │
                ▼
   ┌─────────────────────────────────┐
   │  Modal se Ferme                 │
   │  Retour à la Recherche          │
   │  (Les données restent affichées)│
   └─────────────────────────────────┘
                │
                │ Nouvelle Recherche?
                │
                └──────────────────────── Oui, retour Step 1
```

---

## 🔄 État de l'Application

### Avant la Recherche
```
┌────────────────────────────┐
│  Page RC Lookup            │
│                            │
│  RC: [____________]        │
│  Catégorie: [Auto-detect ▼]│
│  [🔍 Rechercher]           │
│                            │
│  (Pas de données)          │
└────────────────────────────┘
```

### Après la Recherche - Affichage Rapide
```
┌────────────────────────────┐
│  Page RC Lookup            │
│                            │
│  RC: [14B0091035]          │
│  Catégorie: [Auto-detect ▼]│
│  [🔍 Rechercher]           │
│                            │
│  ✅SARL MERAD FABRICOM     │
│  RC: 14/19-...             │
│  Activité: FABRICATION...  │
│  📍 Adresse: DOUARE...     │
│                            │
│  👁️ Voir tous les détails   │ ◄── Bouton
│                            │
└────────────────────────────┘
```

### Modal Ouvert - Détails Complets
```
┌────────────────────────────┐
│  Page RC Lookup (grisée)   │
│     ┌──────────────────┐   │
│     │ 📋 Détails      │   │
│     │ ────────────    │   │
│     │ RC: 14/19...    │   │
│     │ Raison: SARL... │   │
│     │ Activité: FAB..│   │
│     │ Adresse: DOU...│   │
│     │ NIF: 00141...  │   │
│     │ NIS: 00141...  │   │
│     │ Source: local   │   │
│     │                 │   │
│     │    [Fermer]     │   │
│     └──────────────────┘   │
│                            │
└────────────────────────────┘
```

---

## 🎯 Points Clés à Retenir

### ✅ Le Modal Affiche:
- ✓ Numéro RC (normalisé)
- ✓ Raison Sociale
- ✓ Type d'Activité
- ✓ Adresse Complète
- ✓ NIF (Numéro d'Imposition Fiscal)
- ✓ NIS (Numéro d'Identification Statistique)
- ✓ AI (Numéro d'Affiliation)
- ✓ Source (local_database ou sidjilcom)

### ✅ Le Modal Permet:
- ✓ Voir toutes les infos en un coup d'œil
- ✓ Copier les données facilement
- ✓ Partager les infos avec d'autres
- ✓ Ajouter à un formulaire (facture, devis)
- ✓ Exporter les données (futur)

### ✅ Cas d'Usage Réels:
1. **Invoice Generator**
   - Cherche RC
   - Clique "Voir plus"
   - Copie NIF pour la facture
   
2. **Client Manager**
   - Gère les clients
   - Voir détails complets
   - Mettre à jour les infos

3. **Rapport**
   - Recherche multiple RCs
   - Affiche "Voir plus" pour voir NIS
   - Exporte tout en PDF

---

## 🔌 Intégration avec Facture

### Exemple: Invoice Generator
```jsx
function InvoiceGenerator() {
  const { data, lookup } = useRCLookup();

  const handleLoadClient = async (rc) => {
    await lookup(rc);
  };

  const handleShowDetails = () => {
    // Ouvre le modal
  };

  return (
    <div>
      <input onChange={(e) => handleLoadClient(e.target.value)} />
      
      {data && (
        <>
          <h3>{data.raison_sociale}</h3>
          <p>NIF: {data.nif}</p>
          <p>NIS: {data.nis}</p>
          
          {/* Bouton pour voir tous les détails */}
          <button onClick={handleShowDetails}>
            👁️ Voir tous les détails
          </button>
          
          {/* Bouton pour créer la facture */}
          <button onClick={() => createInvoice(data)}>
            📄 Créer la Facture
          </button>
        </>
      )}
    </div>
  );
}
```

---

## 📌 Raccourcis Clavier (Futur)

```
[ESC]   → Fermer le modal
[CTRL+C] → Copier les détails
[CTRL+P] → Imprimer
[CTRL+E] → Exporter
```

---

## 🎨 Thèmes Disponibles

### Thème Clair (Défaut)
- Fond blanc
- Texte noir
- Accents verts

### Thème Sombre (Optionnel)
- Fond gris foncé
- Texte blanc
- Accents bleus

---

## ✅ Checklist d'Intégration

- [ ] Importer `RCLookupComponent`
- [ ] Ajouter à la page
- [ ] Tester la recherche
- [ ] Cliquer "Voir tous les détails"
- [ ] Vérifier que le modal s'ouvre
- [ ] Consulter tous les champs
- [ ] Fermer le modal
- [ ] Personnaliser si besoin

---

**Prêt à l'emploi!** Le Modal fonctionne immédiatement avec le composant `RCLookupComponent`. 🚀
