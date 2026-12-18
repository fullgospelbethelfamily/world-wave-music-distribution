(() => {
  const cfg = window.WW_CONFIG || {};
  const toastEl = document.getElementById("toast");
  const $ = id => document.getElementById(id);
  const client = window.supabase?.createClient(cfg.supabaseUrl, cfg.supabaseKey);
  let user = null, isAdmin = false, authMode = "signup", statements = [];
  $("year").textContent = new Date().getFullYear();

  function toast(message) {
    toastEl.textContent = message; toastEl.classList.remove("hidden");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => toastEl.classList.add("hidden"), 4200);
  }
  function fail(error) { console.error(error); toast(error?.message || "Something went wrong. Please try again."); }
  function money(amount, currency="ZAR") {
    return new Intl.NumberFormat("en-ZA",{style:"currency",currency}).format(Number(amount || 0));
  }
  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function openAuth(mode) {
    authMode = mode; $("auth-modal").classList.remove("hidden"); $("auth-title").textContent = mode === "signup" ? "Create your free account" : "Welcome back";
    $("auth-description").textContent = mode === "signup" ? "Start your artist journey. Registration is free." : "Login to manage your music and royalties.";
    $("signup-fields").classList.toggle("hidden", mode !== "signup");
    $("tab-signup").classList.toggle("active", mode === "signup"); $("tab-login").classList.toggle("active", mode === "login");
    $("auth-submit").textContent = mode === "signup" ? "Create free account" : "Login";
    $("auth-password").autocomplete = mode === "signup" ? "new-password" : "current-password";
    $("auth-message").textContent = mode === "signup" ? "By registering, you agree to submit only music you have rights to distribute. Distribution terms will be presented for acceptance before a release is distributed." : "Use the email and password you registered with.";
  }
  function closeAuth(){ $("auth-modal").classList.add("hidden"); }
  ["open-login"].forEach(id => $(id).addEventListener("click",()=>openAuth("login")));
  ["open-signup","hero-join","bottom-join"].forEach(id => $(id).addEventListener("click",()=>openAuth("signup")));
  $("tab-signup").addEventListener("click",()=>openAuth("signup")); $("tab-login").addEventListener("click",()=>openAuth("login"));
  $("modal-close").addEventListener("click",closeAuth); $("modal-x").addEventListener("click",closeAuth);

  async function refreshSession() {
    if (!client) { toast("Supabase configuration is missing."); return; }
    const {data,error} = await client.auth.getSession(); if(error) return fail(error);
    await setUser(data.session?.user || null);
  }
  async function setUser(nextUser) {
    user = nextUser; isAdmin = user?.app_metadata?.role === "admin";
    $("account-area").classList.toggle("hidden",!user);
    if (!user) { $("admin-dashboard").classList.add("hidden"); $("artist-dashboard").classList.remove("hidden"); return; }
    $("welcome-title").textContent = isAdmin ? "Administration" : "Your artist dashboard";
    $("account-email").textContent = user.email || "";
    $("admin-dashboard").classList.toggle("hidden",!isAdmin);
    $("artist-dashboard").classList.toggle("hidden",isAdmin);
    $("account-area").scrollIntoView({behavior:"smooth",block:"start"});
    if (isAdmin) await loadAdmin(); else await loadArtist();
  }
  $("auth-form").addEventListener("submit",async e=>{
    e.preventDefault(); if(!client) return toast("Supabase is not configured.");
    const email=$("auth-email").value.trim(), password=$("auth-password").value;
    $("auth-submit").disabled=true;
    try {
      if(authMode==="signup") {
        const stage=$("signup-stage").value.trim(), legal=$("signup-name").value.trim();
        if(!stage || !legal) throw new Error("Please enter your artist name and full name.");
        if(!$("rights-confirm").checked) throw new Error("Please confirm that you have the rights to submit this music and understand the royalty split.");
        const {data,error}=await client.auth.signUp({email,password,options:{data:{stage_name:stage,legal_name:legal}}});
        if(error) throw error;
        if(data.session) { closeAuth(); await setUser(data.user); toast("Welcome to World Wave! Your account is ready."); }
        else { toast("Registration received. Check your email for the confirmation link, then log in."); closeAuth(); }
      } else {
        const {data,error}=await client.auth.signInWithPassword({email,password}); if(error) throw error;
        closeAuth(); await setUser(data.user); toast("You are logged in.");
      }
    } catch(err){fail(err);} finally {$("auth-submit").disabled=false;}
  });
  $("sign-out").addEventListener("click",async()=>{const {error}=await client.auth.signOut();if(error)return fail(error);await setUser(null);toast("Signed out.");});

  async function loadArtist() {
    const {data:profile,error}=await client.from("artist_profiles").select("*").eq("user_id",user.id).maybeSingle(); if(error)return fail(error);
    if(profile){$("stage-name").value=profile.stage_name||"";$("legal-name").value=profile.legal_name||"";$("country").value=profile.country||"South Africa";$("phone").value=profile.phone||"";$("bio").value=profile.bio||"";}
    await Promise.all([loadSubmissions(),loadRoyalties(),loadPayouts(),loadTransfers()]);
  }
  $("profile-form").addEventListener("submit",async e=>{
    e.preventDefault(); const row={user_id:user.id,stage_name:$("stage-name").value.trim(),legal_name:$("legal-name").value.trim(),country:$("country").value.trim()||"South Africa",phone:$("phone").value.trim(),bio:$("bio").value.trim(),updated_at:new Date().toISOString()};
    const {user_id,...profileFields}=row; const {error}=await client.from("artist_profiles").update(profileFields).eq("user_id",user_id); if(error)return fail(error);toast("Artist profile saved.");
  });
  async function loadSubmissions(){
    const {data,error}=await client.from("music_submissions").select("id,title,primary_artist_name,genre,release_type,release_date,status,admin_notes,submitted_at").eq("artist_id",user.id).order("submitted_at",{ascending:false});
    if(error)return fail(error); const host=$("submissions-list");
    if(!data?.length){host.className="empty-state";host.textContent="No music submitted yet. Your releases will appear here.";return;}
    host.className="";host.innerHTML=data.map(s=>`<div class="release-row"><div><strong>${safe(s.title)}</strong><small>${safe(s.primary_artist_name)} · ${safe(s.release_type)} · ${safe(s.genre||"Genre not set")}</small>${s.admin_notes?`<small>Admin note: ${safe(s.admin_notes)}</small>`:""}</div><span class="tag ${safe(s.status)}">${safe(s.status.replace("_"," "))}</span></div>`).join("");
  }
  $("submission-form").addEventListener("submit",async e=>{
    e.preventDefault(); const tracks=Array.from($("audio-file").files||[]), art=$("art-file").files[0];
    if(!tracks.length)return toast("Please choose at least one audio track.");
    if(tracks.length>1 && $("release-type").value==="single")return toast("Choose EP or Album when uploading multiple tracks.");
    if(tracks.some(file=>file.size>150*1024*1024) || (art && art.size>150*1024*1024))return toast("Each file must be 150 MB or smaller.");
    const allowed={mp3:"audio/mpeg",wav:"audio/wav",flac:"audio/flac",m4a:"audio/mp4"};
    for(const file of tracks){const ext=(file.name.split(".").pop()||"").toLowerCase();if(!allowed[ext])return toast("Please upload MP3, WAV, FLAC or M4A audio files.");}
    if($("release-type").value==="album" && tracks.length<2)return toast("Please select at least two tracks for an album. Albums can contain 10 or more tracks.");
    const artExt=art?(art.name.split(".").pop()||"").toLowerCase():"";
    const artMime=art?({jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp"}[artExt]):null;
    if(art && !artMime)return toast("Artwork must be JPG, PNG or WEBP.");
    const btn=e.submitter;btn.disabled=true;btn.textContent="Uploading…";
    try{
      const safeName=f=>f.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      const uploaded=[];
      for(let i=0;i<tracks.length;i++){
        btn.textContent="Uploading track "+(i+1)+" of "+tracks.length+"…";
        const file=tracks[i], ext=(file.name.split(".").pop()||"").toLowerCase();
        const path=user.id+"/"+Date.now()+"-"+String(i+1).padStart(2,"0")+"-"+safeName(file);
        const up=await client.storage.from(cfg.storageBucket).upload(path,file,{upsert:false,contentType:allowed[ext]});
        if(up.error)throw up.error;
        uploaded.push({track_number:i+1,title:file.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").trim(),audio_path:path});
      }
      const audioPath=uploaded[0].audio_path;
      let artPath=null;
      if(art){artPath=user.id+"/"+Date.now()+"-cover-"+safeName(art);const img=await client.storage.from(cfg.storageBucket).upload(artPath,art,{upsert:false,contentType:artMime});if(img.error)throw img.error;}
      const {data:release,error}=await client.from("music_submissions").insert({artist_id:user.id,title:$("track-title").value.trim(),primary_artist_name:$("track-artist").value.trim(),genre:$("genre").value.trim()||null,release_type:$("release-type").value,release_date:$("release-date").value||null,audio_path:audioPath,artwork_path:artPath}).select("id").single();
      if(error)throw error;
      const rows=uploaded.map(t=>({...t,submission_id:release.id,artist_id:user.id}));
      const {error:trackError}=await client.from("release_tracks").insert(rows);
      if(trackError)throw trackError;
      e.target.reset();$("track-file-list").textContent="Select one track for a single, or multiple tracks for an EP or album. Albums can contain 10+ tracks.";toast(tracks.length+" track(s) submitted for review.");await loadSubmissions();
    }catch(err){fail(err);}finally{btn.disabled=false;btn.textContent="Submit music for review";}
  });
  async function loadTransfers(){
    const {data,error}=await client.from("catalogue_transfer_requests").select("id,current_distributor,transfer_scope,artist_name,dsp_profile_urls,release_details,status,admin_notes,submitted_at").eq("artist_id",user.id).order("submitted_at",{ascending:false});
    if(error)return fail(error);const host=$("transfer-list");
    if(!data?.length){host.className="empty-state";host.textContent="No catalogue transfer requests yet.";return;}
    host.className="";host.innerHTML=data.map(t=>`<div class="release-row"><div><strong>${safe(t.artist_name)} · ${safe(t.current_distributor)}</strong><small>${safe(t.transfer_scope.replace("_"," "))} · Submitted ${safe(new Date(t.submitted_at).toLocaleDateString())}</small>${t.admin_notes?`<small>World Wave note: ${safe(t.admin_notes)}</small>`:""}</div><span class="tag">${safe(t.status.replaceAll("_"," "))}</span></div>`).join("");
  }
  $("transfer-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!$("transfer-rights").checked||!$("transfer-active").checked)return toast("Please confirm the rights and keep your existing releases active.");
    const btn=e.submitter;btn.disabled=true;btn.textContent="Submitting…";
    try{
      const {error}=await client.from("catalogue_transfer_requests").insert({artist_id:user.id,current_distributor:$("transfer-distributor").value,transfer_scope:$("transfer-scope").value,artist_name:$("transfer-artist").value.trim(),dsp_profile_urls:$("transfer-profiles").value.trim()||null,release_details:$("transfer-details").value.trim(),rights_confirmed:true,old_distribution_active_confirmed:true});
      if(error)throw error;e.target.reset();toast("Catalogue transfer request received. Your current releases must remain active.");await loadTransfers();
    }catch(err){fail(err);}finally{btn.disabled=false;btn.textContent="Submit catalogue transfer request";}
  });
  async function loadRoyalties(){
    const {data,error}=await client.from("royalty_statements").select("id,period_start,period_end,gross_amount,currency,artist_share,world_wave_share,status").eq("artist_id",user.id).order("period_end",{ascending:false});
    if(error)return fail(error);statements=data||[];const host=$("royalties-list"),select=$("payout-statement");
    if(!statements.length){host.className="empty-state";host.textContent="No royalty statements have been issued yet.";select.innerHTML='<option value="">No statements available</option>';return;}
    host.className="";host.innerHTML=statements.map(s=>`<div class="royalty-row"><div><strong>${money(s.artist_share,s.currency)}</strong><small>${safe(s.period_start)} to ${safe(s.period_end)} · Your 80% share</small></div><span class="tag ${safe(s.status)}">${safe(s.status)}</span></div>`).join("");
    select.innerHTML='<option value="">Choose a statement</option>'+statements.filter(s=>s.status==="approved").map(s=>`<option value="${s.id}" data-amount="${s.artist_share}">${safe(s.period_start)} – ${safe(s.period_end)} · ${money(s.artist_share,s.currency)}</option>`).join("");
  }
  $("payout-statement").addEventListener("change",e=>{const opt=e.target.selectedOptions[0];if(opt?.dataset.amount)$("payout-amount").value=opt.dataset.amount;});
  $("payout-form").addEventListener("submit",async e=>{
    e.preventDefault();const statementId=$("payout-statement").value;if(!statementId)return toast("Choose an approved royalty statement.");
    const amount=Number($("payout-amount").value),statement=statements.find(s=>s.id===statementId);
    if(!statement || amount<250 || amount>Number(statement.artist_share))return toast("The minimum payout request is R250 and cannot exceed your available artist share.");
    const {error}=await client.from("artist_payout_requests").insert({artist_id:user.id,statement_id:statementId,amount,payout_method:$("payout-method").value.trim(),payout_details:$("payout-details").value.trim()});
    if(error)return fail(error);e.target.reset();toast("Payout request submitted.");await loadPayouts();
  });
  async function loadPayouts(){
    const {data,error}=await client.from("artist_payout_requests").select("amount,status,payout_method,requested_at").eq("artist_id",user.id).order("requested_at",{ascending:false});if(error)return fail(error);
    $("payouts-list").innerHTML=(data||[]).map(p=>`<div class="release-row"><span>${money(p.amount)} · ${safe(p.payout_method)}</span><span class="tag ${safe(p.status)}">${safe(p.status)}</span></div>`).join("");
  }

  async function loadAdmin(){
    const [artists,submissions,payouts,transfers]=await Promise.all([
      client.from("artist_profiles").select("user_id,stage_name,legal_name,country,phone,created_at").order("created_at",{ascending:false}),
      client.from("music_submissions").select("*").order("submitted_at",{ascending:false}),
      client.from("artist_payout_requests").select("*").order("requested_at",{ascending:false}),
      client.from("catalogue_transfer_requests").select("*").order("submitted_at",{ascending:false})
    ]);
    if(artists.error)return fail(artists.error);if(submissions.error)return fail(submissions.error);if(payouts.error)return fail(payouts.error);if(transfers.error)return fail(transfers.error);
    const artistList=artists.data||[], artistMap=Object.fromEntries(artistList.map(a=>[a.user_id,a]));
    $("admin-artists").innerHTML=artistList.length?artistList.map(a=>`<div class="admin-row"><div><strong>${safe(a.stage_name||"Artist profile")}</strong><small>${safe(a.legal_name||"")} · ${safe(a.country||"")}</small><small>${safe(a.phone||"")}</small></div></div>`).join(""):'<div class="empty-state">No artist accounts yet.</div>';
    $("royalty-artist").innerHTML='<option value="">Choose artist</option>'+artistList.map(a=>`<option value="${a.user_id}">${safe(a.stage_name||a.legal_name||a.user_id)}</option>`).join("");
    $("admin-submissions").innerHTML=(submissions.data||[]).length?submissions.data.map(s=>`<div class="admin-row"><div><strong>${safe(s.title)} · ${safe(s.primary_artist_name)}</strong><small>${safe(artistMap[s.artist_id]?.stage_name||s.artist_id)} · ${safe(s.genre||"")}</small><small>Submitted ${safe(new Date(s.submitted_at).toLocaleDateString())}</small>${s.audio_path?`<button class="btn btn-quiet btn-small" data-audio="${safe(s.audio_path)}">Listen / download</button>`:""}</div><div class="admin-actions"><select data-status="${s.id}">${["submitted","in_review","approved","rejected","distributed"].map(st=>`<option value="${st}" ${s.status===st?"selected":""}>${st.replace("_"," ")}</option>`).join("")}</select><input data-note="${s.id}" placeholder="Admin note" value="${safe(s.admin_notes||"")}"><button class="btn btn-primary btn-small" data-save-review="${s.id}">Save</button></div></div>`).join(""):'<div class="empty-state">No music submissions yet.</div>';
    $("admin-transfers").innerHTML=(transfers.data||[]).length?transfers.data.map(t=>`<div class="admin-row"><div><strong>${safe(t.artist_name)} · ${safe(t.current_distributor)}</strong><small>${safe(artistMap[t.artist_id]?.stage_name||t.artist_id)} · ${safe(t.transfer_scope.replace("_"," "))}</small><small>${safe(t.release_details.slice(0,220))}</small>${t.dsp_profile_urls?`<small>Profiles: ${safe(t.dsp_profile_urls)}</small>`:""}<input data-transfer-note="${t.id}" placeholder="Admin note" value="${safe(t.admin_notes||"")}"></div><div class="admin-actions"><select data-transfer-status="${t.id}">${["awaiting_partner","submitted","verification_needed","approved_for_delivery","delivered_live","old_distribution_takedown_requested","completed","rejected","blocked"].map(st=>`<option value="${st}" ${t.status===st?"selected":""}>${st.replaceAll("_"," ")}</option>`).join("")}</select><button class="btn btn-primary btn-small" data-save-transfer="${t.id}">Save</button></div></div>`).join(""):'<div class="empty-state">No catalogue transfer requests yet.</div>';
    $("admin-payouts").innerHTML=(payouts.data||[]).length?payouts.data.map(p=>`<div class="admin-row"><div><strong>${money(p.amount)} · ${safe(artistMap[p.artist_id]?.stage_name||p.artist_id)}</strong><small>${safe(p.payout_method||"")} · ${safe(p.payout_details||"")}</small></div><div class="admin-actions"><select data-payout="${p.id}">${["requested","processing","paid","rejected"].map(st=>`<option value="${st}" ${p.status===st?"selected":""}>${st}</option>`).join("")}</select><button class="btn btn-primary btn-small" data-save-payout="${p.id}">Update</button></div></div>`).join(""):'<div class="empty-state">No payout requests.</div>';
  }
  $("admin-submissions").addEventListener("click",async e=>{
    const save=e.target.closest("[data-save-review]");if(save){const id=save.dataset.saveReview,status=document.querySelector(`[data-status="${id}"]`).value,note=document.querySelector(`[data-note="${id}"]`).value.trim();const {error}=await client.from("music_submissions").update({status,admin_notes:note,reviewed_at:new Date().toISOString()}).eq("id",id);if(error)return fail(error);toast("Review status updated.");await loadAdmin();return;}
    const audio=e.target.closest("[data-audio]");if(audio){const {data,error}=await client.storage.from(cfg.storageBucket).createSignedUrl(audio.dataset.audio,300);if(error)return fail(error);window.open(data.signedUrl,"_blank","noopener");}
  });
  $("admin-transfers").addEventListener("click",async e=>{
    const b=e.target.closest("[data-save-transfer]");if(!b)return;const id=b.dataset.saveTransfer,status=document.querySelector(`[data-transfer-status="${id}"]`).value,note=document.querySelector(`[data-transfer-note="${id}"]`).value.trim();
    const {error}=await client.from("catalogue_transfer_requests").update({status,admin_notes:note,updated_at:new Date().toISOString()}).eq("id",id);if(error)return fail(error);toast("Catalogue transfer status updated.");await loadAdmin();
  });
  $("admin-payouts").addEventListener("click",async e=>{const b=e.target.closest("[data-save-payout]");if(!b)return;const id=b.dataset.savePayout,status=document.querySelector(`[data-payout="${id}"]`).value;const {error}=await client.from("artist_payout_requests").update({status}).eq("id",id);if(error)return fail(error);toast("Payout status updated.");await loadAdmin();});
  $("royalty-form").addEventListener("submit",async e=>{
    e.preventDefault();const amount=Number($("gross-amount").value);if(amount<=0)return toast("Enter an amount greater than zero.");
    const {error}=await client.from("royalty_statements").insert({artist_id:$("royalty-artist").value,period_start:$("period-start").value,period_end:$("period-end").value,gross_amount:amount,currency:"ZAR",status:"approved"});
    if(error)return fail(error);e.target.reset();toast("Royalty statement saved. Artist 80% and World Wave 20% are calculated automatically.");await loadAdmin();
  });
  $("audio-file").addEventListener("change",e=>{
    const files=Array.from(e.target.files||[]);
    $("track-file-list").textContent=files.length?files.map((f,i)=>(i+1)+". "+f.name).join(" · "):"Select one track for a single, or multiple tracks for an EP or album. Albums can contain 10+ tracks.";
  });
  $("refresh-data").addEventListener("click",()=>loadArtist());
  if(client){client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>setUser(session?.user||null),0);});refreshSession();}
  else {console.error("World Wave Supabase config missing.");}
})();