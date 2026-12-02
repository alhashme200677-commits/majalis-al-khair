const $ = id => document.getElementById(id);
const STORE_EVENTS = "majalis_events_v1";
const STORE_CITIES = "majalis_cities_v1";
const cities = ["تريم","سيئون","الشحر","المكلا","شبام","القطن","دوعن","غيل باوزير","حريضة","ساه"];
let events = JSON.parse(localStorage.getItem(STORE_EVENTS) || "[]");
let selectedCities = JSON.parse(localStorage.getItem(STORE_CITIES) || '["تريم"]');

function save(){ localStorage.setItem(STORE_EVENTS, JSON.stringify(events)); render(); }
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function recurrenceText(e){
  const map={once:"مرة واحدة",daily:"يومياً",weekly:"أسبوعياً",monthly:"شهرياً",yearly:"سنوياً"};
  let t=map[e.recurrence]||"مرة واحدة";
  if(e.recurrence==="weekly" && e.days?.length)t+=" • "+e.days.join("، ");
  if((e.recurrence==="monthly"||e.recurrence==="yearly")&&e.rule==="ordinal")t+=` • ${e.number==="last"?"آخر": "الترتيب "+e.number} ${e.weekday}`;
  if(e.recurrence==="yearly")t+=` • ${e.month}`;
  if((e.recurrence==="monthly"||e.recurrence==="yearly")&&e.rule==="date")t+=` • يوم ${e.number}`;
  return t;
}
function card(e){
 return `<article class="event-card"><div><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.type)} • ${escapeHtml(e.city)} • ${escapeHtml(e.venue)}</p><p>هجري: ${escapeHtml(e.hijriDate)} ${e.gregDate?`• ميلادي: ${escapeHtml(e.gregDate)}`:""}</p><p>الوقت: ${escapeHtml(e.time)}</p><div class="event-meta"><span class="tag">${escapeHtml(recurrenceText(e))}</span></div>${e.details?`<p>${escapeHtml(e.details)}</p>`:""}</div><div class="card-actions"><button class="small-btn" onclick="editEvent('${e.id}')">تعديل</button><button class="small-btn danger" onclick="cancelEvent('${e.id}')">إلغاء</button></div></article>`;
}
function render(){
 $("eventCount").textContent=events.length;
 $("cityCount").textContent=selectedCities.length;
 const sorted=[...events].sort((a,b)=>(a.gregDate||"9999").localeCompare(b.gregDate||"9999"));
 $("upcomingList").innerHTML=sorted.slice(0,4).map(card).join("")||'<div class="empty">لا توجد مناسبات بعد. أضف أول مناسبة تجريبية.</div>';
 filterEvents();
}
function filterEvents(){
 const q=($("searchEvents")?.value||"").trim();
 const type=$("typeFilter")?.value||"";
 const found=events.filter(e=>(!q||(e.title+e.city+e.venue).includes(q))&&(!type||e.type===type));
 $("allEventsList").innerHTML=found.map(card).join("")||'<div class="empty">لا توجد نتائج مطابقة.</div>';
}
function showView(name){
 document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
 $(name+"View").classList.remove("hidden");
 document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===name));
 if(name==="add") $("formTitle").textContent=$("eventId").value?"تعديل المناسبة":"إضافة مناسبة";
 window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("searchEvents").addEventListener("input",filterEvents);
$("typeFilter").addEventListener("change",filterEvents);
$("recurrence").addEventListener("change",()=>{$("recurrenceOptions").style.display=$("recurrence").value==="once"?"none":"block";});
function resetForm(){
 $("eventForm").reset();$("eventId").value="";$("formTitle").textContent="إضافة مناسبة";
 document.querySelectorAll("#weeklyDays input").forEach(x=>x.checked=false);
 $("recurrenceOptions").style.display="none";
}
$("resetForm").addEventListener("click",resetForm);
$("eventForm").addEventListener("submit",e=>{
 e.preventDefault();
 const days=[...document.querySelectorAll("#weeklyDays input:checked")].map(x=>x.value);
 const id=$("eventId").value||crypto.randomUUID();
 const item={id,title:$("title").value.trim(),type:$("type").value,city:$("city").value.trim(),venue:$("venue").value.trim(),details:$("details").value.trim(),hijriDate:$("hijriDate").value.trim(),gregDate:$("gregDate").value,time:$("time").value,recurrence:$("recurrence").value,days,rule:$("dayRule").value,number:$("dayNumber").value,weekday:$("weekday").value,month:$("annualMonth").value};
 const i=events.findIndex(x=>x.id===id); if(i>=0)events[i]=item;else events.push(item);
 save();resetForm();showView("calendar");
});
window.editEvent=id=>{
 const e=events.find(x=>x.id===id);if(!e)return;
 $("eventId").value=e.id;
 ["title","type","city","venue","details","hijriDate","gregDate","time","recurrence"].forEach(k=>$(k).value=e[k]||"");
 $("dayRule").value=e.rule||"date";$("dayNumber").value=e.number||"1";$("weekday").value=e.weekday||"الأحد";$("annualMonth").value=e.month||"محرم";
 document.querySelectorAll("#weeklyDays input").forEach(x=>x.checked=(e.days||[]).includes(x.value));
 $("recurrenceOptions").style.display=e.recurrence==="once"?"none":"block";
 showView("add");
};
window.cancelEvent=id=>{
 const choice=prompt("اكتب (موعد) لإلغاء هذه المناسبة التجريبية، أو (سلسلة) لحذف تكرارها بالكامل. في هذه النسخة يتم حذف السجل التجريبي فقط.");
 if(choice==="موعد"||choice==="سلسلة"){events=events.filter(x=>x.id!==id);save();}
};
function renderCities(){
 $("cityChoices").innerHTML=cities.map(c=>`<label><input type="checkbox" value="${c}" ${selectedCities.includes(c)?"checked":""}> ${c}</label>`).join("");
}
$("saveCities").addEventListener("click",()=>{
 selectedCities=[...$("cityChoices").querySelectorAll("input:checked")].map(x=>x.value);
 localStorage.setItem(STORE_CITIES,JSON.stringify(selectedCities));render();
 $("cityMessage").textContent="تم حفظ اختيار المدن على هذا الجهاز.";
});
$("contactBtn").addEventListener("click",()=>$("contactDialog").showModal());
$("contactForm").addEventListener("submit",e=>{
 e.preventDefault();$("contactStatus").textContent="تم تسجيل الرسالة في هذه التجربة على الشاشة فقط. يلزم ربط خادم آمن لاستلام الرسائل فعلياً.";
 $("senderMessage").value="";
});
$("menuBtn").addEventListener("click",()=>showView("home"));
renderCities();render();$("recurrenceOptions").style.display="none";
