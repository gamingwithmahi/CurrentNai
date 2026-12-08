const esbuild = require("esbuild");

esbuild.buildSync({
  entryPoints: ["public/customer-auth-entry.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  outfile: "public/customer-auth.bundle.js",
  minify: true,
  legalComments: "none"
});
