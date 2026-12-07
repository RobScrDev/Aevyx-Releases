import { config } from './config.js';
const $=id=>document.getElementById(id);
let client=null,user=null,device=null,busy=false,renderEpoch=0;
const tell=s=>{$('message').textContent=s};
function showLogin(){$('loginMessage').textContent=client?'Choose a provider.':'Authentication is not configured: preview only.';$('login').showModal()}
$('navLogin').onclick=showLogin;$('heroLogin').onclick=showLogin;$('closeLogin').onclick=()=>$('login').close();$('heroDash').onclick=()=>$('dashboard').scrollIntoView({behavior:'smooth'});
async function render(){ const epoch=++renderEpoch; $('mode').textContent=user?'Signed in':'Preview';$('account').textContent=user?'Signed in':'Signed out';$('email').textContent=user?(user.email||'Authenticated account'):'Sign in with Google or Discord.';$('accountAction').textContent=user?'Sign out':'Sign in';$('navLogin').textContent=user?'My account':'Sign in';$('reset').disabled=true;$('device').textContent='Not linked';$('remaining').textContent=user?'…':'3 / 3';$('download').disabled=true;device=null;let left=user?0:3;$('download').textContent='Download unavailable';
if(user){const {data,error}=await client.rpc('aevyx_device_status');if(epoch!==renderEpoch)return;if(error){tell('Device status unavailable.');return}const row=data?.[0];if(row){device=row.device_label;left=row.resets_remaining;$('device').textContent=device||'Not linked';$('remaining').textContent=left+' / 3';$('reset').disabled=!device||left<=0||busy;}}
document.querySelectorAll('.bars i').forEach((el,i)=>el.classList.toggle('on',i<left));
if(user&&config.launcherUrl){try{const u=new URL(config.launcherUrl);if(u.protocol==='https:'&&u.hostname==='github.com'&&u.pathname.startsWith('/RobScrDev/Aevyx-Releases/releases/')){$('download').disabled=false;$('download').textContent='Download launcher'}}catch{}}
}
$('accountAction').onclick=async()=>{if(!user)return showLogin();const {error}=await client.auth.signOut();if(error)tell('Unable to sign out.');else{user=null;await render()}};
$('navLogin').onclick=()=>user?$('dashboard').scrollIntoView({behavior:'smooth'}):showLogin();
for(const provider of ['google','discord'])$(provider).onclick=async()=>{if(!client){$('loginMessage').textContent='Service not configured.';return}const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:location.origin+'/'}});if(error)$('loginMessage').textContent='Sign-in unavailable.'};
$('reset').onclick=async()=>{if(!client||!user||!device||busy||!confirm('Unlink this device? This will use one reset.'))return;busy=true;$('reset').disabled=true;try{const {error}=await client.rpc('aevyx_reset_device');tell(error?'Reset denied or unavailable.':'Device unlinked.');}finally{busy=false;await render()}};
$('download').onclick=()=>{if(!$('download').disabled)location.assign(config.launcherUrl)};
try{if(config.supabaseUrl&&config.supabasePublishableKey){const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');client=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{flowType:'pkce',detectSessionInUrl:true}});client.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;setTimeout(()=>render().catch(()=>tell('Service unavailable.')),0)});const {data}=await client.auth.getSession();user=data.session?.user||null;}await render()}catch{tell('Sign-in service unavailable.')}
