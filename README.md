# Prem Raichura | Backend Developer Portfolio ✨

### [🚀 Live Demo Here!](https://prem-raichura.vercel.app/)

<!-- Badges for quick info -->
[![Built With React](https://img.shields.io/badge/Built%20With-React-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Styled With TailwindCSS](https://img.shields.io/badge/Styled%20With-TailwindCSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

---

The personal site of **Prem Raichura**: a resume laid out as one sheet of paper, made to be read quickly by a recruiter.

---

## 🌟 Design

-   **The sheet:** all of the resume is on one ivory sheet on a charcoal desk. The name crosses its upper edge.
-   **Entries open in place:** a click shows the details and dims the rest; Escape closes them.
-   **Side tabs:** jump to a section and mark the one being read. On phones they become a row at the bottom.
-   **Lively motion:** the letters of the name drop in, drift while scrolling and move away from the mouse. Visitors who ask their device for less motion see everything without movement.
-   **Two typefaces:** IBM Plex Mono for the name and titles, Newsreader for the text. Both are served from this site.

---

## 🛠️ Tech Stack

-   **Frontend:** `React` with `Vite`
-   **Styling:** `Tailwind CSS` for the reset and utilities, plain CSS with shared tokens for the design
-   **Motion:** CSS animations and small React hooks, no animation library
-   **Content:** the PortOS admin, through two `Vercel` functions
-   **Tests:** `Vitest`

---

## 🗂️ Project Structure

The records, their order, dates, links, skills and resume file come from the [PortOS admin](https://github.com/prem-raichura/Portfolio.admin). Edit them there and the site updates by itself.

- **The star in the admin decides what is shown**: projects, papers, experience, awards and certificates without a star stay off the page.
- **Short texts** written for this page are in `src/content/resume.js`. A record without a short text shows its admin text.

```
api/                  Server functions, run by Vercel
  _lib/portos.js      Talks to PortOS and keeps the API key private
  portfolio.js        GET /api/portfolio: all content
  track.js            POST /api/track: click analytics
public/               Files served as they are (icons, link preview, sitemap, robots.txt)
src/
  content/            Texts written for this page
  lib/                Turns the PortOS data into the sections of the page
  sections/           Intro, Contact, EntrySection (experience to education), Skills
  components/         Name, Sheet, SideTabs, Entry, Footer and links
  hooks/              Loading, scroll position, letters and row entrances
  services/           Calls to /api
  styles/             tokens.css holds every colour, font and size; one file per area
tests/                Tests for the functions in api/ and for lib/
```

The browser calls `/api`, `/api` calls PortOS with the key, and the key never reaches the browser.

---

## 🚀 Getting Started (Local Development)

Follow these steps to get a local copy of this project up and running on your machine.

### Prerequisites

Ensure you have [Node.js 24](https://nodejs.org/en/) (which includes `npm`) installed on your system.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/prem-raichura/Portfolio.git
    cd Portfolio
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Add your PortOS API key** (from the PortOS admin, under API Keys):
    ```bash
    cp .env.example .env.local   # then open .env.local and paste the key
    ```
4.  **Start the site:**
    ```bash
    npm run dev
    ```
    Your portfolio will now be accessible in your browser at `http://localhost:5173`.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site and the `api/` functions locally |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site locally |
| `npm run lint` | Checks the code for mistakes |
| `npm test` | Runs the tests |

---

## 🌐 Deployment

This project is deployed using Vercel, ensuring seamless updates with every push to the `main` branch.
Every other branch gets its own test link.

Set `PORTOS_API_KEY` under **Project Settings > Environment Variables** in Vercel, for both Preview and Production, then redeploy.

-   **Live Site:** [prem-raichura.vercel.app](https://prem-raichura.vercel.app/)

---

## 🙋‍♂️ Author

**Prem Raichura**

Connect with me and explore more of my work:

-   **LinkedIn:** [https://www.linkedin.com/in/prem-raichura](https://www.linkedin.com/in/prem-raichura)
-   **ORCID:** [https://orcid.org/0009-0000-4289-1276](https://orcid.org/0009-0000-4289-1276)
