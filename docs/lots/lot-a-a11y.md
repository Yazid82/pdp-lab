# Lot A : arbre d'accessibilité du header et du fil d'Ariane (écart 8, partiel)

Source : docs/revue-visuelle-pdp.md, écart 8. Décision D1 : on fait l'écart 8 **sans** toucher au « ▾ ».
Branche : `module-15-lot-a`, dans son propre worktree. Fusion en 2e position (après C, avant B).

## Valeur
Un lecteur d'écran sait quel panneau le bouton « Produits » ouvre. Il ne lit plus les « › » du fil
d'Ariane comme du contenu, et il entend le nombre d'articles du panier quand ce nombre apparaît.

## Périmètre : ces fichiers, rien d'autre
- `shared/ui/MegaMenuToggle.tsx`
- `shared/ui/MegaMenuToggle.test.tsx`
- `features/product/components/Breadcrumb.tsx`
- `features/product/components/Breadcrumb.test.tsx` (nouveau)
- `shared/ui/CartCount.tsx`
- `shared/ui/CartCount.test.tsx`

Si un critère semble demander un autre fichier, arrête-toi et signale-le. N'élargis pas le périmètre.

## Hors lot
- Le « ▾ » dans le nom du bouton : `e2e/contenu.spec.ts:50` (filet verrouillé) cherche le nom `Produits ▾`.
- `shared/ui/Header.tsx`, `components/Header.tsx` (accueil, pages/), `styles/globals.css`,
  `data/translations-fr.json`, `scripts/generate-data.mjs`.
- `parcours/accessibilite.spec.ts` et tout autre test existant hors de la liste ci-dessus.
- Le panier comme lien ou bouton : il n'y a pas de page panier.
- Le lien d'évitement (écart 5) : tour suivant.

## Critères
1. **A1, aria-controls, menu fermé** : le bouton du méga-menu porte `aria-controls` égal à l'`id` du
   panneau. Le panneau existe dans le DOM avec `hidden`, et `aria-expanded="false"`.
2. **A2, aria-controls, menu ouvert** : après un clic, `aria-expanded="true"`, le panneau n'est plus
   `hidden`, et `aria-controls` pointe toujours vers le même `id`.
3. **A3, id stable** : l'`id` vient de `useId()` dans l'îlot (aucune prop ajoutée, `Header.tsx` inchangé).
   Il est identique au rendu serveur et après l'hydratation : aucun avertissement d'hydratation.
4. **A4, deux instances** : deux `MegaMenuToggle` rendus côte à côte ont deux `id` différents.
5. **A5, nom inchangé** : le nom accessible du bouton reste exactement `Produits ▾`. Le comportement
   Échap (fermeture, focus rendu au bouton) ne change pas.
6. **A6, séparateurs** : chaque « › » du fil d'Ariane est dans un élément `aria-hidden="true"`. Le texte
   accessible du `nav` « Fil d’Ariane » ne contient plus « › ». Le rendu visuel ne change pas (même
   caractère, mêmes espaces).
7. **A7, fil d'Ariane sans catégorie** : avec `path=[]`, il n'y a que le lien Accueil et aucun séparateur.
8. **A8, panier, rendu serveur** : le HTML serveur contient seulement le libellé « Panier », sans
   nombre (FONC-13, CACHE-4 inchangés). L'élément porte `role="status"`, présent dès ce rendu.
9. **A9, panier, après le montage** : avec le cookie `cartCount=3`, l'élément `role="status"` contient
   « Panier (3) ». Avec un cookie invalide (`abc`, `-1`, `1.5`), il contient « Panier (0) » (comportement
   actuel conservé).
10. **A10, axe** : aucune nouvelle violation axe. Ce critère est vérifié par l'utilisateur
    (`npm run e2e:tests`), pas dans le worktree.

## Tests attendus (vitest, jsdom)
- `MegaMenuToggle.test.tsx` : A1, A2, A4, A5. A3 se teste par `renderToString` : l'`id` présent et
  égal à `aria-controls`.
- `Breadcrumb.test.tsx` (nouveau, à côté du composant) : A6 (texte accessible sans « › », séparateurs
  `aria-hidden`) et A7.
- `CartCount.test.tsx` : A8 (ajouter le `role` au test serveur existant, qui reste vert) et A9.
- Les tests existants ne sont ni supprimés ni affaiblis.
- Chaque nouveau test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.

## Vérifications
- Autorisées dans le worktree : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- **Interdites (D2)** : `npm run e2e:tests`, `npm run e2e`, `npm run check`, `npm run measure`,
  `npm run measure:gate`, `npm run dev`, `npm start` et toute commande qui ouvre un port (3000 et 3100
  sont partagés entre les worktrees). L'utilisateur les lance lui-même, en série, après le lot.

## Règle D4
`docs/progress.md` et `docs/architecture.md` sont interdits aux agents des lots. L'utilisateur les met
à jour après chaque fusion. Ce qu'il faudrait y changer va dans le rapport de fin de lot.

## Fin de lot
Commit sur la branche du lot, puis `npm run review:diff`, puis le relecteur. Rapport : fichiers modifiés,
commandes lancées et leur résultat, ce qui n'est pas testé, doutes.
