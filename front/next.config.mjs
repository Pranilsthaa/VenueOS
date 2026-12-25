export default {
  devIndicators: false,
  typedRoutes: true,
  turbopack: { root: import.meta.dirname },
  async rewrites() {
    return [
      { source: "/api/:path*", destination: "http://127.0.0.1:4000/api/:path*" },
    ];
  },
};
