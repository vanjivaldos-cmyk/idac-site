/* =========================================================
   CONFIGURAÇÃO DO RETIRO DE MULHERES IDAC 2027
   É só este arquivo que muda. O que ainda estiver com "PREENCHER"
   não aparece para o público: a página usa um texto neutro.
   Para conferir o que falta, abra qualquer página com ?config
   no fim do endereço (ex.: idac.bsb.br/Retiro_MM/?config).
   ========================================================= */
window.CONFIG = {
  // ---------- evento (conforme a ficha) ----------
  nomeEvento:   "Retiro de Mulheres IDAC 2027",
  igreja:       "Igreja de Deus Águas Claras",
  marca:        "IDAC",
  datas:        "24 a 26 de setembro de 2027",
  dataInicio:   "2027-09-24",
  local:        "Chácara Shekinah, Distrito Federal",
  valor:        550,                          // R$ 550,00
  inclui:       "Programação, hospedagem e alimentação nos três dias",
  vagas:        "120",                        // número de vagas (igual ao evento no Gestão, 19/12/2026)
  // Contato público da coordenação (sem nome de pessoa, por LGPD)
  contatoEmail: "retiromulheres.idac@gmail.com",   // e-mail do retiro (informado pelo Valdo em 17/12/2026)
  whatsappCoord:        "5561981722189",            // coordenação, temas em geral
  whatsappCoordExibido: "(61) 98172-2189",

  // ---------- endereço no site ----------
  site:         "https://idac.bsb.br",
  caminho:      "Retiro_MM",                  // idac.bsb.br/Retiro_MM (definido pelo Valdo em 17/12/2026)

  // ---------- LGPD (item 8 da ficha) ----------
  cnpj:         "24.108.707/0001-84",         // CNPJ da IDAC (informado pelo Valdo em 17/12/2026)
  prazoSaude:   "90 dias após o término do retiro, ou seja, até 25/12/2027", // aprovado pelo Valdo em 17/12/2026
  canalLgpd:    "oficial da coordenação: e-mail retiromulheres.idac@gmail.com", // pedidos sobre dados pessoais

  // ---------- canal oficial da coordenação (Política, item 7) ----------
  canalOficial: "e-mail retiromulheres.idac@gmail.com ou pelo WhatsApp de inscrições (61) 99668-1734", // Política, item 7

  // ---------- parcelamento ----------
  maxParcelas:  9,                            // "até 9x"
  ultimaParcela:"2027-09-10",                 // última parcela até 10/09/2027 (Política, item 1)
  diaVencimento: 10,                          // parcelas seguintes vencem todo dia 10

  // ---------- Pix (chave CNPJ da IDAC, nunca de pessoa física) ----------
  chavePix:     "24108707000184",             // CNPJ da IDAC (Pix no Cora, decidido 17/12/2026)
  chaveExibida: "24.108.707/0001-84",                 // como aparece na tela, ex.: 12.345.678/0001-90
  tipoChave:    "CNPJ",
  recebedor:    "PREENCHER",                  // nome que o banco mostra (até 25 letras)
  cidade:       "BRASILIA",
  prefixoTxid:  "RM27",                       // início do código da inscrição

  // ---------- WhatsApp que recebe o comprovante ----------
  // Inscrições: ficha, confirmação de pagamento e dúvidas (informado pelo Valdo em 17/12/2026)
  whatsapp:        "5561996681734",           // só números, com 55 e DDD
  whatsappExibido: "(61) 99668-1734",

  // ---------- cartão de crédito (link do Cora) ----------
  // O link do Cora é criado no app para cada inscrita (vale 7 dias) e enviado pelo WhatsApp.
  // Valor no cartão = R$ 550 / (1 - 3,99%), arredondado: cobre a maior taxa do Cora (7 a 12x).
  plataformaCartao: "Cora",
  valorCartao:      573,                      // R$ 573,00
  taxaCartaoMax:    "3,99%",

  // ---------- versão dos documentos aceitos (gravada com a inscrição) ----------
  versaoDocs:   "regras-2027-v1|politica-2027-v1|ficha-2027-v1",

  // ---------- DABAR Gestão (onde as fichas ficam gravadas) ----------
  // Rotas públicas do Gestão. O ?evento= fica AQUI no endereço (a ficha.js não acrescenta):
  // é ele que deixa o navegador passar no pré-voo (CORS). Tem de ser igual ao eventoSlug.
  inscricaoApi:      "https://gestao.dabar.church/api/publico/inscricao-evento?evento=retiro-mm-2027",
  consultaMembroApi: "https://gestao.dabar.church/api/publico/consulta-membro?evento=retiro-mm-2027", // confere CPF + nascimento do membro
  statusApi:         "https://gestao.dabar.church/api/publico/status-evento?evento=retiro-mm-2027", // aberto/fechado e vagas restantes (a caixa "Inscrições abertas" do evento é o interruptor)
  eventoSlug:        "retiro-mm-2027",         // identificador do evento no Gestão
  turnstileSiteKey:  "0x4AAAAAAG3P9MefX9ZSrPt6" // Cloudflare Turnstile (anti-robô), chave pública; hostnames idac.bsb.br e www.idac.bsb.br
};
