// Écran d'erreur commun à app/fr/produit/error.tsx et app/global-error.tsx (module 18, O2).
// Il ne reçoit jamais l'erreur : seulement son digest (la « référence », qui fait le lien avec la ligne
// request.error du serveur) et la fonction « Réessayer ». Le message de l'erreur ne peut donc pas
// s'afficher. Pas de 'use client' ici : il n'est importé que par ces deux îlots.

export type ErrorScreenProps = {
  /** Digest posé par Next sur l'erreur serveur, absent pour une erreur née côté navigateur. */
  digest?: string;
  onRetry: () => void;
};

export default function ErrorScreen({ digest, onRetry }: ErrorScreenProps) {
  // SQUELETTE (O2, test rouge) : n'affiche rien.
  void digest;
  void onRetry;
  return null;
}
