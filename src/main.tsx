import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.tsx'
import { bindAuthQueryCache } from './shared/auth/authQueryCache'

const queryClient = new QueryClient()
const unbindAuthQueryCache = bindAuthQueryCache(queryClient)
if (import.meta.hot) import.meta.hot.dispose(unbindAuthQueryCache)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
