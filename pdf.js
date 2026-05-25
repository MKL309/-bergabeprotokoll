document.getElementById("downloadPdfBtn").addEventListener("click", () => {
  const model = buildModel();
  const { jsPDF } = window.jspdf;

  const pdf = new jsPDF({
    unit: "px",
    format: [420, 800]
  });

  const pageWidth = 420;
  const pageHeight = 800;
  const margin = 20;
  let y = margin;

  function ensureSpace(h) {
    if (y + h > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
  }

  /* Titel */
  pdf.setFontSize(18);
  pdf.text("Übergabeprotokoll", margin, y);
  y += 28;

  pdf.setFontSize(12);
  pdf.text("Erstellt: " + new Date(model.createdAt).toLocaleString(), margin, y);
  y += 24;

  /* ZÄHLER */
  pdf.setFontSize(14);
  pdf.text("Zählerstände:", margin, y);
  y += 20;

  pdf.setFontSize(12);
  if (model.meter.gas) { pdf.text("Gas: " + model.meter.gas + " m³", margin, y); y += 18; }
  if (model.meter.strom) { pdf.text("Strom: " + model.meter.strom + " kWh", margin, y); y += 18; }
  if (model.meter.wasser) { pdf.text("Wasser: " + model.meter.wasser + " m³", margin, y); y += 18; }
  y += 10;

  /* SCHLÜSSEL */
  pdf.setFontSize(14);
  pdf.text("Schlüsselverzeichnis:", margin, y);
  y += 20;

  pdf.setFontSize(12);
  if (!model.keys || model.keys.length === 0) {
    pdf.text("Keine Schlüssel erfasst.", margin, y);
    y += 20;
  } else {
    model.keys.forEach(k => {
      ensureSpace(20);
      pdf.text(`${k.room}: ${k.count} Schlüssel`, margin, y);
      y += 18;
    });
  }

  y += 20;

  /* RÄUME */
  if (!model.entries || !Array.isArray(model.entries)) {
    pdf.text("Keine Räume erfasst.", margin, y);
    pdf.save(`protocol_${model.id}.pdf`);
    return;
  }

  model.entries.forEach(en => {
    ensureSpace(60);

    pdf.setFontSize(14);
    pdf.text("Raum: " + en.room, margin, y);
    y += 18;

    pdf.setFontSize(12);
    pdf.text("Zustand: " + en.status, margin, y);
    y += 18;

    const noteLines = pdf.splitTextToSize("Notiz: " + (en.note || ""), pageWidth - 2 * margin);
    noteLines.forEach(line => {
      ensureSpace(16);
      pdf.text(line, margin, y);
      y += 16;
    });

    pdf.setFontSize(10);
    pdf.setTextColor(120);
    ensureSpace(16);
    pdf.text(new Date(en.createdAt).toLocaleString(), margin, y);
    pdf.setTextColor(0);
    pdf.setFontSize(12);
    y += 20;

    /* Fotos */
    if (en.photos && en.photos.length > 0) {
      en.photos.forEach(p => {
        const imgW = pageWidth - 2 * margin;
        const scale = imgW / p.width;
        const imgH = p.height * scale;

        ensureSpace(imgH + 20);
        pdf.addImage(p.dataUrl, "JPEG", margin, y, imgW, imgH);
        y += imgH + 20;
      });
    }

    y += 10;
  });

  /* SIGNATUR */
  if (signaturePad && !signaturePad.isEmpty()) {
    const sigData = signaturePad.toDataURL("image/png");
    const img = new Image();

    img.onload = function () {
      const sigW = 300;
      const scale = sigW / img.width;
      const sigH = img.height * scale;

      ensureSpace(sigH + 40);
      pdf.setFontSize(14);
      pdf.text("Unterschrift:", margin, y);
      y += 20;

      pdf.addImage(sigData, "PNG", margin, y, sigW, sigH);
      pdf.save(`protocol_${model.id}.pdf`);
    };

    img.src = sigData;
  } else {
    pdf.save(`protocol_${model.id}.pdf`);
  }
});
