import { sendPage, writeFrontPage } from "./_lib/page.js";

// GET / (see vercel.json)
export const GET = () => sendPage("front.html", writeFrontPage);
export const HEAD = GET;
