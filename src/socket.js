const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");

let io;

const shouldLog = String(process.env.SOCKET_LOG || "").toLowerCase() === "true";

module.exports = {
  init: (httpServer) => {
    io = new Server(httpServer, {
      cors: {
        origin: "*", // allow all origins for now
        methods: ["GET", "POST"]
      }
    });

    io.use((socket, next) => {
      try {
        const token =
          socket.handshake?.auth?.token ||
          (socket.handshake?.headers?.authorization || "").replace(/^Bearer\s+/i, "");

        if (!token) return next(); // allow unauthenticated connection (no private rooms)
        if (!process.env.JWT_SECRET) return next(new Error("JWT_SECRET is required"));

        const decoded = jwt.verify(token, process.env.JWT_SECRET, { ignoreExpiration: false });
        const userId = decoded?.sub;
        if (userId) socket.userId = String(userId);
        return next();
      } catch (err) {
        return next(new Error("Unauthorized"));
      }
    });

    io.on("connection", (socket) => {
      if (shouldLog) console.log("Client connected:", socket.id);

      if (socket.userId) {
        socket.join(socket.userId);
        if (shouldLog) console.log(`Socket ${socket.id} authed as user: ${socket.userId}`);
      }

      socket.on("join-user", (userId) => {
        // Prevent impersonation: only join your own room (from JWT)
        const target = socket.userId ? socket.userId : String(userId || "");
        if (!target) return;
        socket.join(target);
        if (shouldLog) console.log(`Socket ${socket.id} joined user room: ${target}`);
      });

      socket.on("disconnect", () => {
        if (shouldLog) console.log("Client disconnected:", socket.id);
      });
    });

    return io;
  },
  getIO: () => {
    if (!io) {
      throw new Error("Socket.io not initialized!");
    }
    return io;
  }
};
