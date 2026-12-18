(() => {
 const $=id=>document.getElementById(id);
 const prompt=$("prompt"), toast=$("toast");
 const say=message=>{toast.textContent=message;toast.classList.add("show");clearTimeout(say.timer);say.timer=setTimeout(()=>toast.classList.remove("show"),4500)};
 $("year").textContent=new Date().getFullYear();
 const pairs=[["genre","sumGenre"],["language","sumLanguage"],["voice","sumVocals"],["mood","sumMood"],["length","sumLength"]];
 pairs.forEach(([input,out])=>$(input).addEventListener("change",()=>$(out).textContent=$(input).value));
 prompt.addEventListener("input",()=>$("charCount").textContent=prompt.value.length+" / 1800");
 $("samplePrompt").addEventListener("click",()=>{prompt.value="A festive Sepedi and English Lekompo song about coming from Zebediela, celebrating life and success with friends. Catchy melodic hook, energetic log drums, warm bass, bright synths, confident relaxed male vocals, a memorable chorus and a big dance outro."; $("genre").value="Lekompo";$("language").value="Mixed South African languages";$("voice").value="Male vocals";$("mood").value="Festive and energetic";$("tempo").value="Dance (113–125 BPM)";prompt.dispatchEvent(new Event("input"));pairs.forEach(([a,b])=>$(b).textContent=$(a).value);say("Example song idea loaded. Make it your own.");});
 $("instrumental").addEventListener("change",e=>{if(e.target.checked)$("writeLyrics").checked=false;});
 $("writeLyrics").addEventListener("change",e=>{if(e.target.checked)$("instrumental").checked=false;});
 $("accountBtn").addEventListener("click",()=>say("Artist accounts and saved song libraries are planned for the next build stage."));
 $("composer").addEventListener("submit",e=>{
   e.preventDefault();
   const idea=prompt.value.trim();if(!idea){say("Please describe the song you want to make.");return;}
   const details={prompt:idea,genre:$("genre").value,language:$("language").value,vocal_direction:$("instrumental").checked?"Instrumental only":$("voice").value,mood:$("mood").value,tempo:$("tempo").value,length:$("length").value,generate_lyrics:$("writeLyrics").checked};
   const enhanced=[details.genre+" song", "Language: "+details.language, "Vocal direction: "+details.vocal_direction, "Mood: "+details.mood, "Tempo: "+details.tempo, "Length: "+details.length, details.prompt].join(". ");
   $("generateBtn").disabled=true;$("generateBtn").textContent="Checking music engine…";
   setTimeout(()=>{$("generateBtn").disabled=false;$("generateBtn").innerHTML='Prepare my song <span>✦</span>';say("Your song brief is ready. Real audio generation is not connected yet: we still need an authorised music API, its commercial product permission and a secure server key.");console.info("Mzanzi Music AI generation brief",details,"Provider-ready prompt:",enhanced);},450);
 });
})();