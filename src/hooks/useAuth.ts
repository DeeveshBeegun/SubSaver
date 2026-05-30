// src/hooks/useAuth.ts
//
// Auth state now lives in a shared context (src/contexts/AuthContext.tsx) so a
// single Firebase listener is used app-wide and profile changes (e.g. premium
// upgrades) propagate to every screen. This re-export keeps existing
// `useAuth` import paths working.

export { useAuth } from '../contexts/AuthContext';
