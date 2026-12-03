window.$=id=>document.getElementById(id);
window.esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.fmt=n=>'$'+Math.round(n).toLocaleString('es-MX');
window.nice=v=>{const p=10**Math.floor(Math.log10(v||1)),m=v/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
window.tk=v=>v>=1e6?(Math.round(v/1e5)/10)+'M':Math.round(v/1e3)+'k';
window.confirmBox=(t,b,fn)=>{$('m-t').textContent=t;$('m-b').textContent=b;$('modal').classList.remove('hide');$('m-yes').onclick=()=>{$('modal').classList.add('hide');fn()};$('m-no').onclick=()=>$('modal').classList.add('hide')};
