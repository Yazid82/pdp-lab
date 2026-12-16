# Avancement
État (2026-12-16) : migration terminée (50/50 critères), bascule faite, PDP servie par `app/`. Modules 10, 11 et lot livraison offerte fusionnés (PR #1, #3, #4).
Module 13, correction visuelle (branche `lot-correction-visuelle`, non poussée). Écarts : docs/revue-visuelle-pdp.md.
- V0 fait (`bcc40a1`) : 120 PNG locaux `public/img/produits`, générés par `scripts/generate-data.mjs` ; plus de picsum. `npm run check` vert (payload 33,5 Ko), e2e 28/28, e2e:after 15/15, e2e:tests 16/16.
- V1 fait : tests `29b2239` (validés, verrouillés), correction `1397f9e` (CSS + méga-menu ancré sous le header). `npm run check` vert, e2e 28/28, e2e:after 15/15, e2e:tests 106/106 (dont mise-en-page 90/90).
- V2 commité (tests, sans références) : `parcours/visuel/` (9 captures, sautées hors Linux), job CI `visual` (conteneur `playwright:v1.65.2-noble`), workflow `visuel-references.yml`, script `e2e:visuel`, `testIgnore` dans parcours.config.ts. Aucun masque (captures stables au pixel près).
- Reste (utilisateur) : pousser, ouvrir la PR, label `visuel-references`, commiter les 9 PNG de l'artefact dans `parcours/visuel/__references__/` ; preuve de casse dans la CI. Le job `visual` est rouge tant que les références manquent.
Décisions :
- [PO, 16/12] écart 4 : message de livraison gardé sur un produit en rupture (commandable) ; ticket à revoir.
- [PO, 16/12] V1 : on peut réduire la hauteur de l'image principale sur mobile, pas changer l'ordre des blocs.
- Rappels : `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; commande refusée mais action autorisée → la découper, le signaler.
Tickets à venir :
- Écart 4 (rupture + livraison offerte, à revoir) ; écart 5 (lien d'évitement) ; écart 6 (alt = nom du produit, demande de modifier FONC-7) ; écart 7 (style du focus) ; écart 8 (arbre d'accessibilité : « ▾ », aria-controls, séparateurs du fil d'Ariane, panier) ; écart 9 (cibles tactiles < 24 px).
- Format du prix « 313.99 € » (point) vs fr-FR du message de livraison ; les filets attendent le point.
- Filet erreurs-panier (`e2e/after-migration/erreurs-panier.spec.ts:22`) : `[aria-live]` + `.first()` à cibler précisément.
- Hook protect-tests : faux positif quand une commande mêle écriture en production et lecture d'un chemin de test.
À surveiller : pas de `Vary: Cookie` ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
