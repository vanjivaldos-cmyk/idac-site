/* Funções comuns das páginas do Retiro de Mulheres IDAC 2027.
   Nada aqui grava dados nem envia nada para fora. */
(function (raiz) {
  "use strict";

  const semAcento = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const brl = v => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pendente = v => typeof v === "string" && v.includes("PREENCHER");

  /* ---------- Pix: BR Code (padrão EMV do Banco Central) ---------- */
  function tlv(id, valor) { return id + String(valor.length).padStart(2, "0") + valor; }
  function crc16(s) {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, "0");
  }
  function limpa(s, max) { return semAcento(s).replace(/[^A-Za-z0-9 ]/g, "").trim().toUpperCase().slice(0, max); }
  function payloadPix({ chave, nome, cidade, valor, descricao, txid }) {
    const gui = tlv("00", "br.gov.bcb.pix");
    const k = tlv("01", String(chave).trim());
    const espaco = Math.max(0, 99 - gui.length - k.length - 4);
    const desc = descricao ? semAcento(descricao).replace(/[^A-Za-z0-9 .,-]/g, "").trim().slice(0, espaco) : "";
    const conta = tlv("26", gui + k + (desc ? tlv("02", desc) : ""));
    const partes = [tlv("00", "01"), conta, tlv("52", "0000"), tlv("53", "986")];
    if (valor > 0) partes.push(tlv("54", Number(valor).toFixed(2)));
    partes.push(tlv("58", "BR"), tlv("59", limpa(nome, 25)), tlv("60", limpa(cidade, 15)),
      tlv("62", tlv("05", (String(txid).replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***"))));
    const semCrc = partes.join("") + "6304";
    return semCrc + crc16(semCrc);
  }

  /* ---------- código único da inscrição ---------- */
  function novoCodigo(prefixo, aleatorio) {
    const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const rnd = aleatorio || (n => {
      if (raiz.crypto && raiz.crypto.getRandomValues) { const u = new Uint32Array(1); raiz.crypto.getRandomValues(u); return u[0] % n; }
      return Math.floor(Math.random() * n);
    });
    let r = ""; for (let i = 0; i < 6; i++) r += a[rnd(a.length)];
    return (String(prefixo).replace(/[^A-Za-z0-9]/g, "").toUpperCase() + r).slice(0, 20);
  }
  const codigoValido = c => /^[A-Z0-9]{6,20}$/.test(String(c || "").trim().toUpperCase());

  /* ---------- máscaras ---------- */
  function mascaraCpf(v) {
    const d = String(v).replace(/\D/g, "").slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 6) return d.slice(0, 3) + "." + d.slice(3);
    if (d.length <= 9) return d.slice(0, 3) + "." + d.slice(3, 6) + "." + d.slice(6);
    return d.slice(0, 3) + "." + d.slice(3, 6) + "." + d.slice(6, 9) + "-" + d.slice(9);
  }
  /* só os dígitos do telefone brasileiro: tira o código do país (55) quando
     vem junto (+55, autopreenchimento do celular); antes o 55 virava DDD e o
     fim do número era cortado. 11 dígitos começando com 55 é o DDD 55 (RS). */
  function digitosTel(v) {
    let d = String(v).replace(/\D/g, "");
    if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
    return d.slice(0, 11);
  }
  function mascaraTel(v) {
    const d = digitosTel(v);
    if (d.length <= 2) return d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }
  function mascaraCep(v) {
    const d = String(v).replace(/\D/g, "").slice(0, 8);
    return d.length <= 5 ? d : d.slice(0, 5) + "-" + d.slice(5);
  }

  /* ---------- validações ---------- */
  function cpfValido(v) {
    const d = String(v).replace(/\D/g, "");
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let t = 9; t < 11; t++) {
      let s = 0; for (let i = 0; i < t; i++) s += +d[i] * (t + 1 - i);
      if (((s * 10) % 11) % 10 !== +d[t]) return false;
    }
    return true;
  }
  const emailValido = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());
  const telValido = v => digitosTel(v).length >= 10;
  const cepValido = v => String(v).replace(/\D/g, "").length === 8;

  /* idade completa na data de referência (padrão: hoje, no horário local) */
  function idade(nascIso, ref) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(nascIso || ""));
    if (!m) return NaN;
    const a = +m[1], me = +m[2], d = +m[3];
    const nasc = new Date(a, me - 1, d);
    if (nasc.getFullYear() !== a || nasc.getMonth() !== me - 1 || nasc.getDate() !== d) return NaN;
    const r = ref || new Date();
    if (nasc > r) return NaN;
    let i = r.getFullYear() - a;
    if (r.getMonth() < me - 1 || (r.getMonth() === me - 1 && r.getDate() < d)) i--;
    return i;
  }

  /* ---------- parcelamento por Pix mensal ----------
     1ª parcela na inscrição; as seguintes todo dia 10;
     a última não pode passar de 10/09/2027. */
  function dataIso(iso) { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); }
  function maxParcelasPix(cfg, hoje) {
    const h = hoje || new Date();
    const limite = dataIso(cfg.ultimaParcela);
    if (h > new Date(limite.getFullYear(), limite.getMonth(), limite.getDate(), 23, 59, 59)) return 1;
    let n = 1;
    let v = new Date(h.getFullYear(), h.getMonth() + 1, cfg.diaVencimento);
    while (v <= limite && n < cfg.maxParcelas) { n++; v = new Date(v.getFullYear(), v.getMonth() + 1, cfg.diaVencimento); }
    return n;
  }
  function cronograma(cfg, n, hoje) {
    const h = hoje || new Date();
    const centavos = Math.round(cfg.valor * 100);
    const base = Math.floor(centavos / n);
    const resto = centavos - base * n;
    const lista = [];
    for (let k = 1; k <= n; k++) {
      const venc = k === 1 ? null : new Date(h.getFullYear(), h.getMonth() + (k - 1), cfg.diaVencimento);
      lista.push({ numero: k, valor: (base + (k === 1 ? resto : 0)) / 100, vencimento: venc });
    }
    return lista;
  }
  const dataBr = d => d ? d.toLocaleDateString("pt-BR") : "na inscrição";

  /* ---------- aviso de configuração incompleta ---------- */
  function pendencias(cfg, campos) {
    const lista = [];
    campos.forEach(k => {
      const v = k.split(".").reduce((o, p) => (o ? o[p] : undefined), cfg);
      if (pendente(v)) lista.push(k);
    });
    return lista;
  }
  // O aviso só aparece com ?config no endereço (uso interno da equipe).
  // Para o público, o que falta fica só no console do navegador.
  function mostrarAviso(el, lista, extra) {
    if (!el || !lista.length) return;
    const interno = typeof location !== "undefined" && new URLSearchParams(location.search).has("config");
    if (!interno) { if (typeof console !== "undefined") console.info("Retiro_MM: falta preencher em config.js: " + lista.join(", ")); return; }
    el.innerHTML = "";
    const b = document.createElement("b"); b.textContent = "Configuração incompleta: ";
    el.appendChild(b);
    el.appendChild(document.createTextNode("preencha em assets/config.js: " + lista.join(", ") + ". " + (extra || "")));
    el.classList.remove("oculto");
  }


  // Ícone (i): cada <p class="ajuda" data-info> vira uma explicação escondida,
  // aberta por um botão (i) ao lado do rótulo ou do título que vem logo antes.
  // Sem JavaScript o texto continua visível.
  let nInfo = 0;
  function infos(raiz) {
    if (typeof document === "undefined") return;
    (raiz || document).querySelectorAll(".ajuda[data-info]").forEach(p => {
      const alvo = p.previousElementSibling;
      if (!alvo) return;
      const id = p.id || ("info-" + (++nInfo));
      p.id = id; p.hidden = true; p.classList.remove("ajuda"); p.classList.add("info-texto"); p.removeAttribute("data-info");
      const b = document.createElement("button");
      b.type = "button"; b.className = "info"; b.textContent = "i";
      b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", id);
      b.setAttribute("aria-label", "Mais informações: " + alvo.textContent.replace(/\*/g, "").trim());
      let fixo = false;
      const mostra = abre => {
        b.setAttribute("aria-expanded", String(abre)); p.hidden = !abre; p.style.translate = "";
        if (!abre) return;
        // no celular, puxa o balão para dentro se ele passar da borda da tela
        const r = p.getBoundingClientRect(), larg = document.documentElement.clientWidth;
        const dx = r.left < 8 ? 8 - r.left : Math.min(0, larg - 8 - r.right);
        if (dx) p.style.translate = dx + "px";
      };
      b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); fixo = !fixo; mostra(fixo); });
      const linha = document.createElement("div"); linha.className = "rotulo-linha";
      alvo.replaceWith(linha); linha.append(alvo, b, p);
      // Tocar fora ou apertar Esc fecha. pointerdown, porque o Safari do iPhone não manda click de área comum.
      const fecha = () => { fixo = false; mostra(false); };
      document.addEventListener("pointerdown", e => { if (!p.hidden && !b.contains(e.target) && !p.contains(e.target)) fecha(); }, true);
      document.addEventListener("keydown", e => { if (e.key === "Escape" && !p.hidden) fecha(); });
      // No computador, basta passar o mouse no (i) para ler; o clique deixa aberto.
      const temMouse = typeof matchMedia === "function" && matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (temMouse) {
        b.addEventListener("mouseenter", () => { if (!fixo) mostra(true); });
        const area = p.parentElement || linha;
        area.addEventListener("mouseleave", () => { if (!fixo) mostra(false); });
      }
    });
  }

  /* ---------- contato da coordenação (sem nomes de pessoas) ---------- */
  // Lista de contatos: [rótulo, texto, link]. Só entra o que estiver preenchido.
  function contato(cfg) {
    const lista = [];
    if (!pendente(cfg.whatsapp) && !pendente(cfg.whatsappExibido))
      lista.push(["Inscrição e pagamento", "WhatsApp " + cfg.whatsappExibido, "https://wa.me/" + cfg.whatsapp]);
    if (!pendente(cfg.whatsappCoord) && !pendente(cfg.whatsappCoordExibido))
      lista.push(["Outros assuntos", "WhatsApp " + cfg.whatsappCoordExibido, "https://wa.me/" + cfg.whatsappCoord]);
    if (!pendente(cfg.contatoEmail))
      lista.push(["E-mail", cfg.contatoEmail, "mailto:" + cfg.contatoEmail]);
    return lista;
  }
  function preencheContato(cfg) {
    if (typeof document === "undefined") return;
    const lista = contato(cfg);
    // Visível no rodapé: só o WhatsApp de inscrições e o e-mail.
    document.querySelectorAll(".contato-curto").forEach(el => {
      el.textContent = "";
      lista.filter(([rot]) => rot !== "Outros assuntos").forEach(([rot, txt, href]) => {
        const a = document.createElement("a"); a.href = href; a.textContent = txt;
        if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
        const linha = document.createElement("span"); linha.className = "contato-linha";
        if (rot === "E-mail") linha.appendChild(document.createTextNode("E-mail: "));
        linha.appendChild(a); el.appendChild(linha);
      });
    });
    document.querySelectorAll(".contato-coord").forEach(el => {
      el.textContent = "";
      const t = document.createElement("b"); t.textContent = "Dúvidas? Fale com a coordenação.";
      el.appendChild(t);
      lista.forEach(([rot, txt, href]) => {
        const linha = document.createElement("span"); linha.className = "contato-linha";
        linha.appendChild(document.createTextNode(rot + ": "));
        const a = document.createElement("a"); a.href = href; a.textContent = txt;
        if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; }
        linha.appendChild(a); el.appendChild(linha);
      });
    });
  }

  /* ---------- status das inscrições no DABAR Gestão ----------
     A caixa "Inscrições abertas" do evento no Gestão é o interruptor: a capa e a
     ficha perguntam ao abrir. Devolve {situacao, vagas_restantes} ou null quando
     não deu para saber (sem rede, Gestão fora do ar): aí a página segue como antes,
     e o Gestão confere de novo no envio. */
  const SITUACOES = ["aberto", "esgotado", "em-breve", "suspenso"];
  const TEXTO_SITUACAO = {
    "suspenso":  ["Inscrições suspensas", "As inscrições estão suspensas por um momento. Volte mais tarde."],
    "em-breve":  ["Inscrições abrem em breve", "As inscrições ainda não estão abertas. Acompanhe os avisos da igreja."],
    "esgotado":  ["Vagas esgotadas", "As vagas do retiro acabaram. Fale com a coordenação para entrar na lista de espera."]
  };
  async function statusInscricoes(cfg) {
    if (!cfg.statusApi || pendente(cfg.statusApi) || typeof fetch === "undefined") return null;
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 6000) : null;
    try {
      const r = await fetch(cfg.statusApi, { cache: "no-store", signal: ctl ? ctl.signal : undefined });
      if (!r.ok) return null;
      const j = await r.json();
      return j && SITUACOES.includes(j.situacao) ? j : null;
    } catch (e) {
      return null; // sem resposta: a página não esconde a ficha (o envio é conferido no Gestão)
    } finally {
      if (t) clearTimeout(t);
    }
  }

  const api = {
    semAcento, brl, pendente, tlv, crc16, payloadPix, novoCodigo, codigoValido,
    mascaraCpf, mascaraTel, digitosTel, mascaraCep, cpfValido, emailValido, telValido, cepValido,
    idade, maxParcelasPix, cronograma, dataBr, dataIso, pendencias, mostrarAviso, infos, contato, preencheContato,
    statusInscricoes, TEXTO_SITUACAO
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { raiz.RM = api; infos(); }
})(typeof window !== "undefined" ? window : globalThis);
