const ROOM_OPTIONS = ["Küche","Bad/WC","HWR","Boden/Speicher","Wohnzimmer","Schlafzimmer","Büro"];

const entries = [];
const keys = [];

function log(msg){
  const el = document.getElementById("statusLog");
  el.textContent += `[${new Date().toLocaleTimeString()}] ${msg}\n`;
  el.scrollTop = el.scrollHeight;
}

function escapeHtml(s){
  return String(s||"").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"
  }[c]));
}

function dataURLToBlob(dataurl){
  const arr = dataurl.split(",");
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while(n--) u8[n] = bstr.charCodeAt(n);
  return new Blob([u8], { type: mime });
}

async function fileToScaledDataUrl(file, maxWidth=450){
  return new Promise((resolve,reject)=>{
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = ()=>{
      const scale = maxWidth / img.width;
      const w = maxWidth;
      const h = img.height * scale;

      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(img,0,0,w,h);

      const dataUrl = c.toDataURL("image/jpeg",0.9);
      URL.revokeObjectURL(url);
      resolve({ dataUrl, width:w, height:h });
    };
    img.onerror = ()=>reject("Bildfehler");
    img.src = url;
  });
}

/* ---------------- Schlüssel ---------------- */

function renderKeys(){
  const c = document.getElementById("keyList");
  c.innerHTML = "";

  if(keys.length === 0){
    c.innerHTML = `<div class="muted">Keine Schlüssel erfasst.</div>`;
    return;
  }

  keys.forEach((k, idx)=>{
    const d = document.createElement("div");
    d.className = "entry";
    d.innerHTML = `
      <div class="flex-row">
        <strong>${escapeHtml(k.room)}</strong>
        <span class="muted">(${k.count} Schlüssel)</span>
        <button class="small right removeKeyEntryBtn" data-idx="${idx}">Entfernen</button>
      </div>
    `;
    c.appendChild(d);
  });

  c.querySelectorAll(".removeKeyEntryBtn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      keys.splice(Number(btn.dataset.idx),1);
      renderKeys();
    });
  });
}

document.getElementById("addKeyBtn").addEventListener("click", ()=>{
  const div = document.createElement("div");
  div.className = "roomForm";

  div.innerHTML = `
    <label>Raum / Zweck
      <input class="keyRoom" type="text">
    </label>
    <label>Anzahl
      <input class="keyCount" type="number" min="0" value="1">
    </label>
    <button class="small saveKeyBtn">Speichern</button>
    <button class="small removeKeyBtn">Entfernen</button>
  `;

  div.querySelector(".saveKeyBtn").addEventListener("click", ()=>{
    const room = div.querySelector(".keyRoom").value.trim();
    const count = Number(div.querySelector(".keyCount").value);
    if(!room){ alert("Bitte Raum/Zweck eingeben"); return; }
    keys.push({ room, count });
    renderKeys();
    div.remove();
  });

  div.querySelector(".removeKeyBtn").addEventListener("click", ()=>div.remove());

  document.getElementById("keyList").appendChild(div);
});

/* ---------------- Räume ---------------- */

function renderEntries(){
  const c = document.getElementById("entriesContainer");
  c.innerHTML = "";

  if(entries.length === 0){
    c.innerHTML = `<div class="muted">Keine Einträge gespeichert.</div>`;
    return;
  }

  entries.forEach((en, idx)=>{
    const d = document.createElement("div");
    d.className = "entry";

    d.innerHTML = `
      <div class="flex-row">
        <strong>${escapeHtml(en.room)}</strong>
        <span class="muted">${new Date(en.createdAt).toLocaleString()}</span>
        <button class="small right removeEntryBtn" data-idx="${idx}">Entfernen</button>
      </div>
      <div><strong>Zustand:</strong> ${escapeHtml(en.status)}</div>
      <div><strong>Notiz:</strong> ${escapeHtml(en.note)}</div>
    `;

    const row = document.createElement("div");
    row.className = "thumbRow";

    en.photos.forEach(p=>{
      const img = document.createElement("img");
      img.src = p.dataUrl;
      img.className = "thumb";
      row.appendChild(img);
    });

    d.appendChild(row);
    c.appendChild(d);
  });

  c.querySelectorAll(".removeEntryBtn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      entries.splice(Number(btn.dataset.idx),1);
      renderEntries();
    });
  });
}

document.getElementById("addRoomBtn").addEventListener("click", ()=>{
  const div = document.createElement("div");
  div.className = "roomForm";

  const options = ROOM_OPTIONS.map(o=>`<option>${o}</option>`).join("");

  div.innerHTML = `
    <div class="flex-row">
      <strong>Neuer Eintrag</strong>
      <button class="small right saveEntryBtn">Speichern</button>
    </div>

    <label>Raum
      <select class="roomSelect">${options}</select>
    </label>

    <label>Zustand
      <select class="statusSelect">
        <option value="ok">OK</option>
        <option value="mangel">Mangel</option>
      </select>
    </label>

    <label>Notiz
      <textarea class="noteInput" rows="3"></textarea>
    </label>

    <label>Bilder
      <input class="photoInput" type="file" accept="image/*" capture="environment" multiple>
    </label>

    <div class="thumbRow photoPreview"></div>

    <button class="small removeFormBtn">Formular entfernen</button>
  `;

  const photoInput = div.querySelector(".photoInput");
  const preview = div.querySelector(".photoPreview");
  let stagedPhotos = [];

  photoInput.addEventListener("change", async e=>{
    for(const f of e.target.files){
      const { dataUrl, width, height } = await fileToScaledDataUrl(f, 450);
      stagedPhotos.push({ name:f.name, dataUrl, width, height });

      const img = document.createElement("img");
      img.src = dataUrl;
      img.className = "thumb";
      preview.appendChild(img);
    }
    photoInput.value = "";
  });

  div.querySelector(".removeFormBtn").addEventListener("click", ()=>div.remove());

  div.querySelector(".saveEntryBtn").addEventListener("click", ()=>{
    const room = div.querySelector(".roomSelect").value;
    const status = div.querySelector(".statusSelect").value;
    const note = div.querySelector(".noteInput").value;
    const id = "e_"+Date.now();
    const createdAt = new Date().toISOString();

    entries.push({ id, room, status, note, photos: stagedPhotos.slice(), createdAt });
    renderEntries();
    div.remove();
  });

  document.getElementById("roomFormsContainer").appendChild(div);
});

document.getElementById("clearAllBtn").addEventListener("click", ()=>{
  entries.length = 0;
  renderEntries();
});

/* ---------------- JSON ---------------- */

document.getElementById("downloadJsonBtn").addEventListener("click", ()=>{
  const model = buildModel();
  const json = JSON.stringify(model,null,2);
  const blob = new Blob([json],{type:"application/json"});

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `protocol_${model.id}.json`;
  a.click();
});

/* ---------------- MODEL ---------------- */

function buildModel(){
  return {
    id: "p_"+Date.now(),
    createdAt: new Date().toISOString(),

    meter: {
      gas: document.getElementById("meterGas").value || null,
      strom: document.getElementById("meterStrom").value || null,
      wasser: document.getElementById("meterWasser").value || null
    },

    keys: keys.slice(),

    entries: entries.map(en=>({
      id: en.id,
      room: en.room,
      status: en.status,
      note: en.note,
      photoNames: en.photos.map(p=>p.name),
      createdAt: en.createdAt
    })),

    signature: signaturePad && !signaturePad.isEmpty()
      ? `signature_${Date.now()}.png`
      : null
  };
}
