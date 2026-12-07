/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Static export for shipping inside a native mobile shell (Capacitor APK).
  output: "export",
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
