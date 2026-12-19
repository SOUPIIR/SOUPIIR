# SOUPIIR

## Fonctionnement des tags Vimeo

* Tag libre pour faire les regroupements par page
* Catégories reconnues par le script Vimeo : `categorie: ads`, `categorie: music`, `categorie: short` (sans accent). Les autres tags simples créent des groupes.
* Tag `photo:xxxx` et `video:xxxx` pour faire les regroupements dans des galleries

## Portfolio

Le Showcase Vimeo fournit l’ordre de départ et le dépôt ajoute la campagne QoQa. Les exceptions éditoriales sont définies par adresse de projet dans `orderedWorks` de `_scripts/portfolio_search.cjs`. Elles s’appliquent à l’accueil, à l’index et aux rubriques, sans modifier Vimeo. La showreel est gérée séparément. Ne pas ajouter séparément ses déclinaisons à la grille. Pour chaque projet, vérifier catégorie, miniature, lecture et diffusion autorisée avant publication.

Le site utilise Jekyll 3.9 avec un plugin local, Python 3 et Node.js 20 ou supérieur (aucun paquet npm à installer). Le build normal génère les pages historiques puis `_plugins/portfolio.rb` appelle `_scripts/publish_portfolio.py`. Celui-ci assemble `_portfolio/` dans `_site` et maintient les routes des films, groupes et catégories. Les ZIP de médias ne sont pas publiés. Les pages hors portfolio restent indépendantes.

Pour enrichir un projet, garder son identifiant `loop` et son numéro `n` liés aux mêmes médias, ajouter ses contenus dans `_portfolio/work.js` et ses fichiers dans une nouvelle archive à chemins relatifs sous `_portfolio/packs`. Ne jamais y déposer de documents internes, fichiers privés ou secrets. Prévoir une boucle muette et une affiche légère. Pour remplacer une vignette, changer le nom de fichier dans `cover`, préciser sa largeur native dans `coverWidth` et livrer le même nom dans `grid/`, `preview/2/card/` (736 px) et `preview/2/strip/` (320 px). Les films principaux restent chez Vimeo. Tester les anciens liens et contrôler le poids de la sortie avant envoi.

Le rendu HTML et les données structurées des pages publiques utilisent `_scripts/portfolio_search.cjs`, aussi inclus dans la navigation du site. Les textes viennent de `_portfolio/work.js`. Pour référencer un nouveau film prioritaire, vérifier l’autorisation de diffusion du projet, puis ajouter la date de mise en ligne vérifiée dans `uploads` sous l’identifiant de sa vidéo principale. Le plan du site est reconstruit à partir des seules adresses canoniques du portfolio. Les anciennes adresses restent valides.

La mesure d’audience est agrégée par mois et projet. En cas de nouveau projet, mettre à jour les identifiants autorisés dans le compteur et dans `_portfolio/audience.js`. Les autres identifiants sont comptés dans `other`. Utiliser `?qa=1` pour démarrer une session de test sans comptage.

## Development

```bash
bundle exec jekyll serve --livereload
```

```bash
ffmpeg -i "$file" -vcodec libx264 -crf 28 -preset veryfast -movflags +faststart "$output" -y
```