// Run before publishing hot.json: node check-hot.js
const d=JSON.parse(require("fs").readFileSync(__dirname+"/hot.json","utf8")),bad=[];
const ok=["youtube.com","youtu.be","tiktok.com","instagram.com","strategictestprep.com","collegeboard.org","khanacademy.org"];
const str=(v,n,w)=>{if(typeof v!=="string"||!v.trim()||v.length>n||/[<>]/.test(v))bad.push(w)};
if(Object.keys(d).some(k=>!["updated","pulse","items"].includes(k)))bad.push("extra field");
if(!/^\d{4}-\d\d-\d\d$/.test(d.updated)||isNaN(Date.parse(d.updated)))bad.push("updated");
if(d.pulse){str(d.pulse.text,260,"pulse.text");str(d.pulse.source,90,"pulse.source")}
if(!Array.isArray(d.items)||d.items.length<3||d.items.length>6)bad.push("items: 3 to 6");
const seen=new Set();
(d.items||[]).forEach((x,i)=>{const w="item "+(i+1)+" ";
  if(!["Test reaction","Student story","Tips","News","Fun"].includes(x.kind))bad.push(w+"kind");
  str(x.title,110,w+"title");str(x.by,60,w+"by");str(x.note,160,w+"note");
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(x.date))bad.push(w+"date");
  try{const u=new URL(x.url);if(u.protocol!=="https:"||!ok.some(h=>u.hostname===h||u.hostname.endsWith("."+h)))bad.push(w+"url host")}catch{bad.push(w+"url")}
  if(seen.has(x.url))bad.push(w+"duplicate");seen.add(x.url)});
if(bad.length){console.error("NOT OK: "+bad.join(", "));process.exit(1)}
console.log("OK: "+d.items.length+" posts, updated "+d.updated);
