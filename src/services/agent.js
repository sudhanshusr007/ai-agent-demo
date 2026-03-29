import {
  forkRepo,
  cloneRepo,
  createPR
} from "./github.js";

import { generateCodeChange } from "./llm.js";
import { getRepoFiles } from "./fileScanner.js";

import fs from "fs";
import path from "path";
import simpleGit from "simple-git";

export const runAgent = async (task) => {
  // 🍴 STEP 1: Fork repo
  const { forkUrl, owner, repo, forkOwner } = await forkRepo(task.repo);

  // 📥 STEP 2: Clone fork
  const repoPath = await cloneRepo(forkUrl);

  const git = simpleGit(repoPath);

  // 🌿 STEP 3: Create branch
  const branch = `ai-${Date.now()}`;
  await git.checkoutLocalBranch(branch);

  // 🧠 STEP 4: Detect PR-only task (STRICT check)
  const isOnlyPR =
    task.task.toLowerCase().trim() === "create a pr";

  if (isOnlyPR) {
    console.log("⚠️ Creating PR with dummy change");

    const dummyFile = path.join(repoPath, "ai-pr.txt");

    fs.writeFileSync(dummyFile, "This PR was created by AI");

    await git.add(".");
    await git.commit("AI: Create PR");

    // 🔐 push to fork (you own it)
    const token = process.env.GITHUB_TOKEN;
    const authUrl = forkUrl.replace(
      "https://",
      `https://${token}@`
    );

    await git.push(authUrl, branch);

    const prUrl = await createPR(
      repoPath,
      "AI: Create PR",
      owner,
      repo,
      forkOwner,
      branch
    );

    console.log("🚀 PR:", prUrl);
    return;
  }

  // 🧠 STEP 5: Repo-aware changes
  const files = getRepoFiles(repoPath);

  const changes = await generateCodeChange(task.task, files);

  for (const file in changes) {
    const fullPath = path.join(repoPath, file);

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, changes[file]);

    console.log("✅ Updated:", file);
  }

  // 💾 STEP 6: Commit changes
  await git.add(".");
  await git.commit(task.task);

  // 🔐 STEP 7: Push to fork
  const token = process.env.GITHUB_TOKEN;
  const authUrl = forkUrl.replace(
    "https://",
    `https://${token}@`
  );

  await git.push(authUrl, branch);

  // 🚀 STEP 8: Create PR to original repo
  const prUrl = await createPR(
    repoPath,
    task.task,
    owner,
    repo,
    forkOwner,
    branch
  );

  console.log("🚀 PR:", prUrl);
};