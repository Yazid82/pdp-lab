# Conventions

## Nommage
- Composants : `PascalCase.tsx`. Fonctions et variables : `camelCase`. Un composant exporté par fichier ; les petits composants internes peuvent rester dans le même fichier.
- Tests à côté du fichier testé : `Foo.test.tsx`, `totals.test.ts`.

## Formulaires et erreurs
- Validation par zod côté serveur ; même schéma réutilisé côté client si utile.
- Les actions renvoient `{ ok: true, ... }` ou `{ ok: false, error: 'CODE' }`, jamais une exception vers l'UI.
- Erreur de validation : `{ ok: false, error: 'VALIDATION', fieldErrors: { 'qty': 'message', ... } }`, un message par champ, avec le chemin zod du champ joint par des points. `fieldErrors` n'existe qu'avec `VALIDATION`.
- Erreurs de champ associées au champ (`aria-describedby`), erreur globale annoncée (`aria-live`).

## Accessibilité
- Libellé visible pour chaque champ, navigation complète au clavier, focus visible.
- Pas de `div` cliquable : un lien (`Link`) ou un bouton.

## Organisation (code migré)
- app/ : routes fines, elles assemblent les features.
- features/product/domain/ : logique pure, sans React ni Next, avec tests.
- features/product/server/ : accès au backend et server actions, `import 'server-only'` en tête.
- features/product/components/ : UI.
- shared/ : ui, i18n, http.

## Serveur / client
- Server Component par défaut. 'use client' uniquement sur un îlot interactif, le plus bas possible.
- Props d'un îlot client : seulement les champs qu'il utilise (jamais l'objet produit entier).
- Jamais au client : secrets, données internes produit (coût, marge, payload ERP), IP, données d'un autre utilisateur.
- Traductions : lues côté serveur ; un îlot client reçoit seulement ses textes en props.
- Pas de nouveau Redux dans le code migré. L'ancien store reste pour pages/ jusqu'à la suppression.
- Statuts (notFound, redirect) décidés avant le premier Suspense.

## Vérifiées par ESLint (module 11)
- Dans app/ : navigation par `next/navigation`, jamais `next/router`.
- Dans un layout de app/ : ni `cookies()` ni `headers()`.
- Pas de cast `as any`, nulle part.
- Dans un fichier 'use server' : chaque fonction exportée appelle `requireUser()` en tête. Une exception se déclare dans eslint.config.mjs (option `allow`), jamais par un commentaire eslint-disable.

## Tests
- Sélecteurs par rôle ou par libellé (getByRole, getByLabel) ; getByText pour du texte statique.
- data-testid seulement s'il n'existe ni rôle ni libellé. Jamais par classe CSS.
- On ne simule pas le domaine : on teste les vraies fonctions.
- Unitaires à côté du fichier (Foo.test.ts) ; filets Playwright dans e2e/.
- Les filets e2e ne se modifient jamais pendant la migration.
- Chaque nouveau test est prouvé : on casse volontairement le comportement qu'il vérifie, on le voit échouer, on annule la casse, on le voit repasser, puis `git diff` confirme que le code applicatif est revenu à l'identique. Chaque test doit avoir été vu rouge au moins une fois.

## Store Redux
- Le store, ses reducers et ses sélecteurs ne changent pas pendant la migration.
- Côté app/ : même store, sous un <Provider> client dans le layout.
- Préchargement : uniquement les slices de la liste blanche (à définir dans la spec).
  Toute nouvelle slice préchargée doit être justifiée.
- Pas de nouvelle slice pour du code migré : une donnée lue seulement par un Server Component reste sur le serveur.
