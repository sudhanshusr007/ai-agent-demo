import { runAgent } from "../services/agent.js";

export const enqueueTask = async (task) => {
  // For MVP: run directly
  await runAgent(task);
};