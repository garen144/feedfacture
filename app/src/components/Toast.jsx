import { useState } from "react";
import { makeId } from "../utils";

export function useToast() {
    const [toasts, setToasts] = useState([]);

    const addToast = (message, type = "success", duration = 3500) => {
        const id = makeId("toast");
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, duration);
    };

    const toast = {
        success: (msg) => addToast(msg, "success"),
        error: (msg) => addToast(msg, "error"),
        info: (msg) => addToast(msg, "info"),
    };

    return { toasts, toast };
}

export function ToastContainer({ toasts }) {
    return (
        <div className="toast-container">
            {toasts.map(t => (
                <div key={t.id} className={`toast toast-${t.type}`}>
                    <span className="toast-icon">
                        {t.type === "success" ? "✓" : t.type === "error" ? "✕" : "ℹ"}
                    </span>
                    <span>{t.message}</span>
                </div>
            ))}
        </div>
    );
}
