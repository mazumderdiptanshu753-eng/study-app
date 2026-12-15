import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { StudyNote } from "../types";
import { Language } from "./translations";

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeFilename(title: string): string {
  const cleaned = (title || "study-note")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 60);
  return `${cleaned || "study_note"}.pdf`;
}

function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll("img"));
  if (images.length === 0) return Promise.resolve();
  return Promise.all(
    images.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    })
  ).then(() => undefined);
}

export async function exportStudyNoteToPdf(
  note: StudyNote,
  lang: Language,
  subjectLabel?: string
): Promise<void> {
  const isBn = lang === "bn";
  const displaySubject = subjectLabel || note.subject || "Study Note";
  const formattedDate = note.timestamp
    ? new Date(note.timestamp).toLocaleDateString(isBn ? "bn-BD" : "en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : new Date().toLocaleDateString();

  const exportedAt = new Date().toLocaleString(isBn ? "bn-BD" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const tagsHtml =
    note.tags && note.tags.length > 0
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;">
          ${note.tags
            .map(
              (tag) =>
                `<span style="display:inline-block;padding:3px 9px;border-radius:6px;background-color:#eef2ff;border:1px solid #c7d2fe;color:#3730a3;font-size:11px;font-weight:700;">#${escapeHtml(
                  tag
                )}</span>`
            )
            .join("")}
        </div>`
      : "";

  const summaryHtml =
    note.summaryPoints && note.summaryPoints.length > 0
      ? `<div style="margin-top:22px;padding:18px 20px;border-radius:12px;background-color:#f8fafc;border:1px solid #cbd5e1;">
          <div style="font-size:13px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
            ${isBn ? "অধ্যায় সারসংক্ষেপ ও মূল পয়েন্ট" : "Key Concepts & Study Summary"}
          </div>
          <ul style="margin:0;padding-left:18px;color:#334155;font-size:13px;line-height:1.65;">
            ${note.summaryPoints
              .map(
                (pt) =>
                  `<li style="margin-bottom:6px;font-weight:500;">${escapeHtml(pt)}</li>`
              )
              .join("")}
          </ul>
        </div>`
      : "";

  const flashcardsHtml =
    note.flashcards && note.flashcards.length > 0
      ? `<div style="margin-top:22px;">
          <div style="font-size:13px;font-weight:800;color:#0f172a;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
            ${isBn ? `ফ্ল্যাশকার্ড প্রশ্ন ও উত্তর (${note.flashcards.length})` : `Study Flashcards (${note.flashcards.length})`}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${note.flashcards
              .map(
                (fc, idx) => `
              <div style="padding:12px 14px;border-radius:10px;border:1px solid #e2e8f0;background-color:#ffffff;">
                <div style="font-size:12px;font-weight:800;color:#0f766e;margin-bottom:4px;">
                  Q${idx + 1}. ${escapeHtml(fc.front)}
                </div>
                <div style="font-size:12.5px;font-weight:500;color:#334155;line-height:1.55;">
                  <strong style="color:#475569;">${isBn ? "উত্তর:" : "Answer:"}</strong> ${escapeHtml(
                  fc.back
                )}
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      : "";

  let attachmentHtml = "";
  if (note.attachmentUrl) {
    if (note.attachmentType === "image") {
      attachmentHtml = `
        <div style="margin-top:22px;padding:16px;border-radius:12px;border:1px solid #e2e8f0;background-color:#f8fafc;">
          <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:10px;">
            ${isBn ? "সংযুক্ত ছবি" : "Attached Visual Reference"}: ${escapeHtml(
        note.attachmentName || "Image"
      )}
          </div>
          <div style="text-align:center;">
            <img src="${escapeHtml(
              note.attachmentUrl
            )}" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid #cbd5e1;" />
          </div>
        </div>`;
    } else if (note.attachmentType === "pdf") {
      attachmentHtml = `
        <div style="margin-top:20px;padding:12px 16px;border-radius:10px;border:1px solid #cbd5e1;background-color:#f1f5f9;font-size:12px;color:#334155;">
          <strong>${isBn ? "সংযুক্ত পিডিএফ ফাইল:" : "Attached PDF Reference:"}</strong> ${escapeHtml(
        note.attachmentName || "Document.pdf"
      )}
        </div>`;
    }
  }

  const wrapper = document.createElement("div");
  wrapper.setAttribute("data-pdf-export-root", "true");
  wrapper.style.position = "fixed";
  wrapper.style.left = "-99999px";
  wrapper.style.top = "0";
  wrapper.style.width = "760px";
  wrapper.style.backgroundColor = "#ffffff";
  wrapper.style.color = "#0f172a";
  wrapper.style.fontFamily =
    "'Inter', 'Noto Sans Bengali', 'Hind Siliguri', Arial, sans-serif";
  wrapper.style.padding = "28px 34px";
  wrapper.style.boxSizing = "border-box";

  wrapper.innerHTML = `
    <div style="border-bottom:2px solid #0d9488;padding-bottom:16px;margin-bottom:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="display:inline-block;padding:4px 10px;border-radius:6px;background-color:#0f766e;color:#ffffff;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;">
          STUDY HUB • ${escapeHtml(displaySubject)}
        </span>
        <span style="font-size:11px;font-weight:600;color:#64748b;">
          ${escapeHtml(formattedDate)}
        </span>
      </div>
      <h1 style="margin:0;font-size:22px;line-height:1.35;font-weight:800;color:#0f172a;">
        ${escapeHtml(note.title)}
      </h1>
      ${tagsHtml}
    </div>

    <div style="border-left:4px solid #0d9488;padding:4px 0 4px 16px;">
      <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px;">
        ${isBn ? "অধ্যয়ন নোট" : "Study Note Content"}
      </div>
      <div style="font-size:13.5px;line-height:1.72;color:#1e293b;white-space:pre-wrap;word-break:break-word;font-weight:500;">${escapeHtml(
        note.content
      )}</div>
    </div>

    ${summaryHtml}
    ${flashcardsHtml}
    ${attachmentHtml}

    <div style="margin-top:28px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#64748b;font-weight:600;">
      <span>Study Hub Academic Portal</span>
      <span>${isBn ? "এক্সপোর্ট সময়:" : "Exported:"} ${escapeHtml(exportedAt)}</span>
    </div>
  `;

  document.body.appendChild(wrapper);

  try {
    await waitForImages(wrapper);

    const canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: "#ffffff",
      onclone: (clonedDoc) => {
        // Strip Tailwind v4 stylesheets in the cloned document so html2canvas never fails on oklch() color tokens
        const styleNodes = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
        styleNodes.forEach((node) => node.remove());

        const clonedRoot = clonedDoc.querySelector('[data-pdf-export-root="true"]') as HTMLElement | null;
        if (clonedRoot) {
          clonedRoot.style.position = "static";
          clonedRoot.style.left = "0";
          clonedDoc.body.innerHTML = "";
          clonedDoc.body.style.margin = "0";
          clonedDoc.body.style.padding = "0";
          clonedDoc.body.style.backgroundColor = "#ffffff";
          clonedDoc.body.appendChild(clonedRoot);
        }
      },
    });

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const marginMm = 10;
    const contentWidthMm = pageWidthMm - marginMm * 2;
    const contentHeightMm = pageHeightMm - marginMm * 2;

    // Height of one A4 printable page in canvas pixels
    const pxPerMm = canvas.width / contentWidthMm;
    const pageHeightPx = Math.floor(contentHeightMm * pxPerMm);

    let offsetPx = 0;
    let pageIndex = 0;

    while (offsetPx < canvas.height) {
      const sliceHeightPx = Math.min(pageHeightPx, canvas.height - offsetPx);
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeightPx;

      const ctx = pageCanvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0,
          offsetPx,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );
      }

      const sliceImgData = pageCanvas.toDataURL("image/png");
      const sliceHeightMm = sliceHeightPx / pxPerMm;

      if (pageIndex > 0) {
        pdf.addPage();
      }
      pdf.addImage(
        sliceImgData,
        "PNG",
        marginMm,
        marginMm,
        contentWidthMm,
        sliceHeightMm,
        undefined,
        "FAST"
      );

      offsetPx += sliceHeightPx;
      pageIndex++;
    }

    pdf.save(sanitizeFilename(note.title));
  } finally {
    document.body.removeChild(wrapper);
  }
}
