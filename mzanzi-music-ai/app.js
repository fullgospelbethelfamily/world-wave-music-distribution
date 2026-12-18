(() => {
 const $=id=>document.getElementById(id);
 const cfg=window.WW_CONFIG||{};
 const supabase=window.supabase?.createClient(cfg.supabaseUrl,cfg.supabaseKey);
 const prompt=$("prompt"),toast=$("toast");
 let user=null,authMode="signup",entitlement=null;
 const say=message=>{toast.textContent=message;toast.classList.add("show");clearTimeout(say.timer);say.timer=setTimeout(()=>toast.classList.remove("show"),5000)};
 $("year").textContent=new Date().getFullYear();
 const pairs=[["genre","sumGenre"],["language","sumLanguage"],["voice","sumVocals"],["mood","sumMood"],["length","sumLength"]];
 pairs.forEach(([input,out])=>$(input).addEventListener("change",()=>$(out).textContent=$(input).value));
 prompt.addEventListener("input",()=> $("charCount").textContent=prompt.value.length+" / 1800");
 $("samplePrompt").addEventListener("click",()=>{prompt.value="A festive Sepedi and English Lekompo song about coming from Zebediela, celebrating life and success with friends. Catchy melodic hook, energetic log drums, warm bass, bright synths, confident relaxed male vocals, a memorable chorus and a big dance outro."; $("genre").value="Lekompo";$("language").value="Mixed South African languages";$("voice").value="Male vocals";$("mood").value="Festive and energetic";$("tempo").value="Dance (113–125 BPM)";prompt.dispatchEvent(new Event("input"));pairs.forEach(([a,b])=>$(b).textContent=$(a).value);say("Example song idea loaded. Make it your own.");});
 $("instrumental").addEventListener("change",e=>{if(e.target.checked)$("writeLyrics").checked=false;});
 $("writeLyrics").addEventListener("change",e=>{if(e.target.checked)$("instrumental").checked=false;});
 function openAuth(mode){authMode=mode;$("authOverlay").classList.remove("hidden");$("authTitle").textContent=mode==="signup"?"Create your artist account":"Welcome back";$("authSubmit").textContent=mode==="signup"?"Create free account":"Log in";$("artistName").classList.toggle("hidden",mode!=="signup");$("artistName").required=mode==="signup";$("authPassword").autocomplete=mode==="signup"?"new-password":"current-password";$("authHelp").textContent=mode==="signup"?"Register free. Your seven-day trial begins on the official platform launch date.":"Log in to check your free credits and saved songs.";}
 function closeAuth(){$("authOverlay").classList.add("hidden");}
 $("accountBtn").addEventListener("click",()=>user? $("artistAccount").scrollIntoView({behavior:"smooth"}):openAuth("signup"));
 $("authClose").addEventListener("click",closeAuth);
 $("switchAuth").addEventListener("click",()=>openAuth(authMode==="signup"?"login":"signup"));
 $("authForm").addEventListener("submit",async e=>{
  e.preventDefault();if(!supabase)return say("Account service is not configured yet.");
  const email=$("authEmail").value.trim(),password=$("authPassword").value;
  $("authSubmit").disabled=true;
  try{
   if(authMode==="signup"){
    const stage=$("artistName").value.trim();if(!stage)throw new Error("Enter your artist or stage name.");
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{stage_name:stage,app_name:"Mzanzi Music AI"}}});if(error)throw error;
    closeAuth();
    if(data.session){user=data.user;await showAccount();}
    else say("Registration created. Check your email to confirm your account, then log in.");
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;closeAuth();await showAccount();say("Welcome back to your studio.");
   }
  }catch(err){say(err.message||"Could not complete registration.");}
  finally{$("authSubmit").disabled=false;}
 });
 $("signOutBtn").addEventListener("click",async()=>{if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)return say(error.message);user=null;$("artistAccount").classList.add("hidden");$("accountBtn").textContent="Artist login / Register";say("You have signed out.");});
 async function showAccount(){
  $("artistAccount").classList.remove("hidden");$("artistWelcome").textContent="Welcome, "+(user.user_metadata?.stage_name||"Artist");$("artistEmail").textContent=user.email||"";$("accountBtn").textContent="My studio";$("artistAccount").scrollIntoView({behavior:"smooth"});
  const {data,error}=await supabase.rpc("mzanzi_get_entitlement");if(error){$("trialMessage").textContent="Your account is ready, but the credit service needs attention: "+error.message;return;}
  entitlement=data;
  $("planStatus").textContent=({prelaunch:"Registered · launch pending",trial:"7-day launch trial", "monthly-free":"Free monthly plan"})[data.phase]||data.phase;
  $("creditsLeft").textContent=data.credits_remaining+" / "+data.credits_limit;
  $("downloadStatus").textContent=data.can_download?"Enabled during trial / paid plan":"Locked until subscription";
  if(data.phase==="prelaunch")$("trialMessage").textContent="Your account is registered. The official launch date has not been set yet. Your 7-day trial and 10 free song credits will begin for everyone on launch day.";
  else if(data.phase==="trial")$("trialMessage").textContent="Launch trial is active. You have "+data.credits_remaining+" of 10 free song credits remaining. MP3 downloads are enabled during this seven-day period.";
  else $("trialMessage").textContent="Your launch trial has ended. You receive 2 free song generations per calendar month. You can listen online; downloads require an active paid subscription.";
  const {data:songs,error:songError}=await supabase.from("mzanzi_song_jobs").select("id,prompt,genre,language,status,created_at,audio_path").order("created_at",{ascending:false}).limit(30);
  if(songError){$("mySongs").textContent="Your songs will appear here once generation is activated.";return;}
  if(!songs?.length){$("mySongs").textContent="No songs yet. Your generated tracks will appear here once the music engine is connected.";return;}
  $("mySongs").innerHTML=songs.map(s=>'<div class="song-row"><b>'+escapeHtml(s.prompt.slice(0,90))+'</b><span>'+escapeHtml(s.genre)+' · '+escapeHtml(s.status)+'</span></div>').join("");
 }
 function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 $("upgradeBtn").addEventListener("click",()=>say("Paid subscriptions will be activated after we connect a payment provider. No payment is being collected yet."));
 $("composer").addEventListener("submit",e=>{
  e.preventDefault();const idea=prompt.value.trim();if(!idea)return say("Please describe your song.");
  if(!user){openAuth("signup");return say("Register or log in first to use your artist credits.");}
  say("Your song brief is ready, but the authorised AI music engine is not connected yet. No credit has been used. We will activate generation only after the provider is approved and securely connected.");
 });
 if(supabase){supabase.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;showAccount();}});supabase.auth.onAuthStateChange((_event,session)=>{if(session){user=session.user;}else if(user){user=null;$("artistAccount").classList.add("hidden");$("accountBtn").textContent="Artist login / Register";}});}

 // Browser-based multitrack recording beta: each take is stored locally in memory.
 const studioTracks=[];
 let recorder=null,recordChunks=[],recordingStream=null;
 const status=$("studioStatus"),trackList=$("studioTracks");
 function renderTracks(){
  if(!studioTracks.length){trackList.innerHTML='<div class="empty-library">Your recorded vocals, backing tracks and imported beats will appear here.</div>';return;}
  trackList.innerHTML=studioTracks.map((t,i)=>'<div class="daw-track"><div class="daw-track-head"><b>'+escapeHtml(t.name)+'</b><span>TRACK '+(i+1)+'</span></div><audio controls preload="metadata" src="'+t.url+'"></audio><div class="daw-track-actions"><button type="button" data-play="'+i+'">Play</button><button type="button" data-download="'+i+'">Download</button><button type="button" data-remove="'+i+'">Remove</button></div></div>').join("");
 }
 function addAudio(name,blob){const url=URL.createObjectURL(blob);studioTracks.push({name,blob,url});renderTracks();}
 $("recordTrack").addEventListener("click",async()=>{
  if(recorder?.state==="recording"){recorder.stop();$("recordTrack").textContent="● Record track";$("recordTrack").classList.remove("recording");return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return status.textContent="This browser does not support microphone recording. Try a current Chrome browser over HTTPS.";
  try{
   recordingStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   recorder=new MediaRecorder(recordingStream);recordChunks=[];
   recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data);};
   recorder.onstop=()=>{const blob=new Blob(recordChunks,{type:recorder.mimeType||"audio/webm"});if(blob.size)addAudio($("trackName").value.trim()||"Vocal take",blob);recordingStream?.getTracks().forEach(t=>t.stop());recordingStream=null;status.textContent="Recording saved in this browser session. Add another track for backing vocals or harmonies.";};
   recorder.start();$("recordTrack").textContent="■ Stop recording";$("recordTrack").classList.add("recording");status.textContent="Recording… sing your part. Press Stop recording when finished.";
  }catch(err){status.textContent=err.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access in your browser settings.":"Could not start microphone: "+err.message;}
 });
 $("importTrack").addEventListener("change",e=>{Array.from(e.target.files||[]).forEach(file=>addAudio(file.name.replace(/\.[^.]+$/,""),file));status.textContent="Imported "+(e.target.files?.length||0)+" audio file(s).";e.target.value="";});
 trackList.addEventListener("click",e=>{
  const p=e.target.closest("[data-play]"),d=e.target.closest("[data-download]"),r=e.target.closest("[data-remove]");
  if(p){const audio=trackList.children[Number(p.dataset.play)]?.querySelector("audio");audio?.play();return;}
  if(d){const t=studioTracks[Number(d.dataset.download)];if(t){const a=document.createElement("a");a.href=t.url;a.download=t.name.replace(/[^a-z0-9-_]+/gi,"-")+".webm";a.click();}return;}
  if(r){const i=Number(r.dataset.remove);URL.revokeObjectURL(studioTracks[i].url);studioTracks.splice(i,1);renderTracks();}
 });
 $("playAll").addEventListener("click",()=>{const audios=Array.from(trackList.querySelectorAll("audio"));audios.forEach(a=>{a.currentTime=0;a.play().catch(()=>{});});});
 $("stopAll").addEventListener("click",()=>trackList.querySelectorAll("audio").forEach(a=>{a.pause();a.currentTime=0;}));
 $("aiBeatBtn").addEventListener("click",()=>say("AI beat generation will be enabled after we secure an API agreement that permits a multi-user music studio. No charge or credit has been used."));


 // Voice-first beat builder. Original vocal is held separately from instrumental tracks.
 let leadVocalBlob=null, leadVocalUrl=null, leadVocalRecorder=null, leadVocalStream=null, leadVocalChunks=[];
 const voiceStatus=$("voiceFirstStatus"), voicePreview=$("voicePreview"), voiceAudio=$("voicePreviewAudio");
 function setLeadVocal(name,blob){
  if(leadVocalUrl)URL.revokeObjectURL(leadVocalUrl);
  leadVocalBlob=blob;leadVocalUrl=URL.createObjectURL(blob);voiceAudio.src=leadVocalUrl;
  $("voiceFileName").textContent=name+" · "+(blob.type||"audio file");
  voicePreview.classList.remove("hidden");$("generateVoiceBeat").disabled=false;
  voiceStatus.textContent="Lead vocal loaded. Listen to it, choose your instrumental style, then prepare your beat request.";
 }
 $("uploadLeadVocal").addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  if(!file.type.startsWith("audio/")){voiceStatus.textContent="Please choose an audio file.";return;}
  setLeadVocal(file.name.replace(/\\.[^.]+$/,""),file);e.target.value="";
 });
 $("recordLeadVocal").addEventListener("click",async()=>{
  if(leadVocalRecorder?.state==="recording"){leadVocalRecorder.stop();$("recordLeadVocal").textContent="● Record lead vocal";$("recordLeadVocal").classList.remove("recording");return;}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){voiceStatus.textContent="Microphone recording is not supported in this browser. Please upload a vocal recording instead.";return;}
  try{
   leadVocalStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
   leadVocalRecorder=new MediaRecorder(leadVocalStream);leadVocalChunks=[];
   leadVocalRecorder.ondataavailable=ev=>{if(ev.data.size)leadVocalChunks.push(ev.data);};
   leadVocalRecorder.onstop=()=>{
    const blob=new Blob(leadVocalChunks,{type:leadVocalRecorder.mimeType||"audio/webm"});
    if(blob.size){const name=$("voiceTrackName").value.trim()||"Lead vocal";setLeadVocal(name,blob);addAudio(name,blob);}
    leadVocalStream?.getTracks().forEach(t=>t.stop());leadVocalStream=null;
    voiceStatus.textContent="Your lead vocal has been recorded and added to the multitrack session. You can now choose the backing style.";
   };
   leadVocalRecorder.start();$("recordLeadVocal").textContent="■ Stop recording";$("recordLeadVocal").classList.add("recording");voiceStatus.textContent="Recording your lead vocal… sing your part, then press Stop recording.";
  }catch(err){voiceStatus.textContent=err.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access or upload a vocal file.":"Could not start recording: "+err.message;}
 });
 $("removeLeadVocal").addEventListener("click",()=>{
  if(leadVocalRecorder?.state==="recording")leadVocalRecorder.stop();
  if(leadVocalUrl)URL.revokeObjectURL(leadVocalUrl);
  leadVocalBlob=null;leadVocalUrl=null;voiceAudio.removeAttribute("src");voicePreview.classList.add("hidden");$("generateVoiceBeat").disabled=true;
  voiceStatus.textContent="Lead vocal removed. Record or upload a vocal to continue.";
 });
 $("generateVoiceBeat").addEventListener("click",()=>{
  if(!leadVocalBlob){voiceStatus.textContent="Record or upload your lead vocal first.";return;}
  const brief={
   workflow:"audio-conditioned instrumental generation",
   vocal_file_name:$("voiceFileName").textContent,
   vocal_mime_type:leadVocalBlob.type||"audio/unknown",
   vocal_size_bytes:leadVocalBlob.size,
   genre:$("beatGenre").value,
   mood:$("beatMood").value,
   tempo:$("beatTempo").value,
   vocal_language:$("beatLanguage").value,
   instruments:$("beatInstruments").value.trim(),
   preserve_original_vocal:$("preserveVocal").checked,
   output:"instrumental only; retain the uploaded lead vocal as a separate track"
  };
  voiceStatus.textContent="Your voice-first production brief is ready: "+brief.genre+", "+brief.mood+", "+brief.tempo+". The audio-conditioned AI provider is not connected yet, so the vocal has not been uploaded and no generation has started.";
  say("Your voice-first beat brief is prepared. No credits used; AI engine connection is still required.");
  console.info("Mzanzi voice-first production brief",brief);
 });

})();