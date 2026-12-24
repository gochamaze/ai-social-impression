const buttons = [...document.querySelectorAll('.copy-button')];
const launchButtons = [...document.querySelectorAll('.ai-button')];
const statuses = [...document.querySelectorAll('.status')];
const promptText = document.querySelector('#prompt-text');
let fullPrompt = '';
function setStatus(message,kind) {
  statuses.forEach(el => { el.textContent=message; el.className='micro status '+(kind||''); });
}
async function writeFullPrompt() {
  if (!fullPrompt) throw Error('prompt unavailable');
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(fullPrompt); }
    catch { legacyCopy(); }
  } else { legacyCopy(); }
}
function reportCopyFailure() {
  setStatus('自動コピーできませんでした。全文欄から手動で選択するか、テキストを保存してください。','error');
  promptText.focus();
}
async function copyPrompt() {
  if (!fullPrompt) return;
  try {
    await writeFullPrompt();
    setStatus('全文をコピーしました。AIの入力欄に貼り付けてください。','good');
    buttons.forEach(b=>b.querySelector('span:last-child').textContent='コピーしました');
    window.clearTimeout(resetTimer);
    resetTimer=window.setTimeout(()=>buttons.forEach((b,i)=>b.querySelector('span:last-child').textContent=i?'全文コピー':'プロンプトを全文コピー'),2200);
  } catch {
    reportCopyFailure();
  }
}
async function launchAI(button) {
  if (!fullPrompt || button.disabled) return;
  const name=button.dataset.name, url=button.dataset.url;
  button.disabled=true;
  try {
    await writeFullPrompt();
  } catch {
    reportCopyFailure();
    button.disabled=false;
    return;
  }
  setStatus('全文をコピーしました。'+name+'の入力欄へ貼り付けてください。','good');
  button.disabled=false;
  // Open only after confirmed clipboard success. Fall back to same-tab navigation
  // when a browser blocks an asynchronous new tab.
  let tab=null;
  try { tab=window.open('about:blank','_blank'); } catch {}
  if (tab) {
    try { tab.opener=null; tab.location.replace(url); }
    catch { try { tab.close(); } catch {} window.location.assign(url); }
  } else {
    window.location.assign(url);
  }
}
let resetTimer;
function legacyCopy() {
  const textarea=document.createElement('textarea');
  textarea.value=fullPrompt;
  textarea.setAttribute('readonly','');
  textarea.style.position='fixed';
  textarea.style.opacity='0';
  document.body.append(textarea);
  textarea.select();
  textarea.setSelectionRange(0,textarea.value.length);
  const ok=document.execCommand('copy');
  textarea.remove();
  if(!ok) throw Error('clipboard unavailable');
}
buttons.forEach(b=>b.addEventListener('click',copyPrompt));
launchButtons.forEach(b=>b.addEventListener('click',()=>launchAI(b)));
fetch('prompt.txt').then(r=>{if(!r.ok)throw Error('prompt unavailable');return r.text()}).then(t=>{
  fullPrompt=t;
  promptText.textContent=t;
  document.querySelector('#char-count').textContent=t.length.toLocaleString('ja-JP')+'文字・全170項目';
  buttons.forEach(b=>b.disabled=false);
  launchButtons.forEach(b=>b.disabled=false);
  setStatus('全文をコピーして、いつものAIで試せます。');
}).catch(()=>{
  promptText.textContent='全文の読み込みに失敗しました。';
  setStatus('読み込みに失敗しました。「テキストを保存」をお試しください。','error');
});
const image=document.querySelector('#sample-image');
function showFallback(){image.hidden=true;document.querySelector('#sample-fallback').hidden=false;document.querySelector('#sample-caption').textContent='生成結果を基にした再現表示（元画像を取得できない場合）';}
image.addEventListener('error',showFallback);
if(image.complete&&!image.naturalWidth)showFallback();
