# PRO Apps

Suite d’ingénierie plasturgie, simulation 3D, méthodologie & flux industriels, gestion de projets, suivi de candidatures & planning unifié (PWA + synchronisation Cloud Firebase).

## Installation locale

```bash
npm install
npm run dev
```

L'application démarre sur `http://localhost:3000`.

### Variables d'environnement

Copiez `.env.example` vers `.env` si vous utilisez le serveur Express local avec l'analyse IA Gemini :

```env
GEMINI_API_KEY="votre_cle_api"
APP_URL="http://localhost:3000"
```

## Build & vérification

```bash
npm run lint
npm run build
```

## Publication sur un nouveau dépôt GitHub

1. Créez un nouveau dépôt vide sur GitHub (ex. `PRO-Apps`).
2. Initialisez Git et poussez le projet :

```bash
git init
git branch -M main
git add .
git commit -m "Initial commit - PRO Apps V1.4"
git remote add origin https://github.com/<votre-compte>/<votre-depot>.git
git push -u origin main
```

3. Dans GitHub → **Settings → Pages → Source**, sélectionnez **GitHub Actions** : le workflow `.github/workflows/deploy.yml` déploiera automatiquement l'application avec le bon `VITE_BASE_PATH`.
4. Si vous utilisez la connexion Google / Firebase Cloud sur votre domaine `*.github.io`, pensez à ajouter votre domaine GitHub Pages dans **Firebase Console → Authentication → Settings → Authorized domains**.
