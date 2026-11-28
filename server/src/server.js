const app = require("./app");
const { connectDatabase } = require("./database/database");

const PORT = process.env.PORT || 3000;
const startServer = async () => {
  try {
    await connectDatabase();
  } catch (err) {
    // Boot anyway so /api/health can explain what is wrong instead of the
    // process exiting with only a stack trace.
    console.error("Starting without a database connection — requests that need data will fail.");
    console.error(`Reason: ${err.code || err.message}`);
  }
  app.listen(PORT, () => {
    console.log(`Server running on PORT ${PORT}`);
  });
};
startServer();
