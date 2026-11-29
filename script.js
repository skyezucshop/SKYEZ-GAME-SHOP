const products = [
  {id:"avatar",name:"Game Avatar",price:249,tag:"PLAYER IDENTITY",symbol:"A",desc:"Персональная игровая аватарка в выбранной эстетике."},
  {id:"preview",name:"Game Preview",price:349,tag:"CONTENT DESIGN",symbol:"▶",desc:"Яркое превью для ролика, стрима или публикации."},
  {id:"banner",name:"Clan Banner",price:449,tag:"TEAM STYLE",symbol:"✦",desc:"Баннер для команды, клана или игрового сообщества."},
  {id:"logo",name:"Gaming Logo",price:499,tag:"BRAND MARK",symbol:"S",desc:"Авторский логотип и визуальный знак твоего проекта."},
  {id:"creator",name:"Creator Pack",price:799,tag:"BEST VALUE",symbol:"✳",desc:"Аватарка, баннер и три оформления публикаций."}
];
const cart = new Map();
const $ = s => document.querySelector(s);
const money = n => `${n.toLocaleString("ru-RU")} ₽`;
// После публикации Cloudflare Worker вставь сюда его HTTPS-адрес.
const ORDER_API_URL = "";
const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }
function renderProducts(){
  $("#products").innerHTML = products.map((p,i)=>`
    <article class="product-card">
      <div class="product-visual"><span class="product-tag">${p.tag}</span><span class="visual-symbol">${p.symbol}</span></div>
      <h3>${p.name}</h3><p>${p.desc}</p>
      <div class="product-bottom"><div class="price">${money(p.price)} <small>/ услуга</small></div>
      <button class="add-btn" data-add="${p.id}">＋ ДОБАВИТЬ</button></div>
    </article>`).join("");
}
function renderCart(){
  const entries=[...cart.entries()];
  const count=entries.reduce((n,[,q])=>n+q,0);
  $("#cart-count").textContent=count; $("#cart-count-mobile").textContent=count;
  $("#cart-total").textContent=money(entries.reduce((sum,[id,q])=>sum+products.find(p=>p.id===id).price*q,0));
  $("#cart-items").innerHTML=entries.length?entries.map(([id,q])=>{const p=products.find(x=>x.id===id);return `<div class="cart-line"><div><b>${p.name}</b><small>${q} × ${money(p.price)}</small></div><div><b>${money(p.price*q)}</b><br><button class="remove-item" data-remove="${id}">Убрать</button></div></div>`}).join(""):`<div class="empty-cart">Пока здесь пусто.<br><span>Добавь услугу из каталога.</span></div>`;
}
function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function openCart(){$("#cart-overlay").classList.add("open")}
function closeCart(){$("#cart-overlay").classList.remove("open")}
function openOrder(){if(!cart.size){toast("Сначала добавь услугу в корзину");return}closeCart();$("#order-modal").classList.add("open")}
document.addEventListener("click",e=>{
  const add=e.target.closest("[data-add]"); if(add){const id=add.dataset.add;cart.set(id,(cart.get(id)||0)+1);renderCart();toast("Добавлено в корзину");}
  const remove=e.target.closest("[data-remove]"); if(remove){cart.delete(remove.dataset.remove);renderCart();}
  if(e.target.closest(".cart-open"))openCart();
});
$("#close-cart").addEventListener("click",closeCart);
$("#cart-overlay").addEventListener("click",e=>{if(e.target.id==="cart-overlay")closeCart()});
$("#checkout").addEventListener("click",openOrder);
document.querySelectorAll(".modal-close").forEach(b=>b.addEventListener("click",()=>$("#order-modal").classList.remove("open")));
$("#order-modal").addEventListener("click",e=>{if(e.target.id==="order-modal")$("#order-modal").classList.remove("open")});
$("#order-form").addEventListener("submit",e=>{
  e.preventDefault();
  const name=$("#customer-name").value.trim(), contact=$("#customer-contact").value.trim(), note=$("#customer-note").value.trim();
  const items=[...cart.entries()].map(([id,qty])=>({id,qty}));
  const lines=items.map(({id,qty})=>{const p=products.find(x=>x.id===id);return `• ${p.name} × ${qty} — ${money(p.price*qty)}`});
  const total=items.reduce((sum,{id,qty})=>sum+products.find(p=>p.id===id).price*qty,0);
  const message=`ЗАЯВКА SKYEZ GAME SHOP\nИмя/ник: ${name}\nTelegram: ${contact}\n\nЗаказ:\n${lines.join("\n")}\n\nПредварительная сумма: ${money(total)}\nПожелания: ${note||"Не указаны"}\n\nПрошу подтвердить детали и сроки.`;
  $("#order-modal").classList.remove("open");
  if (ORDER_API_URL) {
    const submit = $("#order-form").querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = "Отправляем…";
    fetch(ORDER_API_URL, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,contact,note,items})})
      .then(async response => {
        const data=await response.json().catch(()=>({}));
        if(!response.ok || !data.ok) throw new Error(data.error||"Не удалось отправить заявку");
        toast("Заявка отправлена администратору!");
        cart.clear(); renderCart(); $("#order-form").reset();
      })
      .catch(error => { console.error(error); toast("Не удалось отправить. Попробуй позже."); })
      .finally(() => { submit.disabled=false; submit.innerHTML='Подготовить заявку <span>↗</span>'; });
  } else if(tg?.openTelegramLink) {
    tg.openTelegramLink(`https://t.me/share/url?url=&text=${encodeURIComponent(message)}`);
    toast("Заявка подготовлена — отправь её в Telegram");
  } else if(navigator.share) {
    navigator.share({text:message}).catch(()=>copyMessage(message));
  } else copyMessage(message);
});
function copyMessage(message){if(navigator.clipboard?.writeText){navigator.clipboard.writeText(message).then(()=>toast("Текст заявки скопирован")).catch(()=>toast("Не удалось скопировать заявку"))}else toast("Открой сайт в Telegram для отправки заявки")}
renderProducts();renderCart();
