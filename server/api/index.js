const { connectDatabase } = require("../src/database/database");

let appPromise = null;

module.exports = async (req, res) => {
  if (!appPromise) {
    appPromise = connectDatabase()
      .then(() => require("../src/app"))
      .catch((error) => {
        // Do not cache a failed boot: the next request (or recovered database)
        // should get a fresh attempt instead of a permanently rejected promise.
        appPromise = null;
        throw error;
      });
  }
  const app = await appPromise;
  if (req.url !== "/" && !req.url.startsWith("/api")) {
    req.url = "/api" + req.url;
  }
  return app(req, res);
};
