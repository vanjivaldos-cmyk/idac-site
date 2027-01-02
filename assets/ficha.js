/* Ficha de cadastro (fichademembro e visitante): envia para o DABAR Gestão.
   A pessoa só vê "enviada" depois que o Gestão confirma que gravou (201). */
(function(){
  var f=document.querySelector('form.form-gestao'); if(!f) return;
  var C=window.IDAC_FICHA||{}, previa=window.IDAC_PREVIA;
  var bt=f.querySelector('[type=submit]'), bw=f.querySelector('[data-whats]'), er=f.querySelector('.aviso-erro');
  var ok=document.querySelector('.enviada'), caixa=f.querySelector('#anti-robo');
  var rotulo=bt.textContent, token='', quadro=null;

  // campos da vida religiosa só abrem com a autorização
  var rel=f.querySelector('#religioso');
  function abreRel(){if(rel) f.querySelectorAll('[data-religioso]').forEach(function(c){c.disabled=!rel.checked})}
  if(rel) rel.addEventListener('change',abreRel);
  // horário só para quem quer visita
  var qv=f.querySelector('[data-campo=querVisita]'), sv=f.querySelector('[data-se-visita]');
  function abreVisita(){if(sv) sv.hidden=!qv.checked}
  f.addEventListener('change',abreVisita);
  f.addEventListener('input',function(e){e.target.classList.remove('campo-erro')});
  abreRel(); abreVisita();

  // anti-robô: invisível; só aparece se a Cloudflare pedir o clique
  if(!previa&&C.turnstileSiteKey){
    window.fichaTurnstilePronto=function(){
      quadro=window.turnstile.render(caixa,{sitekey:C.turnstileSiteKey,language:'pt-br',appearance:'interaction-only',
        callback:function(t){token=t},'expired-callback':function(){token=''},'error-callback':function(){token=''},
        'before-interactive-callback':function(){caixa.classList.add('pedindo')},
        'after-interactive-callback':function(){caixa.classList.remove('pedindo')}});
    };
    var s=document.createElement('script');
    s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=fichaTurnstilePronto&render=explicit';
    s.async=true; document.head.appendChild(s);
  }
  function esperaToken(ms){return new Promise(function(vai){var fim=Date.now()+ms;(function olha(){if(token||Date.now()>fim) vai(token); else setTimeout(olha,200)})()})}
  function novoToken(){token='';if(window.turnstile&&quadro!==null){try{window.turnstile.reset(quadro)}catch(x){/* quadro já saiu da tela */}}}

  function dados(){
    var d={tipo:f.dataset.tipo};
    f.querySelectorAll('[data-campo]').forEach(function(c){
      if(c.disabled) return;
      d[c.dataset.campo]=(c.type==='checkbox'||c.type==='radio')?c.checked:c.value.trim();
    });
    var sx=f.querySelector('[name=Sexo]:checked'); if(sx) d.sexo=sx.value[0];
    var tf=f.querySelector('[name="Tem filhos?"]:checked'); if(tf) d.temFilhos=tf.value==='Sim';
    if(!d.querVisita) delete d.melhorHorario;
    return d;
  }
  function erro(msg,campo,comWhats){
    er.textContent=msg; er.hidden=false; bw.hidden=!comWhats;
    var c=campo&&f.querySelector('[data-campo="'+campo+'"]');
    if(c){c.classList.add('campo-erro');c.focus();c.scrollIntoView({block:'center'})} else {er.focus();er.scrollIntoView({block:'center'})}
  }
  function envia(){
    if(bt.disabled||!f.reportValidity()) return;
    er.hidden=true; bw.hidden=true;
    if(previa){erro('Prévia: está tudo certo, mas nada foi enviado.');return}
    bt.disabled=true; bt.textContent='Enviando...';
    esperaToken(10000).then(function(t){
      if(!t) throw {erro:'anti-robo'};
      return fetch(C.api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ficha:dados(),antiRobo:t})});
    }).then(function(r){
      return r.json().catch(function(){return {}}).then(function(j){if(r.status===201&&j.ok===true) return; throw j});
    }).then(function(){
      f.hidden=true; ok.hidden=false; f.reset(); abreRel(); abreVisita(); ok.focus(); ok.scrollIntoView({block:'center'});
    }).catch(function(j){
      if(j&&j.erro==='dados-invalidos'&&j.campo) erro(j.mensagem,j.campo);
      else if(j&&j.erro==='anti-robo') erro('Não enviada. Confirme que você não é um robô e toque em enviar de novo.',null,true);
      else if(j&&j.erro==='limite') erro('Não enviada. '+j.mensagem,null,true);
      else erro('Não enviada. Confira a internet e tente de novo, ou envie pelo WhatsApp.',null,true);
    }).then(function(){bt.disabled=false; bt.textContent=rotulo; novoToken()});
  }
  f.addEventListener('submit',function(e){e.preventDefault();envia()});
  var outra=document.querySelector('[data-outra]');
  if(outra) outra.addEventListener('click',function(){ok.hidden=true;f.hidden=false;f.querySelector('[data-campo=nome]').focus()});
})();
