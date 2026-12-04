const $ = id => document.getElementById(id);
let lastScore = null;

const SAMPLE = `import sqlite3

PASSWORD = "admin123"

def average(numbers):
    return sum(numbers) / len(numbers)

def find_user(db, name):
    query = "SELECT * FROM users WHERE name = '" + name + "'"
    return db.execute(query)

def greet(name)
    print("Hello " + name)

print(average([]))`;

function add(parent, tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;           // textContent keeps code and AI text safe
  if (className) el.className = className;
  parent.appendChild(el);
  return el;
}

function show(code, data) {
  $('results').hidden = false;
  $('score').textContent = data.score + ' / 100';
  $('summary').textContent = data.summary;
  $('corrected').textContent = data.correctedCode;

  const rank = { low: 1, medium: 2, high: 3 };
  const marked = {};
  data.issues.forEach(i => {
    if (!marked[i.line] || rank[i.severity] > rank[marked[i.line]]) marked[i.line] = i.severity;
  });

  $('highlighted').textContent = '';
  code.split('\n').forEach((text, n) =>
    add($('highlighted'), 'span', String(n + 1).padStart(3) + '  ' + text, 'line ' + (marked[n + 1] || '')));

  $('issues').textContent = '';
  if (!data.issues.length) add($('issues'), 'p', 'No issues found.');
  data.issues.forEach(i => {
    const box = add($('issues'), 'div', '', 'issue ' + i.severity);
    add(box, 'h3', `Line ${i.line}: ${i.title} (${i.type}, ${i.severity})`);
    add(box, 'p', i.explanation);
    add(box, 'p', 'Fix: ' + i.fix);
  });
}

async function analyze(isRecheck) {
  const code = $('code').value.replace(/\r/g, '');
  if (!code.trim()) return $('message').textContent = 'Please paste or upload some code first.';
  if (code.length > 20000) return $('message').textContent = 'Code is too long (maximum 20,000 characters).';

  $('analyze').disabled = $('recheck').disabled = true;
  $('message').textContent = 'Analyzing... this can take a few seconds.';
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: $('language').value })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(data.issues)) throw new Error(data.error || 'Server error ' + res.status);
    show(code, data);
    $('comparison').textContent = isRecheck ? `Before: ${lastScore}  →  After: ${data.score}` : '';
    lastScore = data.score;
    $('message').textContent = 'Done. See the results below.';
  } catch (err) {
    $('message').textContent = err.message;
  }
  $('analyze').disabled = $('recheck').disabled = false;
}

$('analyze').onclick = () => analyze(false);
$('sample').onclick = () => { $('code').value = SAMPLE; $('language').value = 'Python'; };
$('file').onchange = async e => { if (e.target.files[0]) $('code').value = await e.target.files[0].text(); };
$('copy').onclick = () => navigator.clipboard.writeText($('corrected').textContent)
  .then(() => $('copy').textContent = 'Copied');
$('recheck').onclick = () => {
  $('code').value = $('corrected').textContent;
  $('copy').textContent = 'Copy';
  analyze(true);
};
