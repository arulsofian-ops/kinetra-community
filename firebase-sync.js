import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = (id) => document.getElementById(id);
const configReady = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("GANTI_") && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("GANTI_");
let auth=null, db=null, currentUser=null, syncTimer=null, syncing=false, pendingData=null, unsubscribeFitness=null;

function status(message, badge="Lokal") {
  if ($("cloudStatus")) $("cloudStatus").textContent=message;
  if ($("cloudBadge")) $("cloudBadge").textContent=badge;
}
function showAuthGate(show, message="") {
  document.body.classList.toggle("auth-pending", show);
  $("authGate")?.classList.toggle("visible", show);
  if ($("loginStatus") && message) $("loginStatus").textContent=message;
}
function setSignedIn(user) {
  currentUser=user;
  showAuthGate(!user, user ? "Berhasil masuk. Menyiapkan ruang pribadimu..." : "Silakan masuk dengan Google untuk melanjutkan.");
  if (!user) {
    status(configReady ? "Belum masuk. Data tetap tersimpan di perangkat ini." : "Tambahkan konfigurasi Firebase terlebih dahulu. Aplikasi lokal tetap bisa digunakan.", configReady ? "Lokal" : "Setup diperlukan");
    $("googleSignIn")?.classList.remove("hidden");
    $("googleSignOut")?.classList.add("hidden");
    $("profileSignOut")?.classList.add("hidden");
    ["profileDisplayName","profileNameDetail","homeDisplayName"].forEach(id=>{if($(id))$(id).textContent="Belum masuk";});
    ["profileEmail","profileEmailDetail"].forEach(id=>{if($(id))$(id).textContent="Masuk dengan Google untuk melihat profil";});
    ["profilePhoto","homeAvatar"].forEach(id=>{if($(id))$(id).src="./icon.svg";});
    if ($("profileMemberStatus")) $("profileMemberStatus").textContent="GUEST";
    if ($("googleSignIn")) $("googleSignIn").disabled=!configReady;
    return;
  }
  const displayName=user.displayName || (user.email ? user.email.split("@")[0] : "KINETRA Athlete");
  const photo=user.photoURL || "./icon.svg";
  ["profileDisplayName","profileNameDetail","homeDisplayName"].forEach(id=>{if($(id))$(id).textContent=displayName;});
  ["profileEmail","profileEmailDetail"].forEach(id=>{if($(id))$(id).textContent=user.email||"Email tidak tersedia";});
  ["profilePhoto","homeAvatar"].forEach(id=>{if($(id))$(id).src=photo;});
  if($("profileMemberStatus"))$("profileMemberStatus").textContent="GOOGLE ACCOUNT VERIFIED";
  status(`Akun aktif: ${displayName}. Data ruang pribadi ini tersinkron saat online.`, "Google terhubung");
  $("googleSignIn")?.classList.add("hidden");
  $("googleSignOut")?.classList.add("hidden");
  $("profileSignOut")?.classList.remove("hidden");
}
function uniqueBy(items, keyFn) {
  const map=new Map();
  for (const item of [...(items||[])]) map.set(keyFn(item), item);
  return [...map.values()];
}
function mergeData(local, cloud) {
  const a=local||{}, b=cloud||{};
  const measurements=uniqueBy([...(a.measurements||[]),...(b.measurements||[])],x=>`${x.date}|${x.weight}|${x.fat}|${x.waist}|${x.note||""}`).sort((x,y)=>(x.date||"").localeCompare(y.date||""));
  const sessions=uniqueBy([...(a.sessions||[]),...(b.sessions||[])],x=>`${x.date}|${x.day}|${x.startedAt||""}`).sort((x,y)=>(x.date||"").localeCompare(y.date||""));
  const wellnessMap=new Map();
  for (const item of [...(a.wellness||[]),...(b.wellness||[])]) wellnessMap.set(item.date,item);
  const checks={...(a.checks||{})};
  for (const [day, arr] of Object.entries(b.checks||{})) checks[day]=(checks[day]||[]).map((v,i)=>Boolean(v||arr?.[i]));
  for (const [day, arr] of Object.entries(b.checks||{})) { checks[day]=Array.from({length:Math.max((checks[day]||[]).length,(arr||[]).length)},(_,i)=>Boolean(checks[day]?.[i]||arr?.[i])); }
  const habits={...(a.habits||{})};
  for (const [date, arr] of Object.entries(b.habits||{})) habits[date]=Array.from({length:Math.max((habits[date]||[]).length,(arr||[]).length)},(_,i)=>Boolean(habits[date]?.[i]||arr?.[i]));
  return { ...a, ...b, measurements, sessions, wellness:[...wellnessMap.values()].sort((x,y)=>(x.date||"").localeCompare(y.date||"")), checks, habits };
}
async function syncNow(snapshot) {
  if (!currentUser || !db || !navigator.onLine || syncing) { pendingData=snapshot; return; }
  syncing=true;
  try {
    const ref=doc(db,"users",currentUser.uid,"private","fitness");
    await setDoc(ref,{data:snapshot,updatedAt:serverTimestamp(),schemaVersion:1},{merge:true});
    if ($("cloudLastSync")) $("cloudLastSync").textContent="Terakhir disinkronkan: "+new Date().toLocaleString("id-ID");
    status(`Data lokal dan cloud tersinkron untuk ${currentUser.email}.`,"Tersinkron");
    pendingData=null;
  } catch (err) {
    console.error("Firebase sync failed",err);
    pendingData=snapshot;
    status("Belum berhasil sinkron. Data lokal aman; coba lagi saat koneksi tersedia.","Menunggu koneksi");
  } finally { syncing=false; }
}
function queueSync(snapshot) {
  if (!currentUser) return;
  pendingData=snapshot;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>syncNow(pendingData),900);
}
async function hydrateFromCloud(user) {
  if (!db || !window.CepiApp) return;
  try {
    const ref=doc(db,"users",user.uid,"private","fitness");
    const snap=await getDoc(ref);
    if (snap.exists() && snap.data()?.data) {
      const cloudData=snap.data().data;
      window.CepiApp.replaceData(cloudData);
    } else {
      // New account: start clean. Never copy anonymous/local browser data into a member account.
      const empty={measurements:[],sessions:[],checks:{},habits:{},wellness:[]};
      window.CepiApp.replaceData(empty);
      await syncNow(empty);
    }
    // Keep other signed-in devices in sync while this app is open.
    if (unsubscribeFitness) unsubscribeFitness();
    unsubscribeFitness=onSnapshot(ref, remoteSnap=>{
      if (!remoteSnap.exists() || !remoteSnap.data()?.data || !window.CepiApp) return;
      const localNow=window.CepiApp.getData();
      const remoteData=remoteSnap.data().data;
      const merged=mergeData(localNow,remoteData);
      if (JSON.stringify(merged)!==JSON.stringify(localNow)) window.CepiApp.replaceData(merged);
      if (JSON.stringify(merged)!==JSON.stringify(remoteData)) queueSync(merged);
      if ($("cloudLastSync")) $("cloudLastSync").textContent="Cloud diperbarui: "+new Date().toLocaleString("id-ID");
    },err=>{
      console.error("Firebase live sync failed",err);
      status("Sinkronisasi langsung terputus. Data lokal tetap aman.","Offline / terputus");
    });
  } catch (err) {
    console.error("Firebase initial sync failed",err);
    status("Login berhasil, tetapi cloud belum dapat dibaca. Data lokal tetap aman.","Periksa koneksi / Rules");
  }
}

window.CepiCloud={queueSync, syncNow:()=>syncNow(window.CepiApp?.getData())};

if (!configReady) {
  setSignedIn(null);
  showAuthGate(true,"Konfigurasi Firebase belum terbaca. Periksa firebase-config.js.");
  if ($("loginGoogleButton")) $("loginGoogleButton").disabled=true;
  status("Konfigurasi Firebase diperlukan.","Setup diperlukan");
} else {
  try {
    const app=initializeApp(firebaseConfig);
    auth=getAuth(app); db=getFirestore(app);
    const provider=new GoogleAuthProvider();
    provider.setCustomParameters({prompt:"select_account"});
    const startGoogleLogin=async(btn)=>{
      btn.disabled=true; btn.textContent="Menghubungkan...";
      if ($("loginStatus")) $("loginStatus").textContent="Menghubungkan ke Google...";
      try { await signInWithPopup(auth,provider); }
      catch(err) {
        if (["auth/popup-blocked","auth/popup-closed-by-user","auth/cancelled-popup-request"].includes(err.code)) {
          try { await signInWithRedirect(auth,provider); } catch(e) { status("Login Google gagal: "+e.message,"Login gagal"); }
        } else status("Login Google gagal: "+err.message,"Login gagal");
      } finally { btn.disabled=false; btn.textContent="Masuk dengan Google"; }
    };
    $("googleSignIn")?.addEventListener("click",e=>startGoogleLogin(e.currentTarget));
    $("loginGoogleButton")?.addEventListener("click",e=>startGoogleLogin(e.currentTarget));
    const doSignOut=async()=>{if(confirm("Keluar dari KINETRA? Data cloud tetap aman dan bisa dibuka kembali setelah login.")){try{await signOut(auth);}catch(err){status("Tidak berhasil keluar: "+err.message,"Logout gagal");}}};
    $("googleSignOut")?.addEventListener("click",doSignOut);
    $("profileSignOut")?.addEventListener("click",doSignOut);
    getRedirectResult(auth).catch(err=>status("Login Google gagal: "+err.message,"Login gagal"));
    onAuthStateChanged(auth,async user=>{if(unsubscribeFitness){unsubscribeFitness();unsubscribeFitness=null;}window.CepiApp?.switchAccountScope(user?.uid||null);setSignedIn(user);if(user)await hydrateFromCloud(user);});
    window.addEventListener("online",()=>{if(pendingData&&currentUser)syncNow(pendingData);});
  } catch(err) {
    console.error(err);
    showAuthGate(true,"Firebase gagal diinisialisasi. Periksa konfigurasi dan domain resmi.");
    if ($("loginGoogleButton")) $("loginGoogleButton").disabled=true;
    status("Inisialisasi Firebase gagal. Periksa firebase-config.js.","Setup gagal");
  }
}
