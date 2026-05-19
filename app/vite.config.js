import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    server: {
        host: '0.0.0.0',
        port: 5173,
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules/html2pdf.js')) return 'pdf-export';
                    if (id.includes('node_modules/html2canvas')) return 'pdf-renderer';
                    if (id.includes('node_modules/jspdf')) return 'pdf-core';
                    if (id.includes('node_modules/dompurify')) return 'pdf-sanitizer';
                },
            },
        },
    },
})
