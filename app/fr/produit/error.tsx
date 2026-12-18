'use client';
import ErrorScreen from '@/shared/ui/ErrorScreen';

// Erreur de rendu sous app/fr/produit (module 18, O2) : le layout (StoreProvider, Footer) est gardé.
// Seuls le digest et reset passent à l'écran, jamais error.message ni la pile (D2).
type Props = { error: Error & { digest?: string }; reset: () => void };

export default function ProductError({ error, reset }: Props) {
  return <ErrorScreen digest={error.digest} onRetry={reset} />;
}
