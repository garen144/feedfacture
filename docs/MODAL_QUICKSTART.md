# 🚀 Modal RC - Quickstart (2 minutes)

## 📋 Voici ce qui est nouveau!

Vous pouvez maintenant voir **TOUTES les infos du RC dans une fenêtre annexe (modal)**

```
Avant:                          Après:
┌─────────────┐               ┌─────────────┐
│ ✅ Company  │               │ ✅ Company  │
│ RC: 14/19...│               │ RC: 14/19...│
│ Activity... │               │ Activity... │
│             │   --click-->  │             │
│             │         👁️    │ [📋 Détails]│
└─────────────┘               └─────────────┘
                                     │
                                     ▼
                              ┌──────────────┐
                              │ 📋 MODAL    │
                              │ RC:...      │
                              │ Raison:...  │
                              │ Activité:...│
                              │ Adresse:... │
                              │ NIF:...     │
                              │ NIS:...     │
                              │ [Fermer]    │
                              └──────────────┘
```

---

## 3️⃣ Options d'Utilisation

### ✨ Option 1: Simple (Recommandé)
```jsx
import RCLookupComponent from './hooks/useRCLookup';

<RCLookupComponent />
// ✅ Bouton "Voir tous les détails" automatique
```

### ✨ Option 2: Complet
```jsx
import { RCLookupWithDetails } from './hooks/useRCLookup';

<RCLookupWithDetails />
// ✅ Interface optimisée + Modal automatique
```

### ✨ Option 3: Personnalisé
```jsx
import { useRCLookup, RCDetailModal } from './hooks/useRCLookup';

const { data, lookup } = useRCLookup();
<button onClick={() => setShowModal(true)}>Détails</button>
<RCDetailModal data={data} isOpen={showModal} onClose={...} />
// ✅ 100% customisable
```

---

## 🔧 Installation (30 secondes)

### Étape 1: Importer
```jsx
import RCLookupComponent from './hooks/useRCLookup';
```

### Étape 2: Utiliser
```jsx
<RCLookupComponent />
```

### Étape 3: Voilà! 🎊
C'est tout! Le bouton "Voir tous les détails" est automatique.

---

## 👁️ Que Voit-on dans le Modal?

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

---

## 🎯 Exemples Réels

### Exemple 1: Facture
```jsx
function InvoiceForm() {
  const { data, lookup } = useRCLookup();

  return (
    <div>
      <InputRC onLookup={lookup} />
      {data && (
        <>
          <p>Client: {data.raison_sociale}</p>
          <p>NIF: {data.nif}</p>
          <button>👁️ Voir tous les détails</button> {/* ← Modal */}
          <button>📄 Créer Facture</button>
        </>
      )}
    </div>
  );
}
```

### Exemple 2: Gestionnaire de Clients
```jsx
function ClientManager() {
  return (
    <div>
      <RCLookupComponent /> {/* ← Avec modal automatique */}
      <ClientList />
    </div>
  );
}
```

### Exemple 3: Rapport
```jsx
function ReportPage() {
  return (
    <div>
      <h1>Rapport des RCs</h1>
      <RCLookupWithDetails /> {/* ← Complet */}
      <ExportButton />
    </div>
  );
}
```

---

## 🎨 Style

Le modal a un **design moderne** avec:
- ✅ Fond semi-transparent (overlay)
- ✅ Fenêtre blanche avec coins arrondis
- ✅ Champs bien formatés
- ✅ Boutons d'action
- ✅ Bouton ✕ pour fermer

---

## 🔥 Cool Features!

### ✨ Tout est Automatique
- Modal s'ouvre au click
- Se ferme sur bouton "Fermer" ou click dehors
- Format lisible automatique
- Affiche uniquement les champs remplis

### ✨ Prêt pour Plus
Le modal peut facilement:
- 🖨️ Imprimer les détails
- 📋 Copier les données
- 📤 Exporter en PDF
- 📧 Envoyer par email

---

## ✅ Test Rapide

Testez maintenant:

```jsx
// Copier-coller ce code:
import RCLookupComponent from './hooks/useRCLookup';

function App() {
  return (
    <div>
      <h1>Mon App</h1>
      <RCLookupComponent />
    </div>
  );
}

export default App;
```

1. Entrez: `14B0091035-01/19`
2. Cliquez: `Rechercher`
3. Cliquez: `👁️ Voir tous les détails`
4. Boum! 💥 Modal s'ouvre!

---

## 📖 Docs Complètes

- 📋 [MODAL_GUIDE.md](MODAL_GUIDE.md) - Guide détaillé
- 🎬 [MODAL_WORKFLOW.md](MODAL_WORKFLOW.md) - Flux d'utilisation
- 📚 [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) - Intégration

---

## 🚀 Prochaines Étapes

1. ✅ Copier le code
2. ✅ Ajouter `<RCLookupComponent />`
3. ✅ Tester la recherche
4. ✅ Cliquer "Voir tous les détails"
5. ✅ Profiter! 🎉

---

## 💡 Astuces Pro

### Astuce 1: Personnaliser les Couleurs
```jsx
// Éditer le style dans RCDetailModal
style={{ backgroundColor: '#votre_couleur' }}
```

### Astuce 2: Ajouter des Champs
```jsx
// Dans RCDetailModal, ajouter à fields:
{ label: 'Mon Label', key: 'ma_clé' }
```

### Astuce 3: Ajouter des Boutons
```jsx
// Dans le modal:
<button onClick={() => doSomething(data)}>
  Mon Bouton
</button>
```

---

**C'est tout!** Vous êtes prêt(e) à utiliser le modal! 🎊

Questions? Voir [MODAL_GUIDE.md](MODAL_GUIDE.md) 📖
