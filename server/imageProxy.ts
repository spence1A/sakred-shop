import { Router } from "express";
import https from "https";
import http from "http";

const router = Router();

// Image proxy: fetches ferlyliving.com images server-side to bypass hotlink protection
// Usage: GET /api/img?url=https://ferlyliving.com/wp-content/uploads/...
router.get("/img", (req, res) => {
  const rawUrl = req.query.url as string;
  if (!rawUrl) {
    res.status(400).send("Missing url parameter");
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    res.status(400).send("Invalid URL");
    return;
  }

  // Only proxy ferlyliving.com images for security
  if (!parsedUrl.hostname.endsWith("ferlyliving.com")) {
    res.status(403).send("Only ferlyliving.com images are proxied");
    return;
  }

  const protocol = parsedUrl.protocol === "https:" ? https : http;

  const options = {
    hostname: parsedUrl.hostname,
    path: parsedUrl.pathname + parsedUrl.search,
    method: "GET",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      Referer: "https://ferlyliving.com/",
      "Cache-Control": "no-cache",
    },
  };

  const proxyReq = protocol.request(options, (proxyRes) => {
    const contentType = proxyRes.headers["content-type"] || "image/jpeg";

    // If we got a non-image response (captcha HTML), return 404
    if (!contentType.startsWith("image/")) {
      res.status(404).send("Image not found");
      return;
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400"); // Cache for 24h
    res.setHeader("Access-Control-Allow-Origin", "*");

    proxyRes.pipe(res);
  });

  proxyReq.on("error", (err) => {
    console.error("[imageProxy] Error:", err.message);
    res.status(502).send("Proxy error");
  });

  proxyReq.end();
});

export default router;
