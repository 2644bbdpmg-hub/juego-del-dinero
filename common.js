import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {getAuth,signInAnonymously,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export * from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export const configured=!!(firebaseConfig.apiKey&&firebaseConfig.projectId);
export let db=null;
export function ready(){
  if(!configured)return Promise.reject(new Error('sin-config'));
  const app=initializeApp(firebaseConfig);db=getFirestore(app);const auth=getAuth(app);
  return new Promise((ok,no)=>{const off=onAuthStateChanged(auth,u=>{if(u){off();ok(u)}});signInAnonymously(auth).catch(no)});
}
export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pct=n=>(n>0?'+':'')+(Math.round(n*10)/10).toLocaleString('es-MX')+'%';
export const EMOJIS=['🦈','🐢','🦁','🚀','🤑','🐷','🦄','🐻','🦊','🐯','🐙','🦉','🐝','🐼','🦖','🐳','🦅','🐸','🐵','🐺','🦩','🐨','🐲','👑'];
export const KEEP=(k,v)=>{try{v===undefined?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
export const GET=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
