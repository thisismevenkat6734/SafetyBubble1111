(() => {
"use strict";
const $=id=>document.getElementById(id), STORE="safety-bubble-guest-v1";
const dialog=$("appDialog"), body=$("dialogBody"), title=$("dialogTitle"), eyebrow=$("dialogEyebrow");
let toastTimer=null,currentPosition=null;
const state=loadState();
function loadState(){try{const raw=localStorage.getItem(STORE),d=raw?JSON.parse(raw):{};return{contacts:Array.isArray(d.contacts)?d.contacts:[],journey:d.journey&&typeof d.journey==="object"?d.journey:null,checklist:d.checklist&&typeof d.checklist==="object"?d.checklist:{},...d};}catch{return{contacts:[],journey:null,checklist:{}};}}
function saveState(){try{localStorage.setItem(STORE,JSON.stringify(state));return true;}catch{notify("Browser could not save settings. Check device storage.");return false;}}
function notify(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2800);}
function openDialog(heading,content,label="SAFETY BUBBLE"){title.textContent=heading;eyebrow.textContent=label;body.innerHTML=content;if(!dialog.open)dialog.showModal();}
function closeDialog(){if(dialog.open)dialog.close();}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function validPhone(v){return /^[+]?[- 0-9]{7,18}$/.test(v.trim());}
function updateUI(){
$("contactStatus").textContent=state.contacts.length?state.contacts.length+" saved":"Not set up";
$("contactDetail").textContent=state.contacts.length?"Stored on this device only":"Add people you trust";
$("contactBtn").textContent=state.contacts.length?"Manage":"Add";
$("journeyStatus").textContent=state.journey?.active?"In progress":"Not active";
$("journeyDetail").textContent=state.journey?.active?state.journey.destination:"Share a trip with your circle";
$("journeyBtn").textContent=state.journey?.active?"View":"Start";
$("locationStatus").textContent=currentPosition?"Available now":"Not shared";
$("locationDetail").textContent=currentPosition?"Only shared after your action":"Enable only when needed";
$("locationBtn").textContent=currentPosition?"Refresh":"Enable";
}
function requestLocation(){return new Promise((resolve,reject)=>{if(!navigator.geolocation)return reject(new Error("This browser does not support location."));navigator.geolocation.getCurrentPosition(pos=>{currentPosition={lat:pos.coords.latitude,lng:pos.coords.longitude,accuracy:Math.round(pos.coords.accuracy)};updateUI();resolve(currentPosition);},err=>{const m={1:"Location permission was denied. Enable it in browser settings.",2:"Your current location is unavailable.",3:"Location request timed out. Try again."};reject(new Error(m[err.code]||"Unable to get location."));},{enableHighAccuracy:true,timeout:12000,maximumAge:15000});});}
function mapUrl(p){return"https://maps.google.com/?q="+encodeURIComponent(p.lat+","+p.lng);}
function shareText(text){if(navigator.share)return navigator.share({title:"Safety Bubble alert",text}).catch(err=>{if(err.name!=="AbortError")notify("Sharing could not be opened.");});if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(text).then(()=>notify("Message copied. Choose a trusted person to send it.")).catch(()=>notify("Could not copy. Please copy manually."));notify("Share is not available in this browser.");}
function contactsMarkup(){if(!state.contacts.length)return"<p>No trusted contacts saved on this device yet.</p>";return state.contacts.map((c,i)=>'<div class="contact-row"><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.phone)+'</small></div><button class="btn btn-secondary" data-remove="'+i+'" type="button">Remove</button></div>').join("");}
function showContacts(){
openDialog("Trusted contacts",'<p>Contacts are saved only in this browser on this device; they are not uploaded to a server.</p><div id="contactsList">'+contactsMarkup()+'</div><form id="contactForm"><div class="field"><label for="contactName">Contact name</label><input id="contactName" maxlength="60" required autocomplete="name"></div><div class="field"><label for="contactPhone">Phone number (include country code if needed)</label><input id="contactPhone" type="tel" maxlength="18" required autocomplete="tel"></div><button class="btn btn-good" type="submit">Save contact</button></form><div class="notice">Saving a contact does not notify them. SOS sharing requires your confirmation.</div>');
body.querySelectorAll("[data-remove]").forEach(btn=>btn.addEventListener("click",()=>{const i=Number(btn.dataset.remove);if(!Number.isInteger(i)||!state.contacts[i])return;state.contacts.splice(i,1);saveState();showContacts();updateUI();}));
$("contactForm").addEventListener("submit",e=>{e.preventDefault();const name=$("contactName").value.trim(),phone=$("contactPhone").value.trim();if(!name||!validPhone(phone))return notify("Enter a valid name and phone number.");if(state.contacts.some(c=>c.phone===phone))return notify("This number is already saved.");state.contacts.push({name,phone});saveState();showContacts();updateUI();notify("Trusted contact saved on this device.");});
}
function showLocation(){
openDialog("Share your location",'<p>Location is requested only after you press the button. Nothing is sent automatically.</p><div id="locationResult" class="info">Waiting for your action.</div><div class="btn-row"><button id="getLocation" class="btn btn-good" type="button">Get current location</button><button id="shareLocation" class="btn btn-secondary" type="button" disabled>Share location link</button></div><p>Permission is controlled by your browser and device.</p>');
$("getLocation").addEventListener("click",async()=>{$("locationResult").textContent="Getting location…";try{const p=await requestLocation();$("locationResult").textContent="Location ready. Accuracy approximately "+p.accuracy+" metres. Not shared yet.";$("shareLocation").disabled=false;}catch(e){$("locationResult").textContent=e.message;}});
$("shareLocation").addEventListener("click",()=>{if(currentPosition)shareText("My current location: "+mapUrl(currentPosition));});
}
function showEmergency(){
openDialog("Emergency actions",'<div class="notice">Use emergency services if you are in immediate danger. This website cannot dispatch police, track you in the background or guarantee delivery.</div><div class="field"><label for="emergencyCountry">Emergency number</label><select id="emergencyCountry"><option value="112">India — 112 (Emergency Response Support System)</option><option value="911">United States / Canada — 911</option><option value="999">United Kingdom — 999</option><option value="">Other — use your local emergency number</option></select></div><div class="btn-row"><a id="callNow" class="btn btn-danger" href="tel:112">Call emergency number</a><button class="btn btn-secondary" id="prepareSOS" type="button">Prepare SOS message</button></div><p>Calls depend on network, SIM and device support.</p>');
$("emergencyCountry").addEventListener("change",e=>{$("callNow").href=e.target.value?"tel:"+e.target.value:"tel:";});
$("prepareSOS").addEventListener("click",async()=>{let loc="Location unavailable";try{loc=mapUrl(await requestLocation());}catch{}const list=state.contacts.length?"Saved trusted contacts: "+state.contacts.map(c=>c.name+" ("+c.phone+")").join(", "):"No trusted contacts are saved.";closeDialog();shareText("EMERGENCY: I may need help. Please contact me. My location: "+loc+". "+list);});
}
function showJourney(){
const active=Boolean(state.journey?.active);
openDialog(active?"Safe journey in progress":"Start a safe journey",active?'<p>Journey status is stored on this device.</p><div class="info"><strong>Destination:</strong> '+esc(state.journey.destination)+'<br><strong>Expected arrival:</strong> '+esc(state.journey.arrival||"Not specified")+'</div><div class="btn-row"><button id="journeyShare" class="btn btn-good">Share journey details</button><button id="endJourney" class="btn btn-secondary">End journey</button></div><div class="notice">Local reminder only; no background movement tracking or missed-arrival alerts.</div>':'<form id="journeyForm"><div class="field"><label for="destination">Destination</label><input id="destination" required maxlength="100" placeholder="Where are you going?"></div><div class="field"><label for="arrival">Expected arrival (optional)</label><input id="arrival" type="datetime-local"></div><button class="btn btn-good" type="submit">Start journey</button></form><div class="notice">This web build does not monitor movement or send missed-arrival alerts.</div>');
if(active){$("journeyShare").addEventListener("click",async()=>{let loc="";try{loc="\nCurrent location: "+mapUrl(await requestLocation());}catch{}shareText("I'm travelling to "+state.journey.destination+". Expected arrival: "+(state.journey.arrival||"not specified")+loc);});$("endJourney").addEventListener("click",()=>{state.journey=null;saveState();updateUI();closeDialog();notify("Journey ended on this device.");});}
else $("journeyForm").addEventListener("submit",e=>{e.preventDefault();const destination=$("destination").value.trim();if(!destination)return;state.journey={active:true,destination,arrival:$("arrival").value||""};saveState();updateUI();showJourney();notify("Journey started on this device.");});
}
function showSafetyPlan(){
const items=[["contacts","I have added trusted people"],["emergency","I know my local emergency number"],["location","I know how to share my current location"],["route","I have planned a safer route"],["charged","My phone has enough battery"],["help","I know a nearby safe place"]];
openDialog("My safety checklist",'<p>Use this checklist to prepare before travelling.</p>'+items.map(([id,label])=>'<label class="check-row"><input type="checkbox" data-check="'+id+'"'+(state.checklist[id]?" checked":"")+'> '+label+'</label>').join("")+'<div class="info">Saved locally. This is not a safety score and cannot predict risk.</div>');
body.querySelectorAll("[data-check]").forEach(input=>input.addEventListener("change",()=>{state.checklist[input.dataset.check]=input.checked;saveState();}));
}
function showGuide(){openDialog("Help & limitations",'<h3>Available features</h3><p>• Guest access without an account.<br>• Local trusted contacts.<br>• Emergency dialler link.<br>• User-initiated location and sharing.<br>• Manual safe-journey status and checklist.<br>• PWA installation where supported.</p><h3>Not included in this static build</h3><p>• Automatic SMS or background calling.<br>• 24/7 monitoring, AI threat detection or police dispatch.<br>• Background location tracking.<br>• Verified volunteer network.<br>• Guaranteed emergency response or message delivery.</p><div class="notice">For immediate danger, contact your official emergency service. Do not rely on this website as your only safety plan.</div>');}
function showPrivacy(){
openDialog("Privacy & device data",'<p><strong>Guest-first:</strong> no login or server profile is required.</p><p><strong>Local storage:</strong> contacts, journey status and checklist choices are stored in this browser using localStorage. Anyone with access to the browser profile may view them.</p><p><strong>Location:</strong> requested only after an action. Kept in page memory unless you choose to share a map link.</p><p><strong>External sharing:</strong> after you choose to share, the receiving app/service handles the content under its own privacy policy.</p><div class="btn-row"><button class="btn btn-secondary" id="exportData">Export local data</button><button class="btn btn-danger" id="clearData">Delete local data</button></div><div class="notice">Deleting local data cannot retract messages or links already shared.</div>');
$("exportData").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="safety-bubble-local-data.json";a.click();URL.revokeObjectURL(url);});
$("clearData").addEventListener("click",()=>{if(!confirm("Delete all Safety Bubble data stored in this browser?"))return;localStorage.removeItem(STORE);state.contacts=[];state.journey=null;state.checklist={};updateUI();closeDialog();notify("Local data deleted.");});
}
function bind(id,fn){const el=$(id);if(el)el.addEventListener("click",fn);}
bind("heroSOS",showEmergency);bind("callCard",showEmergency);bind("setupContacts",showContacts);bind("contactBtn",showContacts);bind("contactsCard",showContacts);bind("locationBtn",showLocation);bind("locationCard",showLocation);bind("journeyBtn",showJourney);bind("journeyCard",showJourney);bind("safetyPlanCard",showSafetyPlan);bind("guideCard",showGuide);bind("settingsBtn",showPrivacy);bind("privacyBtn",showPrivacy);
bind("appDialog",e=>{if(e.target===dialog)closeDialog();});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();$("installBtn").hidden=false;$("installBtn").onclick=async()=>{e.prompt();await e.userChoice;$("installBtn").hidden=true;};});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
updateUI();
})();