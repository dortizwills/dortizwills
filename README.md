# dortizwills.com

Portfolio site for Daniel Ortiz-Wills, live at https://dortizwills.com.

## Stack

- Vite, React and TypeScript
- Tailwind CSS and shadcn-ui
- Supabase edge function for the contact form
- Hosted on Vercel; every push to `main` deploys to production

## Run it locally

Requires Node.js 22 or later.

```sh
git clone https://github.com/dortizwills/dortizwills.git
cd dortizwills
npm install
npm run dev
```

The dev server runs at http://localhost:8080.

## Project layout

- `src/pages` holds one component per page and case study
- `src/data/workProjects.ts` is the shared list of portfolio projects
- `public/media` and `public/lovable-uploads` hold images, videos and PDFs served as-is
- `src/assets/*.asset.json` files point to images in `public/media`
- `afterhours` is a separate app deployed on Render; see `render.yaml`
- `native/room-scan` is the iOS room-scanning plugin used by the Capacitor app
