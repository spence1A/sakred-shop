import type { Express } from "express";
import PDFDocument from "pdfkit";
import { getQuoteRequestByUid, getQuoteItems } from "./db";
import { sdk } from "./_core/sdk";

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

      const doc = new PDFDocument({ margin: 60, size: "A4" });

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="sakred-quote-${uid}.pdf"`
      );
      doc.pipe(res);

      // ── Header ──────────────────────────────────────────────────────────
      doc
        .font("Helvetica-Bold")
        .fontSize(22)
        .text("SAKRED", { align: "center" });

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#888888")
        .text("LUXURY FURNITURE SOURCING", { align: "center", characterSpacing: 2 });

      doc.moveDown(0.5);
      doc
        .moveTo(60, doc.y)
        .lineTo(535, doc.y)
        .strokeColor("#cccccc")
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(1);

      // ── Quote title ──────────────────────────────────────────────────────
      doc
        .font("Helvetica-Bold")
        .fontSize(16)
        .fillColor("#1a1a1a")
        .text("Quote Request", { align: "left" });

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#888888")
        .text(`Reference: #${quoteReq.uid}`, { characterSpacing: 1 });

      doc.moveDown(1.2);

      // ── Client + Date info ───────────────────────────────────────────────
      const createdDate = new Date(quoteReq.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      const leftX = 60;
      const rightX = 300;
      const infoY = doc.y;

      // Left column
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#888888")
        .text("CLIENT", leftX, infoY, { characterSpacing: 1.5 });
      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#1a1a1a")
        .text(quoteReq.clientName, leftX, doc.y + 2);
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#555555")
        .text(quoteReq.clientEmail);
      if (quoteReq.clientPhone) {
        doc.text(quoteReq.clientPhone);
      }

      // Right column
      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#888888")
        .text("DATE SUBMITTED", rightX, infoY, { characterSpacing: 1.5 });
      doc
        .font("Helvetica")
        .fontSize(11)
        .fillColor("#1a1a1a")
        .text(createdDate, rightX, infoY + 14);

      const statusLabel =
        quoteReq.status === "pending"
          ? "Pending Review"
          : quoteReq.status === "quoted"
          ? "Quoted"
          : quoteReq.status === "completed"
          ? "Completed"
          : quoteReq.status;

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#888888")
        .text(`Status: ${statusLabel}`, rightX);

      if (quoteReq.notes) {
        doc.moveDown(1.5);
        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor("#888888")
          .text("NOTES", leftX, doc.y, { characterSpacing: 1.5 });
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#555555")
          .text(quoteReq.notes, leftX, doc.y + 4, { width: 475 });
      }

      doc.moveDown(1.5);
      doc
        .moveTo(60, doc.y)
        .lineTo(535, doc.y)
        .strokeColor("#cccccc")
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(1);

      // ── Items table ──────────────────────────────────────────────────────
      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor("#1a1a1a")
        .text("Requested Items");
      doc.moveDown(0.8);

      // Table header
      const colProduct = 60;
      const colSku = 280;
      const colQty = 430;
      const colPrice = 480;

      doc
        .font("Helvetica-Bold")
        .fontSize(8)
        .fillColor("#888888");
      doc.text("PRODUCT", colProduct, doc.y, { characterSpacing: 1 });
      doc.text("SKU", colSku, doc.y - doc.currentLineHeight(), { characterSpacing: 1 });
      doc.text("QTY", colQty, doc.y - doc.currentLineHeight(), { characterSpacing: 1 });
      doc.text("PRICE", colPrice, doc.y - doc.currentLineHeight(), { characterSpacing: 1 });

      doc.moveDown(0.4);
      doc
        .moveTo(60, doc.y)
        .lineTo(535, doc.y)
        .strokeColor("#cccccc")
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(0.6);

      // Table rows
      for (const item of itemsWithSnapshots) {
        const snap = item.productSnapshot;
        const rowY = doc.y;

        // Product name (may wrap)
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor("#1a1a1a")
          .text(snap.name || "Unknown Product", colProduct, rowY, { width: 210 });

        const nameHeight = doc.y - rowY;

        // SKU
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#888888")
          .text(snap.sku || "—", colSku, rowY + 1, { width: 140 });

        // Qty
        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor("#1a1a1a")
          .text(String(item.quantity), colQty, rowY + 1, { width: 40, align: "center" });

        // Price
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#888888")
          .text(snap.price || "On request", colPrice, rowY + 1, { width: 60 });

        // Move past the tallest cell
        doc.y = rowY + Math.max(nameHeight, 18);

        doc
          .moveTo(60, doc.y + 4)
          .lineTo(535, doc.y + 4)
          .strokeColor("#eeeeee")
          .lineWidth(0.5)
          .stroke();
        doc.moveDown(0.8);

        // Page break guard
        if (doc.y > 720) {
          doc.addPage();
        }
      }

      // ── Totals ───────────────────────────────────────────────────────────
      doc.moveDown(0.5);
      const totalUnits = itemsWithSnapshots.reduce((s, i) => s + i.quantity, 0);
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#888888")
        .text(
          `${itemsWithSnapshots.length} product type${itemsWithSnapshots.length !== 1 ? "s" : ""} · ${totalUnits} total unit${totalUnits !== 1 ? "s" : ""}`,
          { align: "right" }
        );

      // ── Footer ───────────────────────────────────────────────────────────
      doc.moveDown(2);
      doc
        .moveTo(60, doc.y)
        .lineTo(535, doc.y)
        .strokeColor("#cccccc")
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(0.8);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#aaaaaa")
        .text(
          "All pricing, availability, lead times, and shipping costs will be provided following quote submission. Final pricing may vary based on quantity and destination.",
          { align: "center", width: 475 }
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
