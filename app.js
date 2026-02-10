const content = document.getElementById("content");

// ========================
// SPA Navigation
// ========================
function showPage(page) {
  if (page === "home") homePage();
  if (page === "courses") coursesPage();
  if (page === "notes") notesPage();
  if (page === "focus") focusPage();
  if (page === "stats") statsPage();
}

window.onload = () => {
  // setup IndexedDB
  initDB();
  showPage("home");
};

// ========================
// IndexedDB setup
// ========================
let db;
function initDB() {
  const request = indexedDB.open("StudyAppDB", 1);

  request.onupgradeneeded = function(e) {
    db = e.target.result;
    if (!db.objectStoreNames.contains("courses")) {
      const store = db.createObjectStore("courses", { keyPath: "name" });
      store.createIndex("name", "name", { unique: true });
    }
  };

  request.onsuccess = function(e) {
    db = e.target.result;
  };
}

// ========================
// Home Page
// ========================
function homePage() {
  let sessions = Number(localStorage.getItem("sessions") || 0);

  content.innerHTML = `
    <div class="card">
      <h2>👋 مرحبا بك!</h2>
      <p>ركزي، نظمي، وتعلمي بشكل ممتع 🌱</p>
    </div>

    <div class="card">
      <h3>⏱️ جلسات التركيز الأخيرة</h3>
      <p>${sessions} جلسات</p>
    </div>
  `;
}

// ========================
// Courses Page
// ========================
function coursesPage() {
  content.innerHTML = `
    <div class="card">
      <h2>📚 كورساتي</h2>
      <input id="courseName" placeholder="اسم المادة">
      <button onclick="addCourse()">إضافة مادة</button>
      <input class="search-bar" id="courseSearch" placeholder="بحث داخل المواد..." oninput="loadCourses()">
      <ul id="courseList"></ul>
    </div>
  `;
  loadCourses();
}

function addCourse() {
  let name = document.getElementById("courseName").value.trim();
  if (!name) return;

  const tx = db.transaction("courses", "readwrite");
  const store = tx.objectStore("courses");
  store.put({ name: name, summary: "", pdf: null, video: null });

  tx.oncomplete = () => {
    document.getElementById("courseName").value = "";
    loadCourses();
  };
}

function loadCourses() {
  const list = document.getElementById("courseList");
  if (!list) return;

  let search = document.getElementById("courseSearch")?.value.toLowerCase() || "";

  list.innerHTML = "";
  const tx = db.transaction("courses", "readonly");
  const store = tx.objectStore("courses");

  store.openCursor().onsuccess = function(e) {
    const cursor = e.target.result;
    if (cursor) {
      const course = cursor.value;
      if (!course.name.toLowerCase().includes(search)) { cursor.continue(); return; }

      list.innerHTML += `
        <li>
          <b>${course.name}</b>
          <button onclick="editCourse('${course.name}')">✏️ تعديل</button>
          <button onclick="deleteCourse('${course.name}')">🗑️ حذف</button>

          <div style="margin-top:5px; background:#f0f0f0; padding:5px; border-radius:8px;">
            <p><b>ملخص:</b> ${course.summary || "لا يوجد"}</p>
            ${course.pdf ? `<p>📄 PDF:</p><iframe src="${course.pdf}"></iframe>` : `<p>📄 PDF: لا يوجد</p>`}
            ${course.video ? `<p>🎥 فيديو:</p><video src="${course.video}" controls></video>` : `<p>🎥 فيديو: لا يوجد</p>`}
          </div>
        </li>
      `;
      cursor.continue();
    }
  };
}

function deleteCourse(name) {
  const tx = db.transaction("courses", "readwrite");
  const store = tx.objectStore("courses");
  store.delete(name);
  tx.oncomplete = () => loadCourses();
}

function editCourse(name) {
  const tx = db.transaction("courses", "readonly");
  const store = tx.objectStore("courses");
  store.get(name).onsuccess = function(e) {
    const course = e.target.result;

    content.innerHTML = `
      <div class="card">
        <h2>✏️ تعديل: ${course.name}</h2>

        <label>ملخص النص:</label>
        <textarea id="summaryText">${course.summary}</textarea>

        <label>رفع PDF:</label>
        <input type="file" id="pdfFile" accept="application/pdf">

        <label>رفع فيديو (MP4):</label>
        <input type="file" id="videoFile" accept="video/*">

        <button onclick="saveCourseFiles('${course.name}')">💾 حفظ الملفات</button>
        <button onclick="coursesPage()">↩️ رجوع للكورسات</button>

        <hr>
        <h3>الملفات الحالية:</h3>
        ${course.pdf ? `<p>📄 PDF موجود</p>` : `<p>📄 PDF: لا يوجد</p>`}
        ${course.video ? `<p>🎥 فيديو موجود</p>` : `<p>🎥 فيديو: لا يوجد</p>`}
      </div>
    `;
  };
}

function saveCourseFiles(name) {
  const summary = document.getElementById("summaryText").value;
  const pdfInput = document.getElementById("pdfFile");
  const videoInput = document.getElementById("videoFile");

  const tx = db.transaction("courses", "readwrite");
  const store = tx.objectStore("courses");

  store.get(name).onsuccess = function(e) {
    const course = e.target.result;
    course.summary = summary;

    const savePDF = () => {
      if (videoInput.files[0]) {
        const readerV = new FileReader();
        readerV.onload = ev => {
          course.video = ev.target.result;
          store.put(course);
          tx.oncomplete = () => coursesPage();
        };
        readerV.readAsDataURL(videoInput.files[0]);
      } else {
        store.put(course);
        tx.oncomplete = () => coursesPage();
      }
    };

    if (pdfInput.files[0]) {
      const reader = new FileReader();
      reader.onload = ev => {
        course.pdf = ev.target.result;
        savePDF();
      };
      reader.readAsDataURL(pdfInput.files[0]);
    } else {
      savePDF();
    }
  };
}

// ========================
// Notes Page
// ========================
function notesPage() {
  content.innerHTML = `
    <div class="card">
      <h2>📝 ملاحظاتي</h2>
      <textarea id="noteText" placeholder="اكتب ملاحظتك هنا...">${localStorage.getItem("note") || ""}</textarea>
      <button onclick="saveNoteWithEffects()">💾 حفظ الملاحظة</button>
      <p id="savedNote">${localStorage.getItem("note") || ""}</p>
    </div>
  `;
}

function saveNote() {
  const note = document.getElementById("noteText").value;
  localStorage.setItem("note", note);
  document.getElementById("savedNote").innerText = note;
}

// ========================
// Focus Page
// ========================
let time = 25*60;
let interval = null;

function focusPage() {
  content.innerHTML = `
    <div class="card">
      <h2>⏱️ وضع التركيز</h2>
      <h1 id="timer">25:00</h1>
      <button onclick="startTimer()">ابدأ</button>
    </div>
  `;
}

function startTimer() {
  if(interval) return;
  interval = setInterval(() => {
    time--;
    let m = Math.floor(time/60);
    let s = time%60;
    document.getElementById("timer").innerText = m + ":" + (s<10?"0":"")+s;
    if(time <=0){
      clearInterval(interval);
      interval = null;
      time = 25*60;
      let sessions = Number(localStorage.getItem("sessions")||0);
      localStorage.setItem("sessions", sessions+1);
      alert("🌱 جلسة مكتملة! ممتازة!");
      showPage("home");
    }
  },1000);
}

// ========================
// Stats Page
// ========================
function statsPage() {
  let sessions = Number(localStorage.getItem("sessions")||0);
  const tx = db.transaction("courses", "readonly");
  const store = tx.objectStore("courses");
  let coursesCount = 0;

  store.count().onsuccess = function(e){
    coursesCount = e.target.result;

    content.innerHTML = `
      <div class="card">
        <h2>📊 تقدمي</h2>
        <p>عدد جلسات التركيز: 🌟 ${sessions}</p>
        <p>عدد المواد: 📚 ${coursesCount}</p>
        <p>هل لديك ملاحظات محفوظة؟ 📝 ${localStorage.getItem("note")?"نعم":"لا"}</p>
      </div>
    `;
  };
}