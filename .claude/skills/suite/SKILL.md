---
name: suite
description: Fait avancer la migration de la PDP vers App Router d'une étape, selon la méthode du projet (cadrage, spec, lots, filets, lots de code). À utiliser quand l'utilisateur tape /suite, dit « continue », « étape suivante » ou « on avance ».
---
 
# Orchestrateur de la migration PDP
 
Tu fais avancer le projet d'UNE étape à la fois. L'utilisateur ne rédige pas de prompt :
c'est toi qui appliques la méthode ci-dessous. Lui ne fait que décider et valider.
 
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
 
Une seule étape par invocation. Pour l'étape 5 : un seul lot par invocation.
 
## 3. Comment faire chaque étape
 
### Étapes 1 à 3 (documents)
- Travaille comme en mode plan : lis, analyse, n'écris que le document de l'étape.
- Chaque affirmation porte un tag : [Code] fichier:ligne · [Mesure] · [PO, date] ·
  [Décision, date] · [Conv] · [Tech] · [Hypothèse]. Ne jamais affirmer sans source.
- Spec : contrat de page, critères numérotés (un critère = un comportement testable),
  server action, ce qui part au client, états d'interface, filets, dépendances,
  risques acceptés, hors périmètre.
- Découpage : squelette d'abord, risque d'abord (le lot 1 est l'investigation D1 :
  peut-on servir une page App Router dynamique en Cache-Control public sans cookie ?).
  Un lot se relit en 20 minutes : moins d'une journée, environ 10 fichiers, 2 à 5 critères.
  Au-delà, découpe ; ne fusionne jamais des critères pour rester sous la limite.
  Deux lots en parallèle seulement s'ils ne touchent aucun fichier commun.
- Avant d'écrire : si une décision ou une contradiction bloque, pose la question
  (AskUserQuestion, 2 à 4 options, ta recommandation en premier avec sa raison).
 
### Étape 4 (filets)
- Playwright, URL de base en variable (PDP_BASE). Filets de la spec §7.
- Ils doivent être VERTS sur l'ancienne page avant d'être commités.
  Ceux qui ne peuvent l'être qu'après migration vont dans `e2e/after-migration/`.
- Le serveur : demande à l'utilisateur de lancer `npm run build && npm start` dans un
  autre terminal ; ne lance jamais `npm start` toi-même.
 
### Étape 5 (un lot de code)
1. Annonce le lot (numéro, critères, fichiers) et attends un OK.
2. Tests du lot d'abord s'il en faut ; ils doivent être rouges.
3. Code. Interdit : modifier les filets `e2e/` ou la spec. Si un filet semble faux,
   arrête-toi et explique.
4. Vérifie : `npm run build`, les tests du lot, les filets, `npm run measure` si le lot
   touche à ce qui part au client.
5. Résume : fichiers modifiés, commandes et résultats, ce qui n'est pas testé, doutes.
 
## 4. Les arrêts obligatoires (toujours demander, jamais décider seul)
 
- Une décision métier ou d'architecture non tranchée dans la spec.
- Une contradiction entre deux documents (spec, README, conventions, CLAUDE.md).
- Une nouvelle dépendance non listée en D5 de la spec.
- Un filet rouge que tu ne sais pas expliquer.
- Avant chaque commit : propose le message, attends l'accord.
 
## 5. Fin de chaque invocation
 
1. Mets à jour `docs/progress.md` (état courant, 20 lignes max, remplace le contenu).
2. Termine par trois lignes :
   - **Fait :** ce que tu as produit ;
   - **À valider par toi :** la ou les décisions à prendre, ou « rien » ;
   - **Prochaine étape :** ce que fera le prochain `/suite`.
 
