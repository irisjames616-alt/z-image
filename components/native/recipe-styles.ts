// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#F5F4EC;--surface:#FFFFFF;--surface-alt:#EFEDE2;--text:#1A1815;--accent:#C8102E;--on-accent:#FFFFFF;--secondary:#3F5F3A;--line:#DED9CC;--radius:10px;--radius-plate:16px;--focus:2px solid #1A1815}html,body{background:var(--background);color:var(--text);font-family:'Archivo',system-ui,sans-serif;font-size:17px;line-height:1.65}h1,h2,h3{font-family:'Space Grotesk',sans-serif;font-weight:600;letter-spacing:-0.01em;text-wrap:balance}p{max-width:72ch;text-wrap:pretty}a{color:var(--accent)}button{font-family:inherit}";
