// Écran d'erreur commun à app/fr/produit/error.tsx et app/global-error.tsx (module 18, O2).
// Il ne reçoit jamais l'erreur : seulement son digest (la « référence », qui fait le lien avec la ligne
// request.error du serveur) et la fonction « Réessayer ». Le message de l'erreur ne peut donc pas
// s'afficher. Pas de 'use client' ici : il n'est importé que par ces deux îlots.
// Textes en français en dur, comme not-found.tsx (îlot client, sans getT) : ticket T6.

export type ErrorScreenProps = {
  /** Digest posé par Next sur l'erreur serveur, absent pour une erreur née côté navigateur. */
  digest?: string;
  onRetry: () => void;
};

export default function ErrorScreen({ digest, onRetry }: ErrorScreenProps) {
  return (
    <main className="container">
      <div role="alert">
        <h1>Une erreur est survenue</h1>
        <p>La page n’a pas pu s’afficher. Réessayez dans un instant.</p>
        {digest && <p className="small">Référence : {digest}</p>}
      </div>
      <button type="button" onClick={onRetry}>
        Réessayer
      </button>
    </main>
  );
}
