const TV_PAGE = "https://masjid.yamuhammad.org/triolet-al-mahmood-musjid/";
export default {
  async fetch(request) {
    const origin=request.headers.get("Origin")||"";
    const allowed=new Set(["https://neerooayusuf.com","https://www.neerooayusuf.com"]);
    const cors={"Access-Control-Allow-Origin":allowed.has(origin)?origin:"https://neerooayusuf.com","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"};
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
    if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers:cors});
    try{
      const upstream=await fetch(TV_PAGE,{headers:{"User-Agent":"Mozilla/5.0 (compatible; AlMahmoodPWA/1.0)"},cf:{cacheTtl:300,cacheEverything:true}});
      if(!upstream.ok)return new Response(`TV page returned ${upstream.status}`,{status:502,headers:cors});
      return new Response(await upstream.text(),{status:200,headers:{...cors,"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=300"}});
    }catch(e){return new Response("Unable to retrieve mosque TV page",{status:502,headers:cors})}
  }
};
