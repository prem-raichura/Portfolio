// Texts written for this page. Everything else (records, order, dates, links, skills and
// the resume file) comes from the PortOS admin. Records are matched by their admin slug.
// A record without an entry here still shows up, with its admin text.

export const NAME = "Prem Raichura";
export const ROLE = "Machine Learning and Full-Stack Developer in Gandhinagar, India.";

export const SECTIONS = [
  { id: "experience", label: "Experience" },
  { id: "research", label: "Research" },
  { id: "projects", label: "Projects" },
  { id: "awards", label: "Awards" },
  { id: "certificates", label: "Certificates" },
  { id: "education", label: "Education" },
  { id: "skills", label: "Skills" },
];

// The first text. Each part replaces one admin text; as soon as that field is edited in
// the admin (Profile), the admin text is shown instead.
export const FIRST_TEXT = {
  headline: {
    replaces: "Machine Learning and Full-Stack Developer",
    text: "A Backend Developer Architecting Robust Systems.",
  },
  bio: {
    replaces: "I build machine learning systems for real-world detection",
    text: `I'm a developer who enjoys building things with code — especially when it involves algorithms, creativity, and real-world problem solving.

I thrive on turning complex challenges into smooth, clean user interfaces and robust backend systems.`,
  },
};

export const EXPERIENCE = {
  "research-outreach-committee-member": "",
  "devops--backend-developer-intern":
    "A sixteen-week project: a small custom ERP system built from open-source tools. I compared ERPNext, Odoo and Dolibarr, then deployed ERPNext on Ubuntu with Docker and MariaDB, and set up HR, attendance, shifts, automatic notifications and role-based access.",
  "research-cell-member": "Three IEEE papers and two grants so far.",
};

export const PAPERS = {
  "securesamvaad-a-multimodal-fusion-approach-for-real-time-telecom-fraud-detection": {
    title: "SecureSamvaad",
    venue: "CICON 2026",
    firstAuthor: true,
    summary: "Detects scam calls by reading the voice and the words together.",
  },
  "securepark-real-time-edge-ai-and-iot-based-vehicle-parking-ecosystem": {
    title: "SecurePark",
    venue: "CICON 2026",
    summary: "One magnetic sensor tells whether two neighbouring parking slots are free.",
  },
  "trafficeye-intelligent-traffic-optimization-using-deep-learning-approach": {
    title: "TrafficEye",
    venue: "AIMV 2025",
    summary: "Compares four YOLO models at spotting vehicles on Indian roads.",
  },
  "msmfa-multiscale-morphology-feature-attention-for-glioblastoma-brain-tumor-classification": {
    title: "MSMFA",
    venue: "AISIGHSD 2026",
    summary: "Glioblastoma brain tumor classification.",
  },
  "pharmaadr-ai-a-pharmacovigilance-driven-explainable-ensemble-machine-learning-framework-for-opioid-adverse-drug-reaction-prediction":
    {
      title: "PharmaADR-AI",
      summary: "Predicting adverse reactions to opioids.",
    },
  "face-swapping-deepfake-detection-a-survey-and-case-based-analysis": {
    title: "Deepfake detection survey",
    summary: "A survey of face-swapping deepfake detection.",
  },
};

export const PROJECTS = {
  parkvue: "Parking forecasts for traffic police.",
  sheetwatch: "Alerts when a cell changes in Google Sheets.",
  portos: "A portfolio platform for developers.",
  "mac-widgets": "23 desktop widgets for macOS.",
  oilens: "Traces oil spills back to their source.",
};

export const AWARDS = {
  "tigc-2026-grand-finale-shortlist-and-aud-500-prototype-grant": {
    title: "TIGC 2026",
    result: "Grand Finale shortlist and AUD 500 prototype grant",
  },
  "ieee-smartaithon-2026-special-recognition-theme-5-open-innovation": {
    title: "IEEE SmartAIthon 2026",
    result: "Special Recognition, Theme 5",
  },
  "securepark-research-project-grant-69017": {
    title: "SecurePark research project grant",
    result: "₹69,017. September 2025",
  },
  "odoo-hackathon-2026-finalist": {
    title: "Odoo Hackathon 2026",
    result: "Finalist. September 2026",
  },
  "innovaition-2026-finalist": {
    title: "InnovAItion 2026",
    result: "Finalist",
  },
  "smart-india-hackathon-2026-runner-up-internal-round": {
    title: "Smart India Hackathon 2026",
    result: "Runner-up, internal round",
  },
};

export const CERTIFICATES = {
  "cicon-2026-paper-presentation-securesamvaad": "Paper presentation, CICON 2026",
  "microsoft-certified-azure-fundamentals-az-900": "Azure Fundamentals (AZ-900)",
  "python-for-data-science-elite": "Python for Data Science (Elite)",
};

// The admin has no education records.
export const EDUCATION = [
  {
    id: "ldrp-itr",
    title: "B.E. Computer Engineering",
    meta: "LDRP Institute of Technology and Research, Gandhinagar. Graduating in 2027",
  },
];

// Awards and certificates that this page leaves out on purpose. Projects and papers need no
// list: only the ones marked Featured in the admin are shown.
export const HIDDEN = new Set([
  "aisehack-20-first-prize-national-finals-150000",
  "aisehack-2026-shortlisted-for-phase-2",
  "tic-tech-toe-2024-top-22-of-120-teams",
  "trafficeye-conference-presentation-grant-2500",
  "smart-india-hackathon-2025-shortlisted-internal-round",
  "mathematics-driven-machine-learning-five-day-training",
]);

export const CLOSING = {
  title: "Want to explore more of my work?",
  text: "Open to machine learning and full-stack roles, and to research collaboration.",
  button: "Explore My Full Portfolio",
  comingSoon: "Coming soon",
  // Address of the detailed portfolio. While it is empty, a click shows the text above.
  fullPortfolioUrl: "",
};
