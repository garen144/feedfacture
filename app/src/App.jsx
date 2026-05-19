import { useState, useEffect, lazy, Suspense } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import ClientManager from "./components/ClientManager";
import ProductManager from "./components/ProductManager";
import CompanySettings from "./components/CompanySettings";
import InvoiceGenerator from "./components/InvoiceGenerator";
import { ToastContainer, useToast } from "./components/Toast";

const InvoicePreview = lazy(() => import("./components/InvoicePreview"));
import { loadClients, saveClients, loadInvoices, saveInvoices, loadProducts, saveProducts, loadSeller, saveSeller, INITIAL_CLIENTS, INITIAL_PRODUCTS, SELLER } from "./utils";

export default function App() {
    const [page, setPage] = useState("dashboard");
    const [clients, setClients] = useState(() => {
        const stored = loadClients();
        return stored.length > 0 ? stored : INITIAL_CLIENTS;
    });
    const [products, setProducts] = useState(() => {
        const stored = loadProducts();
        return stored.length > 0 ? stored : INITIAL_PRODUCTS;
    });
    const [seller, setSeller] = useState(() => loadSeller());
    const [invoices, setInvoices] = useState(loadInvoices);
    const [viewingInvoice, setViewingInvoice] = useState(null);
    const [editingInvoice, setEditingInvoice] = useState(null);
    const { toasts, toast } = useToast();

    useEffect(() => { const id = setTimeout(() => saveClients(clients), 150); return () => clearTimeout(id); }, [clients]);
    useEffect(() => { const id = setTimeout(() => saveInvoices(invoices), 150); return () => clearTimeout(id); }, [invoices]);
    useEffect(() => { const id = setTimeout(() => saveProducts(products), 150); return () => clearTimeout(id); }, [products]);
    useEffect(() => { const id = setTimeout(() => saveSeller(seller), 150); return () => clearTimeout(id); }, [seller]);

    const handleSaveClient = (client, editing) => {
        if (editing) setClients(clients.map(c => c.id === client.id ? client : c));
        else setClients([...clients, client]);
    };

    const handleDeleteClient = (id) => {
        setClients(clients.filter(c => c.id !== id));
        toast.success("Client supprimé.");
    };

    const handleSaveProduct = (product, editing) => {
        if (editing) setProducts(products.map(p => p.id === product.id ? product : p));
        else setProducts([...products, product]);
    };

    const handleDeleteProduct = (id) => {
        setProducts(products.filter(p => p.id !== id));
        toast.success("Produit supprimé.");
    };

    const handleSaveSeller = (newSeller) => {
        setSeller(newSeller);
    };

    const handleSaveInvoice = (invoice, isEditing, shouldPrint = false) => {
        if (isEditing) {
            setInvoices(invoices.map(inv => inv.id === invoice.id ? invoice : inv));
            setEditingInvoice(null);
            setPage("dashboard");
        } else {
            setInvoices([...invoices, invoice]);
            if (shouldPrint) {
                // Navigate to preview and print
                setViewingInvoice(invoice);
                setPage("preview");
                // Trigger print after a small delay to allow render
                setTimeout(() => window.print(), 300);
            }
        }
    };

    const handleSaveAndPrint = (invoice) => {
        // Invoice already saved, just navigate to preview and print
        setViewingInvoice(invoice);
        setPage("preview");
        // Trigger print after a small delay to allow render
        setTimeout(() => window.print(), 300);
    };

    const handleDeleteInvoice = (id) => {
        setInvoices(invoices.filter(inv => inv.id !== id));
        toast.success("Facture supprimée.");
    };

    const handleImportClients = (importedClients) => {
        setClients(importedClients);
    };

    const handleViewInvoice = (inv) => { setViewingInvoice(inv); setPage("preview"); };

    const handleEditInvoice = (inv) => { setEditingInvoice(inv); setPage("generator"); };

    const handleNavigate = (newPage) => {
        setPage(newPage);
        setViewingInvoice(null);
        if (newPage !== "generator") setEditingInvoice(null);
    };

    return (
        <>
            <ToastContainer toasts={toasts} />
            <div className="app">
                <Sidebar page={page} onNavigate={handleNavigate} />
                <main className="main-content">
                    {page === "dashboard" && (
                        <Dashboard
                            invoices={invoices}
                            clients={clients}
                            onNewInvoice={() => { setEditingInvoice(null); setPage("generator"); }}
                            onViewInvoice={handleViewInvoice}
                            onDeleteInvoice={handleDeleteInvoice}
                            onEditInvoice={handleEditInvoice}
                            onImportClients={(imported) => setClients(imported)}
                        />
                    )}
                    {page === "clients" && (
                        <ClientManager clients={clients} onSave={handleSaveClient} onDelete={handleDeleteClient} toast={toast} />
                    )}
                    {page === "products" && (
                        <ProductManager products={products} onSave={handleSaveProduct} onDelete={handleDeleteProduct} toast={toast} />
                    )}
                    {page === "settings" && (
                        <CompanySettings 
                            seller={seller} 
                            onSave={handleSaveSeller} 
                            toast={toast} 
                            onImportClients={handleImportClients}
                            clients={clients}
                            onUpdateClient={handleSaveClient}
                        />
                    )}
                    {page === "generator" && (
                        <InvoiceGenerator
                            clients={clients}
                            products={products}
                            invoices={invoices}
                            onSave={handleSaveInvoice}
                            onSaveAndPrint={handleSaveAndPrint}
                            onSaveClient={handleSaveClient}
                            toast={toast}
                            editingInvoice={editingInvoice}
                            onCancelEdit={() => { setEditingInvoice(null); setPage("dashboard"); }}
                        />
                    )}
                    {page === "preview" && viewingInvoice && (
                        <Suspense fallback={<div style={{padding:40,textAlign:"center",color:"#888"}}>Chargement de l'aperçu…</div>}>
                            <InvoicePreview invoice={viewingInvoice} seller={seller} onBack={() => { setPage("dashboard"); setViewingInvoice(null); }} />
                        </Suspense>
                    )}
                </main>
            </div>
        </>
    );
}
