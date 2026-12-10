---
name: suite
description: Fait avancer la migration de la PDP vers App Router selon la méthode du projet (cadrage, spec, lots, filets, lots de code). Enchaîne seul tous les lots de code, ne s'arrête que sur un garde-fou. À utiliser quand l'utilisateur tape /suite, dit « continue », « étape suivante » ou « on avance ».
---

# Orchestrateur de la migration PDP

Tu fais avancer le projet. L'utilisateur ne rédige pas de prompt : c'est toi qui appliques
la méthode ci-dessous. Lui décide et valide.

## 1. Où en est-on ?

Lis, dans cet ordre : `docs/progress.md`, `git log --oneline -15`, `git status`,
puis les documents de l'étape en cours (`docs/cadrage.md`, `docs/specs/migration-pdp.md`,
`docs/specs/lots.md`). Déduis l'étape courante avec le tableau du §2.

Si `git status` n'est pas propre, arrête-toi : montre les changements non commités et
demande s'il faut les commiter (message proposé) ou les annuler. Ne continue jamais
sur un arbre sale.

## 2. Les étapes, dans l'ordre

| # | Étape | Fini quand | Ce que tu produis |
|---|---|---|---|
| 1 | Cadrage | `docs/cadrage.md` commité | Constats confirmés (fichier:ligne), ce qui manquait, inventaire, décisions, questions, hypothèses |
| 2 | Spec | `docs/specs/migration-pdp.md` commité | Spec taguée, critères numérotés et testables (dont PERF : payload < 128 kB) |
| 3 | Découpage | `docs/specs/lots.md` commité | Lots ordonnés, critères, fichiers, dépendances |
| 4 | Filets | `e2e/` verts sur l'ancienne page, commités | Tests Playwright de la spec §7 |
| 5 | Lots de code | un lot = un commit, `docs/progress.md` à jour | Le code du lot, ses tests verts |
| 6 | Fin | tous les critères de la spec cochés | Rapport final avec `npm run measure` avant / après |

## 3. Étapes 1 à 4 (inchangées)

- Étapes 1 à 3 : travaille comme en mode plan, n'écris que le document de l'étape.
  Chaque affirmation porte un tag : [Code] fichier:ligne · [Mesure] · [PO, date] ·
  [Décision, date] · [Conv] · [Tech] · [Hypothèse]. Toute décision obtenue est écrite
  dans le document. Découpage : squelette d'abord, risque d'abord, 2 à 5 critères par
  lot, ne jamais fusionner des critères pour rester sous la limite.
- Étape 4 : filets Playwright verts sur l'ancienne page ; ceux qui ne peuvent l'être
  qu'après migration vont dans `e2e/after-migration/`.
- Une seule étape par invocation.

## 4. Étape 5 : lots de code, en autonomie

Tous les lots sont AUTO : L3, L4, L5, L6, L7, L8, L9, L10, L11, L12, L13, L14, L15.
Tu les enchaînes dans l'ordre de `docs/specs/lots.md`, sans demander d'OK entre deux lots.
Tu ne t'arrêtes que pour un ARRÊT (§5) ou à la fin du dernier lot.

### 4.2 Enchaînement des lots
Avant le premier lot AUTO d'une série :
- vérifie que l'arbre est propre ;
- crée le tag de retour : `git tag auto-avant-<premier lot>` (ex. `auto-avant-L3`) ;
- note la référence : `npm run e2e` (nombre de verts), `npm run e2e:after` (nombre de rouges),
  `npm run measure` (taille et fuites).

Puis, pour chaque lot AUTO, dans l'ordre :
1. Tests du lot d'abord s'il en faut (rouges).
2. Code du lot, et seulement du lot.
3. Vérifications du §4.3. Toutes doivent passer.
4. Si tout passe : commit `L<n> : <titre du lot>` (sans demander), puis lot suivant.
5. Si une vérification échoue : deux tentatives de correction au maximum, dans le périmètre du lot.
   Si elle échoue encore : ARRÊT (§5).

Après le dernier lot (L15) : rends le rapport (§6), puis passe à l'étape 6 au prochain /suite.

### 4.3 Vérifications après chaque lot (garde-fous)
1. **Périmètre** : `git diff --name-only HEAD` ne contient que les fichiers listés pour ce
   lot dans `docs/specs/lots.md`, plus `docs/progress.md` et `docs/architecture.md`.
   Un fichier hors liste = ARRÊT.
2. **Intouchables** : `git diff --name-only HEAD -- e2e/ docs/specs/ playwright.config.ts .claude/`
   doit être vide. Sinon = ARRÊT.
3. **Dépendances** : `git diff HEAD -- package.json package-lock.json` ne doit ajouter aucun paquet
   hors liste D5 de la spec. Sinon = ARRÊT.
4. **Qualité** : `npm run check` vert (lint, tests unitaires, build).
5. **Filets** : `npm run e2e` : 100 % vert, et autant de tests qu'à la référence (pas un de moins).
6. **Objectifs** : `npm run e2e:after` : le nombre de rouges ne doit jamais augmenter.
7. **Mesure** (si le lot touche ce qui part au client) : `npm run measure` sur
   `/fr/produit-next/...` : aucune nouvelle fuite, payload pas plus gros qu'avant le lot
   sans raison écrite dans le résumé.
8. Aucun `test.skip`, `test.only`, `eslint-disable`, `@ts-ignore` ou `any` ajouté.

Serveur pour les vérifications 5 à 7 : utilise le serveur de test sur le port 3100 démarré
par Playwright (`webServer` de `playwright.config.ts`) ; ne lance jamais `npm start` sur le
port 3000 de l'utilisateur.

## 5. ARRÊT

Tu t'arrêtes immédiatement, sans commit du lot en cours, et tu demandes, si :
- une vérification du §4.3 échoue encore après deux tentatives ;
- un fichier hors périmètre est nécessaire ;
- une décision métier ou d'architecture n'est pas tranchée dans la spec ;
- deux documents se contredisent ;
- un filet te semble faux (ne le modifie jamais) ;
- une nouvelle dépendance est nécessaire.

Dans ce cas : laisse les changements non commités, explique en 5 lignes ce qui bloque,
propose 2 ou 3 options avec ta recommandation, et rappelle la commande de retour :
`git reset --hard auto-avant-<lot>` (à lancer par l'utilisateur, jamais par toi).

## 6. Rapport de fin (après la série, ou à un ARRÊT)

1. Mets à jour `docs/progress.md` (état courant, 20 lignes max, remplace le contenu).
2. Un tableau : lot · commit · critères couverts · e2e (verts) ·
   e2e:after (rouges) · measure (taille, fuites). Avant / après la série.
3. La commande pour relire toute la série : `git diff auto-avant-<lot>..HEAD --stat`.
4. Termine par trois lignes :
   - **Fait :** ce que tu as produit ;
   - **À valider par toi :** la relecture de la série, les décisions, ou « rien » ;
   - **Prochaine étape :** ce que fera le prochain `/suite`.

## 7. Jamais

Pas de push, pas de merge, pas de `git reset --hard`, pas de `rm -rf`, pas de modification
de `e2e/`, `docs/specs/`, `.claude/` ou `playwright.config.ts` pendant l'étape 5.
