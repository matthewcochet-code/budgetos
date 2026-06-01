// scripts/generate-icons.js
// Exécuter avec : node scripts/generate-icons.js
// Nécessite : npm install canvas (séparément, pas dans package.json)

// Si vous n'avez pas canvas, utilisez ce service en ligne :
// https://maskable.app/editor → uploadez un logo 512x512 → téléchargez toutes les tailles
// Ou https://favicon.io → créez depuis du texte "B" avec couleur #2563eb

// Alternative simple : créez manuellement les icônes dans public/icons/
// avec n'importe quel outil de design (Canva, Figma, etc.)
// Tailles requises : 72, 96, 128, 144, 152, 192, 384, 512

console.log(`
Pour générer les icônes PWA :

Option 1 (Recommandée) :
  1. Allez sur https://favicon.io/favicon-generator/
  2. Texte : "B", Fond : #2563eb, Texte : blanc
  3. Téléchargez et placez les fichiers dans /public/icons/
  
Option 2 :
  1. Allez sur https://maskable.app/editor
  2. Uploadez votre logo
  3. Exportez toutes les tailles
  4. Placez dans /public/icons/

L'app fonctionne sans les icônes - elles sont juste nécessaires pour l'installation PWA.
`)
