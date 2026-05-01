require("dotenv").config();

const http = require("http");

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
  }

  const skipDb = String(process.env.SKIP_DB || "").toLowerCase() === "true";
  if (skipDb) {
    console.warn("SKIP_DB=true -> starting server without MongoDB connection");
  } else {
    await connectDB(process.env.MONGODB_URI);
  }

  const server = http.createServer(app);
  
  // Initialize Socket.io
  const socket = require("./socket");
  socket.init(server);

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
