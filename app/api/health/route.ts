// SQUELETTE P2 (tests rouges) : signature définitive, réponse volontairement fausse. Remplacé après la
// pose du verrou (docs/lots/module-17.md, critères P2-1 à P2-7).

/** Route de santé : `?probe=live` (vivacité) ou disponibilité par défaut. */
export async function GET(request: Request): Promise<Response> {
  void request;
  return new Response('squelette', { status: 418 }); // volontairement faux
}
