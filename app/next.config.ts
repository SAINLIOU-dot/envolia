import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Import catalogue CSV/Etsy : fichier de 2 Mo max, validé côté serveur.
      bodySizeLimit: "3mb",
    },
  },
};

export default nextConfig;
