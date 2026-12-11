/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  // Bascule (L17a, docs/bascule.md B3/B4) : l'URL temporaire renvoie vers l'URL finale.
  // 307 pendant l'observation ; passer à permanent: true (308) une fois la bascule confirmée.
  async redirects() {
    return [{ source: '/fr/produit-next/:path*', destination: '/fr/produit/:path*', permanent: false }];
  },
};
