const mongoose = require("mongoose");
require("dotenv").config();
const Project = require("./src/models/Project");

async function debug() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");
  const projects = await Project.find({});
  console.log("All Projects:", JSON.stringify(projects, null, 2));
  process.exit(0);
}

debug();
