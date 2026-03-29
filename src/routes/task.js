import express from "express";
import { enqueueTask } from "../workers/worker.js";

const router = express.Router();

router.post("/", async (req, res) => {
  const task = req.body;

  enqueueTask(task);

  res.json({ status: "Task submitted" });
});

export default router;