# Lot C : validation de `/api/login` (S6)

Source : docs/progress.md, « À surveiller : `/api/login` ne contrôle pas `back` (S6) ». Décisions D1 et D3.
Branche : `module-15-lot-c`, dans son propre worktree. Fusion en **1re** position.

## Valeur
Un lien forgé `/api/login?back=//site-externe` ne peut plus servir de redirection ouverte. Un
`customer` forgé (`C1; Domain=…`) ne peut plus injecter d'attributs dans `Set-Cookie`. Toute entrée
passe par un schéma zod (règle du projet).

## Périmètre : ces fichiers, rien d'autre
- `pages/api/login.ts` : il ne garde que le branchement HTTP (lire la query, appliquer la réponse).
- `shared/http/login.ts` (nouveau) : schéma zod et fonction pure qui décide de la réponse.
- `shared/http/login.test.ts` (nouveau) : tests vitest. `pages/` n'est pas dans l'include de vitest,
  d'où la logique dans `shared/`.

`shared/http/backPath.ts` (`safeBackPath`) est importé, pas modifié. Si un critère semble demander un
autre fichier, arrête-toi et signale-le.

## Hors lot
- `shared/http/backPath.ts`, `middleware.ts`, `shared/ui/Header.tsx`, `components/Header.tsx`.
- `vitest.config.ts` (config partagée).
- `lib/http.ts` (S1, `Host`), `Vary: Cookie`, `requireUser()` : d'autres tickets.
- La méthode HTTP (GET ou autre) : comportement actuel conservé.
- Aucune nouvelle dépendance : zod est déjà installé.

## Forme attendue (indicative)
`loginResponse(query)` reçoit la query brute (`Record<string, string | string[] | undefined>`) et
renvoie `{ status: 302, location, setCookie }` ou `{ status: 400 }`. Elle n'a pas d'effet de bord. Le
handler applique le résultat. Pas de `any`, pas de `@ts-ignore`.

## Critères
1. **C1, connexion C1** : `?customer=C1&back=/fr/produit/x/G1` → 302 vers `/fr/produit/x/G1`, avec
   `Set-Cookie: customerId=C1; Path=/; HttpOnly; SameSite=Lax` (valeur actuelle conservée).
2. **C2, connexion C2** : `?customer=C2` → 302, cookie `customerId=C2`, mêmes attributs.
3. **C3, client absent** : pas de `customer` et pas de `logout` → C1 par défaut (comportement actuel
   conservé), 302.
4. **C4, déconnexion** : `?logout=1&back=/fr/…` → 302 vers `back`, avec
   `Set-Cookie: customerId=; Path=/; Max-Age=0`.
5. **C5, déconnexion prioritaire** : `?logout=1&customer=C3` → déconnexion (C4). `customer` est ignoré
   quand `logout` est présent : on ne renvoie pas de 400 sur une déconnexion.
6. **C6, client inconnu** : `?customer=C3` → **400, sans `Set-Cookie`** (D3).
7. **C7, injection** : `?customer=C1;%20Domain=evil` (ou `C1%0D%0A…`) → 400, sans `Set-Cookie`.
8. **C8, client vide** : `?customer=` → 400, sans `Set-Cookie`.
9. **C9, client répété** : `?customer=C1&customer=C2` (tableau) → 400, sans `Set-Cookie`.
10. **C10, retour absent** : pas de `back` → 302 vers `/`.
11. **C11, retour externe** : `back` = `//evil.example`, `/\evil.example`, `https://evil.example` ou
    `evil` → 302 vers `/` (`safeBackPath`, D3), avec le cookie posé normalement.
12. **C12, retour répété** : `back` en tableau → 302 vers `/`.
13. **C13, 400 avant le retour** : client invalide et `back` externe en même temps → 400 (aucune redirection).

## Tests attendus (vitest, `shared/http/login.test.ts`)
- Un test par critère, de C1 à C13, sur la fonction pure : statut, `location` et `setCookie`, ou leur absence.
- Le handler `pages/api/login.ts` n'est pas testé unitairement : il est vérifié par l'utilisateur
  (`npm run e2e:tests`, qui passe par le lien de connexion du header).
- Chaque test est prouvé : casse volontaire → rouge, annulation → vert, `git diff` propre.

## Vérifications
- Autorisées dans le worktree : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- **Interdites (D2)** : `npm run e2e:tests`, `npm run e2e`, `npm run check`, `npm run measure`,
  `npm run measure:gate`, `npm run dev`, `npm start` et toute commande qui ouvre un port (3000 et 3100
  sont partagés entre les worktrees). L'utilisateur les lance lui-même, en série.

## Règle D4
`docs/progress.md` et `docs/architecture.md` sont interdits aux agents des lots. L'utilisateur les met
à jour après chaque fusion. À signaler dans le rapport : la nouvelle forme `shared/http/login.ts` est à
ajouter dans architecture.md, et S6 est à retirer de « À surveiller ».

## Fin de lot
Commit sur la branche du lot, puis `npm run review:diff`, puis le relecteur. Rapport : fichiers modifiés,
commandes lancées et leur résultat, ce qui n'est pas testé, doutes.
