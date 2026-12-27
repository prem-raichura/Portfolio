# Prem Raichura | Backend Developer Portfolio ✨

### [🚀 Live Demo Here!](https://prem-raichura.vercel.app/)

<!-- Badges for quick info -->
[![Built With React](https://img.shields.io/badge/Built%20With-React-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Styled With TailwindCSS](https://img.shields.io/badge/Styled%20With-TailwindCSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Animated With Framer Motion](https://img.shields.io/badge/Animated%20With-Framer%20Motion-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)

---

A modern, highly interactive, and visually striking personal portfolio for **Prem Raichura**, a Backend Developer passionate about architecting robust systems, optimizing performance, and integrating cutting-edge AI/ML solutions. This project is a showcase of advanced frontend development, 3D graphics, and intuitive UI/UX, built to leave a lasting impression.

---

## 🌟 Spotlight Features & Design Philosophy

-   **🌌 Dynamic 3D Hero:** An interactive, multi-faceted 3D Icosahedron powered by **React Three Fiber (R3F)** and custom shaders, symbolizing complex data structures and the depth of backend systems.
-   **✨ Fluid Micro-Animations:** Seamless, physics-based transitions and scroll-triggered reveals throughout the site, crafted with **Framer Motion** for a buttery-smooth user experience.
-   **🤖 Intelligent About Section:** Features a unique **holographic code terminal** that displays rotating, insightful developer quotes with a subtle 3D tilt effect, blending tech aesthetic with personality.
-   **📜 Integrated Timeline:** A elegantly designed timeline showcasing both **professional projects** and impactful **research publications**, demonstrating a balanced profile of practical application and academic contribution.
-   **✍️ Personalized Typography:** Blends the bespoke `Caveat` handwritten font for a distinctive personal touch in headlines with the clean, modern `Satoshi` for main content, creating a unique visual identity.
-   **📱 Fully Responsive:** Impeccable layout and performance across all devices, from mobile phones to large desktop displays.

---

## 🛠️ Tech Stack & Tools

-   **Frontend Framework:** `React.js` (with `Vite` for blazing fast development)
-   **Styling:** `Tailwind CSS` for utility-first, atomic CSS
-   **Animations:** `Framer Motion` for declarative, powerful animations
-   **3D Graphics:** `Three.js` via `@react-three/fiber` and `@react-three/drei`
-   **Icons:** `Lucide React`
-   **Deployment:** `Vercel` for continuous integration and effortless hosting

---

## 🗂️ Project Structure

All content (projects, papers, awards, experience, skills, links and resume) comes from the [PortOS admin](https://github.com/prem-raichura/Portfolio.admin). Edit it there and the site updates by itself.

```
api/                  Server functions, run by Vercel
  _lib/portos.js      Talks to PortOS and keeps the API key private
  portfolio.js        GET /api/portfolio: all content
  track.js            POST /api/track: click analytics
public/               Files served as they are (logo, sitemap, robots.txt)
src/
  sections/           Hero, About, Skills, Projects, Experience, Achievements, Contact
  components/         Building blocks: layout, canvas (3D), skills, projects, achievements
  context/, hooks/    Loads the content once and shares it with every section
  services/           Calls to /api
  lib/                Turns the PortOS data into what the sections need
tests/                Tests for the functions in api/ and the data mapping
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
