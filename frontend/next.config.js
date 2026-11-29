const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => ({
  reactStrictMode: true,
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
