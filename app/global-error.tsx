'use client';
import ErrorScreen from '@/shared/ui/ErrorScreen';

// Erreur dans le layout racine (module 18, O2) : remplace tout le document, d'où ses propres <html> et
// <body>. Seuls le digest et reset passent à l'écran, jamais error.message ni la pile (D2).
type Props = { error: Error & { digest?: string }; reset: () => void };

export default function GlobalError({ error, reset }: Props) {
  return (
    <html lang="fr">
      <body>
        <title>Erreur — PDP Lab</title>
        <ErrorScreen digest={error.digest} onRetry={reset} />
      </body>
    </html>
  );
}
