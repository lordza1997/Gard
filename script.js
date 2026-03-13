const STORAGE_KEY = 'anniversaryRecap_v1';

/* Utility: load/save */
function loadState(){ try{ const raw = localStorage.getItem(STORAGE_KEY); return raw? JSON.parse(raw): {date:'', name:'', images:[], wish:{sender:'', text:''}} } catch(e){ console.error(e); return {date:'', name:'', images:[], wish:{sender:'', text:''}} } }
function saveState(state){ try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(e){ console.error(e); } }
function clearState(){ localStorage.removeItem(STORAGE_KEY); }

/* Image helpers */
function readFileAsDataURL(file){ return new Promise((res, rej)=>{ const r = new FileReader(); r.onload = ()=> res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }

/* INDEX page logic */
if(document.body.classList.contains('page-index') || document.querySelector('.page-index')){
  const state = loadState();
  const dateEl = document.getElementById('annivDate');
  const nameEl = document.getElementById('annivName');
  const inputFile = document.getElementById('imageInput');
  const preview = document.getElementById('preview');
  const uploadArea = document.getElementById('uploadArea');
  const nextBtn = document.getElementById('nextToWish');

  dateEl.value = state.date || '';
  nameEl.value = state.name || '';
  renderPreview(state.images || [], preview);

  // เปิด dialog เมื่อคลิกที่พื้นที่อัปโหลด
  uploadArea.addEventListener('click', ()=> inputFile.click());

  inputFile.addEventListener('change', async (e)=>{
    const files = Array.from(e.target.files).filter(f=>f.type.startsWith('image/'));
    if(!files.length) return;
    const results = await Promise.all(files.map(readFileAsDataURL));
    state.images = (state.images||[]).concat(results);
    saveState(state);
    renderPreview(state.images, preview);
    inputFile.value='';
  });

  uploadArea.addEventListener('drop', async (e)=>{ e.preventDefault(); uploadArea.classList.remove('dragover'); const files = Array.from(e.dataTransfer.files).filter(f=>f.type.startsWith('image/')); if(!files.length) return; const results = await Promise.all(files.map(readFileAsDataURL)); state.images = (state.images||[]).concat(results); saveState(state); renderPreview(state.images, preview); });
  ['dragenter','dragover'].forEach(ev=> uploadArea.addEventListener(ev,e=>{ e.preventDefault(); uploadArea.classList.add('dragover') }));
  ['dragleave','drop'].forEach(ev=> uploadArea.addEventListener(ev,e=>{ uploadArea.classList.remove('dragover') }));

  nextBtn.addEventListener('click', ()=>{
    // validation: วันที่และชื่อเหตุการณ์ต้องไม่ว่าง
    if(!dateEl.value || !nameEl.value.trim()){ alert('กรุณากรอกวันที่และชื่อเหตุการณ์ก่อนถัดไป'); return; }
    state.date = dateEl.value; state.name = nameEl.value.trim(); saveState(state); window.location.href = 'wish.html';
  });
}

/* WISH page logic */
if(document.body.classList.contains('page-wish') || document.querySelector('.page-wish')){
  const state = loadState();
  const senderEl = document.getElementById('wishSender');
  const textEl = document.getElementById('wishText');
  const back = document.getElementById('backToIndex');
  const next = document.getElementById('nextToSummary');

  senderEl.value = state.wish?.sender || '';
  textEl.value = state.wish?.text || '';

  back.addEventListener('click', ()=> window.location.href = 'index.html');
  next.addEventListener('click', ()=>{ state.wish = { sender: senderEl.value, text: textEl.value }; saveState(state); window.location.href = 'summary.html'; });
}

/* SUMMARY page logic */
if(document.body.classList.contains('page-summary') || document.querySelector('.page-summary')){
  const state = loadState();
  const sumDate = document.getElementById('sumDate');
  const sumName = document.getElementById('sumName');
  const sumImages = document.getElementById('sumImages');
  const sumWish = document.getElementById('sumWish');
  const back = document.getElementById('backToWish');
  const confirm = document.getElementById('confirmBtn');

  sumDate.textContent = state.date || '-';
  sumName.textContent = state.name || '-';
  sumWish.textContent = state.wish?.text ? (`${state.wish.sender ? state.wish.sender + ': ' : ''}${state.wish.text}`) : '-';
  renderPreview(state.images||[], sumImages, true);

  back.addEventListener('click', ()=> window.location.href = 'wish.html');
  confirm.addEventListener('click', ()=>{ /* keep data saved, go to recap */ window.location.href = 'recap.html'; });
}

/* RECAP page logic: multi-step (date → wish → sender → final) */
if(document.body.classList.contains('page-recap') || document.querySelector('.page-recap')){
  const state = loadState();
  let step = 1;
  const stepIndexEl = document.getElementById('stepIndex');
  const steps = {
    1: document.getElementById('stepDate'),
    2: document.getElementById('stepWish'),
    3: document.getElementById('stepSender'),
    4: document.getElementById('stepFinal')
  };

  const finalDate = document.getElementById('finalDate');
  const finalName = document.getElementById('finalName');
  const finalWish = document.getElementById('finalWish');
  const finalSender = document.getElementById('finalSender');
  const finalImages = document.getElementById('finalImages');
  const sumFinalDate = document.getElementById('sumFinalDate');
  const sumFinalName = document.getElementById('sumFinalName');
  const sumFinalWish = document.getElementById('sumFinalWish');

  function showStep(n){
    step = n;
    stepIndexEl.textContent = step;
    // toggle active class for slides
    Object.values(steps).forEach(el=> el.classList.remove('active'));
    steps[step].classList.add('active');

    if(step === 1){
      finalDate.textContent = state.date || '-';
      finalName.textContent = state.name || '-';
    } else if(step === 2){
      finalWish.textContent = state.wish?.text ? (`${state.wish.sender ? state.wish.sender + ': ' : ''}${state.wish.text}`) : '-';
    } else if(step === 3){
      finalSender.textContent = state.wish?.sender || '-';
    } else {
      sumFinalDate.textContent = state.date || '-';
      sumFinalName.textContent = state.name || '-';
      sumFinalWish.textContent = state.wish?.text ? (`${state.wish.sender ? state.wish.sender + ': ' : ''}${state.wish.text}`) : '-';
      // story images: show first image by default
      if(state.images && state.images.length){
        currentImg = 0; showStoryImage(currentImg); renderPreview(state.images||[], finalImages, true);
        renderDots(state.images.length);
      } else {
        document.getElementById('storyImage').src = '';
        document.getElementById('imageDots').innerHTML = '';
      }
    }
  }

  // navigation buttons for steps
  document.getElementById('toWishFromDate').addEventListener('click', ()=> showStep(2));
  document.getElementById('backFromWish').addEventListener('click', ()=> showStep(1));
  document.getElementById('toSender').addEventListener('click', ()=> showStep(3));
  document.getElementById('backFromSender').addEventListener('click', ()=> showStep(2));
  document.getElementById('toFinal').addEventListener('click', ()=> showStep(4));
  document.getElementById('backFromFinal').addEventListener('click', ()=> showStep(3));

  // global story arrows
  document.getElementById('globalPrev').addEventListener('click', ()=> { if(step>1) showStep(step-1); else /* at first step */ null; });
  document.getElementById('globalNext').addEventListener('click', ()=> { if(step<4) showStep(step+1); else /* at last step */ null; });

  // image carousel controls
  let currentImg = 0;
  function showStoryImage(i){ const imgs = state.images||[]; if(!imgs.length) return; i = (i + imgs.length) % imgs.length; currentImg = i; document.getElementById('storyImage').src = imgs[i]; updateDots(i); }
  document.getElementById('storyPrevImg').addEventListener('click', ()=> showStoryImage(currentImg-1));
  document.getElementById('storyNextImg').addEventListener('click', ()=> showStoryImage(currentImg+1));

  function renderDots(count){ const d = document.getElementById('imageDots'); d.innerHTML = ''; for(let i=0;i<count;i++){ const dot = document.createElement('div'); dot.className='dot'+(i===currentImg?' active':''); dot.addEventListener('click', ()=> showStoryImage(i)); d.appendChild(dot); } }
  function updateDots(activeIdx){ const d = document.getElementById('imageDots'); Array.from(d.children).forEach((c,idx)=> c.classList.toggle('active', idx===activeIdx)); }

  // keyboard navigation and swipe support
  window.addEventListener('keydown', (e)=>{
    if(e.key === 'ArrowRight'){
      if(step<4) showStep(step+1);
      else if(step===4 && (state.images||[]).length) showStoryImage(currentImg+1);
    }
    if(e.key === 'ArrowLeft'){
      if(step>1) showStep(step-1);
      else if(step===4 && (state.images||[]).length) showStoryImage(currentImg-1);
    }
  });

  // simple swipe detection for touch devices (image carousel)
  let touchStartX = null;
  const imgEl = document.getElementById('storyImage');
  imgEl.addEventListener('touchstart', (e)=>{ touchStartX = e.changedTouches[0].clientX; });
  imgEl.addEventListener('touchend', (e)=>{
    if(touchStartX === null) return; const diff = e.changedTouches[0].clientX - touchStartX; if(Math.abs(diff) > 50){ if(diff < 0) showStoryImage(currentImg+1); else showStoryImage(currentImg-1); } touchStartX = null;
  });

  document.getElementById('startOver').addEventListener('click', ()=>{ if(confirm('เริ่มใหม่และล้างข้อมูลทั้งหมด?')){ clearState(); window.location.href = 'index.html'; } });
  document.getElementById('exportRecap').addEventListener('click', ()=>{ const data = JSON.stringify(state, null, 2); const blob = new Blob([data], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='anniversary_recap.json'; a.click(); URL.revokeObjectURL(url); });

  // initialize on step 1
  showStep(1);
}

/* Render preview grid helper (with optional read-only mode) */
function renderPreview(images, container, readonly = false){ container.innerHTML=''; images.forEach((src, idx)=>{
  const wrap = document.createElement('div'); wrap.className='img';
  const img = document.createElement('img'); img.src = src; img.alt = `รูป ${idx+1}`;
  wrap.appendChild(img);
  if(!readonly){ const btn = document.createElement('button'); btn.className = 'remove'; btn.textContent = '✕'; btn.addEventListener('click', ()=>{ if(confirm('ต้องการลบรูปนี้ใช่หรือไม่?')){ const state = loadState(); state.images.splice(idx,1); saveState(state); renderPreview(state.images, container, readonly); } }); wrap.appendChild(btn); }
  container.appendChild(wrap);
}); }
