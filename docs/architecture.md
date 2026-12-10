# Architecture
État actuel : Pages Router, store Redux global sérialisé, données chargées dans getInitialProps (_app et page).
Cible : App Router, Server Components par défaut, features/product/{domain,server,components}.

## Filets e2e (Playwright)
- `playwright.config.ts` : projets `filets` (`e2e/`, sauf `after-migration/`) et `after-migration`. Scripts `npm run e2e` et `npm run e2e:after`.
- Base testée : `PDP_BASE` (défaut `http://localhost:3000/fr/produit` ; nouvelle page : `…/fr/produit-next`). Le serveur est lancé à la main.
- `e2e/helpers.ts` : outils communs. Un fichier `*.spec.ts` par thème, et chaque test commence par l'identifiant de son critère (`STAT-1 : …`).
- Sélecteurs : par rôle, libellé ou texte, jamais par classe CSS. Un `data-testid` n'est ajouté que si aucun rôle ni libellé n'est possible. Contrat que la nouvelle page doit respecter :
  - rôles et libellés : champ libellé « Quantité », bouton « Ajouter au panier », bouton « Produits ▾ » ; méga-menu = `banner` › `navigation` › 8 `list` de 5 `link` ; footer = `contentinfo` › 6 `list` de 4 `link` et le texte « Mentions légales » ; image principale = la seule `img` nommée « Vue n » (les vignettes ont `alt=""`) ; header (`banner`) : « Bonjour <nom> », liens « Se déconnecter » et « Se connecter (client test) » ; erreur globale = `main` › élément `[aria-live]` ; erreur de champ = l'élément pointé par l'`aria-describedby` du champ Quantité.
  - `data-testid` : `price` (bloc prix) et `cart-count` (compteur panier), déjà présents ; `gallery-thumb` (chaque bouton vignette : un bouton sans nom accessible) dans `components/product/Gallery.tsx`, et `recommendations` (la liste des recommandations : une `section` sans nom accessible) dans `components/product/Recommendations.tsx`. Ces deux-là ont été ajoutés à l'étape 4.
- Signaux d'attente : `page_view` dans `window.dataLayer` signale que la page est hydratée, `product_loaded` que le prix est prêt. Un échec d'ajout est simulé en coupant les requêtes POST.
- Les filets ne se modifient jamais pendant la migration [CLAUDE.md].
