# 📋 RC Lookup avec Modal - Guide Complet

## ✨ Nouvelle Fonctionnalité

Vous pouvez maintenant voir **tous les détails du RC dans une fenêtre annexe (modal)**! 

### 🎯 3 Façons d'Utiliser

---

## 1️⃣ **Composant Simple** (Recommandé)

### Code
```jsx
import RCLookupComponent from './hooks/useRCLookup';

function App() {
  return <RCLookupComponent />;
}
```

### Contenu du Modal
```
📋 Détails Complets
─────────────────────
Numéro RC:      14/19-0091035B01
Raison Sociale: SARL MERAD FABRICOM
Activité:       FABRICATION DES PRODUITS...
Adresse:        DOUARE BARBAS AIN OULMEN,SETIF
NIF:            00141900910357919001
NIS:            001419280017061
AI:             19282997031
Source:         local_database
```

### Interface
```
┌─ Recherche RC ──────────────────────┐
│ [Entrez un RC...]  [Auto-detect ▼]  │
│                  [🔍 Rechercher]     │
│                                      │
│ ✅ SARL MERAD FABRICOM              │
│ RC: 14/19-0091035B01               │
│ Feed production...                  │
│ 👁️ Voir tous les détails            │
└──────────────────────────────────────┘
         ↓ Click
    ┌─────────────────────┐
    │ 📋 Détails Complets │
    │ ─────────────────── │
    │ RC: 14/19...        │
    │ Raison Sociale: ... │
    │ Activité: ...       │
    │ Adresse: ...        │
    │ NIF: ...            │
    │ NIS: ...            │
    │ [Fermer]            │
    └─────────────────────┘
```

---

## 2️⃣ **Composant Complet**

### Code
```jsx
import { RCLookupWithDetails } from './hooks/useRCLookup';

function App() {
  return <RCLookupWithDetails />;
}
```

### Caractéristiques
- ✅ Interface optimisée
- ✅ Catégorie sélectionnable (PM/PP)
- ✅ Recherche + Modal intégré
- ✅ Gestion des erreurs

---

## 3️⃣ **Hook Personnalisé**

### Code
```jsx
import { useRCLookup, RCDetailModal } from './hooks/useRCLookup';
import { useState } from 'react';

function MonComposant() {
  const [rc, setRc] = useState('');
  const [showModal, setShowModal] = useState(false);
  const { data, loading, error, lookup } = useRCLookup();

  const handleSearch = async () => {
    await lookup(rc);
  };

  return (
    <div>
      <input value={rc} onChange={(e) => setRc(e.target.value)} />
      <button onClick={handleSearch} disabled={loading}>
        Chercher
      </button>

      {data && (
        <button onClick={() => setShowModal(true)}>
          Voir tous les détails
        </button>
      )}

      <RCDetailModal data={data} isOpen={showModal} onClose={() => setShowModal(false)} />
    </div>
  );
}
```

---

## 📱 Modal - Détails Affichés

### Champs Disponibles
| Champ | Exemple |
|-------|---------|
| **Numéro RC** | 14/19-0091035B01 |
| **Raison Sociale** | SARL MERAD FABRICOM |
| **Activité** | FABRICATION DES PRODUITS D'ALIMENT |
| **Adresse** | DOUARE BARBAS AIN OULMEN, SETIF |
| **NIF** | 00141900910357919001 |
| **NIS** | 001419280017061 |
| **AI** | 19282997031 |
| **Source** | local_database / sidjilcom |

### Style du Modal
```
┌─────────────────────────────────────┐
│ 📋 Détails Complets            ✕    │
├─────────────────────────────────────┤
│ NUMÉRO RC                             │
│ ┌─────────────────────────────────┐  │
│ │ 14/19-0091035B01                │  │
│ └─────────────────────────────────┘  │
│                                       │
│ RAISON SOCIALE                        │
│ ┌─────────────────────────────────┐  │
│ │ SARL MERAD FABRICOM             │  │
│ └─────────────────────────────────┘  │
│                                       │
│ ACTIVITÉ                              │
│ ┌─────────────────────────────────┐  │
│ │ FABRICATION DES PRODUITS...     │  │
│ └─────────────────────────────────┘  │
│                                       │
│ ADRESSE                               │
│ ┌─────────────────────────────────┐  │
│ │ DOUARE BARBAS AIN OULMEN, SETIF │  │
│ └─────────────────────────────────┘  │
│                                       │
│ ... (NIF, NIS, AI, Source)            │
│                                       │
│                              [Fermer] │
└─────────────────────────────────────┘
```

---

## 🎨 Personnalisation du Modal

### Couleurs
```jsx
// En-tête
style={{ color: '#2e7d32' }} // Vert

// Arrière-plan
style={{ backgroundColor: '#f9f9f9' }} // Gris clair

// Boutons
backgroundColor: '#4CAF50' // Vert
backgroundColor: '#2196F3' // Bleu
```

### Ajouter des Champs Personnalisés
```jsx
const customFields = [
  { label: 'Numéro RC', key: 'numero_rc' },
  { label: 'Raison Sociale', key: 'raison_sociale' },
  { label: 'Mon Champ', key: 'mon_champ' }, // ← Ajouter ici
];
```

---

## 🚀 Intégration Rapide

### Étape 1: Importer le Composant
```jsx
import RCLookupComponent from './hooks/useRCLookup';
```

### Étape 2: Ajouter à votre Page
```jsx
<RCLookupComponent />
```

### Étape 3: Utiliser!
1. Entrez un RC: `14B0091035-01/19`
2. Cliquez "Rechercher"
3. Cliquez "👁️ Voir tous les détails"
4. Le modal s'ouvre avec toutes les infos!

---

## 📸 Exemple d'Utilisation Réelle

### Avant (Original)
```
✅ SARL MERAD FABRICOM
RC: 14/19-0091035B01
Activité: FABRICATION...
📍 Adresse: DOUARE BARBAS...
```

### Après (Avec Modal) 
```
✅ SARL MERAD FABRICOM
RC: 14/19-0091035B01
Activité: FABRICATION...
📍 Adresse: DOUARE BARBAS...
👁️ Voir tous les détails  ← Click ici!
        ↓
    ┌─────────────────────┐
    │ 📋 Détails Complets │
    │ ─────────────────── │
    │ RC: 14/19...        │
    │ Raison: SARL...     │
    │ Activité: FAB...    │
    │ Adresse: DOUARE...  │
    │ NIF: 00141900...    │
    │ NIS: 00141928...    │
    │ AI: 192829...       │
    │ Source: local_db    │
    │ [Fermer]            │
    └─────────────────────┘
```

---

## ✅ Test Rapide

Testez avec ces RCs:

```bash
# RC 1: Sarl Merad Fabricom
14B0091035-01/19

# RC 2: Eurl Les Moulins
14B0163167-00/48

# RC 3: SNC Benmerabet
23/000362723B99
```

---

## 🎯 Cas d'Usage

### ✅ Parfait pour
- 📋 Invoice Generator - Voir tous les détails du client
- 💼 Client Manager - Modal avec infos complètes
- 🔍 Recherche avancée - Consulter NIF, NIS, etc.
- 📊 Rapports - Exporter tous les détails

### ❌ Pas idéal pour
- Affichage simple (pas besoin du modal)
- Recherche rapide (bouton "Voir plus" redondant)

---

## 🔧 Fichiers Modifiés

```
├── app/src/hooks/useRCLookup.js
│   ├── useRCLookup() hook
│   ├── RCLookupComponent ← Ajout bouton "Voir plus"
│   ├── RCDetailModal ← NOUVEAU
│   ├── RCLookupWithDetails ← NOUVEAU
│   └── RCLookupWithAutocomplete
│
└── app/src/components/RCLookupExamples.jsx ← NOUVEAU
    ├── SimpleRCLookupPage
    ├── CompleteRCLookupPage
    └── CustomRCLookupPage
```

---

## 📞 Questions Fréquentes

### Comment personnaliser le modal?
Éditez le composant `RCDetailModal` dans `app/src/hooks/useRCLookup.js`

### Comment ajouter d'autres champs?
Modifiez le tableau `fields` dans `RCDetailModal`:
```jsx
const fields = [
  { label: 'Mon Label', key: 'ma_clé' },
  // ...
];
```

### Le modal peut-il soumettre un formulaire?
Oui! Ajoutez des boutons personnalisés:
```jsx
<button onClick={() => console.log(data)}>
  Ajouter au Panier
</button>
```

---

## 🎓 Prochaines Étapes

1. ✅ Importer le composant
2. ✅ Tester avec vos données
3. ✅ Personnaliser le style si besoin
4. ✅ Ajouter à votre invoice generator

---

**Besoin d'aide?** Consultez [INTEGRATION_GUIDE.md](../../../../INTEGRATION_GUIDE.md) ou [QUICK_REFERENCE.md](../../../../QUICK_REFERENCE.md) 📖

📚 Fichier complet: [useRCLookup.js](../hooks/useRCLookup.js)
