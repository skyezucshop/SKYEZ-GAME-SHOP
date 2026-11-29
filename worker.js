const ALLOWED_ORIGIN = "https://skyezucshop.github.io";
const PRODUCTS = {
  avatar: { name: "Game Avatar", price: 249 },
  preview: { name: "Game Preview", price: 349 },
  banner: { name: "Clan Banner", price: 449 },
  logo: { name: "Gaming Logo", price: 499 },
  creator: { name: "Creator Pack", price: 799 }
};
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = {"Access-Control-Allow-Origin":ALLOWED_ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"};
    const json = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
    if (origin !== ALLOWED_ORIGIN) return json({ok:false,error:"Origin not allowed"},403);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return json({ok:false,error:"Method not allowed"},405);
    if (!env.BOT_TOKEN || !env.ADMIN_CHAT_ID) return json({ok:false,error:"Server is not configured"},503);
    try {
      const raw=await request.text();
      if(raw.length>10000) return json({ok:false,error:"Request too large"},413);
      const body=JSON.parse(raw);
      const name=String(body.name||"").trim().slice(0,60);
      const contact=String(body.contact||"").trim().slice(0,80);
      const note=String(body.note||"").trim().slice(0,500);
      if(!name||!contact||!Array.isArray(body.items)||body.items.length<1||body.items.length>5) return json({ok:false,error:"Заполни имя, контакт и состав заказа"},400);
      let total=0; const lines=[]; const seen=new Set();
      for(const item of body.items){
        const id=String(item.id||""); const qty=Number(item.qty);
        if(!PRODUCTS[id]||!Number.isInteger(qty)||qty<1||qty>5||seen.has(id)) return json({ok:false,error:"Некорректный состав заказа"},400);
        seen.add(id); const p=PRODUCTS[id]; total+=p.price*qty; lines.push(`• ${p.name} × ${qty} — ${p.price*qty} ₽`);
      }
      const text=["🟣 НОВАЯ ЗАЯВКА — SKYEZ GAME SHOP","","Имя/ник: "+name,"Контакт: "+contact,"","Заказ:",...lines,"","Предварительная сумма: "+total+" ₽","Пожелания: "+(note||"Не указаны"),"","Оплата не произведена. Свяжись с клиентом для подтверждения деталей."].join("\n");
      const response=await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:env.ADMIN_CHAT_ID,text})});
      const result=await response.json();
      if(!response.ok||!result.ok) return json({ok:false,error:"Telegram не принял сообщение"},502);
      return json({ok:true});
    } catch { return json({ok:false,error:"Некорректный запрос"},400); }
  }
};
