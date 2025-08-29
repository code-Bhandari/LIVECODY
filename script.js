// LIVE CODY main script - Monaco via CDN, persistence, resizing, zoom
let editors = {};
const iframe = document.getElementById('result');
const runBtn = document.getElementById('runBtn');
const autoRun = document.getElementById('autoRun');
const themeBtn = document.getElementById('themeBtn');
const exportBtn = document.getElementById('exportBtn');
const zoomIn = document.getElementById('zoomIn');
const zoomOut = document.getElementById('zoomOut');
const zoomDisplay = document.getElementById('zoomDisplay');
const divider = document.getElementById('divider');
const editorsEl = document.getElementById('editors');
const container = document.getElementById('container');

// persistent settings
let fontSize = Number(localStorage.getItem('lc_fontSize')) || 14;
let theme = localStorage.getItem('lc_theme') || 'vs-light';
let editorsHeight = localStorage.getItem('lc_editorsHeight') || null; // pixels or null

// init zoom display
function updateZoomDisplay(){ zoomDisplay.textContent = fontSize + 'px'; document.documentElement.style.setProperty('--font-size', fontSize + 'px'); }
updateZoomDisplay();

// Monaco setup
require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs' }});
require(['vs/editor/editor.main'], function() {
  monaco.editor.setTheme(theme);
  // create editors
  editors.html = monaco.editor.create(document.getElementById('editor-html'), {
    value: localStorage.getItem('lc_code_html') || '<!-- Your HTML here -->\\n<h1 style=\"text-align:center\">LIVE CODY</h1>',
    language: 'html',
    automaticLayout: true,
    fontSize: fontSize,
    minimap: { enabled: false }
  });
  editors.css = monaco.editor.create(document.getElementById('editor-css'), {
    value: localStorage.getItem('lc_code_css') || 'body{font-family: system-ui, -apple-system, \\\"Segoe UI\\\", Roboto, Arial; padding:20px} h1{ color:#f59e0b;}',
    language: 'css',
    automaticLayout: true,
    fontSize: fontSize,
    minimap: { enabled: false }
  });
  editors.js = monaco.editor.create(document.getElementById('editor-js'), {
    value: localStorage.getItem('lc_code_js') || 'console.log(\"LIVE CODY ready\")',
    language: 'javascript',
    automaticLayout: true,
    fontSize: fontSize,
    minimap: { enabled: false }
  });

  // save on change and optionally auto-run
  Object.keys(editors).forEach(k => {
    editors[k].onDidChangeModelContent(() => {
      localStorage.setItem('lc_code_' + k, editors[k].getValue());
      if(autoRun.checked) buildPreview();
    });
  });

  // initial preview
  buildPreview();
});

// Build preview (safe blob)
function buildPreview(){
  try{
    const html = editors.html ? editors.html.getValue() : '';
    const css = editors.css ? editors.css.getValue() : '';
    const js = editors.js ? editors.js.getValue() : '';
    const content = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;
    const blob = new Blob([content], { type: 'text/html' });
    iframe.src = URL.createObjectURL(blob);
  }catch(e){
    console.error(e);
  }
}

// Run button and shortcut
runBtn.addEventListener('click', buildPreview);
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    buildPreview();
  }
});

// Theme toggle
themeBtn.addEventListener('click', () => {
  theme = theme === 'vs-light' ? 'vs-dark' : 'vs-light';
  localStorage.setItem('lc_theme', theme);
  try{ monaco.editor.setTheme(theme); }catch(e){}
  document.body.classList.toggle('dark');
  themeBtn.textContent = theme === 'vs-dark' ? 'Light' : 'Dark';
});

// Zoom controls
function applyFontSize(){
  Object.values(editors).forEach(ed => {
    try{ ed.updateOptions({ fontSize }); }catch(e){}
  });
  localStorage.setItem('lc_fontSize', fontSize);
  updateZoomDisplay();
}
zoomIn.addEventListener('click', () => { if (fontSize < 32) { fontSize += 1; applyFontSize(); } });
zoomOut.addEventListener('click', () => { if (fontSize > 10) { fontSize -= 1; applyFontSize(); } });

// Tabs
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.editor').forEach(e => e.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('editor-' + tab.dataset.target).classList.add('active');
    // trigger layout for Monaco
    setTimeout(() => {
      try{ editors[tab.dataset.target].layout(); }catch(e){}
    }, 50);
  });
});

// Export project as single HTML file
exportBtn.addEventListener('click', () => {
  const html = editors.html ? editors.html.getValue() : '';
  const css = editors.css ? editors.css.getValue() : '';
  const js = editors.js ? editors.js.getValue() : '';
  const content = `<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`;
  const blob = new Blob([content], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'livecody-project.html';
  a.click();
});

// Resizable divider (drag to change editors height)
let isDragging = false;
let startY = 0;
let startHeight = 0;

function startDrag(e){
  isDragging = true;
  startY = e.clientY || (e.touches && e.touches[0].clientY);
  startHeight = editorsEl.getBoundingClientRect().height;
  document.body.style.userSelect = 'none';
}
function onDrag(e){
  if(!isDragging) return;
  const y = e.clientY || (e.touches && e.touches[0].clientY);
  const dy = y - startY;
  const containerHeight = container.getBoundingClientRect().height;
  let newHeight = startHeight + dy;
  const minH = 120;
  const maxH = containerHeight - 120;
  if(newHeight < minH) newHeight = minH;
  if(newHeight > maxH) newHeight = maxH;
  editorsEl.style.height = newHeight + 'px';
  // persist
  localStorage.setItem('lc_editorsHeight', String(newHeight));
  // notify Monaco to layout
  Object.values(editors).forEach(ed => { try{ ed.layout(); }catch(e){} });
}
function stopDrag(){
  isDragging = false;
  document.body.style.userSelect = '';
}

// mouse events
divider.addEventListener('mousedown', startDrag);
window.addEventListener('mousemove', onDrag);
window.addEventListener('mouseup', stopDrag);
// touch events
divider.addEventListener('touchstart', startDrag, {passive:true});
window.addEventListener('touchmove', onDrag, {passive:true});
window.addEventListener('touchend', stopDrag);

// restore editors height if present
window.addEventListener('load', () => {
  if(editorsHeight){
    try{
      const val = Number(editorsHeight);
      if(!isNaN(val)) editorsEl.style.height = val + 'px';
    }catch(e){}
  }
  // add initial body class for theme
  if(theme === 'vs-dark'){
    document.body.classList.add('dark');
    themeBtn.textContent = 'Light';
  }else{
    document.body.classList.remove('dark');
    themeBtn.textContent = 'Dark';
  }
  // apply font size after editors created (small delay)
  setTimeout(() => { try{ applyFontSize(); }catch(e){} }, 500);
});

// save editorsHeight on resize end
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const h = editorsEl.getBoundingClientRect().height;
    localStorage.setItem('lc_editorsHeight', String(h));
    Object.values(editors).forEach(ed => { try{ ed.layout(); }catch(e){} });
  }, 250);
});

// support Ctrl/Cmd + MouseWheel to zoom
window.addEventListener('wheel', (e) => {
  if(e.ctrlKey || e.metaKey){
    e.preventDefault();
    if(e.deltaY < 0) { if(fontSize < 32) fontSize += 1; }
    else { if(fontSize > 10) fontSize -= 1; }
    applyFontSize();
  }
}, { passive: false });
