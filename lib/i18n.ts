import { useSelector } from 'react-redux';
import type { RootState } from './store';
export function useT() {
  const tr = useSelector((s: RootState) => s.config.lang.translations);
  return (key: string) => tr[key] ?? key; // clé manquante : on affiche la clé, sans erreur
}
