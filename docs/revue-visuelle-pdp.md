# Revue visuelle de la PDP (module 13)

Revue du 2026-12-16 sur `/fr/produit/[slug]/[code]`, build de production, trois cas (anonyme, client C1,
produit en rupture G140804413) et trois largeurs (375, 768 et 1280 px). Captures et mesures brutes :
`.visual-review/` (non versionné).

| # | Écart | Gravité / décision | Lot |
|---|-------|--------------------|-----|
| 1 | Débordement horizontal à 375 px : page de 550 px, titre coupé, vignettes 5 et 6 hors écran. | Bloquant | V1, corrigé |
| 2 | Débordement de 40 px à 768 px : colonne droite écrasée, bouton panier et titre coupés. | Bloquant | V1, corrigé |
| 3 | À 375 px, les vignettes hors écran prennent le focus clavier et font défiler la page. | Bloquant | V1, corrigé |
| 4 | Produit en rupture avec « Livraison offerte ». | [PO, 16/12] on garde, le produit reste commandable ; ticket à revoir | — |
| 5 | Pas de lien d'évitement (15 tabulations jusqu'au panier). | Ticket | — |
| 6 | Texte alternatif « Vue 1 » au lieu du nom du produit. | Ticket : demande de modifier le filet FONC-7 (`e2e/contenu.spec.ts`), hors de ce lot | — |
| 7 | Style du focus par défaut, peu visible sur le bandeau et sur le bouton orange. | Ticket | — |
| 8 | Arbre d'accessibilité : « ▾ » dans le nom du bouton du menu, pas d'`aria-controls`, séparateurs lus dans le fil d'Ariane, panier en texte simple. | Ticket | — |
| 9 | Cibles tactiles de moins de 24 px (fil d'Ariane, pied de page). | Ticket | — |
| 10 | À 375 px, libellé « Quantité » mal aligné et « Se connecter » sur 3 lignes. | À corriger | V1, corrigé |

## Lots

- **V0** : images locales générées par `scripts/generate-data.mjs` (picsum est bloqué par le navigateur limité à localhost).
- **V1** (TDD) : tests de mise en page dans `parcours/` (375, 768, 1280 px × 3 cas), puis correction des écarts 1, 2, 3 et 10.
  Critère ajouté : bouton « Ajouter au panier » visible sans défiler à 375 × 667, images chargées.
  Moyen autorisé : réduire la hauteur de l'image principale sur mobile ; l'ordre des blocs ne change pas [PO, 16/12].
- **V2** : captures de référence (`toHaveScreenshot`), générées sous Linux dans l'image Docker Playwright, comme dans la CI.

## Constat après V0 (2026-12-16)

Avec les images locales chargées, la page ne déborde plus à 375 ni à 768 px. Les écarts 1 à 3 ne
réapparaissent que si les images sont **en erreur** (cas de la revue : picsum bloqué) : page de 550 px à
375 et de 809 px à 768, titre et bouton coupés. Les tests de V1 couvrent donc les deux situations
(`parcours/mise-en-page.spec.ts`, variante « images en erreur » par `page.route(...).abort()`).
Le libellé « Quantité » est décalé de 8,5 px à toutes les largeurs (texte en haut d'une boîte étirée),
et « Produits ▾ » passe aussi sur 2 lignes à 375 px, comme « Se connecter » sur 3.

## Correction V1 (2026-12-16)

`styles/globals.css` (bloc « Module 13, lot V1 ») et `shared/ui/MegaMenuToggle.tsx` :
colonnes de la PDP compressibles (`minmax(0, 1fr)`, `min-width: 0`), titre `overflow-wrap: anywhere`,
vignettes en grille de 6 colonnes compressibles, libellé centré sur le champ (`align-items: center`),
header qui passe à la ligne entre ses éléments (jamais dans un lien) avec le méga-menu ancré sous le
header (`top: 100%`) ; sur mobile, image principale limitée à 200 px de haut et marges resserrées,
sans changer l'ordre des blocs [PO, 16/12]. `parcours/mise-en-page.spec.ts` : 90/90.

## V2 (2026-12-16)

Tests et CI commités (`parcours/visuel/`, job `visual`, workflow `visuel-references.yml`) ; références à
générer par la CI puis à commiter. Preuve de casse faite par l'utilisateur dans la CI.
