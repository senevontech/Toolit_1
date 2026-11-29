const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => ({
  reactStrictMode: true,
  // `next dev` and `next build` use separate folders, so running a build no longer
  // deletes the files of a dev server that is already running (which broke page loads).
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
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
