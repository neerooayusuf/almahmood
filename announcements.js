/* Public mosque TV page extractor. Does not block prayer-time loading. */
(() => {
  "use strict";
  const TV_PAGE="https://masjid.yamuhammad.org/triolet-al-mahmood-musjid/";
  const WP_API="https://masjid.yamuhammad.org/triolet-al-mahmood-musjid/wp-json/wp/v2/pages?slug=triolet-al-mahmood-musjid&_fields=title,link,content";
  // Deploy tools/cloudflare-worker.js if CORS blocks the public REST endpoint.
  const WORKER_URL="";
  const KEY="almahmood.tv-content.v1";
  const $=id=>document.getElementById(id);
  const text=s=>(s||"").replace(/\s+/g," ").trim();
  const urlOf=v=>{try{const u=new URL(v,TV_PAGE);return ["http:","https:"].includes(u.protocol)?u.href:null}catch(_){return null}};
  function uniq(a,key){const seen=new Set();return a.filter(x=>{const k=key(x);if(!k||seen.has(k))return false;seen.add(k);return true})}

  function extract(source){
    const doc=new DOMParser().parseFromString(source,"text/html"), images=[];
    const preferred=doc.querySelectorAll('[id*="digital"],[class*="digital-screen"],[class*="digital_screen"],[class*="swiper"],[class*="slick"],[class*="carousel"],[class*="slider"],[class*="slide"]');
    const add=(img,priority)=>{
      const raw=img.getAttribute("src")||img.getAttribute("data-src")||img.getAttribute("data-lazy-src")||img.getAttribute("data-original")||img.getAttribute("srcset")?.split(",")[0]?.trim().split(/\s+/)[0];
      const src=urlOf(raw);if(!src)return;
      const a=img.closest("a[href]");
      const title=text(img.getAttribute("title")||img.closest("[class*='slide'],[class*='banner']")?.textContent||img.getAttribute("alt"));
      images.push({url:src,link:a?urlOf(a.getAttribute("href")):null,title,alt:text(img.getAttribute("alt")),priority});
    };
    preferred.forEach(el=>{
      el.querySelectorAll("img").forEach(img=>add(img,3));
      el.querySelectorAll("[style*='background-image']").forEach(node=>{
        const m=(node.getAttribute("style")||"").match(/background-image\s*:\s*url\(['"]?(.*?)['"]?\)/i);
        if(m){const src=urlOf(m[1]);if(src)images.push({url:src,link:null,title:text(node.textContent),alt:"",priority:2})}
      });
    });
    if(!images.length)doc.querySelectorAll("main img,article img,.entry-content img,body img").forEach(img=>{
      const w=Number(img.getAttribute("width"))||0,h=Number(img.getAttribute("height"))||0,cls=`${img.className||""} ${img.id||""}`.toLowerCase();
      if(/logo|avatar|icon|flag|emoji/.test(cls)||(w&&h&&(w<180||h<120)))return;add(img,1);
    });
    const posters=uniq(images.sort((a,b)=>b.priority-a.priority),x=>x.url).slice(0,24);
    const messages=[];
    const selectors=['[id*="scroll"]','[class*="scroll-text"]','[class*="scroll_text"]','[id*="blink"]','[class*="blink"]','[class*="ticker"]','[class*="announcement"]','[class*="banner"]','[class*="notice"]','[class*="message"]','[id*="fading"]','[class*="fading"]'].join(',');
    doc.querySelectorAll(selectors).forEach(el=>{const t=text(el.textContent);if(t.length>=4&&t.length<=600)messages.push(t)});
    doc.querySelectorAll('[class*="slide"],[class*="slider"],[class*="swiper-slide"]').forEach(el=>{if(el.querySelector("img"))return;const t=text(el.textContent);if(t.length>=8&&t.length<=600)messages.push(t)});
    return {posters,messages:uniq(messages,x=>x.toLowerCase()).slice(0,20),extractedAt:Date.now()};
  }
  function render(data){
    const mh=$("announcementMessages"),ph=$("posterGrid");if(!mh||!ph)return;mh.replaceChildren();ph.replaceChildren();
    (data.messages||[]).forEach(message=>{const el=document.createElement("div");el.className="announcement-message";el.textContent=message;mh.append(el)});
    (data.posters||[]).forEach(p=>{
      const card=document.createElement("article"),a=document.createElement("a"),img=document.createElement("img");card.className="poster-card";a.href=urlOf(p.link)||urlOf(p.url);a.target="_blank";a.rel="noopener noreferrer";img.src=urlOf(p.url);img.loading="lazy";img.decoding="async";img.alt=p.alt||p.title||"Mosque poster";img.addEventListener("error",()=>card.remove(),{once:true});a.append(img);
      if(p.title||p.alt){const cap=document.createElement("div");cap.className="poster-caption";cap.textContent=p.title||p.alt;a.append(cap)}card.append(a);ph.append(card);
    });
    const found=(data.messages||[]).length||(data.posters||[]).length;$("announcementsEmpty").hidden=!!found;$("announcementsSource").textContent=data.stale?"Saved copy":"Mosque TV";
  }
  async function restHtml(){const r=await fetch(WP_API,{mode:"cors",credentials:"omit",cache:"no-store",headers:{Accept:"application/json"}});if(!r.ok)throw Error(`WordPress REST HTTP ${r.status}`);const pages=await r.json();if(!Array.isArray(pages)||!pages[0])throw Error("Public page endpoint returned no page");const body=pages[0].content?.rendered||"";if(!body.trim())throw Error("No rendered page content in REST response");return body}
  async function workerHtml(){if(!WORKER_URL)throw Error("No proxy configured");const r=await fetch(WORKER_URL,{mode:"cors",cache:"no-store"});if(!r.ok)throw Error(`Proxy HTTP ${r.status}`);return r.text()}
  async function load(){
    try{const saved=localStorage.getItem(KEY);if(saved){const old=JSON.parse(saved);old.stale=true;render(old)}}catch(_){}
    $("announcementsSource").textContent="Updating…";
    try{
      let source;try{source=await restHtml()}catch(e){console.warn("WordPress REST fetch failed",e);source=await workerHtml()}
      let data=extract(source);
      if(!data.posters.length&&!data.messages.length&&WORKER_URL){source=await workerHtml();data=extract(source)}
      data.stale=false;render(data);localStorage.setItem(KEY,JSON.stringify(data));
    }catch(e){console.warn("TV announcements unavailable",e);const saved=localStorage.getItem(KEY);if(!saved){$("announcementsSource").textContent="Unavailable";$("announcementsEmpty").hidden=false}}
  }
  // Independent of prayer API: run only after the initial page has painted.
  if("requestIdleCallback" in window)requestIdleCallback(load,{timeout:1800});else window.addEventListener("load",()=>setTimeout(load,250));
})();
