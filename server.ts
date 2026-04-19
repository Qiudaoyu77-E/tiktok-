import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import axios from "axios";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API endpoint to fetch TikTok metadata
  app.post("/api/tiktok-info", async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) return res.status(400).json({ error: "URL is required" });

      // 1. Follow redirects for short links (vm.tiktok.com)
      const initialResponse = await axios.get(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
        },
        maxRedirects: 10
      });
      
      const finalUrl = initialResponse.request.res.responseUrl || url;
      
      // 2. Try oEmbed first for standard reliable metadata
      const oembedUrl = `https://www.tiktok.com/oembed?url=${encodeURIComponent(finalUrl)}`;
      let metadata: any = {};
      
      try {
        const oembedResponse = await axios.get(oembedUrl);
        metadata = {
          title: oembedResponse.data.title,
          author: oembedResponse.data.author_name,
          thumbnail: oembedResponse.data.thumbnail_url,
          videoUrl: null // oEmbed doesn't give the direct video file
        };
      } catch (e) {
        console.log("oEmbed failed, falling back to manual meta tags");
      }

      // 3. Fallback or additional data from tikwm (a widely used free TikTok API)
      // This is often used by "operational" TikTok downloaders
      try {
        const tikwmResponse = await axios.post("https://www.tikwm.com/api/", new URLSearchParams({ url: finalUrl }));
        if (tikwmResponse.data && tikwmResponse.data.data) {
          const apiData = tikwmResponse.data.data;
          metadata.title = metadata.title || apiData.title;
          metadata.author = metadata.author || apiData.author?.nickname;
          metadata.thumbnail = metadata.thumbnail || apiData.cover;
          metadata.videoUrl = apiData.play; // This is the direct no-watermark link
        }
      } catch (e) {
        console.warn("TikWM API failed, proceeding with limited metadata");
      }

      if (!metadata.title && !metadata.author) {
        throw new Error("Could not extract video info. Is the link correct?");
      }

      res.json(metadata);
    } catch (error: any) {
      console.error("TikTok Fetch Error:", error.message);
      res.status(500).json({ error: "无法解析该视频。请确保链接有效且视频为公开状态。" });
    }
  });

  // Proxy endpoint to handle video downloads (if we had a direct stream URL)
  // For a "fastest" way instructions, we will provide the tool to users.

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
