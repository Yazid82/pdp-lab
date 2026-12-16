# Revue visuelle de la PDP (module 13)

Revue du 2026-12-16 sur `/fr/produit/[slug]/[code]`, build de production, trois cas (anonyme, client C1,
produit en rupture G140804413) et trois largeurs (375, 768 et 1280 px). Captures et mesures brutes :
`.visual-review/` (non versionné).

| # | Écart | Gravité / décision | Lot |
|---|-------|--------------------|-----|
| 1 | Débordement horizontal à 375 px : page de 550 px, titre coupé, vignettes 5 et 6 hors écran. | Bloquant | V1 |
| 2 | Débordement de 40 px à 768 px : colonne droite écrasée, bouton panier et titre coupés. | Bloquant | V1 |
| 3 | À 375 px, les vignettes hors écran prennent le focus clavier et font défiler la page. | Bloquant | V1 |
| 4 | Produit en rupture avec « Livraison offerte ». | [PO, 16/12] on garde, le produit reste commandable ; ticket à revoir | — |
| 5 | Pas de lien d'évitement (15 tabulations jusqu'au panier). | Ticket | — |
| 6 | Texte alternatif « Vue 1 » au lieu du nom du produit. | Ticket : demande de modifier le filet FONC-7 (`e2e/contenu.spec.ts`), hors de ce lot | — |
| 7 | Style du focus par défaut, peu visible sur le bandeau et sur le bouton orange. | Ticket | — |
| 8 | Arbre d'accessibilité : « ▾ » dans le nom du bouton du menu, pas d'`aria-controls`, séparateurs lus dans le fil d'Ariane, panier en texte simple. | Ticket | — |
| 9 | Cibles tactiles de moins de 24 px (fil d'Ariane, pied de page). | Ticket | — |
| 10 | À 375 px, libellé « Quantité » mal aligné et « Se connecter » sur 3 lignes. | À corriger | V1 |

## Lots

- **V0** : images locales générées par `scripts/generate-data.mjs` (picsum est bloqué par le navigateur limité à localhost).
- **V1** (TDD) : tests de mise en page dans `parcours/` (375, 768, 1280 px × 3 cas), puis correction des écarts 1, 2, 3 et 10.
  Critère ajouté : bouton « Ajouter au panier » visible sans défiler à 375 × 667, images chargées.
  Moyen autorisé : réduire la hauteur de l'image principale sur mobile ; l'ordre des blocs ne change pas [PO, 16/12].
- **V2** : captures de référence (`toHaveScreenshot`), générées sous Linux dans l'image Docker Playwright, comme dans la CI.
