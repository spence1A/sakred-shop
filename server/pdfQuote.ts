import type { Express } from "express";
import PDFDocument from "pdfkit";
import https from "https";
import http from "http";
import { getQuoteRequestByUid, getQuoteItems } from "./db";
import { sdk } from "./_core/sdk";

/** Fetch an image URL and return a Buffer, or null on failure */
function fetchImageBuffer(url: string): Promise<Buffer | null> {
  return new Promise((resolve) => {
    try {
      const client = url.startsWith("https") ? https : http;
      const req = client.get(url, { timeout: 8000 }, (res) => {
        if (res.statusCode !== 200) { resolve(null); return; }
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", () => resolve(null));
      });
      req.on("error", () => resolve(null));
      req.on("timeout", () => { req.destroy(); resolve(null); });
    } catch {
      resolve(null);
    }
  });
}

export function registerPdfQuoteRoute(app: Express) {
  app.get("/api/quote/:uid/pdf", async (req, res) => {
    try {
      // Require authenticated admin user
      let user;
      try {
        user = await sdk.authenticateRequest(req);
      } catch {
        res.status(401).json({ error: "Authentication required" });
        return;
      }
      if (user.role !== "admin") {
        res.status(403).json({ error: "Admin access required" });
        return;
      }

      const { uid } = req.params;
      const quoteReq = await getQuoteRequestByUid(uid);
      if (!quoteReq) {
        res.status(404).json({ error: "Quote not found" });
        return;
      }

      const items = await getQuoteItems(quoteReq.id);
      const itemsWithSnapshots = items.map((item) => ({
        ...item,
        productSnapshot: item.productSnapshot ? JSON.parse(item.productSnapshot) : {},
      }));

      const doc = new PDFDocument({ margin: 56, size: "A4" });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="quote-${uid}.pdf"`
      );
      doc.pipe(res);

      const PAGE_W = 595.28;
      const MARGIN = 56;
      const CONTENT_W = PAGE_W - MARGIN * 2;

      // ── Date header ──────────────────────────────────────────────────────
      const createdDate = new Date(quoteReq.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#999999")
        .text("DATE SUBMITTED", MARGIN, MARGIN, { characterSpacing: 1.5 });

      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor("#1a1a1a")
        .text(createdDate, MARGIN, doc.y + 3);

      // ── Global notes (if any) ───────────────────────────────────────────
      if (quoteReq.notes) {
        doc.moveDown(0.8);
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#999999")
          .text("SPECIAL REQUESTS", MARGIN, doc.y, { characterSpacing: 1.5 });
        doc
          .font("Helvetica")
          .fontSize(10)
          .fillColor("#333333")
          .text(quoteReq.notes, MARGIN, doc.y + 4, { width: CONTENT_W });
      }

      doc.moveDown(1.2);
      doc
        .moveTo(MARGIN, doc.y)
        .lineTo(PAGE_W - MARGIN, doc.y)
        .strokeColor("#dddddd")
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(1);

      // ── Items ────────────────────────────────────────────────────────────
      const IMG_SIZE = 90;
      const TEXT_X = MARGIN + IMG_SIZE + 16;
      const TEXT_W = CONTENT_W - IMG_SIZE - 16;

      for (const item of itemsWithSnapshots) {
        const snap = item.productSnapshot;
        const images: string[] = snap.images || [];
        const imageUrl = images[0] || null;

        // Guard: ensure we have room for at least the image height
        if (doc.y > 700) {
          doc.addPage();
          doc.moveDown(0.5);
        }

        const rowStartY = doc.y;

        // ── Product image (left) ──────────────────────────────────────────
        if (imageUrl) {
          const imgBuf = await fetchImageBuffer(imageUrl);
          if (imgBuf) {
            try {
              doc.image(imgBuf, MARGIN, rowStartY, {
                width: IMG_SIZE,
                height: IMG_SIZE,
                cover: [IMG_SIZE, IMG_SIZE],
              });
            } catch {
              // Image decode failed — draw placeholder box
              doc
                .rect(MARGIN, rowStartY, IMG_SIZE, IMG_SIZE)
                .fillColor("#f0f0f0")
                .fill();
            }
          } else {
            doc
              .rect(MARGIN, rowStartY, IMG_SIZE, IMG_SIZE)
              .fillColor("#f0f0f0")
              .fill();
          }
        } else {
          doc
            .rect(MARGIN, rowStartY, IMG_SIZE, IMG_SIZE)
            .fillColor("#f0f0f0")
            .fill();
        }

        // ── Text block (right of image) ───────────────────────────────────
        let textY = rowStartY;

        // Product name
        doc
          .font("Helvetica-Bold")
          .fontSize(11)
          .fillColor("#1a1a1a")
          .text(snap.name || "Unknown Product", TEXT_X, textY, { width: TEXT_W - 60 });

        textY = doc.y + 4;

        // SKU
        if (snap.sku) {
          doc
            .font("Helvetica")
            .fontSize(8)
            .fillColor("#999999")
            .text(`SKU: ${snap.sku}`, TEXT_X, textY, { characterSpacing: 0.5 });
          textY = doc.y + 6;
        }

        // Special requests (per-item notes from snapshot)
        if (snap.notes) {
          doc
            .font("Helvetica")
            .fontSize(8)
            .fillColor("#555555")
            .text(`Special request: ${snap.notes}`, TEXT_X, textY, { width: TEXT_W - 60 });
          textY = doc.y + 4;
        }

        // Quantity — right-aligned in the text column
        const qtyX = PAGE_W - MARGIN - 50;
        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor("#999999")
          .text("QTY", qtyX, rowStartY, { width: 50, align: "right", characterSpacing: 1 });
        doc
          .font("Helvetica-Bold")
          .fontSize(16)
          .fillColor("#1a1a1a")
          .text(String(item.quantity), qtyX, rowStartY + 14, { width: 50, align: "right" });

        // Advance past the taller of image or text block
        const rowEndY = Math.max(rowStartY + IMG_SIZE, doc.y);
        doc.y = rowEndY + 12;

        // Divider
        doc
          .moveTo(MARGIN, doc.y)
          .lineTo(PAGE_W - MARGIN, doc.y)
          .strokeColor("#eeeeee")
          .lineWidth(0.5)
          .stroke();
        doc.moveDown(0.8);
      }

      // ── Summary line ─────────────────────────────────────────────────────
      const totalUnits = itemsWithSnapshots.reduce((s, i) => s + i.quantity, 0);
      doc.moveDown(0.5);
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#aaaaaa")
        .text(
          `${itemsWithSnapshots.length} product type${itemsWithSnapshots.length !== 1 ? "s" : ""} · ${totalUnits} total unit${totalUnits !== 1 ? "s" : ""}`,
          { align: "right" }
        );

      doc.end();
    } catch (err) {
      console.error("[PDF Quote] Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to generate PDF" });
      }
    }
  });
}
