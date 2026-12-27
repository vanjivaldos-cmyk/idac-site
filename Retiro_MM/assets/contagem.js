/* Contagem de acessos do Retiro de Mulheres IDAC 2027 (27/12/2026).
   Conta a página, o tempo à vista e, na ficha, só: começou, última etapa e
   enviou. Nunca lê o que foi digitado, o código da inscrição nem o endereço
   completo da página. O sistema não guarda IP. Apagado depois de 180 dias.
   Se algo aqui falhar, a página segue normal: nada depende deste arquivo.
   Aparelho de teste: abra uma vez com ?nao_contar=1 (volta com ?nao_contar=0). */
(function () {
  "use strict";
  try {
    var API = "https://api.dabar.church/publico/retiro";
    var pagina = document.currentScript.getAttribute("data-pagina");
    if (!/^(www\.)?idac\.bsb\.br$/i.test(location.hostname)) return; // prévia e teste local não contam
    if (navigator.webdriver) return;
    if (/whatsapp|facebookexternalhit|facebot|telegrambot|slackbot|discordbot|twitterbot|linkedinbot|skypeuripreview|bot\b|crawler|spider|preview|headless/i.test(navigator.userAgent || "")) return;

    var sorteia = function () {
      return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    };
    var a = null;
    try {
      var q = new URLSearchParams(location.search).get("nao_contar");
      if (q === "1") localStorage.setItem("rm27-nao-contar", "1");
      if (q === "0") localStorage.removeItem("rm27-nao-contar");
      if (localStorage.getItem("rm27-nao-contar") === "1") return;
      a = localStorage.getItem("rm27-aparelho");
      if (!/^[0-9a-f]{32}$/.test(a || "")) { a = sorteia(); localStorage.setItem("rm27-aparelho", a); }
    } catch (e) { a = sorteia(); /* armazenamento bloqueado: conta como aparelho novo */ }

    var manda = function (caminho, corpo) {
      return fetch(API + caminho, { method: "POST", body: JSON.stringify(corpo), credentials: "omit", keepalive: true,
        referrerPolicy: "no-referrer", headers: { "Content-Type": "text/plain;charset=UTF-8" } });
    };
    var visivel = function () { return document.visibilityState === "visible"; };
    var id = null, soma = 0, desde = visivel() ? Date.now() : null;
    var comecou = false, etapa = 1, enviou = false, avancou = false;
    var sinal = function () {
      try {
        if (desde) { soma += (Date.now() - desde) / 1000; desde = visivel() ? Date.now() : null; }
        if (!id) return;
        var s = Math.floor(soma);
        if (s < 1 && !avancou) return;
        soma -= s; avancou = false;
        var corpo = { visita: id, a: a, s: s };
        if (comecou) { corpo.comecou = true; corpo.etapa = etapa; corpo.enviou = enviou; }
        manda("/sinal", corpo).catch(function () { /* sem rede: só não conta */ });
      } catch (e) { /* a contagem nunca atrapalha a página */ }
    };

    if (pagina === "ficha") {
      // a ficha avisa por evento só o número da etapa e o envio; aqui não se lê nenhum campo
      document.addEventListener("rm-ficha", function (e) {
        var d = e.detail || {};
        if (d.etapa > etapa) { etapa = d.etapa; comecou = avancou = true; }
        if (d.comecou && !comecou) comecou = avancou = true;
        if (d.enviou) comecou = enviou = avancou = true;
        if (avancou) sinal();
      });
    }
    manda("", { pagina: pagina, a: a })
      .then(function (r) { return r.ok && r.status === 200 ? r.json() : null; })
      .then(function (j) { id = j && j.visita; if (avancou) sinal(); })
      .catch(function () { /* sem rede ou contagem fora do ar: só não conta */ });
    setInterval(function () { if (visivel()) sinal(); }, 60000);
    document.addEventListener("visibilitychange", function () { if (visivel()) desde = Date.now(); else sinal(); });
    addEventListener("pagehide", sinal);
  } catch (e) { /* a contagem nunca atrapalha a página */ }
})();
