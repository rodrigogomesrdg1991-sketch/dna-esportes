// =========================================================
// DNA SPORTS Dive - ENERGY DRINK
// Camada de Dados (localStorage agora -> Supabase na etapa final)
// =========================================================

const STORAGE_KEY = 'dna_sports_dive_v1';
const WHATSAPP_NUMBER = '5548991070488'; // (48) 99107-0488
const PRECO_UNITARIO_PADRAO = 4.88;
const ALERTA_ESTOQUE_MINIMO = 48; // 2 caixas de 24 latas

const TABELA_NUTRI_PADRAO = [
  { nome: 'Valor Energético', qtd: '112 kcal', vd: '6%' },
  { nome: 'Carboidratos', qtd: '27 g', vd: '9%' },
  { nome: 'Açúcares Totais', qtd: '27 g', vd: '**' },
  { nome: 'Sódio', qtd: '165 mg', vd: '7%' },
  { nome: 'Cafeína', qtd: '80 mg', vd: '**' },
  { nome: 'Taurina', qtd: '1.000 mg', vd: '**' },
  { nome: 'Vitamina B3 (Niacina)', qtd: '16 mg', vd: '100%' },
  { nome: 'Vitamina B5', qtd: '5,0 mg', vd: '100%' },
  { nome: 'Vitamina B6', qtd: '1,3 mg', vd: '100%' },
  { nome: 'Vitamina B12', qtd: '2,4 mcg', vd: '100%' }
];

const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const byId = (id) => document.getElementById(id);

let db = loadState();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Erro ao ler localStorage:', e);
    }
  }
  return {
    estoqueUnidades: 240, // Lote inicial de demonstração (10 cx de 24)
    movimentacoes: [
      { id: 1, data: new Date().toLocaleDateString('pt-BR'), tipo: 'entrada', unidades: 240, obs: 'Lote Inicial (10x Cx 24)' }
    ],
    vendas: [],
    nutricional: JSON.parse(JSON.stringify(TABELA_NUTRI_PADRAO))
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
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
  renderNutricional();
  renderMovimentacoes();
  renderVendas();
  updateOrderPreview();
}

function renderKPIs() {
  const un = db.estoqueUnidades;
  const cx12 = Math.floor(un / 12);
  const cx24 = Math.floor(un / 24);

  byId('kpi-estoque-un').textContent = `${un} un`;
  byId('kpi-estoque-caixas').textContent = `${cx12} cx (12) • ${cx24} cx (24)`;

  const alertEl = byId('stock-alert');
  alertEl.style.display = un <= ALERTA_ESTOQUE_MINIMO ? 'block' : 'none';

  const vendasPagas = db.vendas.filter(v => v.status === 'Pago');
  const totalUnVendidas = vendasPagas.reduce((acc, v) => acc + v.totalLatas, 0);
  const faturamento = vendasPagas.reduce((acc, v) => acc + v.valorTotal, 0);

  byId('kpi-vendido-un').textContent = `${totalUnVendidas} un`;
  byId('kpi-pedidos-count').textContent = `${db.vendas.length} pedido(s) registrado(s)`;
  byId('kpi-faturamento').textContent = fmtBRL.format(faturamento);
  byId('kpi-valor-estoque').textContent = fmtBRL.format(un * PRECO_UNITARIO_PADRAO);
}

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
    li.innerHTML = `
      <span>${m.data} • ${m.obs || (m.tipo === 'entrada' ? 'Entrada' : 'Saída')}</span>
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

    tr.innerHTML = `
      <td>${v.data}</td>
      <td><strong>${v.cliente}</strong></td>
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
  showToast(`Pedido de ${venda.cliente} marcado como Pago!`);
};

// =========================================================
// MOVIMENTAÇÃO DE ESTOQUE
// =========================================================
byId('form-estoque').addEventListener('submit', (e) => {
  e.preventDefault();
  const tipo = byId('est-tipo').value;
  const fator = parseInt(byId('est-embalagem').value, 10);
  const qtd = parseInt(byId('est-qtd').value, 10);
  const obs = byId('est-obs').value.trim();

  if (isNaN(qtd) || qtd <= 0) return;
  const totalUnidades = fator * qtd;

  if (tipo === 'saida' && totalUnidades > db.estoqueUnidades) {
    showToast('Estoque insuficiente para essa baixa.');
    return;
  }

  db.estoqueUnidades += tipo === 'entrada' ? totalUnidades : -totalUnidades;
  db.movimentacoes.unshift({
    id: Date.now(),
    data: new Date().toLocaleDateString('pt-BR'),
    tipo,
    unidades: totalUnidades,
    obs: obs || `${qtd}x ${fator === 1 ? 'Unidade' : `Caixa ${fator}`}`
  });

  byId('est-obs').value = '';
  saveState();
  renderAll();
  showToast(`Estoque atualizado (${tipo === 'entrada' ? '+' : '-'}${totalUnidades} latas)!`);
});

// =========================================================
// PRÉVIA DO PEDIDO E REGISTRO DE VENDA
// =========================================================
function getOrderFormValues() {
  const cliente = byId('venda-cliente').value.trim() || 'Cliente Balcão';
  const status = byId('venda-status').value;
  const fator = parseInt(byId('venda-embalagem').value, 10);
  const qtd = parseInt(byId('venda-qtd').value, 10) || 1;
  const precoUn = parseFloat(byId('venda-preco-un').value) || PRECO_UNITARIO_PADRAO;

  const formatoLabel = fator === 1 ? 'Unidade (250ml)' : `Caixa ${fator} latas`;
  const totalLatas = fator * qtd;
  const valorTotal = totalLatas * precoUn;

  return { cliente, status, fator, qtd, precoUn, formatoLabel, totalLatas, valorTotal };
}

function updateOrderPreview() {
  const { qtd, formatoLabel, totalLatas, valorTotal } = getOrderFormValues();
  byId('venda-resumo-texto').textContent = `${qtd}x ${formatoLabel} (${totalLatas} un)`;
  byId('venda-total-preview').textContent = fmtBRL.format(valorTotal);
}

['venda-embalagem', 'venda-qtd', 'venda-preco-un'].forEach(id => {
  byId(id).addEventListener('input', updateOrderPreview);
});

byId('form-venda').addEventListener('submit', (e) => {
  e.preventDefault();
  const order = getOrderFormValues();

  if (order.totalLatas > db.estoqueUnidades) {
    showToast(`Estoque insuficiente! Disponível: ${db.estoqueUnidades} latas.`);
    return;
  }

  db.estoqueUnidades -= order.totalLatas;
  db.movimentacoes.unshift({
    id: Date.now() + 1,
    data: new Date().toLocaleDateString('pt-BR'),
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
  showToast('Venda registrada e estoque atualizado!');
});

window.excluirVenda = function(id) {
  const venda = db.vendas.find(v => v.id === id);
  if (!venda) return;
  db.estoqueUnidades += venda.totalLatas; // Devolve latas ao estoque
  db.vendas = db.vendas.filter(v => v.id !== id);
  saveState();
  renderAll();
  showToast('Venda estornada e latas devolvidas ao estoque.');
};

// =========================================================
// INTEGRAÇÃO WHATSAPP
// =========================================================
function abrirWhatsAppComPedido(order) {
  const texto = [
    `*PEDIDO - DNA SPORTS Dive (Energy Drink 250ml)* ⚡🤿`,
    `-----------------------------------`,
    `*Cliente / PDV:* ${order.cliente}`,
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
// EXPORTAR PDF, CSV E RESET
// =========================================================
byId('btn-exportar-pdf').addEventListener('click', () => {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('Biblioteca PDF não carregou. Verifique a conexão.');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const dataHoje = new Date().toLocaleDateString('pt-BR');

  const un = db.estoqueUnidades;
  const cx12 = Math.floor(un / 12);
  const cx24 = Math.floor(un / 24);
  const vendasPagas = db.vendas.filter(v => v.status === 'Pago');
  const totalUnVendidas = vendasPagas.reduce((acc, v) => acc + v.totalLatas, 0);
  const faturamento = vendasPagas.reduce((acc, v) => acc + v.valorTotal, 0);

  // Cabeçalho
  doc.setFontSize(16);
  doc.text('DNA SPORTS Dive - Relatório Operacional (250 ml)', 14, 18);
  doc.setFontSize(10);
  doc.text(`Emitido em: ${dataHoje} | WhatsApp: (48) 99107-0488 | Preço Base: R$ 4,88/un`, 14, 25);

  // Resumo / KPIs
  doc.setFontSize(12);
  doc.text('Resumo de Estoque e Vendas', 14, 36);
  doc.setFontSize(10);
  doc.text(`Estoque Atual: ${un} latas (${cx12} cx de 12 • ${cx24} cx de 24)`, 14, 43);
  doc.text(`Total Vendido (Pago): ${totalUnVendidas} latas`, 14, 49);
  doc.text(`Faturamento Confirmado: ${fmtBRL.format(faturamento)}`, 14, 55);
  doc.text(`Valor Potencial em Estoque: ${fmtBRL.format(un * PRECO_UNITARIO_PADRAO)}`, 14, 61);

  // Listagem de Vendas
  let y = 74;
  doc.setFontSize(12);
  doc.text('Histórico de Vendas e Pedidos', 14, y);
  y += 8;
  doc.setFontSize(9);

  if (db.vendas.length === 0) {
    doc.text('Nenhuma venda registrada até o momento.', 14, y);
  } else {
    db.vendas.forEach((v, idx) => {
      if (y > 275) {
        doc.addPage();
        y = 20;
      }
      const linha = `${idx + 1}. [${v.data}] ${v.cliente} — ${v.qtd}x ${v.formatoLabel} (${v.totalLatas} un) | ${fmtBRL.format(v.valorTotal)} | ${v.status}`;
      doc.text(linha, 14, y);
      y += 6;
    });
  }

  doc.save(`relatorio_dna_sports_dive_${dataHoje.replace(/\//g, '-')}.pdf`);
  showToast('Relatório PDF gerado com sucesso!');
});

byId('btn-exportar-csv').addEventListener('click', () => {
  if (db.vendas.length === 0) {
    showToast('Nenhuma venda para exportar.');
    return;
  }
  let csv = 'Data,Cliente,Formato,Total_Latas,Valor_Total,Status\n';
  db.vendas.forEach(v => {
    csv += `"${v.data}","${v.cliente}","${v.formatoLabel}",${v.totalLatas},${v.valorTotal.toFixed(2)},"${v.status}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'vendas_dna_sports_dive.csv';
  a.click();
  showToast('Relatório CSV baixado!');
});

byId('btn-reset-demo').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  db = loadState();
  renderAll();
  showToast('Dados de demonstração restaurados.');
});

// Inicializar
document.addEventListener('DOMContentLoaded', renderAll);
