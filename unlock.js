'use strict';
(async function readMail() {
  const notice = document.querySelector('#gate');
  const link = document.querySelector('#access');
  const error = document.querySelector('#explain');
  const submit = notice.querySelector('[type=submit]');
  const readButton = document.querySelector('#readBtn');
  const envelope = document.querySelector('#envelope');
  const directory = document.querySelector('#archiveBtn');
  const publicSubtitle = document.querySelector('.heading p');
  const dec = value => {
    const data = value.replaceAll('-', '+').replaceAll('_', '/');
    return Uint8Array.from(atob(data.padEnd(Math.ceil(data.length / 4) * 4, '=')), x=>x.charCodeAt(0));
  };
  let unlocked = false;
  let hasError = false;
  function requestLink() {
    error.textContent = hasError ? '这条链接打不开信箱，请检查是否复制完整。' : '信件已经加密。请用收信人专属链接打开，或把链接粘贴到这里。';
    notice.showModal();
    link.focus();
  }
  const lock = () => {
    directory.onclick = readButton.onclick = envelope.onclick = requestLink;
    envelope.setAttribute('aria-label', '打开加密信箱');
    document.querySelector('#readBtn span').textContent='打开信箱';

  };
  notice.querySelector('.close').onclick=()=>notice.close();
  notice.onclose=()=>{link.value='';hasError=false};
  notice.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    const pasted=link.value.trim();
    link.value='';
    await unlock(pasted);
  };
  async function unlock(raw) {
    if (unlocked) return;
    submit.disabled=true;
    let decrypted;
    try {
      const fragment = raw.includes('#') ? raw.slice(raw.indexOf('#')+1) : raw;
      const encoded = new URLSearchParams(fragment).get('k');
      if(!encoded || !/^[A-Za-z0-9_-]{43}$/.test(encoded)) throw Error('Invalid link');
      const key = await crypto.subtle.importKey('raw', dec(encoded), {name:'AES-GCM'},false,['decrypt']);
      const result = await crypto.subtle.decrypt({name:'AES-GCM',iv:dec(sealed.iv),additionalData:new TextEncoder().encode('letters-v1')},key,dec(sealed.data));
      decrypted=JSON.parse(new TextDecoder().decode(result));
      if(!Array.isArray(decrypted)||!decrypted.length)throw Error('Empty');
    } catch {
      hasError=true;
      if(!notice.open)requestLink();
      error.textContent=window.crypto?.subtle?'这条链接打不开信箱，请检查是否复制完整。':'此浏览器无法解密，请在新版浏览器中使用 HTTPS 链接。';
      link.focus();
      return;
    } finally {
      submit.disabled=false;
    }
    unlocked=true;
    notice.close();

    publicSubtitle.textContent='写给二十五岁的我';
    startMailbox(decrypted);
  }
  lock();
  const fragment=location.hash.slice(1);
  if(fragment) {
    history.replaceState(null,'',location.pathname);
    await unlock(fragment);
  }
  window.addEventListener('hashchange',()=>{
    const hash=location.hash.slice(1);
    if(hash) {
      history.replaceState(null,'',location.pathname);
      if(!unlocked)unlock(hash);
    }
  });
  window.addEventListener('pagehide',e=>{
    if(e.persisted && unlocked)document.body.hidden=true;
  });
  window.addEventListener('pageshow',e=>{if(e.persisted && unlocked)location.reload()});
})();
