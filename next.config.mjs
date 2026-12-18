const artifact = process.env.NEXT_PUBLIC_ARTIFACT === "1";

/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // `npm run build:artifact`: static export with relative asset paths (served from an unknown sub-path)
  ...(artifact ? { output: "export", assetPrefix: "/__REL__", images: { unoptimized: true } } : {}),
};

export default nextConfig;
