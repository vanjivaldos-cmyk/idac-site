(function(){
  var barra=document.querySelector('.barra'), mb=document.querySelector('.menu-btn');
  if(mb) mb.addEventListener('click',function(){var a=barra.classList.toggle('aberta');mb.setAttribute('aria-expanded',a)});
  document.querySelectorAll('.sub>button').forEach(function(b){
    b.addEventListener('click',function(e){e.stopPropagation();var li=b.parentNode,a=!li.classList.contains('aberto');
      document.querySelectorAll('.sub.aberto').forEach(function(x){x.classList.remove('aberto');x.firstChild.setAttribute('aria-expanded','false')});
      if(a){li.classList.add('aberto');b.setAttribute('aria-expanded','true')}});
  });
  document.addEventListener('click',function(){document.querySelectorAll('.sub.aberto').forEach(function(x){x.classList.remove('aberto')})});
  document.querySelectorAll('.ano').forEach(function(e){e.textContent=new Date().getFullYear()});
  // slider
  var sl=document.querySelectorAll('.slide'), pt=document.querySelectorAll('.pontos button'), i=0, t;
  function vai(n){if(!sl.length)return;sl[i].classList.remove('ativo');pt[i]&&pt[i].classList.remove('ativo');i=(n+sl.length)%sl.length;sl[i].classList.add('ativo');pt[i]&&pt[i].classList.add('ativo')}
  function roda(){clearInterval(t);t=setInterval(function(){vai(i+1)},7000)}
  pt.forEach(function(b,n){b.addEventListener('click',function(){vai(n);roda()})});
  if(sl.length) roda();
  // copiar
  document.querySelectorAll('[data-copiar]').forEach(function(b){b.addEventListener('click',function(){
    navigator.clipboard&&navigator.clipboard.writeText(b.dataset.copiar).then(function(){b.textContent='Copiado';setTimeout(function(){b.textContent='Copiar'},2000)})})});
  // formulários
  var previa=window.IDAC_PREVIA;
  function linhasDe(f){var l=[];f.querySelectorAll('input,select,textarea').forEach(function(c){
    if(!c.name||c.disabled||c.name[0]==='_'||c.hasAttribute('data-sem-whats')||c.type==='checkbox'||c.type==='hidden'||(c.type==='radio'&&!c.checked)||!c.value)return;l.push(c.name+': '+c.value)});return l}
  function textoMail(f){return linhasDe(f).join('\n')}
  document.querySelectorAll('form.form-mail').forEach(function(f){
    var para=f.dataset.mail, ass=f.dataset.assunto;
    f.addEventListener('submit',function(e){e.preventDefault();if(!f.reportValidity())return;
      location.href='mailto:'+para+'?subject='+encodeURIComponent(ass)+'&body='+encodeURIComponent(textoMail(f))});
    var g=f.querySelector('[data-gmail]');
    if(g) g.addEventListener('click',function(){if(!f.reportValidity())return;
      window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(para)+'&su='+encodeURIComponent(ass)+'&body='+encodeURIComponent(textoMail(f)),'_blank','noopener')});
  });
  document.querySelectorAll('form.formulario:not(.form-mail):not(.form-gestao)').forEach(function(f){
    var nx=f.querySelector('[name=_next]'); if(nx) nx.value=new URL('../obrigado/',location.href).href;
    if(previa){f.querySelector('.aviso-previa').hidden=false}
    f.addEventListener('submit',function(e){if(previa){e.preventDefault();alertaPrevia(f)}});
  });
  function alertaPrevia(f){var p=f.querySelector('.aviso-previa');p.textContent='Prévia: o formulário está certo, mas nada foi enviado. No site publicado, o envio vai para a secretaria.';p.scrollIntoView({behavior:'smooth',block:'center'})}
  document.querySelectorAll('[data-whats]').forEach(function(b){b.addEventListener('click',function(){
    var f=document.getElementById(b.dataset.whats); if(!f.reportValidity())return;
    var linhas=['*'+(f.dataset.assunto||'Ficha de membro IDAC')+'*'].concat(linhasDe(f));
    var url='https://wa.me/5561984945302?text='+encodeURIComponent(linhas.join('\n'));
    if(previa){alertaPrevia(f);return}
    window.open(url,'_blank','noopener');
  })});
})();
