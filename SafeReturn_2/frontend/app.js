const $ = (s)=>document.querySelector(s);
const $$ = (s)=>document.querySelectorAll(s);
let token = localStorage.getItem("sr_token") || "";
let role  = localStorage.getItem("sr_role")  || "citizen";
let name  = localStorage.getItem("sr_name")  || "";

function show(el){ el.classList.remove("hidden"); el.classList.add("flex"); }
function hide(el){ el.classList.add("hidden"); el.classList.remove("flex"); }

$("#btnLogin").onclick = ()=> show($("#loginModal"));
$("#closeLogin").onclick = ()=> hide($("#loginModal"));
$("#btnRegister").onclick = ()=> show($("#registerModal"));
$("#closeRegister").onclick = ()=> hide($("#registerModal"));
$("#btnPost").onclick = ()=> show($("#postModal"));
$("#closePost").onclick = ()=> hide($("#postModal"));

// 3D Bot toggle
$("#btnBot").onclick = ()=> show($("#botPanel"));
$("#closeBot").onclick = ()=> hide($("#botPanel"));

$("#doRegister").onclick = async ()=>{
  const res = await fetch(`${API}/api/auth/register`, {
    method:"POST", headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ email: $("#r_email").value, password: $("#r_password").value, name: $("#r_email").value.split("@")[0], role: $("#r_role").value })
  });
  const data = await res.json();
  if(data.token){ token=data.token; role=data.role; name=data.name||""; localStorage.setItem("sr_token", token); localStorage.setItem("sr_role", role); localStorage.setItem("sr_name", name); alert("Registered!"); hide($("#registerModal")); }
  else alert(data.error || "Failed");
};

$("#doLogin").onclick = async ()=>{
  const res = await fetch(`${API}/api/auth/login`, {
    method:"POST", headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ email: $("#email").value, password: $("#password").value })
  });
  const data = await res.json();
  if(data.token){ token=data.token; role=data.role; name=data.name||""; localStorage.setItem("sr_token", token); localStorage.setItem("sr_role", role); localStorage.setItem("sr_name", name); alert("Logged in!"); hide($("#loginModal")); }
  else alert(data.error || "Failed");
};

$("#createItem").onclick = async ()=>{
  const payload = {
    title: $("#title").value,
    description: $("#description").value,
    category: $("#category").value,
    zone: $("#zone").value,
    status: $("#status").value,
    urgency: $("#urgency").value,
    image_url: $("#image_url").value || null
  };
  const res = await fetch(`${API}/api/items`, {
    method:"POST",
    headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if(data.id){
    alert("Item posted!");
    // show suggestions
    const box = $("#suggestions"), list = $("#suggestList");
    list.innerHTML = "";
    (data.suggested_matches||[]).forEach(m=>{
      const card = document.createElement("div");
      card.className="border rounded p-2";
      card.innerHTML = `
        <div class="flex gap-2">
          ${m.image_url ? `<img src="${m.image_url}" class="w-16 h-16 object-cover rounded">` : ""}
          <div>
            <div class="font-semibold">${m.title}</div>
            <div class="text-sm text-slate-600">${m.zone} • Match: ${m.score}</div>
          </div>
        </div>`;
      list.appendChild(card);
    });
    if((data.suggested_matches||[]).length){ show(box); }
    fetchItems(); // refresh list
  } else {
    alert(data.error || "Failed");
  }
};

$("#btnFilter").onclick = ()=> fetchItems();

async function fetchItems(){
  const qs = new URLSearchParams();
  if($("#fQ").value) qs.set("q", $("#fQ").value);
  if($("#fStatus").value) qs.set("status", $("#fStatus").value);
  if($("#fCat").value) qs.set("category", $("#fCat").value);
  if($("#fZone").value) qs.set("zone", $("#fZone").value);
  if($("#fUrg").value) qs.set("urgency", $("#fUrg").value);
  const res = await fetch(`${API}/api/items?`+qs.toString());
  const data = await res.json();
  const wrap = $("#items");
  wrap.innerHTML = "";
  data.forEach(d=>{
    const card = document.createElement("div");
    card.className = "bg-white border rounded-xl shadow-sm p-3";
    card.innerHTML = `
      ${d.image_url ? `<img src="${d.image_url}" class="w-full h-40 object-cover rounded-lg mb-2">` : ""}
      <div class="flex items-center justify-between">
        <div class="font-semibold">${d.title}</div>
        <span class="text-xs px-2 py-1 rounded ${d.status==='lost'?'bg-red-100 text-red-700':'bg-green-100 text-green-700'}">${d.status}</span>
      </div>
      <div class="text-sm text-slate-600 mt-1">${d.zone} • ${d.category} • ${d.urgency}</div>
      <div class="text-sm mt-1">${d.description.substring(0,100)}${d.description.length>100?'...':''}</div>
      <div class="flex gap-2 mt-2">
        <a class="text-sm underline" href="${API}/public/item/${d.id}" target="_blank">View QR Page</a>
        ${d.claimed?'<span class="text-sm text-green-700">Claimed ✅</span>':'<button data-id="'+d.id+'" class="claimBtn text-sm px-2 py-1 border rounded">Claim</button>'}
      </div>
    `;
    wrap.appendChild(card);
  });
  // wire claim buttons
  $$(".claimBtn").forEach(btn=>{
    btn.onclick = async ()=>{
      if(!token) return alert("Please login first.");
      const msg = prompt("Add proof/description for verification:");
      if(msg===null) return;
      const res = await fetch(`${API}/api/claims`, {
        method:"POST",
        headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
        body: JSON.stringify({ item_id: btn.dataset.id, message: msg })
      });
      const data = await res.json();
      if(data.id) alert("Claim submitted. Await police verification.");
      else alert(data.error || "Failed");
    };
  });
}

fetchItems();


