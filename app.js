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

  const un = db.estoqueUnidades;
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
    doc.text('ENERGY DRINK • LATA 250 ML • DIVE EDITION', textStartX, 12);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('DNA SPORTS', textStartX, 20);
    doc.setTextColor(212, 175, 55);
    doc.text('Dive', textStartX + 43, 20);

    doc.setTextColor(180, 185, 195);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.text('"Deixe o esporte entrar no seu DNA."', textStartX, 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('WhatsApp Comercial: (48) 99107-0488 | Emitido em ' + dataHoje + ' às ' + horaAgora + ' | Pág. ' + paginaAtual, textStartX, 32.5);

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
    doc.text('DNA SPORTS Dive - Energy Drink 250ml • Documento Operacional de Estoque e Vendas', 14, 288);
    doc.text('Valor Unitário Base: R$ 4,88', 196, 288, { align: 'right' });
  }

  let pagina = 1;
  desenharCabecalho(pagina);

  doc.setTextColor(20, 22, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('RESUMO OPERACIONAL & FINANCEIRO', 14, 48);

  const cards = [
    {
      titulo: 'ESTOQUE ATUAL',
      valor: un + ' latas',
      sub: cx12 + ' cx (12) • ' + cx24 + ' cx (24)',
      corBorda: [212, 175, 55]
    },
    {
      titulo: 'TOTAL VENDIDO (PAGO)',
      valor: totalUnVendidas + ' latas',
      sub: vendasPagas.length + ' pedido(s) confirmado(s)',
      corBorda: [217, 38, 38]
    },
    {
      titulo: 'FATURAMENTO PAGO',
      valor: fmtBRL.format(faturamento),
      sub: aReceber > 0 ? 'A receber: ' + fmtBRL.format(aReceber) : 'Sem pendências',
      corBorda: [34, 197, 94]
    },
    {
      titulo: 'VALOR EM ESTOQUE',
      valor: fmtBRL.format(un * PRECO_UNITARIO_PADRAO),
      sub: 'Potencial a R$ 4,88 / un',
      corBorda: [15, 17, 22]
    }
  ];

  cards.forEach((c, i) => {
    const x = 14 + i * 46.5;
    const yCard = 52;
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(225, 228, 234);
    doc.roundedRect(x, yCard, 43.5, 24, 2, 2, 'FD');

    doc.setFillColor(...c.corBorda);
    doc.rect(x, yCard, 1.8, 24, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(110, 115, 125);
    doc.text(c.titulo, x + 4, yCard + 6);

    doc.setFontSize(11);
    doc.setTextColor(15, 17, 22);
    doc.text(c.valor, x + 4, yCard + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 105, 115);
    doc.text(c.sub, x + 4, yCard + 19.5);
  });

  let y = 88;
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
    doc.setFontSize(8);
    doc.text('DATA', 17, posY + 5.3);
    doc.text('CLIENTE / PONTO DE VENDA', 40, posY + 5.3);
    doc.text('FORMATO', 102, posY + 5.3);
    doc.text('LATAS', 138, posY + 5.3);
    doc.text('VALOR TOTAL', 155, posY + 5.3);
    doc.text('STATUS', 181, posY + 5.3);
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
      doc.setFontSize(8);
      doc.setTextColor(40, 44, 52);
      doc.text(String(v.data), 17, y + 5.3);

      doc.setFont('helvetica', 'bold');
      const clienteTexto = v.cliente.length > 30 ? v.cliente.slice(0, 29) + '…' : v.cliente;
      doc.text(clienteTexto, 40, y + 5.3);

      doc.setFont('helvetica', 'normal');
      doc.text(v.qtd + 'x ' + v.formatoLabel, 102, y + 5.3);
      doc.text(v.totalLatas + ' un', 138, y + 5.3);

      doc.setFont('helvetica', 'bold');
      doc.text(fmtBRL.format(v.valorTotal), 155, y + 5.3);

      const isPago = v.status === 'Pago';
      doc.setTextColor(isPago ? 22 : 180, isPago ? 163 : 100, isPago ? 74 : 10);
      doc.text(v.status.toUpperCase(), 181, y + 5.3);

      y += 8;
    });
  }

  desenharRodape();
  doc.save('DNA_SPORTS_Dive_Relatorio_' + dataHoje.replace(/\//g, '-') + '.pdf');
  showToast('Relatório PDF executivo gerado!');
});

byId('btn-reset-demo').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  db = loadState();
  renderAll();
  showToast('Dados de demonstração restaurados.');
});

document.addEventListener('DOMContentLoaded', renderAll);
