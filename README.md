# PDP Lab — exercice du module 8
 
Une fiche produit (PDP) en **Pages Router**, construite exprès avec les mêmes habitudes que le code de Rubix :
`getInitialProps` dans `_app`, un gros store Redux sérialisé en entier, un prix connecté chargé côté client,
une page anonyme mise en cache par le CDN, du tracking basé sur `Router.events`.
 
Elle contient **au moins 6 défauts** qu'on retrouve chez Rubix. Le but de l'exercice : les trouver,
puis migrer la PDP vers **App Router** en les corrigeant, avec l'agent, sans rien casser.
 
## Lancer
 
```bash
npm install
npm run build && npm start        # mesurer sur un build de prod, pas en dev
```
 
- Accueil : http://localhost:3000
- Une PDP : http://localhost:3000/fr/produit/coffret-coupe-moteur-pompe-1/G140804400
- Se connecter comme client B2B (prix personnalisé) : bouton dans le header, ou `/api/login?customer=C1` (ou `C2`)
- Produit inconnu (404) : http://localhost:3000/fr/produit/x/NOPE
- Mauvais slug (302) : http://localhost:3000/fr/produit/x/G140804400
 
## Mesurer
 
```bash
npm run measure                                   # PDP anonyme
npm run measure -- --cookie "customerId=C1"       # PDP connectée
```
 
Le script affiche le statut, le Cache-Control, le TTFB médian, la taille du HTML, la taille de `__NEXT_DATA__`
par slice (Pages Router) ou du payload RSC (App Router), et détecte les fuites connues dans le HTML.
Il fonctionne avant ET après la migration : c'est ta mesure de référence.
 
## L'exercice
 
### Partie A — Comprendre et mesurer (sans l'agent, 30 min)
1. Lance `npm run measure` en anonyme et en connecté. Note les chiffres.
2. Lis `pages/_app.tsx`, `lib/store.ts`, `lib/initApp.ts` et la PDP `pages/fr/produit/[slug]/[code].tsx`.
3. Liste toi-même les défauts que tu vois, **avant** de demander à l'agent.
 
### Partie B — Préparer avec l'agent (flux des modules 6 et 7)
1. Commit de l'état de départ (`git init && git add -A && git commit -m "départ"`).
2. Écris un `CLAUDE.md` court et un `.claude/settings.json` (module 5).
3. Cadrage + inventaire par l'agent, en mode plan : même méthode que pour Rubix.
4. Spec taguée de la migration, puis découpage en lots (squelette d'abord, risque d'abord).
5. **Filets d'abord**, sur la page actuelle : statuts HTTP (200, 404, 302), `<h1>` et prix dans le HTML,
   ajout au panier, événements `product_loaded` et `add_to_cart`, absence de fuites. Playwright conseillé.
 
### Partie C — Migrer (module 8 complet)
1. **Route temporaire** : la PDP passe dans `app/` sur une autre URL d'abord
   (la même URL ne peut pas exister dans `pages/` et `app/`). Bascule de l'URL et suppression de l'ancienne page à la fin.
2. **Frontière serveur / client** : Server Components par défaut, `'use client'` le plus bas possible
   (galerie, quantité, bouton panier). Ne passer aux îlots que les champs dont ils ont besoin.
3. **`import 'server-only'`** en tête de tout ce qui ne doit jamais partir au navigateur
   (accès au backend, secrets). Si un composant client l'importe, le build casse.
4. **Streaming** : prix connecté dans un `Suspense` côté serveur ; 404 et redirection décidés **avant** le premier `Suspense`.
5. **Organisation par fonctionnalité** :
   ```
   app/fr/produit/[slug]/[code]/page.tsx   route fine : elle assemble la feature
   features/product/
     domain/        logique pure, sans React (calcul du prix affiché, disponibilité) + tests
     server/        accès au backend ('server-only'), actions.ts
     components/    UI ; 'use client' seulement sur les îlots interactifs
   shared/          ui/, i18n, http
   ```
6. **Server action sécurisée** : l'ajout au panier devient une server action (`features/product/server/actions.ts`).
   Elle peut être appelée par n'importe qui avec un POST, donc elle fait elle-même :
   - **validation** de l'entrée (format du code produit, quantité entière entre 1 et 999) ;
   - **identification** : qui appelle (cookie de session, anonyme accepté) ;
   - **autorisation** : le produit existe (sinon `NOT_FOUND`) ; aucune autre règle (voir la spec, Q3) ;
   - une réponse typée selon docs/conventions.md : `{ ok: true } | { ok: false, error: 'VALIDATION', fieldErrors } | { ok: false, error: 'NOT_FOUND' }`, sans détail interne.
7. **Règle de lint** (`no-restricted-imports`) :
   - `features/**/components/**` ne peut pas importer `features/**/server/**` ;
   - `features/**/domain/**` ne peut importer ni `react`, ni `next/*`, ni `server/**`.
   Vérifie qu'un import interdit fait bien échouer `npm run lint`.
 
### Critères de réussite
- Tous les filets de la partie B verts **sans les avoir modifiés**.
- Payload envoyé au client sur la PDP **< 128 kB** (contre ~640 kB au départ).
- `npm run measure` n'affiche **aucune fuite**, en anonyme comme en connecté.
- Aucun prix personnalisé dans une réponse `public` mise en cache.
- Un deuxième client (`C2`) ne voit jamais le prix de `C1`.
- La server action refuse une quantité de 0, de -5, de 1.5 ou un code produit inconnu (test à écrire).
- Un import interdit (composant → server, domaine → react) fait échouer le lint.
- `npm run build` casse si un composant client importe un fichier `server-only` (à vérifier une fois exprès, puis annuler).
 
