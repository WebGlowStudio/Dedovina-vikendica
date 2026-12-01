(function(){
  "use strict";
  var $=function(s,c){return (c||document).querySelector(s)}, $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

  /* nav + dock */
  var nav=$("#nav"), dock=$(".dock"), lastY=0;
  function onScroll(){
    var y=window.scrollY;
    nav.classList.toggle("solid", y>40);
    lastY=y;
  }
  window.addEventListener("scroll",onScroll,{passive:true}); onScroll();

  /* reveal */
  var rs=$$(".reveal");
  if("IntersectionObserver" in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}})},{threshold:.12,rootMargin:"0px 0px -30px 0px"});
    rs.forEach(function(r){io.observe(r)});
  } else rs.forEach(function(r){r.classList.add("in")});

  /* tabs */
  $$(".tab").forEach(function(t){t.addEventListener("click",function(){
    $$(".tab").forEach(function(x){x.classList.toggle("active",x===t);x.setAttribute("aria-selected",x===t)});
    $$(".season").forEach(function(s){s.classList.toggle("active",s.id==="tab-"+t.dataset.tab)});
  })});

  /* lightbox */
  var items=$$(".g-item"), lb=$("#lb"), lbImg=$("#lb-img"), lbCap=$("#lb-cap"), lbCount=$("#lb-count"), cur=0;
  function show(i){
    cur=(i+items.length)%items.length;
    var im=$("img",items[cur]);
    lbImg.classList.add("swap");
    setTimeout(function(){lbImg.src=im.src;lbImg.alt=im.alt;lbCap.textContent=$("span",items[cur]).textContent;lbCount.textContent=(cur+1)+" / "+items.length;lbImg.classList.remove("swap")},140);
  }
  function openLb(i){show(i);lb.classList.add("open");lb.setAttribute("aria-hidden","false");document.body.classList.add("lock")}
  function closeLb(){lb.classList.remove("open");lb.setAttribute("aria-hidden","true");document.body.classList.remove("lock")}
  items.forEach(function(b,i){b.addEventListener("click",function(){openLb(i)})});
  $(".lb-close").addEventListener("click",closeLb);
  $(".lb-prev").addEventListener("click",function(e){e.stopPropagation();show(cur-1)});
  $(".lb-next").addEventListener("click",function(e){e.stopPropagation();show(cur+1)});
  lb.addEventListener("click",function(e){if(e.target===lb)closeLb()});
  var tx=null;
  lb.addEventListener("touchstart",function(e){tx=e.touches[0].clientX},{passive:true});
  lb.addEventListener("touchend",function(e){if(tx===null)return;var dx=e.changedTouches[0].clientX-tx;if(Math.abs(dx)>45)show(cur+(dx<0?1:-1));tx=null});

  /* ===== booking ===== */
  var MONTHS=["Januar","Februar","Mart","April","Maj","Jun","Jul","Avgust","Septembar","Oktobar","Novembar","Decembar"];
  var MON_G=["jan","feb","mar","apr","maj","jun","jul","avg","sep","okt","nov","dec"];
  var DOW=["Pon","Uto","Sre","Čet","Pet","Sub","Ned"];
  var DOW_S=["ned","pon","uto","sre","čet","pet","sub"];
  var bk=$("#bk"), today=new Date(); today.setHours(0,0,0,0);
  function addD(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
  function key(d){return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()}
  function fmt(d){return DOW_S[d.getDay()]+", "+d.getDate()+". "+MON_G[d.getMonth()]}
  function nights(a,b){return Math.round((b-a)/864e5)}
  function nWord(n){return n+" "+(n%10===1&&n%100!==11?"noć":"noći")}

  /* fake booked nights (relative to today, plus New Year) */
  var booked={};
  function bookRange(start,len){for(var i=0;i<len;i++)booked[key(addD(start,i))]=1}
  // next weekend-ish
  var fri=addD(today,((5-today.getDay())+7)%7||7);
  bookRange(fri,2);
  bookRange(addD(fri,13),3);
  bookRange(addD(today,20),2);
  bookRange(addD(today,41),4);
  var ny=new Date(today.getFullYear(),11,30); if(ny<today) ny=new Date(today.getFullYear()+1,11,30);
  bookRange(ny,3);
  function isBooked(d){return !!booked[key(d)]}

  var view=new Date(today.getFullYear(),today.getMonth(),1), cin=null, cout=null;
  var maxView=new Date(today.getFullYear(),today.getMonth()+11,1);
  function perView(){return window.innerWidth>=760?2:1}

  function renderCal(){
    var n=perView(), months=$("#cal-months"), titles=$("#cal-titles");
    months.innerHTML="";titles.innerHTML="";
    for(var m=0;m<n;m++){
      var first=new Date(view.getFullYear(),view.getMonth()+m,1);
      var t=document.createElement("div");t.textContent=MONTHS[first.getMonth()]+" "+first.getFullYear();titles.appendChild(t);
      var g=document.createElement("div");g.className="cal-grid";
      DOW.forEach(function(w){var e=document.createElement("div");e.className="cal-dow";e.textContent=w;g.appendChild(e)});
      var off=(first.getDay()+6)%7;
      for(var b=0;b<off;b++){var bl=document.createElement("div");bl.className="day blank";g.appendChild(bl)}
      var dim=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
      for(var d=1;d<=dim;d++){
        var dt=new Date(first.getFullYear(),first.getMonth(),d), btn=document.createElement("button");
        btn.type="button";btn.className="day";btn.innerHTML="<span>"+d+"</span>";btn.dataset.k=dt.getTime();
        var past=dt<today, bkd=isBooked(dt);
        // a booked night can still be a checkout day
        var canOut = cin && !cout && dt>cin && bkd && rangeFree(cin,dt);
        if(past){btn.classList.add("past");btn.disabled=true}
        else if(bkd && !canOut){btn.classList.add("booked");btn.disabled=true;btn.title="Zauzeto"}
        if(+dt===+today)btn.classList.add("today");
        if(cin&&+dt===+cin)btn.classList.add("start");
        if(cout&&+dt===+cout)btn.classList.add("end");
        if(cin&&cout&&dt>cin&&dt<cout)btn.classList.add("inrange");
        btn.setAttribute("aria-label",fmt(dt)+(bkd?" – zauzeto":""));
        g.appendChild(btn);
      }
      months.appendChild(g);
    }
    $("#cal-prev").disabled = view<=new Date(today.getFullYear(),today.getMonth(),1);
    $("#cal-next").disabled = view>=maxView;
    updSum();
  }
  function rangeFree(a,b){for(var d=new Date(a);d<b;d=addD(d,1)){if(isBooked(d))return false}return true}
  function msg(t,err){var m=$("#cal-msg");m.textContent=t||"";m.classList.toggle("err",!!err);if(err){m.classList.remove("toastable");void m.offsetWidth;m.classList.add("toastable")}}
  function updSum(){
    $("#ss-in b").textContent=cin?fmt(cin):"Izaberite datum";
    $("#ss-out b").textContent=cout?fmt(cout):(cin?"Izaberite datum":"—");
    $("#to-2").disabled=!(cin&&cout);
  }
  $("#cal-months").addEventListener("click",function(e){
    var b=e.target.closest(".day");if(!b||b.disabled)return;
    var d=new Date(+b.dataset.k);
    if(!cin||cout||d<=cin){
      if(isBooked(d)){return}
      cin=d;cout=null;msg("Sada izaberite datum odlaska.");
    } else {
      if(!rangeFree(cin,d)){msg("Izabrani period sadrži zauzete dane – izaberite drugi termin.",true);return}
      cout=d;msg("Odlično! "+nWord(nights(cin,cout))+" · "+fmt(cin)+" – "+fmt(cout));
    }
    renderCal();
  });
  $("#cal-prev").addEventListener("click",function(){view=new Date(view.getFullYear(),view.getMonth()-1,1);renderCal()});
  $("#cal-next").addEventListener("click",function(){view=new Date(view.getFullYear(),view.getMonth()+1,1);renderCal()});
  $("#cal-clear").addEventListener("click",function(){cin=cout=null;msg("");renderCal()});
  var lastPV=perView();
  window.addEventListener("resize",function(){if(perView()!==lastPV){lastPV=perView();renderCal()}});

  function step(n){
    $$(".bk-step").forEach(function(s){s.hidden=(+s.dataset.step!==n)});
    $$(".steps li").forEach(function(l,i){l.classList.toggle("on",i<n)});
    $(".bk-sheet").scrollTop=0;
  }
  var g={ad:2,ch:0};
  function updG(){$("#g-ad").textContent=g.ad;$("#g-ch").textContent=g.ch;
    $$(".stepper button").forEach(function(b){var k=b.dataset.g,d=+b.dataset.d;b.disabled=(d<0&&g[k]<=(k==="ad"?1:0))||(d>0&&g.ad+g.ch>=10)})}
  $$(".stepper button").forEach(function(b){b.addEventListener("click",function(){g[b.dataset.g]+=+b.dataset.d;updG()})});
  $("#to-2").addEventListener("click",function(){
    $("#pill-sum").innerHTML="<small>Vaš termin</small><b>"+fmt(cin)+" → "+fmt(cout)+"</b>"+nWord(nights(cin,cout));
    step(2);
  });
  $$("#f-name,#f-phone").forEach(function(i){i.addEventListener("input",function(){i.classList.remove("bad");$("#form-msg").textContent=""})});
  $("#back-1").addEventListener("click",function(){step(1)});
  $("#bk-form").addEventListener("submit",function(e){
    e.preventDefault();
    var nm=$("#f-name"), ph=$("#f-phone"), ok=true, fm=$("#form-msg");
    nm.classList.toggle("bad",nm.value.trim().length<2); if(nm.value.trim().length<2)ok=false;
    var digits=ph.value.replace(/\D/g,""); ph.classList.toggle("bad",digits.length<8); if(digits.length<8)ok=false;
    if(!ok){fm.textContent="Molimo unesite ime i ispravan broj telefona.";fm.classList.add("err");return}
    fm.textContent="";
    $("#d-name").textContent=nm.value.trim().split(" ")[0];
    var gs=g.ad+(g.ad===1?" odrasla osoba":(g.ad<5?" odrasle osobe":" odraslih"))+(g.ch?", "+g.ch+(g.ch===1?" dete":(g.ch<5?" deteta":" dece")):"");
    var rows=[["Dolazak",fmt(cin)],["Odlazak",fmt(cout)],["Boravak",nWord(nights(cin,cout))],["Gosti",gs],["Telefon",ph.value.trim()]];
    var note=$("#f-note").value.trim(); if(note)rows.push(["Napomena",note]);
    var dl=$("#done-sum");dl.innerHTML="";
    rows.forEach(function(r){var dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=r[0];dd.textContent=r[1];dl.appendChild(dt);dl.appendChild(dd)});
    step(3);
  });
  $("#again").addEventListener("click",function(){cin=cout=null;msg("");$("#bk-form").reset();g={ad:2,ch:0};updG();renderCal();step(1)});

  var lastFocus=null;
  function openBk(){lastFocus=document.activeElement;renderCal();updG();bk.classList.add("open");bk.setAttribute("aria-hidden","false");document.body.classList.add("lock");setTimeout(function(){$(".bk-x").focus({preventScroll:true})},60)}
  function closeBk(){bk.classList.remove("open");bk.setAttribute("aria-hidden","true");document.body.classList.remove("lock");if(lastFocus)lastFocus.focus({preventScroll:true})}
  $$("[data-book]").forEach(function(b){b.addEventListener("click",openBk)});
  $$("[data-close]",bk).forEach(function(b){b.addEventListener("click",closeBk)});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"){if(lb.classList.contains("open"))closeLb();else if(bk.classList.contains("open"))closeBk()}
    if(lb.classList.contains("open")){if(e.key==="ArrowLeft")show(cur-1);if(e.key==="ArrowRight")show(cur+1)}
  });
  if(location.hash==="#rezervisi")openBk();
})();
