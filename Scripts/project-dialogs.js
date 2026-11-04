/* Static case pages remain the source of truth and the no-JS fallback. */
(() => {
  const root = document.documentElement.lang === 'ru' ? '/ru/' : '/';
  const ru = root !== '/';
  const cases = new Set(['trace', 'burp-aes', 'cowrie']);
  if (!('showModal' in HTMLDialogElement.prototype)) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'project-dialog';
  dialog.setAttribute('aria-labelledby', 'project-dialog-title');
  const header = document.createElement('div');
  header.className = 'dialog-header';
  const title = document.createElement('h2');
  title.id = 'project-dialog-title';
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'dialog-close'; close.textContent = '\u00d7';
  close.setAttribute('aria-label', ru ? 'Закрыть' : 'Close');
  const body = document.createElement('div'); body.className = 'dialog-content';
  const full = document.createElement('a'); full.className = 'button secondary dialog-footer';
  full.href = root + 'pages/projects.html';
  full.textContent = ru ? 'Открыть страницу проекта' : 'Open full case study';
  header.append(title, close); dialog.append(header, body, full); document.body.append(dialog);
  let trigger, generation = 0, ownedHistory = false;
  const path = slug => root + 'pages/projects/' + slug + '.html';
  const syncSwitches = () => document.querySelectorAll('.language-switcher a').forEach(a => { const u = new URL(a.href); u.search = location.search; a.href = u.href; });
  const gallery = scope => {
    const figures = [...scope.querySelectorAll('figure[data-project-image]')];
    if (!figures.length) return;
    const stage = document.createElement('div'); stage.className = 'dialog-gallery';
    const image = document.createElement('img');
    const caption = document.createElement('p');
    caption.className = 'caption';
    const fallback = document.createElement('a'); fallback.className = 'gallery-fallback'; fallback.hidden = true;
    fallback.textContent = ru ? 'Открыть исходное изображение' : 'Open original image';
    const controls = document.createElement('div'); controls.className = 'gallery-controls';
    const count = document.createElement('span'); count.setAttribute('role', 'status');
    const prev = document.createElement('button'), next = document.createElement('button');
    for (const [button, symbol, label] of [[prev,'\u2190',ru?'Предыдущее изображение':'Previous image'],[next,'\u2192',ru?'Следующее изображение':'Next image']]) { button.type='button'; button.textContent=symbol; button.setAttribute('aria-label',label); }
    const thumbs = document.createElement('div'); thumbs.className='gallery-thumbs';
    let index=0;
    const update = () => {
      const source=figures[index].querySelector('img');
      caption.textContent=figures[index].querySelector('figcaption')?.textContent || source.alt;
      image.hidden=false; fallback.hidden=true; image.src=source.src; image.alt=source.alt;
      image.width=source.width || 800; image.height=source.height || 500;
      fallback.href=source.src; count.textContent=(index+1)+' / '+figures.length;
      [...thumbs.children].forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
    };
    figures.forEach((f,i)=>{
      const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label',(ru?'Изображение ':'Image ')+(i+1));
      const img=f.querySelector('img').cloneNode(); img.alt=''; b.append(img);
      b.addEventListener('click',()=>{index=i;update();}); thumbs.append(b); f.remove();
    });
    image.addEventListener('error',()=>{image.hidden=true; fallback.hidden=false;});
    const move = step => {index=(index+step+figures.length)%figures.length;update();};
    prev.addEventListener('click',()=>move(-1)); next.addEventListener('click',()=>move(1));
    controls.append(prev,count,next); stage.append(image,fallback,caption);
    if(figures.length>1) stage.append(controls,thumbs);
    stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}});
    scope.append(stage); update();
  };
  async function open(slug, link, push) {
    if (!cases.has(slug)) return;
    const ticket=++generation;
    try {
      const response=await fetch(path(slug));
      if (!response.ok) throw new Error('Unavailable');
      const doc=new DOMParser().parseFromString(await response.text(),'text/html');
      const article=doc.querySelector('.case-content');
      if(!article || ticket!==generation) return;
      trigger=link || document.activeElement;
      title.textContent=doc.querySelector('h1').textContent;
      body.replaceChildren(article.cloneNode(true));
      body.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
      gallery(body); full.href=path(slug);
      if(push){const u=new URL(location.href);u.searchParams.set('project',slug);history.pushState(null,'',u);ownedHistory=true;}
      syncSwitches();
      if(!dialog.open) dialog.showModal();
      dialog.scrollTop=0;close.focus();
    } catch { if(ticket===generation) location.assign(path(slug)); }
  }
  document.addEventListener('click', e=>{
    const link=e.target.closest('a[data-case-study]');
    if(!link || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !matchMedia('(min-width:900px)').matches) return;
    e.preventDefault(); open(link.dataset.caseStudy,link,true);
  });
  const requestClose=()=>{ if(ownedHistory){history.back();}else{const u=new URL(location.href);u.searchParams.delete('project');history.replaceState(null,'',u);dialog.close();syncSwitches();} };
  close.addEventListener('click',requestClose);
  dialog.addEventListener('cancel',e=>{e.preventDefault();requestClose();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)requestClose();}});
  dialog.addEventListener('close',()=>{generation++;trigger?.focus?.({preventScroll:true});});
  const restore=()=>{
    const slug=new URL(location.href).searchParams.get('project');
    ownedHistory=false;
    if(cases.has(slug)){if(matchMedia('(min-width:900px)').matches)open(slug,null,false);else location.replace(path(slug));}
    else if(dialog.open)dialog.close();
    syncSwitches();
  };
  addEventListener('popstate',restore);
  restore();
})();
