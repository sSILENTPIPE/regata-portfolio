import { profile } from "@/data/profile";
import { KEPT } from "@/state/kept";

/**
 * Runs before the first paint. Settles the language (address, then last choice, then browser) and the direction of the
 * page, so that nothing is drawn twice. In any language but Spanish the words wait until React has put them in: `wait`.
 * `js` is what the stylesheet tells a page without JavaScript by.
 */
const BOOT = `(function(){
var d=document.documentElement,all=${JSON.stringify(profile.languages.map((l) => l.code))},kept={},l;
d.classList.add("js");
try{
  kept=JSON.parse(localStorage.getItem("${KEPT}"))||{};
  if(Object.keys(kept).length>1)localStorage.setItem("${KEPT}",JSON.stringify({locale:kept.locale}));
}catch(e){}
l=[new URLSearchParams(location.search).get("lang"),kept.locale,(navigator.language||"").slice(0,2),"es"].find(function(x){return all.indexOf(x)>=0});
d.lang=l;d.dir=l==="ar"?"rtl":"ltr";
if(l!=="es")d.classList.add("wait");
})()`;

export const Boot = () => <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
