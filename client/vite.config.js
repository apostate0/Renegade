import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000
  },
  publicDir: '../public',
  define: {
    'process.env.VITE_SUPABASE_URL': JSON.stringify('https://virpmgroiyuzhimiqaqf.supabase.co'),
    'process.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZpcnBtZ3JvaXl1emhpbWlxYXFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NTM5MTAsImV4cCI6MjA3NTMyOTkxMH0.wSN8fnDyR57CnpxhTDchhp2xdyyVouq_u24iGJ3NHCk')
  }
})
