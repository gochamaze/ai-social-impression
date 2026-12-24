const buttons = [...document.querySelectorAll('.copy-button')];
const launchButtons = [...document.querySelectorAll('.ai-button')];
const statuses = [...document.querySelectorAll('.status')];
const promptText = document.querySelector('#prompt-text');
let fullPrompt = '';
const launchNext = document.querySelector('#launch-next');
const ua = navigator.userAgent;
const mobile = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Chrome supports explicit app intents with an HTTPS fallback. In embedded browsers,
// use the normal HTTPS link instead of an intent that may be blocked.
const androidChrome = /Android/i.test(ua) && /Chrome\//i.test(ua) && !/; wv\)|\bwv\b|Version\/|Twitter|Instagram|FBAN|FBAV|MicroMessenger|EdgA|OPR|SamsungBrowser/i.test(ua);
function launchHref(link) {
  const web = link.dataset.url;
  if (!androidChrome) return web;
  if (!web.startsWith('https://')) return web;
  return 'intent://' + web.slice('https://'.length) + '#Intent;scheme=https;package=' + link.dataset.package + ';S.browser_fallback_url=' + encodeURIComponent(web) + ';end';
}
function showNext(link) {
  launchNext.href=link.href;
  launchNext.target=link.target;
  launchNext.textContent=link.dataset.name+'を開く（コピー済み）';
  launchNext.hidden=false;
}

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
async function launchAI(event) {
  const link=event.currentTarget;
  if (!fullPrompt || link.getAttribute('aria-disabled')==='true') {
    event.preventDefault();
    return;
  }
  const name=link.dataset.name, url=link.dataset.url;
  launchNext.hidden=true;
  if (mobile) {
    // Keep the real link's default navigation inside the original tap. Opening a
    // blank tab and redirecting after an asynchronous copy can bypass app links.
    try {
      legacyCopy();
      setStatus('全文をコピーしました。'+name+'の入力欄へ貼り付けてください。','good');
      return;
    } catch {
      event.preventDefault();
      try {
        await writeFullPrompt();
        setStatus('全文をコピーしました。上のリンクを押して'+name+'を開いてください。','good');
        showNext(link);
      } catch { reportCopyFailure(); }
      return;
    }
  }
  event.preventDefault();
  try { await writeFullPrompt(); } catch { reportCopyFailure(); return; }
  setStatus('全文をコピーしました。'+name+'の入力欄へ貼り付けてください。','good');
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
function legacyCopy(value=fullPrompt,container=document.body) {
  const textarea=document.createElement('textarea');
  textarea.value=value;
  textarea.setAttribute('readonly','');
  textarea.style.position='fixed';
  textarea.style.opacity='0';
  container.append(textarea);
  textarea.select();
  textarea.setSelectionRange(0,textarea.value.length);
  try {
    if(!document.execCommand('copy')) throw Error('clipboard unavailable');
  } finally { textarea.remove(); }
}
buttons.forEach(b=>b.addEventListener('click',copyPrompt));
launchButtons.forEach(b=>b.addEventListener('click',launchAI));
fetch('prompt.txt').then(r=>{if(!r.ok)throw Error('prompt unavailable');return r.text()}).then(t=>{
  fullPrompt=t;
  promptText.textContent=t;
  document.querySelector('#char-count').textContent=t.length.toLocaleString('ja-JP')+'文字・全170項目';
  buttons.forEach(b=>b.disabled=false);
  launchButtons.forEach(b=>{
    b.href=launchHref(b);
    b.target=mobile?'_self':'_blank';
    b.rel='noopener noreferrer';
    b.removeAttribute('aria-disabled');
    b.removeAttribute('tabindex');
  });
  setStatus('全文をコピーして、いつものAIで試せます。');
}).catch(()=>{
  promptText.textContent='全文の読み込みに失敗しました。';
  setStatus('読み込みに失敗しました。「テキストを保存」をお試しください。','error');
});
const image=document.querySelector('#sample-image');
function showFallback(){image.hidden=true;document.querySelector('#sample-fallback').hidden=false;document.querySelector('#sample-caption').textContent='生成結果を基にした再現表示（元画像を取得できない場合）';}
image.addEventListener('error',showFallback);
if(image.complete&&!image.naturalWidth)showFallback();

const shareTags="#AI社会的印象分析 #生成AI #自己分析";
const siteShareData={title:"AIは、あなたをどんな人物として捉えているのか。",text:"AIは、あなたをどんな人物として捉えているのか。"+' '+shareTags,url:"https://gochamaze.github.io/ai-social-impression/"};
const shareMessage=siteShareData.title+' '+siteShareData.url+' '+shareTags;
const shareDialog=document.querySelector('#share-dialog');
const openShareButton=document.querySelector('#open-share');
const closeShareButton=document.querySelector('#close-share');
const nativeShareButton=document.querySelector('#native-share');
const copySiteButton=document.querySelector('#copy-site-url');
const copyMessageButton=document.querySelector('#copy-share-text');
const shareStatus=document.querySelector('#share-status');
const shareUrlField=document.querySelector('#share-url');
const shareTextField=document.querySelector('#share-text-fallback');
if(mobile) {
  document.querySelector('#share-x').target='_self';
  document.querySelector('#share-line').target='_self';
}
function setShareStatus(message,kind='') {
  shareStatus.textContent=message;
  shareStatus.className='share-status '+kind;
  shareStatus.hidden=!message;
}
function openShareDialog() {
  setShareStatus('');
  shareTextField.hidden=true;
  if(typeof shareDialog.showModal==='function') shareDialog.showModal();
  else { shareDialog.setAttribute('open',''); closeShareButton.focus(); }
}
function closeShareDialog() {
  if(typeof shareDialog.close==='function') shareDialog.close();
  else { shareDialog.removeAttribute('open'); openShareButton.focus(); }
}
openShareButton.addEventListener('click',openShareDialog);
closeShareButton.addEventListener('click',closeShareDialog);
shareDialog.addEventListener('close',()=>openShareButton.focus());
shareDialog.addEventListener('click',event=>{
  if(event.target!==shareDialog) return;
  const bounds=shareDialog.getBoundingClientRect();
  if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom) closeShareDialog();
});
shareUrlField.addEventListener('click',()=>shareUrlField.select());
async function copyShareValue(value,field,successText) {
  setShareStatus('');
  shareTextField.hidden=true;
  try {
    if(navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(value); }
      catch { legacyCopy(value,shareDialog); }
    } else { legacyCopy(value,shareDialog); }
    setShareStatus(successText,'good');
  } catch {
    field.hidden=false;
    field.focus();
    field.select();
    setShareStatus('自動コピーできませんでした。選択されたテキストを手動でコピーしてください。','error');
  }
}
copySiteButton.addEventListener('click',()=>copyShareValue(siteShareData.url,shareUrlField,'リンクをコピーしました。'));
copyMessageButton.addEventListener('click',()=>copyShareValue(shareMessage,shareTextField,'共有文をコピーしました。'));
if(typeof navigator.share==='function' && (!navigator.canShare || navigator.canShare(siteShareData))) {
  nativeShareButton.hidden=false;
  nativeShareButton.addEventListener('click',async()=>{
    setShareStatus('');
    try { await navigator.share(siteShareData); }
    catch(error) {
      if(error.name==='AbortError') return;
      setShareStatus('共有メニューを開けませんでした。他の共有先やコピーをご利用ください。','error');
    }
  });
}
