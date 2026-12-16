# Avancement
État (2026-12-16) : migration terminée (50/50 critères), bascule faite ; la PDP `/fr/produit/[slug]/[code]` est servie par `app/`. Modules 10 (mutation, verrou des tests) et 11 (CI bloquante, ESLint) clos ; branches `ci-bloquante` et `lint-sans-contournement` fusionnées (PR #1, #3).
Lot livraison offerte (branche `lot-livraison-offerte`, commitée, **non poussée**) : message sous le prix selon prix HT × quantité (seuil 100,00 €), anonyme et connecté ; rien sans prix ou si non vendable. Voir docs/architecture.md, « Livraison offerte ».
- Commits : tests rouges (`e26af36`), correction U+00A0 des tests (`f25a088`), code (`feat(livraison)`).
- `npm run check` vert (205 unitaires, payload RSC 33,6 Ko anonyme / 33,7 Ko C1-C2, aucune fuite) ; `e2e` 28/28, `e2e:after` 15/15, `e2e:tests` 16/16 ; mutation 98,73 % (`freeShipping.ts` 100 %).
- Non vérifié : rendu réel sur votre serveur 3000 (`npm run measure`) ; la CI GitHub (rien de poussé) ; gitleaks en local.
Décisions (2026-12-15) :
- Message en `role="status"`, sans attribut `aria-live` (filet erreurs-panier) ; quantité invalide → zone vide ; 100,00 € pile → offerte.
- Format `Intl` fr-FR (U+00A0 avant €) ; tests corrigés en ce sens, verrou levé pour cette seule correction.
- Commande refusée par un hook alors que l'action est autorisée : la découper en commandes simples, sans demander, et le signaler (CLAUDE.md).
- Rappels : dépendances accordées (Testing Library, jsdom, axe, Stryker, fast-check) ; `e2e/` figé, nouveaux e2e dans `parcours/` ; chaque test prouvé (rouge, annulation, vert, `git diff` propre) ; exceptions ESLint seulement dans `eslint.config.mjs`.
Tickets à venir :
- Format du prix : le prix affiche « 313.99 € » (point) alors que le message de livraison est en fr-FR (« 12,50 € ») ; à harmoniser (les filets attendent le point).
- Filet erreurs-panier (`e2e/after-migration/erreurs-panier.spec.ts:22`) : `[aria-live]` + `.first()` prendrait toute autre zone live non vide placée avant l'erreur ; à cibler précisément.
- Rendre `sellable` et `shippingLabels` obligatoires dans `PriceBlock` et `AddToCart` (modifier les anciens tests, avec l'accord de l'utilisateur).
- Hook protect-tests : faux positif quand une commande mélange une écriture sur un fichier de production et un chemin de test en lecture.
À surveiller : pas de `Vary: Cookie` (CDN) ; `/api/login` ne contrôle pas `back` (S6) ; `lib/http.ts` construit l'URL depuis `Host` (S1) ; `requireUser()` n'existe pas encore.
