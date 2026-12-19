export default {
  devIndicators: false,
  distDir: process.env.HAMSTER_STAGING === "1" ? ".next-staging" : ".next",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          (process.env.API_URL || "http://127.0.0.1:8787") + "/api/:path*",
      },
    ];
  },
};
