const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => ({
  reactStrictMode: true,
  // `next dev` and `next build` use separate folders, so running a build no longer
  // deletes the files of a dev server that is already running (which broke page loads).
  // NEXT_DIST_DIR lets a second dev server (e.g. for automated tests) use its own folder —
  // two dev servers sharing one folder overwrite each other's chunks (ChunkLoadError).
  distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next"),
  ...(phase === PHASE_DEVELOPMENT_SERVER ? {} : { output: "export" }),
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // transformers.js / tesseract.js ship Node-only optional deps that must not be bundled for the browser.
    config.resolve.alias = {
      ...config.resolve.alias,
      sharp$: false,
      "onnxruntime-node$": false,
    };
    return config;
  },
});
