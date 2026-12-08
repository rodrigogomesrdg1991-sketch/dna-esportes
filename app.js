// =========================================================
// DNA SPORTS - ENERGY DRINK (5 MODELOS)
// Camada de Dados (localStorage agora -> Supabase na etapa final)
// =========================================================

const STORAGE_KEY = 'dna_sports_5modelos_v2';
const WHATSAPP_NUMBER = '5548991070488'; // (48) 99107-0488
const PRECO_UNITARIO_PADRAO = 4.88;
const ALERTA_ESTOQUE_MODELO = 24; // 1 caixa de 24 latas por modelo

const MODELOS = {
  'Dive': {
    nome: 'DNA SPORTS Dive',
    tag: 'LATA 250 ML • DIVE EDITION',
    cor: '#00a8e8',
    img: 'assets/lata-dive.png',
    desc: 'Fórmula Taurina + Inositol inspirada no mergulho para foco, fôlego e alta performance.'
  },
  'Surf': {
    nome: 'DNA SPORTS Surf',
    tag: 'LATA 250 ML • SURF EDITION',
    cor: '#00c4b4',
    img: 'assets/lata-surf.png',
    desc: 'Energia leve e explosiva para manter o ritmo e o equilíbrio em qualquer onda.'
  },
  'Skate': {
    nome: 'DNA SPORTS Skate',
    tag: 'LATA 250 ML • SKATE EDITION',
    cor: '#c026d3',
    img: 'assets/lata-skate.png',
    desc: 'Atitude urbana com Taurina + Inositol para reflexos rápidos e sessões intensas.'
  },
  'Sky Dive': {
    nome: 'DNA SPORTS Sky Dive',
    tag: 'LATA 250 ML • SKY DIVE EDITION',
    cor: '#f97316',
    img: 'assets/lata-skydive.png',
    desc: 'Adrenalina nas alturas com máxima concentração e resposta imediata.'
  },
  'Aero': {
    nome: 'DNA SPORTS Aero',
    tag: 'LATA 250 ML • AERO EDITION',
    cor: '#ef4444',
    img: 'assets/lata-aero.png',
    desc: 'Potência máxima para esportes aéreos, precisão e resistência extrema.'
  }
};

const LISTA_MODELOS = Object.keys(MODELOS);

const TABELA_NUTRI_PADRAO = [
  { nome: 'Valor Energético', qtd: '112 kcal', vd: '6%' },
  { nome: 'Carboidratos', qtd: '27 g', vd: '9%' },
  { nome: 'Açúcares Totais', qtd: '27 g', vd: '**' },
  { nome: 'Sódio', qtd: '165 mg', vd: '7%' },
  { nome: 'Cafeína', qtd: '80 mg', vd: '**' },
  { nome: 'Taurina', qtd: '1.000 mg', vd: '**' },
  { nome: 'Inositol', qtd: '50 mg', vd: '**' },
  { nome: 'Vitamina B3 (Niacina)', qtd: '16 mg', vd: '100%' },
  { nome: 'Vitamina B5', qtd: '5,0 mg', vd: '100%' },
  { nome: 'Vitamina B6', qtd: '1,3 mg', vd: '100%' },
  { nome: 'Vitamina B12', qtd: '2,4 mcg', vd: '100%' }
];

const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const byId = (id) => document.getElementById(id);

let modeloAtivoVitrine = 'Dive';
let db = loadState();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.estoque) return parsed;
    } catch (e) {
      console.error('Erro ao ler localStorage:', e);
    }
  }
  return {
    estoque: {
      'Dive': 48,
      'Surf': 48,
      'Skate': 48,
      'Sky Dive': 48,
      'Aero': 48
    },
    movimentacoes: [
      { id: 1, data: new Date().toLocaleDateString('pt-BR'), modelo: 'Todos', tipo: 'entrada', unidades: 240, obs: 'Lote Inicial (2x Cx 24 por modelo)' }
    ],
    vendas: [],
    nutricional: JSON.parse(JSON.stringify(TABELA_NUTRI_PADRAO))
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getEstoqueTotal() {
  return LISTA_MODELOS.reduce((acc, m) => acc + (db.estoque[m] || 0), 0);
}

function showToast(msg) {
  const box = byId('toast-box');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// =========================================================
// RENDERIZAÇÃO GERAL
// =========================================================
function renderAll() {
  renderKPIs();
  renderModelStockGrid();
  renderShowcase(modeloAtivoVitrine);
  renderNutricional();
  renderMovimentacoes();
  renderVendas();
  updateOrderPreview();
}

function renderKPIs() {
  const un = getEstoqueTotal();
  const cx12 = Math.floor(un / 12);
  const cx24 = Math.floor(un / 24);

  byId('kpi-estoque-un').textContent = `${un} un`;
  byId('kpi-estoque-caixas').textContent = `${cx12} cx (12) • ${cx24} cx (24)`;

  const modelosBaixos = LISTA_MODELOS.filter(m => (db.estoque[m] || 0) <= ALERTA_ESTOQUE_MODELO);
  const alertEl = byId('stock-alert');
  if (modelosBaixos.length > 0) {
    alertEl.style.display = 'block';
    alertEl.textContent = `⚠️ Repor: ${modelosBaixos.join(', ')}`;
  } else {
    alertEl.style.display = 'none';
  }

  const vendasPagas = db.vendas.filter(v => v.status === 'Pago');
  const totalUnVendidas = vendasPagas.reduce((acc, v) => acc + v.totalLatas, 0);
  const faturamento = vendasPagas.reduce((acc, v) => acc + v.valorTotal, 0);

  byId('kpi-vendido-un').textContent = `${totalUnVendidas} un`;
  byId('kpi-pedidos-count').textContent = `${db.vendas.length} pedido(s) registrado(s)`;
  byId('kpi-faturamento').textContent = fmtBRL.format(faturamento);
  byId('kpi-valor-estoque').textContent = fmtBRL.format(un * PRECO_UNITARIO_PADRAO);
}

function renderModelStockGrid() {
  const grid = byId('model-stock-grid');
  grid.innerHTML = '';

  LISTA_MODELOS.forEach(m => {
    const info = MODELOS[m];
    const qtd = db.estoque[m] || 0;
    const isBaixo = qtd <= ALERTA_ESTOQUE_MODELO;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'model-stock-chip' + (modeloAtivoVitrine === m ? ' active' : '');
    card.style.borderLeftColor = info.cor;
    card.innerHTML = `
      <span class="chip-name">${m}</span>
      <strong class="chip-qty" style="color:${isBaixo ? '#f87171' : '#f4f4f6'}">${qtd} un</strong>
      <span class="chip-sub">${Math.floor(qtd / 24)} cx(24) • ${Math.floor(qtd / 12)} cx(12)</span>
    `;
    card.addEventListener('click', () => {
      modeloAtivoVitrine = m;
      renderModelStockGrid();
      renderShowcase(m);
    });
    grid.appendChild(card);
  });
}

function renderShowcase(modelo) {
  const info = MODELOS[modelo] || MODELOS['Dive'];
  const imgEl = byId('can-image');
  imgEl.src = info.img;
  imgEl.alt = `${info.nome} 250ml`;

  byId('product-pill').textContent = info.tag;
  byId('product-title').textContent = `${info.nome} - Energy Drink`;
  byId('product-desc').textContent = info.desc;

  const glowEl = byId('can-glow');
  if (glowEl) {
    glowEl.style.background = `radial-gradient(circle, ${info.cor}66, rgba(212,175,55,0.18), transparent 70%)`;
  }

  document.querySelectorAll('.model-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.model === modelo);
  });
}

document.querySelectorAll('.model-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    modeloAtivoVitrine = btn.dataset.model;
    renderModelStockGrid();
    renderShowcase(modeloAtivoVitrine);
  });
});

function renderNutricional() {
  const tbody = byId('nutri-tbody');
  tbody.innerHTML = '';
  db.nutricional.forEach(item => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${item.nome}</td>
      <td class="right"><strong>${item.qtd}</strong></td>
      <td class="right">${item.vd}</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderMovimentacoes() {
  const ul = byId('lista-estoque');
  ul.innerHTML = '';
  db.movimentacoes.slice(0, 6).forEach(m => {
    const li = document.createElement('li');
    const sinal = m.tipo === 'entrada' ? '+' : '-';
    const cor = m.tipo === 'entrada' ? '#4ade80' : '#f87171';
    const tagModelo = m.modelo ? `[${m.modelo}] ` : '';
    li.innerHTML = `
      <span>${m.data} • <strong>${tagModelo}</strong>${m.obs || (m.tipo === 'entrada' ? 'Entrada' : 'Saída')}</span>
      <strong style="color:${cor}">${sinal}${m.unidades} un</strong>
    `;
    ul.appendChild(li);
  });
}

function renderVendas() {
  const tbody = byId('vendas-tbody');
  const empty = byId('vendas-empty');
  tbody.innerHTML = '';

  if (db.vendas.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  db.vendas.forEach(v => {
    const tr = document.createElement('tr');
    const isPendente = v.status === 'Pendente';
    const badgeClass = isPendente ? 'status-pendente' : 'status-pago';
    const btnPagoHtml = isPendente
      ? `<button class="btn btn-sm btn-gold" onclick="marcarComoPago(${v.id})" title="Confirmar pagamento">Marcar Pago</button>`
      : '';
    const corModelo = (MODELOS[v.modelo] && MODELOS[v.modelo].cor) || '#d4af37';

    tr.innerHTML = `
      <td>${v.data}</td>
      <td><strong>${v.cliente}</strong></td>
      <td><span class="model-dot" style="background:${corModelo}"></span>${v.modelo}</td>
      <td>${v.qtd}x ${v.formatoLabel}</td>
      <td>${v.totalLatas} un</td>
      <td><strong>${fmtBRL.format(v.valorTotal)}</strong></td>
      <td><span class="status-pill ${badgeClass}">${v.status}</span></td>
      <td class="right">
        <div class="row-actions">
          ${btnPagoHtml}
          <button class="btn btn-sm btn-outline" onclick="enviarPedidoExistenteWhatsApp(${v.id})" title="Enviar no WhatsApp">WhatsApp</button>
          <button class="btn btn-sm btn-outline" onclick="excluirVenda(${v.id})" style="color:#f87171;">Excluir</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.marcarComoPago = function(id) {
  const venda = db.vendas.find(v => v.id === id);
  if (!venda) return;
  venda.status = 'Pago';
  saveState();
  renderAll();
  showToast(`Pedido de ${venda.cliente} (${venda.modelo}) marcado como Pago!`);
};

// =========================================================
// MOVIMENTAÇÃO DE ESTOQUE
// =========================================================
byId('form-estoque').addEventListener('submit', (e) => {
  e.preventDefault();
  const modelo = byId('est-modelo').value;
  const tipo = byId('est-tipo').value;
  const fator = parseInt(byId('est-embalagem').value, 10);
  const qtd = parseInt(byId('est-qtd').value, 10);
  const obs = byId('est-obs').value.trim();

  if (isNaN(qtd) || qtd <= 0) return;
  const totalUnidades = fator * qtd;
  const saldoModelo = db.estoque[modelo] || 0;

  if (tipo === 'saida' && totalUnidades > saldoModelo) {
    showToast(`Estoque insuficiente de ${modelo}! Disponível: ${saldoModelo} latas.`);
    return;
  }

  db.estoque[modelo] = saldoModelo + (tipo === 'entrada' ? totalUnidades : -totalUnidades);
  db.movimentacoes.unshift({
    id: Date.now(),
    data: new Date().toLocaleDateString('pt-BR'),
    modelo,
    tipo,
    unidades: totalUnidades,
    obs: obs || `${qtd}x ${fator === 1 ? 'Unidade' : `Caixa ${fator}`}`
  });

  byId('est-obs').value = '';
  modeloAtivoVitrine = modelo;
  saveState();
  renderAll();
  showToast(`Estoque ${modelo} atualizado (${tipo === 'entrada' ? '+' : '-'}${totalUnidades} latas)!`);
});

// =========================================================
// PRÉVIA DO PEDIDO E REGISTRO DE VENDA
// =========================================================
function getOrderFormValues() {
  const cliente = byId('venda-cliente').value.trim() || 'Cliente Balcão';
  const status = byId('venda-status').value;
  const modelo = byId('venda-modelo').value;
  const fator = parseInt(byId('venda-embalagem').value, 10);
  const qtd = parseInt(byId('venda-qtd').value, 10) || 1;
  const precoUn = parseFloat(byId('venda-preco-un').value) || PRECO_UNITARIO_PADRAO;

  const formatoLabel = fator === 1 ? 'Unidade (250ml)' : `Caixa ${fator} latas`;
  const totalLatas = fator * qtd;
  const valorTotal = totalLatas * precoUn;

  return { cliente, status, modelo, fator, qtd, precoUn, formatoLabel, totalLatas, valorTotal };
}

function updateOrderPreview() {
  const { modelo, qtd, formatoLabel, totalLatas, valorTotal } = getOrderFormValues();
  byId('venda-resumo-texto').textContent = `${modelo} • ${qtd}x ${formatoLabel} (${totalLatas} un)`;
  byId('venda-total-preview').textContent = fmtBRL.format(valorTotal);
}

['venda-modelo', 'venda-embalagem', 'venda-qtd', 'venda-preco-un'].forEach(id => {
  byId(id).addEventListener('input', () => {
    if (id === 'venda-modelo') {
      modeloAtivoVitrine = byId('venda-modelo').value;
      renderModelStockGrid();
      renderShowcase(modeloAtivoVitrine);
    }
    updateOrderPreview();
  });
});

byId('form-venda').addEventListener('submit', (e) => {
  e.preventDefault();
  const order = getOrderFormValues();
  const saldoModelo = db.estoque[order.modelo] || 0;

  if (order.totalLatas > saldoModelo) {
    showToast(`Estoque insuficiente de ${order.modelo}! Disponível: ${saldoModelo} latas.`);
    return;
  }

  db.estoque[order.modelo] = saldoModelo - order.totalLatas;
  db.movimentacoes.unshift({
    id: Date.now() + 1,
    data: new Date().toLocaleDateString('pt-BR'),
    modelo: order.modelo,
    tipo: 'saida',
    unidades: order.totalLatas,
    obs: `Venda: ${order.cliente}`
  });

  db.vendas.unshift({
    id: Date.now(),
    data: new Date().toLocaleDateString('pt-BR'),
    ...order
  });

  byId('venda-cliente').value = '';
  saveState();
  renderAll();
  showToast(`Venda de ${order.modelo} registrada!`);
});

window.excluirVenda = function(id) {
  const venda = db.vendas.find(v => v.id === id);
  if (!venda) return;
  db.estoque[venda.modelo] = (db.estoque[venda.modelo] || 0) + venda.totalLatas;
  db.vendas = db.vendas.filter(v => v.id !== id);
  saveState();
  renderAll();
  showToast(`Venda estornada e ${venda.totalLatas} latas de ${venda.modelo} devolvidas.`);
};

// =========================================================
// INTEGRAÇÃO WHATSAPP
// =========================================================
function abrirWhatsAppComPedido(order) {
  const texto = [
    `*PEDIDO - DNA SPORTS ${order.modelo} (Energy Drink 250ml)* ⚡`,
    `-----------------------------------`,
    `*Cliente / PDV:* ${order.cliente}`,
    `*Modelo:* DNA SPORTS ${order.modelo}`,
    `*Item:* ${order.qtd}x ${order.formatoLabel}`,
    `*Total de Latas:* ${order.totalLatas} unidades`,
    `*Valor Unitário:* ${fmtBRL.format(order.precoUn)}`,
    `*Total do Pedido:* *${fmtBRL.format(order.valorTotal)}*`,
    `*Status:* ${order.status}`,
    `-----------------------------------`,
    `_Deixe o esporte entrar no seu DNA._`
  ].join('\n');

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;
  window.open(url, '_blank');
}

byId('btn-whatsapp-pedido').addEventListener('click', () => {
  const order = getOrderFormValues();
  abrirWhatsAppComPedido(order);
});

window.enviarPedidoExistenteWhatsApp = function(id) {
  const venda = db.vendas.find(v => v.id === id);
  if (venda) abrirWhatsAppComPedido(venda);
};

// =========================================================
// EDIÇÃO DA TABELA NUTRICIONAL
// =========================================================
byId('btn-edit-nutri').addEventListener('click', () => {
  const container = byId('nutri-inputs-container');
  container.innerHTML = '';
  db.nutricional.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = 'nutri-edit-row';
    row.innerHTML = `
      <input type="text" value="${item.nome}" data-idx="${idx}" data-field="nome">
      <input type="text" value="${item.qtd}" data-idx="${idx}" data-field="qtd">
      <input type="text" value="${item.vd}" data-idx="${idx}" data-field="vd">
    `;
    container.appendChild(row);
  });
  byId('modal-nutri').classList.add('active');
});

byId('btn-close-nutri').addEventListener('click', () => {
  byId('modal-nutri').classList.remove('active');
});

byId('form-nutri-edit').addEventListener('submit', (e) => {
  e.preventDefault();
  const inputs = byId('nutri-inputs-container').querySelectorAll('input');
  inputs.forEach(inp => {
    const idx = parseInt(inp.dataset.idx, 10);
    const field = inp.dataset.field;
    db.nutricional[idx][field] = inp.value;
  });
  saveState();
  renderNutricional();
  byId('modal-nutri').classList.remove('active');
  showToast('Tabela nutricional atualizada!');
});

// =========================================================
// EXPORTAR PDF EXECUTIVO E RESET
// =========================================================
async function carregarImagemBase64(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

byId('btn-exportar-pdf').addEventListener('click', async () => {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('Biblioteca PDF não carregou. Verifique a conexão.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const dataHoje = new Date().toLocaleDateString('pt-BR');
  const horaAgora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const un = getEstoqueTotal();
  const cx12 = Math.floor(un / 12);
  const cx24 = Math.floor(un / 24);
  const vendasPagas = db.vendas.filter(v => v.status === 'Pago');
  const vendasPendentes = db.vendas.filter(v => v.status === 'Pendente');
  const totalUnVendidas = vendasPagas.reduce((acc, v) => acc + v.totalLatas, 0);
  const faturamento = vendasPagas.reduce((acc, v) => acc + v.valorTotal, 0);
  const aReceber = vendasPendentes.reduce((acc, v) => acc + v.valorTotal, 0);

  const logoBase64 = await carregarImagemBase64('assets/logo-dna.png');

  function desenharCabecalho(paginaAtual) {
    doc.setFillColor(15, 17, 22);
    doc.rect(0, 0, 210, 38, 'F');

    doc.setFillColor(217, 38, 38);
    doc.rect(0, 0, 105, 2.5, 'F');
    doc.setFillColor(212, 175, 55);
    doc.rect(105, 0, 105, 2.5, 'F');

    let textStartX = 14;
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', 14, 7, 24, 24);
      textStartX = 43;
    }

    doc.setTextColor(217, 38, 38);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('ENERGY DRINK • LATA 250 ML • LINHA COMPLETA (5 MODELOS)', textStartX, 12);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('DNA', textStartX, 20);
    doc.setTextColor(212, 175, 55);
    doc.text('SPORTS', textStartX + 16, 20);

    doc.setTextColor(180, 185, 195);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text('"Deixe o esporte entrar no seu DNA."', textStartX, 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('WhatsApp: (48) 99107-0488 | Emitido em ' + dataHoje + ' às ' + horaAgora + ' | Pág. ' + paginaAtual, textStartX, 32.5);

    if (logoBase64 && doc.setGState) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.06 }));
      doc.addImage(logoBase64, 'PNG', 55, 105, 100, 100);
      doc.restoreGraphicsState();
    }
  }

  function desenharRodape() {
    doc.setDrawColor(220, 220, 225);
    doc.line(14, 283, 196, 283);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 125, 135);
    doc.text('DNA SPORTS - Energy Drink 250ml • Relatório Operacional de Estoque e Vendas', 14, 288);
    doc.text('Valor Unitário Base: R$ 4,88', 196, 288, { align: 'right' });
  }

  let pagina = 1;
  desenharCabecalho(pagina);

  doc.setTextColor(20, 22, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('RESUMO OPERACIONAL & FINANCEIRO', 14, 48);

  const cards = [
    { titulo: 'ESTOQUE TOTAL', valor: un + ' latas', sub: cx12 + ' cx(12) • ' + cx24 + ' cx(24)', corBorda: [212, 175, 55] },
    { titulo: 'VENDIDO (PAGO)', valor: totalUnVendidas + ' latas', sub: vendasPagas.length + ' pedido(s)', corBorda: [217, 38, 38] },
    { titulo: 'FATURAMENTO PAGO', valor: fmtBRL.format(faturamento), sub: aReceber > 0 ? 'A receber: ' + fmtBRL.format(aReceber) : 'Sem pendências', corBorda: [34, 197, 94] },
    { titulo: 'VALOR EM ESTOQUE', valor: fmtBRL.format(un * PRECO_UNITARIO_PADRAO), sub: 'Base R$ 4,88 / un', corBorda: [15, 17, 22] }
  ];

  cards.forEach((c, i) => {
    const x = 14 + i * 46.5;
    const yCard = 52;
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(225, 228, 234);
    doc.roundedRect(x, yCard, 43.5, 22, 2, 2, 'FD');
    doc.setFillColor(...c.corBorda);
    doc.rect(x, yCard, 1.8, 22, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(110, 115, 125);
    doc.text(c.titulo, x + 4, yCard + 5.5);

    doc.setFontSize(10.5);
    doc.setTextColor(15, 17, 22);
    doc.text(c.valor, x + 4, yCard + 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 105, 115);
    doc.text(c.sub, x + 4, yCard + 18);
  });

  // Faixa de Estoque por Modelo
  doc.setFillColor(244, 245, 248);
  doc.roundedRect(14, 78, 182, 10, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 34, 42);
  const resumoModelos = LISTA_MODELOS.map(m => m + ': ' + (db.estoque[m] || 0) + ' un').join('   |   ');
  doc.text('ESTOQUE POR MODELO:  ' + resumoModelos, 17, 84.3);

  let y = 98;
  doc.setTextColor(20, 22, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('HISTÓRICO DE VENDAS E PEDIDOS', 14, y);
  y += 4;

  function desenharCabecalhoTabela(posY) {
    doc.setFillColor(20, 22, 28);
    doc.rect(14, posY, 182, 8, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('DATA', 16, posY + 5.3);
    doc.text('CLIENTE / PDV', 36, posY + 5.3);
    doc.text('MODELO', 84, posY + 5.3);
    doc.text('FORMATO', 107, posY + 5.3);
    doc.text('LATAS', 140, posY + 5.3);
    doc.text('TOTAL', 156, posY + 5.3);
    doc.text('STATUS', 180, posY + 5.3);
    return posY + 8;
  }

  y = desenharCabecalhoTabela(y);

  if (db.vendas.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(120, 125, 135);
    doc.text('Nenhuma venda ou pedido registrado até o momento.', 14, y + 8);
  } else {
    db.vendas.forEach((v, idx) => {
      if (y > 268) {
        desenharRodape();
        doc.addPage();
        pagina += 1;
        desenharCabecalho(pagina);
        y = desenharCabecalhoTabela(46);
      }

      if (idx % 2 === 0) {
        doc.setFillColor(250, 250, 252);
        doc.rect(14, y, 182, 8, 'F');
      }

      doc.setDrawColor(235, 237, 242);
      doc.line(14, y + 8, 196, y + 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(40, 44, 52);
      doc.text(String(v.data), 16, y + 5.3);

      doc.setFont('helvetica', 'bold');
      const clienteTexto = v.cliente.length > 23 ? v.cliente.slice(0, 22) + '…' : v.cliente;
      doc.text(clienteTexto, 36, y + 5.3);

      doc.setFont('helvetica', 'normal');
      doc.text(String(v.modelo || 'Dive'), 84, y + 5.3);
      doc.text(v.qtd + 'x ' + v.formatoLabel, 107, y + 5.3);
      doc.text(v.totalLatas + ' un', 140, y + 5.3);

      doc.setFont('helvetica', 'bold');
      doc.text(fmtBRL.format(v.valorTotal), 156, y + 5.3);

      const isPago = v.status === 'Pago';
      doc.setTextColor(isPago ? 22 : 180, isPago ? 163 : 100, isPago ? 74 : 10);
      doc.text(v.status.toUpperCase(), 180, y + 5.3);

      y += 8;
    });
  }

  desenharRodape();
  doc.save('DNA_SPORTS_Relatorio_' + dataHoje.replace(/\//g, '-') + '.pdf');
  showToast('Relatório PDF executivo gerado!');
});

byId('btn-reset-demo').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  db = loadState();
  renderAll();
  showToast('Dados de demonstração restaurados.');
});

document.addEventListener('DOMContentLoaded', renderAll);
// =========================================================
// RELÓGIO ANALÓGICO CARRERA SKIPPER + CONTROLE DE TEMA
// =========================================================
(function initSkipperClock() {
  const ticksGroup = document.getElementById('skipper-ticks');
  const handHour = document.getElementById('skipper-hand-hour');
  const handMinute = document.getElementById('skipper-hand-minute');
  const handSecond = document.getElementById('skipper-hand-second');
  const subRegatta = document.getElementById('skipper-sub-regatta');
  const subHours = document.getElementById('skipper-sub-hours');
  const dateText = document.getElementById('skipper-date-text');

  if (!ticksGroup || !handHour || !handMinute || !handSecond) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  // 1. Gera os 60 traços da escala perimetral e os 12 marcadores de hora
  for (let i = 0; i < 60; i++) {
    const angle = i * 6;
    const isHour = i % 5 === 0;
    const line = document.createElementNS(SVG_NS, 'line');

    // Pula o marcador das 6h para não sobrepor a janela de data
    if (i === 30) continue;

    line.setAttribute('x1', '60');
    line.setAttribute('y1', isHour ? '16.5' : '16.8');
    line.setAttribute('x2', '60');
    line.setAttribute('y2', isHour ? '23.2' : '19.5');
    line.setAttribute('stroke-width', isHour ? '2.1' : '0.8');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('class', isHour ? 'skipper-tick-major' : 'skipper-tick-minor');
    line.setAttribute('transform', `rotate(${angle} 60 60)`);
    ticksGroup.appendChild(line);
  }

  let ultimoDia = null;

  // 2. Atualização contínua em tempo real (movimento suave)
  function atualizarRelogio() {
    const agora = new Date();
    const ms = agora.getMilliseconds();
    const segundos = agora.getSeconds() + ms / 1000;
    const minutos = agora.getMinutes() + segundos / 60;
    const horas = (agora.getHours() % 12) + minutos / 60;

    const angSeg = segundos * 6;            // 360° / 60s
    const angMin = minutos * 6;             // 360° / 60m
    const angHora = horas * 30;             // 360° / 12h
    const angRegata = (minutos % 15) * 24;  // Submostrador 3h (ciclo de 15 min)

    handSecond.setAttribute('transform', `rotate(${angSeg} 60 60)`);
    handMinute.setAttribute('transform', `rotate(${angMin} 60 60)`);
    handHour.setAttribute('transform', `rotate(${angHora} 60 60)`);

    if (subRegatta) subRegatta.setAttribute('transform', `rotate(${angRegata} 80.5 60)`);
    if (subHours) subHours.setAttribute('transform', `rotate(${angHora} 39.5 60)`);

    // Atualiza a janela de data às 6h apenas quando o dia muda
    const diaAtual = agora.getDate();
    if (dateText && diaAtual !== ultimoDia) {
      dateText.textContent = String(diaAtual).padStart(2, '0');
      ultimoDia = diaAtual;
    }

    requestAnimationFrame(atualizarRelogio);
  }

  requestAnimationFrame(atualizarRelogio);

  // 3. Controle de Dark Mode / Light Mode ao clicar no relógio
  const THEME_KEY = 'dna_sports_theme';
  const btnTheme = document.getElementById('btn-toggle-theme');

  function aplicarTema(tema) {
    document.documentElement.setAttribute('data-theme', tema);
    if (btnTheme) {
      btnTheme.title = tema === 'light'
        ? 'Clique para ativar o Modo Escuro'
        : 'Clique para ativar o Modo Claro';
    }
    localStorage.setItem(THEME_KEY, tema);
  }

  const temaSalvo = localStorage.getItem(THEME_KEY) || 'dark';
  aplicarTema(temaSalvo);

  if (btnTheme) {
    btnTheme.addEventListener('click', () => {
      const atual = document.documentElement.getAttribute('data-theme') || 'dark';
      aplicarTema(atual === 'dark' ? 'light' : 'dark');
    });
  }
