// Run before publishing hot.json: node check-hot.js
const d=JSON.parse(require("fs").readFileSync(__dirname+"/hot.json","utf8")),bad=[];
const no=["reddit.com","satquestionbank.org","prepgenix.com","thetestadvantage.com","youtube.com","youtu.be","tiktok.com","instagram.com"]; // repeat recalled questions, or can't be read in full
const T=["Test reactions","Student stories","Reading and writing","Grammar","Math","News"],BT=["Reading and writing","Grammar","Math","Study habits"];
const str=(v,n,w)=>{if(typeof v!=="string"||!v.trim()||v.length>n||/[<>]/.test(v))bad.push(w+" (text, up to "+n+" characters)")};
const keys=(o,k,w)=>Object.keys(o).forEach(x=>k.includes(x)||bad.push(w+"extra field "+x));
keys(d,["updated","top","pulse","items","best"],"");
if(!/^\d{4}-\d\d-\d\d$/.test(d.updated)||isNaN(Date.parse(d.updated)))bad.push("updated");
if(!Array.isArray(d.top)||d.top.length!==3)bad.push("top: exactly 3");(d.top||[]).forEach((t,i)=>str(t,170,"top "+(i+1)));
if(d.pulse){str(d.pulse.text,260,"pulse.text");str(d.pulse.source,90,"pulse.source")}
if(!Array.isArray(d.items)||d.items.length<4||d.items.length>8)bad.push("items: 4 to 8");
const seen=new Set(),per={};
(d.items||[]).forEach((x,i)=>{const w="item "+(i+1)+" ";keys(x,["topic","title","by","url","date","takeaways"],w);
  if(!T.includes(x.topic))bad.push(w+"topic");str(x.title,80,w+"title");str(x.by,60,w+"by");
  per[x.by]=(per[x.by]||0)+1;if(per[x.by]===3)bad.push("more than 2 entries from "+x.by);
  if(!Array.isArray(x.takeaways)||x.takeaways.length<2||x.takeaways.length>4)bad.push(w+"takeaways: 2 to 4");(x.takeaways||[]).forEach(t=>str(t,150,w+"takeaway"));
  if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(x.date))bad.push(w+"date");
  try{const u=new URL(x.url);if(u.protocol!=="https:"||no.some(h=>u.hostname===h||u.hostname.endsWith("."+h)))bad.push(w+"url not allowed")}catch{bad.push(w+"url")}
  if(seen.has(x.url))bad.push(w+"duplicate url");seen.add(x.url)});
if(!Array.isArray(d.best)||d.best.length>60)bad.push("best: up to 60");const bs=new Set();
(d.best||[]).forEach((x,i)=>{const w="best "+(i+1)+" ";keys(x,["topic","text","by"],w);if(!BT.includes(x.topic))bad.push(w+"topic");str(x.text,150,w+"text");
  if(!Array.isArray(x.by)||!x.by.length||new Set(x.by).size!==x.by.length)bad.push(w+"by");else x.by.forEach(n=>str(n,60,w+"by"));if(bs.has(x.text))bad.push(w+"duplicate");bs.add(x.text)});
try{const o=JSON.parse(require("child_process").execSync("git show HEAD:hot.json",{cwd:__dirname,stdio:["ignore","pipe","ignore"]}));if((o.best||[]).length-(d.best||[]).length>3)bad.push("best lost more than 3 tips since the last version")}catch{}
if(bad.length){console.error("NOT OK: "+bad.join("; "));process.exit(1)}
console.log("OK: "+d.items.length+" picks, "+d.best.length+" saved tips, updated "+d.updated);
