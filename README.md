# training-app
App for tracking workouts and food

An offline web app for the iPhone home screen: plan your week, log strength, running, swimming, CrossFit and food, and see your progress. Everything you log stays on your phone; nothing personal is in this repository.

- `docs/` is the finished app, served by GitHub Pages
- `src/` is the source: `app.js` (logic), `view.html` (screens), `main.js` (saving, backup, timers)
- `npm install`, then `npm run build` makes `docs/` again
- `npm test` needs Playwright

Fonts: Barlow and Barlow Condensed (SIL Open Font License).

Food list: Dutch Food Composition Database, NEVO-online version 2025/9.0, National Institute for Public Health and the Environment (RIVM). License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `tools/nevo.py` makes `docs/foods.json` from it and lists the changes. Scanned products come from [Open Food Facts](https://openfoodfacts.org) (ODbL).

Google Calendar: `tools/calendar.gs` runs in your own Google account (script.google.com) as a web app. Its link is a secret key; it is pasted into the app on the phone and is never stored in this repository.
