# Lot B : focus visible et cibles tactiles (écarts 7 et 9)

Source : docs/revue-visuelle-pdp.md, écarts 7 et 9 (décision D1).
Branche : `module-15-lot-b`, dans son propre worktree. Fusion en **dernier** (après C et A), puis
régénération des captures de référence.

## Valeur
Un utilisateur au clavier voit où est le focus, y compris sur le bandeau bleu foncé et sur le bouton
orange. Sur mobile, les liens du fil d'Ariane et du pied de page se touchent sans erreur.

## Périmètre : ces fichiers, rien d'autre
- `styles/globals.css`
- `parcours/focus-cibles.spec.ts` (nouveau)

Si un critère semble demander un autre fichier, arrête-toi et signale-le. N'élargis pas le périmètre.

## Hors lot
- Les composants (`shared/ui/*`, `features/product/components/*`) : le lot A les modifie en parallèle.
- `parcours/visuel/__references__/*.png` : ils sont régénérés **après la fusion** par le workflow
  `visuel-references.yml` (Linux, CI), jamais dans le worktree ni sur un Mac.
- `parcours/mise-en-page.spec.ts`, `parcours/accessibilite.spec.ts` et tout test existant : on les lit,
  on ne les modifie pas.
- `parcours/parcours.config.ts`, `playwright.config.ts`.
- Le lien d'évitement (écart 5) : tour suivant.

## Critères
1. **B1, focus dans le header** : au clavier (`:focus-visible`), le logo, le bouton « Produits ▾ » et
   le lien de connexion ont un contour d'au moins 2 px, avec un contraste d'au moins 3:1 sur le fond
   du header (`#0b2e59`).
2. **B2, focus sur le bouton orange** : « Ajouter au panier » (`#f5a623`) a un contour d'au moins 2 px,
   avec un contraste d'au moins 3:1 sur le fond orange et sur le fond de la page.
3. **B3, focus ailleurs** : les liens du contenu, du fil d'Ariane et du pied de page, les vignettes et
   le champ Quantité ont aussi un contour visible d'au moins 2 px au clavier (contraste ≥ 3:1 sur leur fond).
4. **B4, souris** : un clic à la souris n'affiche pas ce contour (`:focus-visible`, pas `:focus`).
5. **B5, fil d'Ariane** : à 375, 768 et 1280 px, chaque lien du fil d'Ariane mesure au moins 24 px
   de haut et de large (boîte cliquable).
6. **B6, pied de page** : à 375, 768 et 1280 px, chaque lien du pied de page mesure au moins 24 px de
   haut, et les liens voisins ne se chevauchent pas.
7. **B7, pas de régression de mise en page** : MEP-1 à MEP-6 restent verts aux 3 largeurs et dans les
   3 cas, images chargées ou en erreur. Pas de débordement horizontal à 375 px.
8. **B8, axe** : aucune nouvelle violation axe. B7 et B8 sont vérifiés par l'utilisateur
   (`npm run e2e:tests`), pas dans le worktree.

## Tests attendus (Playwright, `parcours/focus-cibles.spec.ts`)
- B1 à B3 : Tab jusqu'à l'élément, puis lecture de `getComputedStyle` (`outline-style` ≠ `none`,
  `outline-width` ≥ 2 px). Le contraste est calculé dans le test à partir de `outline-color` et de la
  couleur du fond.
- B4 : clic sur le bouton, puis `outline-style` égal à `none`, ou contour absent.
- B5, B6 : `boundingBox()` de chaque lien aux 3 largeurs (`test.describe` par largeur), comme le fait
  `mise-en-page.spec.ts`.
- Réutiliser `e2e/helpers.ts` (`pdpUrl`, `waitReady`) en import, sans le modifier.
- Ce fichier ne peut pas être lancé dans le worktree (D2). L'agent l'écrit, vérifie qu'il compile
  (`npm run typecheck`, `npm run lint`) et indique dans son rapport les casses volontaires à faire pour
  la preuve rouge puis verte. L'utilisateur lance la preuve.

## Vérifications
- Autorisées dans le worktree : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- **Interdites (D2)** : `npm run e2e:tests`, `npm run e2e`, `npm run e2e:visuel`, `npm run check`,
  `npm run measure`, `npm run measure:gate`, `npm run dev`, `npm start` et toute commande qui ouvre un
  port (3000 et 3100 sont partagés entre les worktrees). L'utilisateur les lance lui-même, en série.

## Règle D4
`docs/progress.md` et `docs/architecture.md` sont interdits aux agents des lots. L'utilisateur les met
à jour après chaque fusion. Ce qu'il faudrait y changer va dans le rapport de fin de lot.

## Fin de lot
Commit sur la branche du lot, puis `npm run review:diff`, puis le relecteur. Rapport : fichiers modifiés,
commandes lancées et leur résultat, ce qui n'est pas testé (au minimum : tout le Playwright), doutes,
et le rappel « captures à régénérer après fusion ».
