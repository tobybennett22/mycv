# Toby Bennett portfolio

Space-themed professional portfolio for Toby Bennett. The public site is a Vite + Three.js page. Project cards load from Cloud Firestore. An admin page at `/admin.html` uses Firebase Auth.

Live site: [https://my-business-1350.web.app](https://my-business-1350.web.app)

Firebase project: `my-business-1350`

## Local development

```bash
npm install
npm run dev
```

```bash
npm run lint
npm test
npm run build
npm run serve
```

## What is in this repo

- `index.html`, `main.js`, `scene.js`, `style.css`: public portfolio
- `admin.html`, `admin.js`: project manager
- `firestore.rules`, `storage.rules`, `firebase.json`: Firebase security and hosting config
- `public/`: compressed textures, portrait, Open Graph image, favicon

`dist/` and `.firebase/` are build/cache output and should stay out of git.

## Security notes

- The Firebase web `apiKey` in `config.js` is a public client identifier. It is not a service-account key.
- Admin protection is meant to be enforced by Firebase Auth **and** Firestore/Storage rules. Hiding the admin UI is not enough.
- `firestore.rules` currently allowlists `tobybennett22@gmail.com`. Confirm that address, then deploy the rules. Until those rules are deployed, the live project keeps whatever rules are already in Firebase.
- Do not commit service-account JSON, private keys, or admin passwords.

### Deploy rules (manual)

This repository does not deploy automatically.

```bash
npx -y firebase-tools@latest login
npx -y firebase-tools@latest use my-business-1350
npx -y firebase-tools@latest deploy --only firestore:rules,storage
```

Review the prototype rules before deploying.

## Content Toby still needs to fill in

Search the repo for `TODO(Toby)`:

- Short about/bio
- Skills beyond the technologies used on this site
- Extra contact details, if wanted
- Confirm featured project roles and descriptions for:
  - https://vicocaregroup.co.uk
  - https://keep-left-6445.apps.grok.bot
  - https://bespoketimberprofiles.web.app
- Confirm the admin Google account email

Do not invent employers, qualifications, testimonials, or stats.

## Hosting

The site is built for Firebase Hosting (`firebase.json` publishes `dist/`). Deploy only when you intend to update production.
