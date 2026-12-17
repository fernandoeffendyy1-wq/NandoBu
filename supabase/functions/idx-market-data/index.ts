import "jsr:@supabase/functions-js/edge-runtime.d.ts";
/* Supabase Edge Function source: includes IDX instrument directory lookup and daily history. */
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"private, max-age=300"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method tidak diizinkan"},405);
 const key=Deno.env.get("IDX_API_KEY");
 if(!key)return json({error:"API key gratis belum dipasang. Tambahkan IDX_API_KEY di Supabase Edge Function Secrets."},503);
 try{
  const body=await req.json();
  if(body?.action==="instruments"){
   const res=await fetch("https://use.api.co.id/idx/v2/instruments",{headers:{"x-api-co-id":key,"Accept":"application/json"}});
   const payload=await res.json();
   if(!res.ok||payload?.is_success===false)throw new Error(payload?.message||("Provider HTTP "+res.status));
   const root=payload?.data;
   const rows=Array.isArray(root)?root:(root?.instruments||root?.items||root?.results||root?.data||[]);
   const instruments=rows.map((x:any)=>({symbol:String(x.symbol||x.code||x.ticker||"").toUpperCase(),name:String(x.name||x.company_name||x.issuer_name||x.company||""),board:String(x.board||x.listing_board||""),sector:String(x.sector||x.industry||"")})).filter((x:any)=>/^[A-Z0-9]{2,6}$/.test(x.symbol)).slice(0,2000);
   if(!instruments.length)throw new Error("Daftar instrumen kosong atau format respons provider berubah.");
   return json({source:"Api.co.id · direktori instrumen BEI",fetchedAt:new Date().toISOString(),count:instruments.length,instruments});
  }
  const symbols=Array.isArray(body?.symbols)?[...new Set(body.symbols.map((x:unknown)=>String(x).toUpperCase().replace(/[^A-Z0-9]/g,"")).filter((x:string)=>/^[A-Z0-9]{2,6}$/.test(x)))].slice(0,10):[];
  if(!symbols.length)return json({error:"Masukkan kode saham."},400);
  const results=await Promise.all(symbols.map(async(symbol:string)=>{
   try{
    const res=await fetch("https://use.api.co.id/idx/v2/chart/daily/"+encodeURIComponent(symbol),{headers:{"x-api-co-id":key,"Accept":"application/json"}});
    const payload=await res.json();
    if(!res.ok||payload?.is_success===false)throw new Error(payload?.message||("Provider HTTP "+res.status));
    const root=payload?.data;
    const rows=Array.isArray(root)?root:(root?.bars||root?.items||root?.candles||root?.history||root?.data||[]);
    const bars=rows.map((x:any)=>({date:String(x.date||x.trading_date||x.time||x.timestamp||"").slice(0,10),open:Number(x.open??x.o),high:Number(x.high??x.h),low:Number(x.low??x.l),close:Number(x.close??x.c),volume:Number(x.volume??x.v??0)})).filter((x:any)=>x.date&&Number.isFinite(x.close)).slice(-120);
    if(!bars.length)throw new Error("Provider tidak mengembalikan candle harian yang dikenali. Periksa format respons/kuota API.");
    return {symbol,bars,price:bars.at(-1).close,previousClose:bars.at(-2)?.close??null,asOf:payload?.data?.meta?.as_of||payload?.meta?.as_of||bars.at(-1).date,error:null};
   }catch(e){return {symbol,bars:[],error:e instanceof Error?e.message:"Gagal mengambil histori"};}
  }));
  return json({source:"Api.co.id free tier (data pihak ketiga, bukan data resmi BEI)",delayed:true,fetchedAt:new Date().toISOString(),results});
 }catch(e){return json({error:e instanceof Error?e.message:"Permintaan tidak valid"},400);}
});