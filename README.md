# Prem Raichura

My portfolio: a resume laid out as one sheet of paper, made to be read quickly.

**[prem-raichura.vercel.app](https://prem-raichura.vercel.app)**

[![The top of the site: the name crosses the edge of an ivory sheet on a charcoal desk](docs/screenshot.png)](https://prem-raichura.vercel.app)

## What it does

- **Reads like a resume.** Experience, research, projects, awards, certificates, education and skills are on one page.
- **Links to the work.** Projects open their live site and code, papers open their publication, and most awards and certificates open a post, an event page or the certificate itself.
- **Opens in place.** A click on an entry shows its details and dims the rest. Escape closes it.
- **Moves with purpose.** The letters of the name drop in, drift while scrolling and step away from the mouse. Visitors who ask their device for less motion get a still page.
- **Works everywhere.** Side tabs become a row at the bottom on phones, and everything can be reached with the keyboard.

## Where the content comes from

The content lives in [PortOS](https://github.com/prem-raichura/Portfolio.admin), my portfolio admin. An edit there shows up on the site without a new release.

- **The star decides.** Projects, papers, experience, awards and certificates appear only when they have a star in the admin.
- **Short texts** for this page are in `src/content/resume.js`. A record without one shows its text from the admin.

```
Browser  ->  /api (Vercel functions, add the key)  ->  PortOS
```

The PortOS key stays on the server and never reaches the browser.

## Built with

| Part | Tools |
|---|---|
| Page | React 19, Vite 7 |
| Style | Plain CSS with shared tokens, Tailwind CSS for the reset and utilities |
| Type | IBM Plex Mono and Newsreader, served from the site itself |
| Motion | CSS and small React hooks, no animation library |
| Server | Two Vercel functions |
| Checks | ESLint, Vitest, GitHub Actions |

## Run it locally

You need [Node.js 24](https://nodejs.org) and a PortOS API key (in the admin, under **API Keys**).

```bash
git clone https://github.com/prem-raichura/Portfolio.git
cd Portfolio
npm install
cp .env.example .env.local   # open .env.local and paste the key
npm run dev                  # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site and the `api/` functions |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run lint` | Checks the code for mistakes |
| `npm test` | Runs the tests |

## Project structure

```
api/                  Server functions, run by Vercel
  _lib/portos.js      Talks to PortOS and keeps the key private
  portfolio.js        GET /api/portfolio: all content
  track.js            POST /api/track: click analytics
public/               Icons, link preview, sitemap, robots.txt
src/
  content/            Texts written for this page
  lib/                Turns the PortOS data into the sections of the page
  sections/           Intro, Contact, EntrySection, Skills
  components/         Name, Sheet, SideTabs, Entry, Footer and links
  hooks/              Loading, scroll position, letters and row entrances
  services/           Calls to /api
  styles/             tokens.css holds every colour, font and size
tests/                Tests for api/ and lib/
```

## Deployment

Vercel publishes every push to `main`. Every other branch gets its own test link.

Set `PORTOS_API_KEY` in Vercel under **Settings > Environment Variables**, for both Production and Preview.

## Contact

[premraichura7@gmail.com](mailto:premraichura7@gmail.com) | [LinkedIn](https://www.linkedin.com/in/prem-raichura) | [Google Scholar](https://scholar.google.com/citations?user=-nfY-p8AAAAJ) | [ORCID](https://orcid.org/0009-0000-4289-1276)
