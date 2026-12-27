/* Ficha de inscrição do Retiro de Mulheres IDAC 2027.
   Grava só no DABAR Gestão da IDAC (função do Supabase que confere e
   grava). Nada de saúde vai para WhatsApp, localStorage ou para a
   página de pagamento. */
{
  const C = window.CONFIG;
  const $ = id => document.getElementById(id);
  const form = $("ficha");
  const etapas = [...document.querySelectorAll(".etapa")];
  let atual = 0;

  /* Contagem de acessos (assets/contagem.js): avisa só o número da etapa, que começou e que
     enviou, nunca o que foi digitado. Sem ninguém ouvindo, não faz nada. */
  const conta = detail => { try { document.dispatchEvent(new CustomEvent("rm-ficha", { detail })); } catch (e) { /* a contagem nunca atrapalha a ficha */ } };
  form.addEventListener("input", () => conta({ comecou: true }), { once: true });

  /* ---------- textos vindos do CONFIG ---------- */
  function preencheTexto(sel, valor, provisorio) {
    document.querySelectorAll(sel).forEach(el => {
      el.textContent = "";
      if (RM.pendente(valor)) {
        el.textContent = provisorio;
      } else el.textContent = valor;
    });
  }
  preencheTexto(".v-cnpj", C.cnpj, "da IDAC");
  preencheTexto(".v-prazo-saude", C.prazoSaude, "90 dias após o término do retiro");
  preencheTexto(".v-canal-lgpd", C.canalLgpd, "oficial da coordenação do retiro");
  preencheTexto(".v-plat", C.plataformaCartao, "de pagamento");
  RM.preencheContato(C);
  $("txt-site").textContent = C.site.replace(/^https?:\/\//, "") + "/" + C.caminho;
  {
    const nc = RM.maxParcelasPix(C);
    document.querySelectorAll(".v-valor-cartao").forEach(el => { el.textContent = RM.brl(C.valorCartao); });
    document.querySelectorAll(".v-max-cartao").forEach(el => { el.textContent = String(nc); });
    if (nc <= 1) $("op-cartao").querySelector("b").textContent = "Cartão de crédito · " + RM.brl(C.valorCartao) + " à vista";
  }

  /* Inscrições fechadas no Gestão (caixa "Inscrições abertas" do evento): esconde a
     ficha e diz por quê. Sem resposta, a ficha fica (o Gestão confere no envio). */
  RM.statusInscricoes(C).then(st => {
    if (!st || st.situacao === "aberto") return;
    const [curto, longo] = RM.TEXTO_SITUACAO[st.situacao];
    form.classList.add("oculto");
    $("fechadas-tit").textContent = curto;
    $("fechadas-txt").textContent = longo;
    $("inscricoes-fechadas").classList.remove("oculto");
  });

  /* Topo: quando a linha da data quebra logo depois do "·", esconde esse ponto. */
  {
    const linha = document.querySelector(".cabecalho p"), ponto = linha.querySelector(".ponto"), valor = linha.querySelector(".valor-data strong");
    const ajusta = () => {
      linha.classList.remove("quebrou");
      linha.classList.toggle("quebrou", ponto.getClientRects()[0].bottom <= valor.getClientRects()[0].top + 4);
    };
    ajusta();
    addEventListener("resize", ajusta);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajusta);
  }

  const gestaoPronto = !RM.pendente(C.inscricaoApi);
  const pend = RM.pendencias(C, ["cnpj", "prazoSaude", "canalLgpd", "vagas", "inscricaoApi"]);
  RM.mostrarAviso($("aviso-config"), pend,
    gestaoPronto ? "" : "Sem a ligação com o DABAR Gestão, a ficha funciona em modo de teste: nada é gravado.");

  /* ---------- anti-robô (Cloudflare Turnstile), se configurado ----------
     Modo "interaction-only": a verificação roda sem aparecer e só mostra o
     quadro se a Cloudflare precisar de um clique (raro). Dois momentos, e só
     eles: a busca do cadastro de membro (etapa 1) e o envio da ficha (o quadro
     do envio só é criado ao chegar à última etapa). O Gestão confere o token
     nos dois; cada token vale UMA vez (a conferência o consome), por isso a
     busca e o envio têm cada um o seu. */
  const membroPronto = !RM.pendente(C.consultaMembroApi);
  let tokenRobo = "", tokenRoboMembro = "";
  let turnstilePronto = false, quadroEnvioCriado = false;
  const usaRobo = (gestaoPronto || membroPronto) && !!C.turnstileSiteKey;
  function criaQuadro(sel, guarda) {
    const caixa = document.querySelector(sel);
    caixa.classList.remove("oculto");
    window.turnstile.render(sel, {
      sitekey: C.turnstileSiteKey, language: "pt-br", appearance: "interaction-only",
      callback: t => guarda(t), "expired-callback": () => guarda(""), "error-callback": () => guarda(""),
      // o espaço do quadro só existe quando a Cloudflare pede o clique
      "before-interactive-callback": () => caixa.classList.add("pedindo"),
      "after-interactive-callback": () => caixa.classList.remove("pedindo")
    });
  }
  function criaQuadroEnvio() {
    if (!usaRobo || !gestaoPronto || !turnstilePronto || quadroEnvioCriado) return;
    quadroEnvioCriado = true;
    criaQuadro("#anti-robo", t => { tokenRobo = t; });
  }
  /* espera o token invisível chegar (normalmente 1 a 2 segundos) */
  function esperaToken(ler, ms) {
    return new Promise(ok => {
      const fim = Date.now() + ms;
      (function olha() { if (ler() || Date.now() > fim) ok(ler()); else setTimeout(olha, 200); })();
    });
  }
  if (usaRobo) {
    window.rmTurnstilePronto = () => {
      turnstilePronto = true;
      if (membroPronto) criaQuadro("#anti-robo-membro", t => { tokenRoboMembro = t; });
      if (atual === etapas.length - 1) criaQuadroEnvio();
    };
    const sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=rmTurnstilePronto&render=explicit";
    sc.async = true; document.head.appendChild(sc);
  }

  /* ---------- máscaras ---------- */
  const mascaras = { cpf: RM.mascaraCpf, "r-cpf": RM.mascaraCpf, cep: RM.mascaraCep,
    tel: RM.mascaraTel, "e1-tel": RM.mascaraTel, "e2-tel": RM.mascaraTel, "r-tel": RM.mascaraTel };
  Object.entries(mascaras).forEach(([id, fn]) => $(id).addEventListener("input", e => { e.target.value = fn(e.target.value); }));
  form.addEventListener("input", e => { const c = e.target.closest(".campo"); if (c) c.classList.remove("erro"); });
  form.addEventListener("change", e => { const c = e.target.closest(".campo"); if (c) c.classList.remove("erro"); atualizaCondicionais(); });

  /* ---------- idade ---------- */
  function atualizaIdade() {
    const i = RM.idade($("nasc").value);
    $("idade").value = Number.isFinite(i) ? i + " anos" : "";
    $("alerta-idade").classList.toggle("oculto", !(Number.isFinite(i) && i < 18));
    return i;
  }
  $("nasc").addEventListener("change", atualizaIdade);
  $("nasc").addEventListener("input", atualizaIdade);
  $("nasc").max = new Date().toLocaleDateString("sv-SE");

  /* ---------- campos condicionais (Sim abre "Qual?") ---------- */
  function marcado(nome, valor) {
    return [...form.querySelectorAll('input[name="' + nome + '"]')].some(i => i.checked && i.value === valor);
  }
  let soOlhar = false; // modo de conferência da prévia (ver abaixo)
  function atualizaCondicionais() {
    form.querySelectorAll("[data-se]").forEach(el => {
      const [nome, valor] = el.dataset.se.split(":");
      // na conferência da prévia, mostra todas as perguntas que só abrem com "Sim"
      el.classList.toggle("oculto", !(soOlhar || marcado(nome, valor)));
    });
  }

  /* ---------- membro da IDAC: puxar o cadastro do DABAR Gestão ----------
     Só com CPF e data de nascimento juntos. O Gestão devolve o nome e os
     contatos só em parte (mascarados); o resto ele completa sozinho na hora
     de gravar. O que ela digitar aqui vale no lugar do cadastro. */
  const CAMPOS_CAD = ["rg", "tel", "email", "endereco", "cidade", "cep"];
  let tokenMembro = "";
  function saiDoCadastro() {
    if (!tokenMembro) return;
    tokenMembro = "";
    CAMPOS_CAD.forEach(id => {
      const el = $(id), c = el.closest(".campo");
      if (c.dataset.vCad) { c.dataset.v = c.dataset.vCad; delete c.dataset.vCad; }
      c.classList.remove("do-cadastro");
      el.placeholder = el.dataset.phOrig || ""; delete el.dataset.cad;
    });
    $("membro-ok").classList.add("oculto");
  }
  function entraNoCadastro(r, teste) {
    tokenMembro = r.token || "teste";
    if (r.nome && !$("nome").value.trim()) $("nome").value = r.nome;
    const mostra = { tel: r.telefone_mascarado, email: r.email_mascarado, cidade: r.cidade_uf };
    CAMPOS_CAD.forEach(id => {
      const el = $(id), c = el.closest(".campo");
      if (c.dataset.v) { c.dataset.vCad = c.dataset.v; delete c.dataset.v; }
      c.classList.add("do-cadastro"); c.classList.remove("erro");
      if (el.dataset.phOrig === undefined) el.dataset.phOrig = el.placeholder || "";
      const base = mostra[id] ? mostra[id] + " " : "";
      el.placeholder = base + "(do cadastro: preencha só se mudou)";
      el.dataset.cad = base + "(do cadastro)"; // o resumo da última etapa mostra este
    });
    $("membro-nao").classList.add("oculto");
    $("membro-ok").textContent = (teste ? "Modo de teste: cadastro fictício. " : "") +
      "Cadastro encontrado. Os campos marcados já vêm do seu cadastro na IDAC: preencha só o que mudou ou estiver errado.";
    $("membro-ok").classList.remove("oculto");
  }
  ["cpf", "nasc"].forEach(id => $(id).addEventListener("input", saiDoCadastro));
  $("btn-membro").addEventListener("click", async () => {
    const cpf = $("cpf").value.replace(/\D/g, ""), nasc = $("nasc").value;
    $("membro-ok").classList.add("oculto"); $("membro-nao").classList.add("oculto");
    if (!RM.cpfValido(cpf) || !Number.isFinite(RM.idade(nasc))) {
      $("membro-nao").textContent = "Preencha a data de nascimento e o CPF acima para buscar.";
      $("membro-nao").classList.remove("oculto"); return;
    }
    if (!membroPronto) {
      entraNoCadastro({ nome: "Membra de Teste da IDAC", telefone_mascarado: "(61) 9****-0000", email_mascarado: "m****@exemplo.com", cidade_uf: "Águas Claras/DF" }, true);
      return;
    }
    const btn = $("btn-membro"); btn.disabled = true; btn.textContent = "Buscando...";
    if (usaRobo && !(await esperaToken(() => tokenRoboMembro, 8000))) {
      btn.disabled = false; btn.textContent = "Buscar meu cadastro da IDAC";
      $("membro-nao").textContent = "Confirme a verificação anti-robô logo abaixo do botão e toque em Buscar de novo.";
      $("membro-nao").classList.remove("oculto"); return;
    }
    try {
      const resp = await fetch(C.consultaMembroApi, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evento: C.eventoSlug, cpf, nascimento: nasc, antiRobo: tokenRoboMembro })
      });
      let r = {}; try { r = await resp.json(); } catch (x) { /* sem JSON */ }
      if (resp.ok && r.membro && r.token) entraNoCadastro(r, false);
      else {
        saiDoCadastro();
        $("membro-nao").textContent = r.erro === "limite"
          ? "Muitas buscas seguidas. Espere alguns minutos ou preencha os dados abaixo."
          : "Não encontramos um cadastro com este CPF e esta data de nascimento. Preencha os dados abaixo.";
        $("membro-nao").classList.remove("oculto");
      }
    } catch (e) {
      $("membro-nao").textContent = "Não foi possível buscar o cadastro agora. Preencha os dados abaixo.";
      $("membro-nao").classList.remove("oculto");
    } finally {
      btn.disabled = false; btn.textContent = "Buscar meu cadastro da IDAC";
      if (window.turnstile && C.turnstileSiteKey) { tokenRoboMembro = ""; try { window.turnstile.reset("#anti-robo-membro"); } catch (x) { /* sem quadro */ } }
    }
  });
  const doCad = (id, v) => v || $(id).dataset.cad || "";

  /* ---------- parcelas ---------- */
  const maxP = RM.maxParcelasPix(C);
  for (let n = 2; n <= maxP; n++) {
    const o = document.createElement("option");
    o.value = n; o.textContent = n + "x de " + RM.brl(RM.cronograma(C, n)[n - 1].valor);
    $("parcelas").appendChild(o);
  }
  if (maxP < 2) { const p = form.querySelector('input[value="pix-mensal"]').closest(".opcao"); p.classList.add("oculto"); }
  $("parcelas").value = String(maxP);
  function desenhaCronograma() {
    const n = +$("parcelas").value || maxP;
    const corpo = $("tab-parc").querySelector("tbody"); corpo.textContent = "";
    RM.cronograma(C, n).forEach(p => {
      const tr = document.createElement("tr");
      [p.numero + "ª", RM.dataBr(p.vencimento), RM.brl(p.valor)].forEach(t => { const td = document.createElement("td"); td.textContent = t; tr.appendChild(td); });
      corpo.appendChild(tr);
    });
  }
  $("parcelas").addEventListener("change", desenhaCronograma);
  desenhaCronograma();

  /* ---------- validação por etapa ---------- */
  const visivel = el => !el.closest(".oculto");
  function campoOk(c) {
    const tipo = c.dataset.v;
    const inp = c.querySelector("input:not([type=radio]):not([type=checkbox]),textarea,select");
    const v = inp ? inp.value.trim() : "";
    switch (tipo) {
      case "texto": return v.length > 0;
      case "nome": return v.split(/\s+/).filter(Boolean).length >= 2;
      case "cpf": return RM.cpfValido(v);
      case "email": return RM.emailValido(v);
      case "tel": return RM.telValido(v);
      case "cep": return RM.cepValido(v);
      case "nasc": return Number.isFinite(RM.idade(v));
      case "radio": return !!c.querySelector("input[type=radio]:checked");
      case "check": return !!c.querySelector("input[type=checkbox]:checked");
      case "aceite": return !!c.querySelector("input[type=checkbox]:checked");
      default: return true;
    }
  }
  /* ---------- modo de conferência (só fora do idac.bsb.br, ou seja, na prévia) ----------
     Permite passar pelas etapas sem preencher nada. No site oficial não aparece. */
  if (!/(^|\.)idac\.bsb\.br$/i.test(location.hostname)) {
    const caixa = document.createElement("label");
    caixa.className = "modo-conferir";
    const chk = document.createElement("input"); chk.type = "checkbox"; chk.id = "chk-conferir";
    caixa.append(chk, document.createTextNode(" Prévia: passar as etapas sem preencher"));
    form.parentElement.insertBefore(caixa, form);
    chk.addEventListener("change", () => {
      soOlhar = chk.checked;
      form.querySelectorAll(".campo.erro").forEach(c => c.classList.remove("erro"));
      atualizaCondicionais();
    });
  }

  function validaEtapa(i) {
    if (soOlhar) return true;
    let ok = true, primeiro = null;
    etapas[i].querySelectorAll(".campo[data-v]").forEach(c => {
      if (!visivel(c)) { c.classList.remove("erro"); return; }
      // grupo opcional (contato de emergência 2): vazio passa; começou a preencher, completa os três
      const grupo = c.closest("[data-grupo-opcional]");
      if (grupo && ![...grupo.querySelectorAll("input")].some(x => x.value.trim())) { c.classList.remove("erro"); return; }
      const bom = campoOk(c);
      c.classList.toggle("erro", !bom);
      if (!bom) { ok = false; primeiro = primeiro || c; }
    });
    if (i === 0) {
      const idade = atualizaIdade();
      if (Number.isFinite(idade) && idade < 18) { ok = false; primeiro = $("alerta-idade"); }
    }
    if (primeiro) { primeiro.scrollIntoView({ behavior: "smooth", block: "center" }); const f = primeiro.querySelector("input,textarea,select"); if (f) f.focus({ preventScroll: true }); }
    return ok;
  }

  /* ---------- navegação ---------- */
  function mostra(i) {
    atual = i;
    if (i > 0 && !soOlhar) conta({ etapa: i + 1 });
    etapas.forEach((e, k) => e.classList.toggle("oculto", k !== i));
    $("rot-etapa").textContent = "Etapa " + (i + 1) + " de " + etapas.length;
    $("rot-nome").textContent = etapas[i].dataset.titulo;
    $("barra").style.width = Math.round((i + 1) / etapas.length * 100) + "%";
    $("btn-voltar").classList.toggle("oculto", i === 0);
    $("btn-avancar").classList.toggle("oculto", i === etapas.length - 1);
    $("btn-enviar").classList.toggle("oculto", i !== etapas.length - 1);
    if (i === etapas.length - 1) { desenhaResumo(); criaQuadroEnvio(); }
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("btn-avancar").addEventListener("click", () => { if (atual < etapas.length - 1 && validaEtapa(atual)) mostra(atual + 1); });
  $("btn-voltar").addEventListener("click", () => mostra(Math.max(0, atual - 1)));
  // Enter num campo não envia a ficha antes da última etapa: só avança.
  form.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.target.tagName === "TEXTAREA" || e.target.tagName === "BUTTON") return;
    if (atual < etapas.length - 1) { e.preventDefault(); $("btn-avancar").click(); }
  });

  /* ---------- montagem dos dados ---------- */
  const val = id => $(id).value.trim();
  const radio = nome => { const r = form.querySelector('input[name="' + nome + '"]:checked'); return r ? r.value : ""; };
  const checks = nome => [...form.querySelectorAll('input[name="' + nome + '"]:checked')].map(i => i.value);
  const sim = nome => radio(nome) === "sim";
  const seSim = (nome, id) => sim(nome) ? val(id) : "";
  function agoraLocal() {
    const d = new Date(), z = -d.getTimezoneOffset(), s = z >= 0 ? "+" : "-", p = n => String(Math.abs(n)).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()) + s + p(Math.trunc(z / 60)) + ":" + p(z % 60);
  }
  function monta(codigo) {
    const forma = radio("forma");
    const alim = sim("alim");
    const temResp = radio("tem-resp") === "sim";
    return {
      versao: 1,
      codigo,
      docs: C.versaoDocs,
      aceiteLocal: agoraLocal(),
      participante: {
        nome: val("nome"), nascimento: val("nasc"), idade: RM.idade(val("nasc")),
        cpf: val("cpf").replace(/\D/g, ""), rg: val("rg"), telefone: val("tel"), email: val("email").toLowerCase(),
        endereco: val("endereco"), cidadeUf: val("cidade"), cep: val("cep")
      },
      conheceu: { opcoes: checks("conheceu"), outros: checks("conheceu").includes("outros") ? val("conheceu-outros") : "", convidadaPor: val("convidou") },
      emergencia: {
        c1: { nome: val("e1-nome"), vinculo: val("e1-vinc"), telefone: val("e1-tel") },
        c2: { nome: val("e2-nome"), vinculo: val("e2-vinc"), telefone: val("e2-tel") }
      },
      responsavel: temResp
        ? { nome: val("r-nome"), cpf: val("r-cpf").replace(/\D/g, ""), vinculo: val("r-vinc"), telefone: val("r-tel") }
        : { nome: "", cpf: "", vinculo: "", telefone: "" },
      saude: {
        tipoSanguineo: radio("sangue"), rh: radio("rh"),
        plano: sim("plano"), planoQual: seSim("plano", "plano-qual"), carteirinha: seSim("plano", "plano-cart"),
        alergiaMed: sim("alergia-med"), alergiaMedQual: seSim("alergia-med", "alergia-med-qual"),
        alergiaOutros: sim("alergia-outros"), alergiaOutrosQual: seSim("alergia-outros", "alergia-outros-qual"),
        medicacao: sim("medicacao"), medicacaoQual: seSim("medicacao", "medicacao-qual"),
        condicao: sim("condicao"), condicaoQual: seSim("condicao", "condicao-qual"),
        restricaoAtividade: sim("restricao-ativ"), restricaoAtividadeQual: seSim("restricao-ativ", "restricao-ativ-qual")
      },
      alimentacao: {
        restricao: alim,
        itens: alim ? checks("alim-itens") : [],
        outros: alim && checks("alim-itens").includes("outros") ? val("alim-outros") : "",
        grau: alim ? radio("grau") : "",
        epipen: alim && radio("grau") === "grave" ? radio("epipen") : "",
        cuidados: alim ? val("alim-cuidados") : ""
      },
      pagamento: {
        forma, parcelas: forma === "pix-mensal" ? +$("parcelas").value : 1,
        valorTotal: C.valor, obs: val("pag-obs")
      },
      termos: {
        emergencia: $("t-emerg").checked, imagem: radio("imagem"),
        lgpd: $("t-lgpd").checked, saude: $("t-saude").checked,
        regras: $("t-regras").checked, politica: $("t-politica").checked
      }
    };
  }

  /* ---------- resumo para conferência (só na tela dela) ---------- */
  function desenhaResumo() {
    const d = monta("");
    const sn = b => b ? "Sim" : "Não";
    const formas = { "pix-vista": "À vista no Pix", "pix-mensal": "Pix mensal em " + d.pagamento.parcelas + "x", cartao: "Cartão de crédito (" + RM.brl(C.valorCartao) + ", previsto para o início de janeiro)" };
    const linhas = [
      ["Nome", d.participante.nome], ["Nascimento / idade", RM.dataBr(d.participante.nascimento ? RM.dataIso(d.participante.nascimento) : null) + " · " + d.participante.idade + " anos"],
      ["CPF / RG", RM.mascaraCpf(d.participante.cpf) + " · " + doCad("rg", d.participante.rg)], ["Contato", doCad("tel", d.participante.telefone) + " · " + doCad("email", d.participante.email)],
      ["Endereço", doCad("endereco", d.participante.endereco) + " · " + doCad("cidade", d.participante.cidadeUf) + " · " + doCad("cep", d.participante.cep)],
      ["Emergência", d.emergencia.c1.nome + " (" + d.emergencia.c1.telefone + ") e " + d.emergencia.c2.nome + " (" + d.emergencia.c2.telefone + ")"],
      ["Responsável legal", d.responsavel.nome || "Não se aplica"],
      ["Tipo sanguíneo", d.saude.tipoSanguineo + " · Rh " + d.saude.rh],
      ["Plano de saúde", d.saude.plano ? d.saude.planoQual : "Não"],
      ["Alergias", "Medicamento: " + (d.saude.alergiaMed ? d.saude.alergiaMedQual : "não") + " · Outros agentes: " + (d.saude.alergiaOutros ? d.saude.alergiaOutrosQual : "não")],
      ["Medicação contínua", d.saude.medicacao ? d.saude.medicacaoQual : "Não"],
      ["Condição médica", d.saude.condicao ? d.saude.condicaoQual : "Não"],
      ["Restrição a atividades", d.saude.restricaoAtividade ? d.saude.restricaoAtividadeQual : "Não"],
      ["Restrição alimentar", sn(d.alimentacao.restricao) + (d.alimentacao.restricao ? " · " + d.alimentacao.itens.join(", ") + (d.alimentacao.outros ? " (" + d.alimentacao.outros + ")" : "") + " · grau " + d.alimentacao.grau : "")],
      ["Pagamento", formas[d.pagamento.forma] || ""]
    ];
    const dl = $("resumo"); dl.textContent = "";
    linhas.forEach(([k, v]) => { const dt = document.createElement("dt"); dt.textContent = k; const dd = document.createElement("dd"); dd.textContent = v; dl.append(dt, dd); });
  }

  /* ---------- gravação no DABAR Gestão ----------
     A função do Supabase confere tudo de novo (idade, CPF, campos, valor,
     vagas, CPF repetido), gera o código da inscrição e grava. */
  async function grava(dados) {
    if (usaRobo && gestaoPronto) {
      criaQuadroEnvio();
      if (!(await esperaToken(() => tokenRobo, 8000))) { const e = new Error("anti-robo"); e.code = "anti-robo"; throw e; }
    }
    const resp = await fetch(C.inscricaoApi, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evento: C.eventoSlug, ficha: dados, antiRobo: tokenRobo, tokenMembro: tokenMembro && tokenMembro !== "teste" ? tokenMembro : "" })
    });
    let r = {};
    try { r = await resp.json(); } catch (x) { /* resposta sem JSON */ }
    if (!resp.ok || !r.codigo) {
      if (r.erro === "token-membro") saiDoCadastro();
      const e = new Error(r.erro || ("http " + resp.status)); e.code = r.erro || "falha"; e.mensagem = r.mensagem || ""; throw e;
    }
    return r.codigo;
  }

  function seguePagamento(codigo, d) {
    // nascimento: a página de pagamento pede ao Gestão as cobranças com código + nascimento (só nesta aba)
    const sessao = { codigo, nome: d.participante.nome, nascimento: d.participante.nascimento, forma: d.pagamento.forma, parcelas: d.pagamento.parcelas, em: Date.now() };
    try { sessionStorage.setItem("rm27-inscricao", JSON.stringify(sessao)); } catch (e) { /* sem sessionStorage: a página de pagamento pede o código */ }
    location.href = "../pgto/?c=" + encodeURIComponent(codigo);
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    $("erro-envio").classList.add("oculto");
    if (soOlhar) {
      $("erro-envio").textContent = "Modo de conferência: a ficha não é enviada. Desmarque a opção no topo para testar o envio.";
      $("erro-envio").classList.remove("oculto");
      return;
    }
    for (let i = 0; i < etapas.length; i++) {
      if (!validaEtapa(i)) { mostra(i); validaEtapa(i); return; }
    }
    const dados = monta("");
    const btn = $("btn-enviar");
    btn.disabled = true; btn.textContent = "Enviando...";
    try {
      if (!gestaoPronto) {
        const codigo = RM.novoCodigo(C.prefixoTxid);
        $("ok-envio").textContent = "Modo de teste: a ligação com o DABAR Gestão ainda não está configurada, então nada foi gravado. Código de teste: " + codigo + ". Abrindo o pagamento...";
        $("ok-envio").classList.remove("oculto");
        setTimeout(() => seguePagamento(codigo, dados), 1800);
        return;
      }
      const codigo = await grava(dados);
      conta({ enviou: true });
      form.reset();
      seguePagamento(codigo, dados);
    } catch (err) {
      btn.disabled = false; btn.textContent = "Enviar minha ficha →";
      // o token anti-robô vale uma vez só: pede uma verificação nova para o próximo envio
      if (window.turnstile && C.turnstileSiteKey) { tokenRobo = ""; try { window.turnstile.reset("#anti-robo"); } catch (x) { /* sem widget */ } }
      const msgs = {
        "anti-robo": "Confirme a verificação anti-robô logo acima do botão e envie de novo.",
        "cpf-repetido": "Já existe uma inscrição com este CPF neste retiro. Se precisar corrigir algo, fale com a coordenação.",
        "sem-vagas": "As vagas do retiro acabaram. Fale com a coordenação para entrar na lista de espera.",
        "inscricoes-fechadas": "As inscrições deste retiro não estão abertas no momento.",
        "token-membro": "A busca do seu cadastro expirou. Volte à etapa 1 e toque em Buscar de novo, ou preencha os dados."
      };
      $("erro-envio").textContent = msgs[err && err.code] || (err && err.mensagem) ||
        "Não foi possível enviar a ficha agora. Confira a internet e tente de novo. Se o erro continuar, procure a coordenação do retiro.";
      $("erro-envio").classList.remove("oculto");
      console.error(err && err.code ? err.code : err);
    }
  });

  atualizaCondicionais();
  mostra(0);
  window.scrollTo(0, 0);
}
