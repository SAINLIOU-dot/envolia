import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Import catalogue CSV/Etsy (2 Mo) et Shorts vendeurs : vidéo de
      // 8 Mo max en data URL (~11 Mo encodés), validée côté serveur.
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
