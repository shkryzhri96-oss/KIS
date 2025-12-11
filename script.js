
// Simple word search generator + touch/mouse selection for mobile
const WORDS = [
  'SELAMAT','INTERNET','SCAM','PRIVASI','BIJAK','KLIK','MAKLUMAT',
  'PAUTAN','KONGSI','VIRUS','AKAUN','SARING','PALSU','KAWAL'
];

const SIZE = 13; // grid size (adjustable)
const boardEl = document.getElementById('board');
const wordsEl = document.getElementById('words');
const statusEl = document.getElementById('status');
let grid = [];
let placements = []; // {word, coords: [[r,c],...]}
let selecting = false;
let startCell = null;
let currentSelection = [];

function randLetter(){ return String.fromCharCode(65 + Math.floor(Math.random()*26)); }
function makeEmptyGrid(n){ return Array.from({length:n}, ()=>Array.from({length:n}, ()=>'')); }

function placeWord(grid, word){
  const dirs = [[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]];
  const n = grid.length;
  const attempts = 200;
  for(let a=0;a<attempts;a++){
    const dir = dirs[Math.floor(Math.random()*dirs.length)];
    const len = word.length;
    const r0 = Math.floor(Math.random()*n);
    const c0 = Math.floor(Math.random()*n);
    const r1 = r0 + dir[0]*(len-1);
    const c1 = c0 + dir[1]*(len-1);
    if(r1<0||c1<0||r1>=n||c1>=n) continue;
    let ok=true;
    for(let i=0;i<len;i++){
      const r=r0+dir[0]*i, c=c0+dir[1]*i;
      const ch = grid[r][c];
      if(ch && ch !== word[i]){ ok=false; break; }
    }
    if(!ok) continue;
    // place
    const coords=[];
    for(let i=0;i<len;i++){
      const r=r0+dir[0]*i, c=c0+dir[1]*i;
      grid[r][c]=word[i];
      coords.push([r,c]);
    }
    return coords;
  }
  return null;
}

function generate(){
  grid = makeEmptyGrid(SIZE);
  placements = [];
  // shuffle words by length desc so long words place first
  const words = WORDS.slice().sort((a,b)=>b.length-a.length);
  for(const w of words){
    const coords = placeWord(grid, w);
    if(!coords){
      console.warn('Could not place', w);
    } else {
      placements.push({word:w, coords});
    }
  }
  // fill blanks with random letters
  for(let r=0;r<SIZE;r++) for(let c=0;c<SIZE;c++) if(!grid[r][c]) grid[r][c]=randLetter();
  render();
}

function render(){
  boardEl.innerHTML='';
  boardEl.style.gridTemplateColumns = `repeat(${SIZE}, 36px)`;
  for(let r=0;r<SIZE;r++){
    for(let c=0;c<SIZE;c++){
      const cell = document.createElement('div');
      cell.className='cell';
      cell.dataset.r=r; cell.dataset.c=c;
      cell.textContent = grid[r][c];
      boardEl.appendChild(cell);
    }
  }
  // words list
  wordsEl.innerHTML='';
  for(const w of WORDS){
    const li=document.createElement('li'); li.textContent=w; li.id='word-'+w;
    wordsEl.appendChild(li);
  }
  statusEl.textContent='Cari semua perkataan!';
  attachEvents();
}

function attachEvents(){
  const cells = Array.from(document.querySelectorAll('.cell'));
  // mouse / touch handling - allow drag selection
  let pointerDown=false;
  function start(e){
    e.preventDefault();
    selecting=true;
    currentSelection=[];
    const target = e.target.closest('.cell');
    if(!target) return;
    startCell=target;
    addToSelection(target);
  }
  function move(e){
    if(!selecting) return;
    const touch = e.touches ? e.touches[0] : e;
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const cell = el && el.closest && el.closest('.cell');
    if(cell) addToSelection(cell);
  }
  function end(e){
    selecting=false;
    checkSelection();
    clearSelectionTemp();
  }

  // attach both mouse and touch
  boardEl.ontouchstart = start; boardEl.ontouchmove = move; boardEl.ontouchend = end;
  boardEl.onmousedown = start; window.onmousemove = move; window.onmouseup = end;
  // also allow click selection for accessibility
  cells.forEach(c=>c.onclick = ()=>{ if(!selecting){ currentSelection=[]; addToSelection(c); checkSelection(); clearSelectionTemp(); } });
}

function addToSelection(cell){
  const key = cell.dataset.r+','+cell.dataset.c;
  if(currentSelection.find(x=>x.key===key)) return;
  currentSelection.push({key, el:cell, r:+cell.dataset.r, c:+cell.dataset.c});
  cell.classList.add('selected');
}

function clearSelectionTemp(){
  currentSelection.forEach(s=>s.el.classList.remove('selected'));
  currentSelection=[];
}

function coordsToWord(coords){
  return coords.map(x=>grid[x.r][x.c]).join('');
}

function checkSelection(){
  if(currentSelection.length===0) return;
  // get bounding line: check if selection forms a straight line
  const first=currentSelection[0], last=currentSelection[currentSelection.length-1];
  // build word in selection order
  const word = coordsToWord(currentSelection);
  const rev = word.split('').reverse().join('');
  // compare with placements
  for(const p of placements){
    if(p.found) continue;
    const pw = p.word;
    // build string from placement coords to compare
    const placementWord = p.coords.map(coord=>grid[coord[0]][coord[1]]).join('');
    const selectedCoords = currentSelection.map(s=>[s.r,s.c]);
    // check if selected coords exactly match placement coords (in order or reversed)
    if(arrayEquals(selectedCoords, p.coords) || arrayEquals(selectedCoords, p.coords.slice().reverse())){
      markFound(p.word, p.coords);
      return;
    }
    // fallback: also match by letters (in case selection order vs placement)
    if(word===placementWord || rev===placementWord){
      markFound(p.word, p.coords);
      return;
    }
  }
  // not found
  statusEl.textContent='Tidak tepat. Cuba lagi.';
}

function arrayEquals(a,b){
  if(a.length !== b.length) return false;
  for(let i=0;i<a.length;i++){
    if(a[i][0]!==b[i][0] || a[i][1]!==b[i][1]) return false;
  }
  return true;
}

function markFound(word, coords){
  // highlight cells as found and mark word
  coords.forEach(([r,c])=>{
    const sel = document.querySelector(`.cell[data-r='${r}'][data-c='${c}']`);
    if(sel){ sel.classList.add('found'); }
  });
  const li = document.getElementById('word-'+word);
  if(li) li.classList.add('found');
  const p = placements.find(x=>x.word===word);
  if(p) p.found = true;
  statusEl.textContent = `Ditemui: ${word}`;
  // win check
  if(placements.every(x=>x.found)) statusEl.textContent = 'Tahniah! Semua perkataan dijumpai.';
}

document.getElementById('new').addEventListener('click', ()=>{ generate(); });

// initial
generate();
