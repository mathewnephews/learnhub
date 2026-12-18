// Adds the files a static host needs around the demo export in out/:
// a root page that sends visitors to their language, and .nojekyll for GitHub Pages.
import { writeFileSync } from "node:fs";

const base = process.env.BASE_PATH ?? "";
const html = `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LearnHub</title>
<meta name="robots" content="noindex">
<script>
  (function () {
    var langs = ["nl", "fr", "en"];
    var saved = (document.cookie.match(/(?:^|; )lang=(\\w+)/) || [])[1];
    var wanted = [saved].concat((navigator.languages || [navigator.language || ""]).map(function (l) { return l.slice(0, 2).toLowerCase(); }));
    var lang = wanted.filter(function (l) { return langs.indexOf(l) >= 0; })[0] || "nl";
    location.replace("${base}/" + lang + "/");
  })();
</script>
</head>
<body>
<p><a href="${base}/nl/">Nederlands</a> · <a href="${base}/fr/">Français</a> · <a href="${base}/en/">English</a></p>
</body>
</html>
`;
writeFileSync("out/index.html", html);
writeFileSync("out/.nojekyll", "");
console.log(`Wrote out/index.html (base path "${base}")`);
