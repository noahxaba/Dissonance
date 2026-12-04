# Site « Dissonance » (Parliament vs Public)

Site statique (HTML, CSS, JavaScript), sans serveur ni installation. Il s'ouvre en double-cliquant sur `index.html`, et Vercel le met en ligne tel quel.

## Les fichiers, et lequel modifier

| Je veux changer… | Fichier | Où |
|---|---|---|
| Un texte, un titre, un bouton | `content.js` | tout le fichier, une phrase par ligne |
| Les couleurs, les polices, les arrondis | `styles.css` | le bloc `:root` tout en haut |
| Les chiffres de la carte | `data.js` | une ligne par pays, thème et période |
| Les règles du verdict (seuils) | `data.js` | bloc `rules` |
| Le registre des données | `data.js` | bloc `register` |
| La logique | `app.js` | normalement jamais |
| Les contours de la carte | `map-shapes.js` | jamais (fichier généré) |

Règle d'or : on ne touche qu'à ce qui est **entre guillemets** ou aux **nombres**. On garde les virgules en fin de ligne.

### Exemples

- **Changer l'orange en rouge brique** : dans `styles.css`, remplace `--misrepresented: #e8833a;` par `--misrepresented: #c4532d;`. Les codes couleur se choisissent sur https://htmlcolorcodes.com.
- **Changer la police des titres** : choisis une police sur https://fonts.google.com, remplace `Source+Serif+4` dans `index.html` (ligne `fonts.googleapis.com`) et `"Source Serif 4"` dans `--font-title` de `styles.css`.
- **Changer le grand titre** : dans `content.js`, modifie `title:` dans le bloc `hero`.
- **Mettre de vrais chiffres** : dans `data.js`, remplace les nombres d'une ligne et mets `simulated: false`. Quand plus aucune ligne n'est simulée, les badges « Simulated » disparaissent tout seuls.

## Voir le site sur ton ordinateur

Double-clique sur `web/index.html`. Pour voir la version téléphone dans Chrome : clic droit, Inspecter, puis l'icône téléphone en haut à gauche du panneau.

## Mettre en ligne avec Vercel (une seule fois)

1. Va sur https://vercel.com et clique **Sign Up**, puis **Continue with GitHub**.
2. Clique **Add New…** puis **Project**.
3. Dans la liste, trouve `hickathon-team57` et clique **Import**. S'il n'apparaît pas, clique **Adjust GitHub App Permissions** et autorise ce dépôt.
4. **Root Directory** : clique **Edit** et choisis `web`.
5. **Framework Preset** : `Other`. Ne remplis rien d'autre (pas de commande de build).
6. Clique **Deploy**. Une minute plus tard, tu as une adresse du type `hickathon-team57.vercel.app`.
7. Pour une adresse plus jolie : **Settings**, **Domains**, puis modifie le nom en `dissonance.vercel.app` (ou `dissonance-eu.vercel.app`) si libre.

Ensuite, **chaque modification fusionnée sur `main` est remise en ligne automatiquement**. Chaque pull request reçoit aussi une adresse de prévisualisation, pratique pour tester avant de fusionner.

## Pour le pitch

- Le lien `https://TON-ADRESSE.vercel.app/?try` ouvre directement le cas Royaume-Uni, immigration. C'est ce lien qu'il faut mettre dans le QR code (n'importe quel générateur de QR code gratuit convient).
- Teste le QR code avec deux téléphones différents (iPhone et Android) avant le pitch.
