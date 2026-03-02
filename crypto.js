// ========================= UTILITY =========================
function showError(id, msg) {
  const el = document.getElementById(id + '-error');
  if (!msg) { el.style.display='none'; return; }
  el.textContent = '⚠ ' + msg;
  el.style.display = 'block';
}

function clearTab(prefix) {
  document.querySelectorAll(`[id^="${prefix}-"]`).forEach(el => {
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') el.value = '';
    if (el.classList.contains('result-box')) el.textContent = '';
    if (el.classList.contains('error-box')) el.style.display = 'none';
  });
}

function copyResult(id) {
  const text = document.getElementById(id).textContent;
  navigator.clipboard.writeText(text).catch(() => {});
}

function switchTab(name) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  event.target.classList.add('active');
}

function charToNum(c) { return c.toUpperCase().charCodeAt(0) - 65; }
function numToChar(n) { return String.fromCharCode((n % 26 + 26) % 26 + 65); }

// ========================= VIGENERE =========================
function vigRun(mode) {
  const text = document.getElementById('vig-input').value;
  const key = document.getElementById('vig-key').value.toUpperCase().replace(/[^A-Z]/g,'');
  showError('vig', '');
  if (!key) { showError('vig', 'Kunci tidak boleh kosong.'); return; }

  let result = '', ki = 0;
  for (let c of text) {
    if (/[A-Za-z]/.test(c)) {
      const p = charToNum(c);
      const k = charToNum(key[ki % key.length]);
      result += mode === 'enc' ? numToChar(p + k) : numToChar(p - k + 26);
      ki++;
    } else {
      result += c;
    }
  }
  document.getElementById('vig-result').textContent = result;
}

// ========================= AFFINE =========================
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
function modInverse(a, m) {
  a = ((a % m) + m) % m;
  for (let x = 1; x < m; x++) if ((a * x) % m === 1) return x;
  return -1;
}

function affRun() {
  const a = parseInt(document.getElementById('aff-a').value);
  const b = parseInt(document.getElementById('aff-b').value);
  const mode = document.getElementById('aff-mode').value;
  const text = document.getElementById('aff-input').value;
  showError('aff', '');

  if (gcd(a, 26) !== 1) { showError('aff', `a=${a} tidak koprima dengan 26. Pilih: 1,3,5,7,9,11,15,17,19,21,23,25`); return; }

  const aInv = modInverse(a, 26);
  let result = '';
  for (let c of text) {
    if (/[A-Za-z]/.test(c)) {
      const p = charToNum(c);
      if (mode === 'enc') result += numToChar(a * p + b);
      else result += numToChar(aInv * (p - b + 26));
    } else {
      result += c;
    }
  }
  document.getElementById('aff-result').textContent = result;
}

// ========================= PLAYFAIR =========================
function buildPlayfairMatrix(key) {
  key = (key + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ').toUpperCase().replace(/J/g,'I').replace(/[^A-Z]/g,'');
  const seen = new Set(), matrix = [];
  for (let c of key) {
    if (!seen.has(c)) { seen.add(c); matrix.push(c); }
  }
  return matrix;
}

function pfFind(matrix, c) {
  const i = matrix.indexOf(c);
  return [Math.floor(i/5), i%5];
}

function pfRun() {
  const key = document.getElementById('pf-key').value;
  const mode = document.getElementById('pf-mode').value;
  const rawText = document.getElementById('pf-input').value.toUpperCase().replace(/J/g,'I').replace(/[^A-Z]/g,'');
  showError('pf','');

  if (!key) { showError('pf','Kunci tidak boleh kosong.'); return; }

  const matrix = buildPlayfairMatrix(key);

  // Display matrix
  let matStr = '';
  for (let r = 0; r < 5; r++) {
    matStr += matrix.slice(r*5, r*5+5).join('  ') + '\n';
  }
  document.getElementById('pf-matrix').textContent = matStr.trim();

  // Prepare bigrams
  let prepared = '';
  if (mode === 'enc') {
    let i = 0;
    while (i < rawText.length) {
      const a = rawText[i];
      const b = rawText[i+1] || 'X';
      if (a === b) { prepared += a + 'X'; i++; }
      else { prepared += a + b; i += 2; }
    }
    if (prepared.length % 2 !== 0) prepared += 'X';
  } else {
    prepared = rawText;
    if (prepared.length % 2 !== 0) { showError('pf','Panjang ciphertext harus genap.'); return; }
  }

  const dir = mode === 'enc' ? 1 : -1;
  let result = '';
  for (let i = 0; i < prepared.length; i += 2) {
    const [r1,c1] = pfFind(matrix, prepared[i]);
    const [r2,c2] = pfFind(matrix, prepared[i+1]);
    if (r1 === r2) {
      result += matrix[r1*5 + (c1+dir+5)%5] + matrix[r2*5 + (c2+dir+5)%5];
    } else if (c1 === c2) {
      result += matrix[((r1+dir+5)%5)*5+c1] + matrix[((r2+dir+5)%5)*5+c2];
    } else {
      result += matrix[r1*5+c2] + matrix[r2*5+c1];
    }
  }
  document.getElementById('pf-result').textContent = result;
}

// ========================= HILL =========================
function matMul(A, B, mod) {
  const n = A.length;
  const C = Array.from({length:n}, () => Array(B[0].length).fill(0));
  for (let i=0;i<n;i++) for (let j=0;j<B[0].length;j++) for (let k=0;k<n;k++)
    C[i][j] = (C[i][j] + A[i][k]*B[k][j]) % mod;
  return C;
}

function matDet2(m) { return m[0][0]*m[1][1] - m[0][1]*m[1][0]; }
function matDet3(m) {
  return m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])
        -m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])
        +m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
}

function matInvMod2(m, mod) {
  const det = ((matDet2(m) % mod) + mod) % mod;
  const detInv = modInverse(det, mod);
  if (detInv === -1) return null;
  return [
    [((m[1][1]*detInv)%mod+mod)%mod, ((-m[0][1]*detInv)%mod+mod)%mod],
    [((-m[1][0]*detInv)%mod+mod)%mod, ((m[0][0]*detInv)%mod+mod)%mod]
  ];
}

function matInvMod3(m, mod) {
  const det = ((matDet3(m) % mod) + mod) % mod;
  const detInv = modInverse(det, mod);
  if (detInv === -1) return null;
  const adj = [
    [m[1][1]*m[2][2]-m[1][2]*m[2][1], m[0][2]*m[2][1]-m[0][1]*m[2][2], m[0][1]*m[1][2]-m[0][2]*m[1][1]],
    [m[1][2]*m[2][0]-m[1][0]*m[2][2], m[0][0]*m[2][2]-m[0][2]*m[2][0], m[0][2]*m[1][0]-m[0][0]*m[1][2]],
    [m[1][0]*m[2][1]-m[1][1]*m[2][0], m[0][1]*m[2][0]-m[0][0]*m[2][1], m[0][0]*m[1][1]-m[0][1]*m[1][0]]
  ];
  return adj.map(row => row.map(v => ((v*detInv)%mod+mod)%mod));
}

function updateHillInputs() {
  const n = parseInt(document.getElementById('hill-size').value);
  const ex = n === 2 ? '3 3\n2 5' : '6 24 1\n13 16 10\n20 17 15';
  document.getElementById('hill-matrix').placeholder = ex;
}

function hillRun() {
  const n = parseInt(document.getElementById('hill-size').value);
  const mode = document.getElementById('hill-mode').value;
  const text = document.getElementById('hill-input').value.toUpperCase().replace(/[^A-Z]/g,'');
  const matRaw = document.getElementById('hill-matrix').value.trim();
  showError('hill','');

  // Parse matrix
  const rows = matRaw.split('\n').map(r => r.trim().split(/\s+/).map(Number));
  if (rows.length !== n || rows.some(r => r.length !== n)) {
    showError('hill',`Matriks harus ${n}×${n}. Masukkan ${n} baris masing-masing ${n} angka.`); return;
  }

  let keyMat = rows;
  if (mode === 'dec') {
    keyMat = n === 2 ? matInvMod2(rows, 26) : matInvMod3(rows, 26);
    if (!keyMat) { showError('hill','Matriks tidak memiliki invers mod 26. Pilih matriks lain.'); return; }
  }

  // Pad text
  const padded = text.length % n !== 0 ? text + 'X'.repeat(n - text.length % n) : text;

  let result = '';
  for (let i = 0; i < padded.length; i += n) {
    const block = padded.slice(i, i+n).split('').map(charToNum);
    const blockCol = block.map(v => [v]);
    const enc = matMul(keyMat, blockCol, 26);
    result += enc.map(r => numToChar(r[0])).join('');
  }
  document.getElementById('hill-result').textContent = result;
}

// ========================= ENIGMA =========================
const ROTORS = [
  { wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', notch: 'Q' }, // I
  { wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE', notch: 'E' }, // II
  { wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO', notch: 'V' }, // III
  { wiring: 'ESOVPZJAYQUIRHXLNFTGKDCMWB', notch: 'J' }, // IV
  { wiring: 'VZBRGITYUPSDNHLXAWMJQOFECK', notch: 'Z' }, // V
];
const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';

function enigmaRun() {
  const r1i = parseInt(document.getElementById('en-r1').value);
  const r2i = parseInt(document.getElementById('en-r2').value);
  const r3i = parseInt(document.getElementById('en-r3').value);
  const p1 = document.getElementById('en-p1').value.toUpperCase().charCodeAt(0) - 65;
  const p2 = document.getElementById('en-p2').value.toUpperCase().charCodeAt(0) - 65;
  const p3 = document.getElementById('en-p3').value.toUpperCase().charCodeAt(0) - 65;
  const text = document.getElementById('en-input').value.toUpperCase();
  showError('en','');

  if (r1i === r2i || r1i === r3i || r2i === r3i) {
    showError('en','Gunakan rotor yang berbeda untuk setiap posisi.');
    return;
  }

  // Rotor positions (mutable)
  let pos = [p1, p2, p3]; // left, mid, right

  function encryptChar(c) {
    if (!/[A-Z]/.test(c)) return c;
    let p = c.charCodeAt(0) - 65;

    // Stepping (double-stepping anomaly)
    const r1Notch = ROTORS[r1i].notch.charCodeAt(0) - 65;
    const r2Notch = ROTORS[r2i].notch.charCodeAt(0) - 65;
    const r3Notch = ROTORS[r3i].notch.charCodeAt(0) - 65;

    const midAtNotch = pos[1] === r2Notch;
    const rightAtNotch = pos[2] === r3Notch;

    if (midAtNotch) { pos[0] = (pos[0]+1)%26; pos[1] = (pos[1]+1)%26; }
    else if (rightAtNotch) { pos[1] = (pos[1]+1)%26; }
    pos[2] = (pos[2]+1)%26;

    // Right rotor forward
    function forward(rotorIdx, position, signal) {
      const entry = (signal + position) % 26;
      const exit = ROTORS[rotorIdx].wiring.charCodeAt(entry) - 65;
      return (exit - position + 26) % 26;
    }
    function backward(rotorIdx, position, signal) {
      const entry = (signal + position) % 26;
      const wiring = ROTORS[rotorIdx].wiring;
      let exit = -1;
      for (let i=0;i<26;i++) if (wiring.charCodeAt(i)-65 === entry) { exit=i; break; }
      return (exit - position + 26) % 26;
    }

    p = forward(r3i, pos[2], p);
    p = forward(r2i, pos[1], p);
    p = forward(r1i, pos[0], p);
    // Reflector
    p = REFLECTOR_B.charCodeAt(p) - 65;
    // Back
    p = backward(r1i, pos[0], p);
    p = backward(r2i, pos[1], p);
    p = backward(r3i, pos[2], p);

    return String.fromCharCode(p + 65);
  }

  let result = '';
  for (let c of text) result += encryptChar(c);
  document.getElementById('en-result').textContent = result;
}
