(function (global) {
  'use strict';

  var CE = global.CE = global.CE || {};

  function sanitizeAsciiText(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/\u2014|\u2013/g, '-')
      .replace(/\u2022/g, '*');
  }

  function addDaysFormatted(baseDate, days) {
    var d = new Date(baseDate.getTime() + (Number(days) || 7) * 86400000);
    return formatDateES(d);
  }

  function formatDateES(d) {
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = d.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }

  function drawDefaultEmblem(doc, x, y, size) {
    // Vector precision drafting emblem in Forged Charcoal + Copper Amber + Forest Green
    doc.setFillColor(23, 25, 28);
    doc.roundedRect(x, y, size, size, 2.5, 2.5, 'F');
    doc.setDrawColor(56, 62, 70);
    doc.setLineWidth(0.35);
    doc.roundedRect(x + 1.4, y + 1.4, size - 2.8, size - 2.8, 1.8, 1.8, 'S');

    // Blueprint hairlines
    doc.setDrawColor(46, 51, 58);
    doc.setLineWidth(0.2);
    doc.line(x + 3, y + size * 0.35, x + size - 3, y + size * 0.35);
    doc.line(x + size * 0.35, y + 3, x + size * 0.35, y + size - 3);

    // Copper corner L
    doc.setDrawColor(200, 109, 45);
    doc.setLineWidth(1.4);
    doc.line(x + 4.2, y + size - 4.5, x + 4.2, y + 4.2);
    doc.line(x + 4.2, y + 4.2, x + size - 4.5, y + 4.2);

    // Inner ivory L
    doc.setDrawColor(246, 244, 239);
    doc.setLineWidth(0.95);
    doc.line(x + 7.2, y + size - 4.5, x + 7.2, y + 7.2);
    doc.line(x + 7.2, y + 7.2, x + size - 4.5, y + 7.2);

    // Forest seal dot
    doc.setFillColor(27, 107, 70);
    doc.circle(x + size - 5.2, y + size - 5.2, 2.6, 'F');
  }

  function drawBlueprintGrid(doc, x, y, w, h) {
    doc.setDrawColor(38, 42, 48);
    doc.setLineWidth(0.18);
    var step = 6;
    for (var gx = x + step; gx < x + w; gx += step) {
      doc.line(gx, y, gx, y + h);
    }
    for (var gy = y + step; gy < y + h; gy += step) {
      doc.line(x, gy, x + w, gy);
    }
  }

  function generateFormalQuotePDF(options) {
    if (!global.jspdf || !global.jspdf.jsPDF) {
      throw new Error('jsPDF no está disponible en window.jspdf.jsPDF');
    }

    var jsPDF = global.jspdf.jsPDF;
    var doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: false });

    var tenant = options.tenant || {};
    var quote = options.quote || {};
    var formatMoney = options.formatMoney || function (v) { return '$' + Math.round(v); };
    var depositLabel = options.depositLabel || 'Seña';

    var pageW = 210;
    var pageH = 297;
    var margin = 14;
    var contentW = pageW - margin * 2;
    var now = new Date();
    var quoteCode = sanitizeAsciiText(quote.code || 'CE-1001');
    var validityDays = Number(quote.validityDays) || 15;
    var depositPct = Math.max(0, Math.min(100, Number(quote.depositPct) || 50));

    // Subtle ivory page tint frame
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pageW, pageH, 'F');

    // Header band (Forged Charcoal)
    var headerH = 40;
    doc.setFillColor(23, 25, 28);
    doc.rect(0, 0, pageW, headerH, 'F');
    drawBlueprintGrid(doc, 0, 0, pageW, headerH);

    // Copper Amber precision bottom bar on header
    doc.setFillColor(200, 109, 45);
    doc.rect(0, headerH, pageW, 1.8, 'F');

    // Brand Logo or Emblem
    var logoX = margin;
    var logoY = 8.5;
    var logoSize = 22;
    var hasCustomLogo = false;
    if (tenant.logoDataUrl && typeof tenant.logoDataUrl === 'string' && tenant.logoDataUrl.indexOf('data:image/') === 0) {
      try {
        var imgFmt = tenant.logoDataUrl.indexOf('image/png') !== -1 ? 'PNG' : 'JPEG';
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(logoX, logoY, logoSize, logoSize, 2, 2, 'F');
        doc.addImage(tenant.logoDataUrl, imgFmt, logoX + 1, logoY + 1, logoSize - 2, logoSize - 2);
        hasCustomLogo = true;
      } catch (e) {
        hasCustomLogo = false;
      }
    }
    if (!hasCustomLogo) {
      drawDefaultEmblem(doc, logoX, logoY, logoSize);
    }

    // Business Info (Left)
    var textX = logoX + logoSize + 6;
    doc.setTextColor(246, 244, 239);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    var brandName = sanitizeAsciiText(tenant.businessName || 'Taller Profesional');
    doc.text(doc.splitTextToSize(brandName, 88)[0], textX, 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(196, 198, 202);
    var cityWa = sanitizeAsciiText((tenant.city || 'Argentina') + (tenant.whatsapp ? '  |  WhatsApp: +' + String(tenant.whatsapp).replace(/\D/g, '') : ''));
    doc.text(cityWa, textX, 22);

    var metaSub = 'Alias / CBU: ' + sanitizeAsciiText(tenant.alias || 'A confirmar');
    if (tenant.license) {
      metaSub += '  |  Mat. ' + sanitizeAsciiText(tenant.license);
    }
    doc.text(doc.splitTextToSize(metaSub, 98)[0], textX, 27.5);

    doc.setFontSize(7.5);
    doc.setTextColor(200, 109, 45);
    doc.text('PRESUPUESTO TECNICO OFICIAL', textX, 33.5);

    // Quote Badge (Right)
    var badgeW = 54;
    var badgeX = pageW - margin - badgeW;
    doc.setFillColor(34, 38, 43);
    doc.roundedRect(badgeX, 7.5, badgeW, 25.5, 2, 2, 'F');
    doc.setDrawColor(200, 109, 45);
    doc.setLineWidth(0.4);
    doc.roundedRect(badgeX, 7.5, badgeW, 25.5, 2, 2, 'S');

    doc.setFont('courier', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(246, 244, 239);
    doc.text(quoteCode, badgeX + badgeW / 2, 14.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(196, 198, 202);
    doc.text('Emision: ' + formatDateES(now), badgeX + badgeW / 2, 20.5, { align: 'center' });
    doc.text('Valido hasta: ' + addDaysFormatted(now, validityDays), badgeX + badgeW / 2, 25.5, { align: 'center' });
    doc.setTextColor(115, 209, 159);
    doc.text('Moneda: ' + sanitizeAsciiText(tenant.currency || 'ARS'), badgeX + badgeW / 2, 30.2, { align: 'center' });

    // Client & Project Card
    var y = 49;
    doc.setFillColor(246, 244, 239);
    doc.roundedRect(margin, y, contentW, 24, 2, 2, 'F');
    doc.setDrawColor(218, 214, 204);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y, contentW, 24, 2, 2, 'S');

    // Vertical divider
    doc.line(margin + contentW * 0.52, y + 3.5, margin + contentW * 0.52, y + 20.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(110, 114, 120);
    doc.text('CLIENTE / SOLICITANTE', margin + 4.5, y + 6.5);
    doc.text('OBRA / UBICACION Y CONDICION', margin + contentW * 0.52 + 4.5, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(23, 25, 28);
    doc.text(doc.splitTextToSize(sanitizeAsciiText(quote.clientName || 'Cliente Final'), 82)[0], margin + 4.5, y + 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(65, 69, 74);
    doc.text(doc.splitTextToSize('Obra: ' + sanitizeAsciiText(quote.address || 'A coordinar en domicilio'), 80)[0], margin + contentW * 0.52 + 4.5, y + 13);
    doc.text(sanitizeAsciiText(depositLabel + ' requerida: ' + depositPct + '%  |  Validez: ' + validityDays + ' dias'), margin + contentW * 0.52 + 4.5, y + 18.8);
    doc.text('Cod. Referencia: ' + quoteCode, margin + 4.5, y + 18.8);

    // Table Header
    y += 31;
    var colDesc = margin + 3;
    var colUnit = margin + 98;
    var colQty = margin + 116;
    var colPrice = margin + 146;
    var colSub = pageW - margin - 3;

    doc.setFillColor(23, 25, 28);
    doc.roundedRect(margin, y, contentW, 9, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(246, 244, 239);
    doc.text('DETALLE DEL TRABAJO / RUBRO', colDesc, y + 5.8);
    doc.text('UNID.', colUnit, y + 5.8, { align: 'center' });
    doc.text('CANT.', colQty, y + 5.8, { align: 'right' });
    doc.text('PRECIO UNIT.', colPrice, y + 5.8, { align: 'right' });
    doc.text('SUBTOTAL', colSub, y + 5.8, { align: 'right' });

    y += 10.5;
    var items = Array.isArray(quote.items) ? quote.items : [];
    var subtotal = 0;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var qty = Number(item.qty) || 1;
      var unitPrice = Number(item.unitPrice) || 0;
      var lineSub = qty * unitPrice;
      subtotal += lineSub;

      var descLines = doc.splitTextToSize(sanitizeAsciiText(item.title || 'Trabajo a medida'), 84);
      var rowH = Math.max(9.5, descLines.length * 4.5 + 4.5);

      if (y + rowH > pageH - 76) {
        doc.addPage();
        y = 18;
      }

      if (i % 2 === 1) {
        doc.setFillColor(248, 247, 243);
        doc.rect(margin, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(230, 226, 217);
      doc.setLineWidth(0.2);
      doc.line(margin, y + rowH, margin + contentW, y + rowH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(23, 25, 28);
      doc.text(descLines, colDesc, y + 5.5);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(75, 79, 85);
      doc.text(sanitizeAsciiText(item.unitLabel || 'unid'), colUnit, y + 5.5, { align: 'center' });
      doc.text(String(Number(qty.toFixed(2))), colQty, y + 5.5, { align: 'right' });
      doc.text(sanitizeAsciiText(formatMoney(unitPrice)), colPrice, y + 5.5, { align: 'right' });

      doc.setFont('courier', 'bold');
      doc.setTextColor(23, 25, 28);
      doc.text(sanitizeAsciiText(formatMoney(lineSub)), colSub, y + 5.5, { align: 'right' });

      y += rowH;
    }

    if (items.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(120, 124, 130);
      doc.text('Sin items cargados en este presupuesto.', colDesc, y + 7);
      y += 12;
    }

    // Totals & Payment Summary Box
    y += 6;
    if (y > pageH - 84) {
      doc.addPage();
      y = 20;
    }

    var depositAmount = subtotal * (depositPct / 100);
    var balanceAmount = subtotal - depositAmount;

    // Left: Payment / Transfer Box
    var payW = 92;
    doc.setFillColor(246, 244, 239);
    doc.roundedRect(margin, y, payW, 34, 2, 2, 'F');
    doc.setDrawColor(218, 214, 204);
    doc.roundedRect(margin, y, payW, 34, 2, 2, 'S');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(200, 109, 45);
    doc.text('DATOS PARA TRANSFERENCIA / RESERVA', margin + 4.5, y + 6.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 25, 28);
    doc.text('Alias / CBU: ' + doc.splitTextToSize(sanitizeAsciiText(tenant.alias || 'Consultar por WhatsApp'), 82)[0], margin + 4.5, y + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(75, 79, 85);
    var payNote = 'El inicio de fabricacion e instalacion queda confirmado una vez acreditada la ' + depositLabel.toLowerCase() + ' del ' + depositPct + '%.';
    doc.text(doc.splitTextToSize(sanitizeAsciiText(payNote), payW - 9), margin + 4.5, y + 20);

    // Right: Totals Card
    var totW = 84;
    var totX = pageW - margin - totW;
    doc.setFillColor(23, 25, 28);
    doc.roundedRect(totX, y, totW, 34, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(196, 198, 202);
    doc.text('TOTAL PRESUPUESTO', totX + 5, y + 8.5);
    doc.setFont('courier', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(246, 244, 239);
    doc.text(sanitizeAsciiText(formatMoney(subtotal)), totX + totW - 5, y + 8.5, { align: 'right' });

    // Deposit row
    doc.setFillColor(34, 38, 44);
    doc.rect(totX + 3, y + 12.5, totW - 6, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(200, 109, 45);
    doc.text(sanitizeAsciiText(depositLabel + ' (' + depositPct + '%)'), totX + 5.5, y + 18.2);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(sanitizeAsciiText(formatMoney(depositAmount)), totX + totW - 5.5, y + 18.2, { align: 'right' });

    // Balance row
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(115, 209, 159);
    doc.text('Saldo contra entrega', totX + 5, y + 28.5);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.text(sanitizeAsciiText(formatMoney(balanceAmount)), totX + totW - 5, y + 28.5, { align: 'right' });

    // Terms & Signatures
    y += 42;
    if (y > pageH - 48) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(23, 25, 28);
    doc.text('CONDICIONES GENERALES Y GARANTIA DE OBRA', margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(88, 92, 98);
    var terms = [
      '1. Validez de oferta: ' + validityDays + ' dias corridos desde la fecha de emision (' + formatDateES(now) + ').',
      '2. Rectificacion de medidas en obra incluida antes de corte o fabricacion definitiva.',
      '3. Modificaciones estructurales, adicionales electricos o trabajos fuera de detalle se cotizan por anexo.',
      '4. Garantia escrita sobre mano de obra, soldaduras, sellados e instalacion conforme a normas tecnicas vigentes.'
    ];
    for (var t = 0; t < terms.length; t++) {
      doc.text(sanitizeAsciiText(terms[t]), margin, y + 5 + t * 4.2);
    }

    // Signatures
    var sigY = Math.max(y + 28, pageH - 34);
    doc.setDrawColor(160, 164, 170);
    doc.setLineWidth(0.3);
    doc.line(margin + 6, sigY, margin + 74, sigY);
    doc.line(pageW - margin - 74, sigY, pageW - margin - 6, sigY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(23, 25, 28);
    doc.text('Conforme Cliente', margin + 40, sigY + 4.5, { align: 'center' });
    doc.text(doc.splitTextToSize(brandName, 64)[0], pageW - margin - 40, sigY + 4.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(120, 124, 130);
    doc.text('Aclaracion y DNI', margin + 40, sigY + 8.5, { align: 'center' });
    doc.text('Responsable Tecnico', pageW - margin - 40, sigY + 8.5, { align: 'center' });

    // Footer bar
    doc.setDrawColor(218, 214, 204);
    doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(130, 134, 140);
    doc.text('Documento emitido con CotizaExpress Pro  |  ' + quoteCode, margin, pageH - 9);
    doc.text('Pagina 1 de ' + doc.getNumberOfPages(), pageW - margin, pageH - 9, { align: 'right' });

    var safeClient = sanitizeAsciiText(quote.clientName || 'Cliente').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
    var filename = 'Presupuesto_' + quoteCode + (safeClient ? '_' + safeClient : '') + '.pdf';

    var arrayBuf = doc.output('arraybuffer');
    var byteLength = arrayBuf ? arrayBuf.byteLength : 0;

    if (options.autoSave !== false) {
      doc.save(filename);
    }

    return {
      doc: doc,
      filename: filename,
      byteLength: byteLength
    };
  }

  CE.PDF = {
    generateFormalQuotePDF: generateFormalQuotePDF
  };
})(window);
