// ========================
// Dark Mode Toggle
// ========================
function toggleDarkMode(){
  document.body.classList.toggle("dark-mode");
}

// ========================
// صوت عند حفظ الملاحظة
// ========================
function playSound(url){
  let audio = new Audio(url);
  audio.play();
}

// ========================
// Animation عند حفظ الملاحظة
// ========================
function animateNoteSaved(){
  const savedNote = document.getElementById("savedNote");
  if(!savedNote) return;
  savedNote.style.color = "#4CAF50";
  savedNote.style.fontWeight = "bold";
  setTimeout(()=>{
    savedNote.style.color = "";
    savedNote.style.fontWeight = "";
  },1500);
}

// ========================
// ربط الحفظ مع Animation و Sound
// ========================
function saveNoteWithEffects(){
  saveNote();
  animateNoteSaved();
  // إذا تحبي تضيف صوت عند الحفظ ضع رابط ملف صوتي هنا:
  // playSound("save.mp3");
}