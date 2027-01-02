import { sendPage, writeDetailedPage } from "./_lib/page.js";

// GET /detailed (see vercel.json)
export const GET = () => sendPage("detailed.html", writeDetailedPage);
export const HEAD = GET;
