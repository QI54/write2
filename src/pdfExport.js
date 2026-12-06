/**
 * Pure-JS Zero-Dependency Multi-Page JPEG-to-PDF 1.4 Builder
 * Embeds each JPEG canvas directly via /DCTDecode (lossless passthrough, tiny & instant).
 */

function canvasToJpegBytes(canvas, quality = 0.92) {
  return new Promise((resolve) => {
    canvas.toBlob(
      async (blob) => {
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      'image/jpeg',
      quality
    );
  });
}

export async function exportCanvasesToPdf(canvases, filename = 'RealInk_Document.pdf') {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0]; // 1-indexed object byte offsets
  let byteLen = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLen += b.length;
  };
  const pushBytes = (b) => {
    chunks.push(b);
    byteLen += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const numPages = canvases.length;
  // Object IDs:
  // 1: Catalog
  // 2: Pages
  // For page i (0..numPages-1):
  //   pageObj = 3 + i*3
  //   imgObj  = 4 + i*3
  //   cntObj  = 5 + i*3

  const pageRefs = [];
  for (let i = 0; i < numPages; i++) pageRefs.push(`${3 + i * 3} 0 R`);

  // Obj 1: Catalog
  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets.push(byteLen);
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${numPages} >>\nendobj\n`);

  // A4-proportioned PDF points (595.28 pt width, height matched to image aspect)
  for (let i = 0; i < numPages; i++) {
    const c = canvases[i];
    const jpeg = await canvasToJpegBytes(c, 0.92);
    const pw = 595.28;
    const ph = +(pw * (c.height / c.width)).toFixed(2);

    const pageId = 3 + i * 3;
    const imgId = 4 + i * 3;
    const cntId = 5 + i * 3;

    // Page object
    offsets.push(byteLen);
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${cntId} 0 R >>\nendobj\n`
    );

    // Image XObject
    offsets.push(byteLen);
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushStr('\nendstream\nendobj\n');

    // Content stream
    const stream = `q\n${pw} 0 0 ${ph} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets.push(byteLen);
    pushStr(`${cntId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`);
  }

  // Cross-reference table
  const xrefOffset = byteLen;
  const totalObjs = offsets.length;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
