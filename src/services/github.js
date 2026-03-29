import { Octokit } from "@octokit/rest";
import simpleGit from "simple-git";

const getOctokit = () => {
  if (!process.env.GITHUB_TOKEN) {
    throw new Error("❌ GITHUB_TOKEN missing");
  }

  return new Octokit({
    auth: process.env.GITHUB_TOKEN,
  });
};

const git = simpleGit();

// 🍴 FORK REPO
export const forkRepo = async (repoUrl) => {
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/.]+)\.git/);

  if (!match) {
    throw new Error("❌ Invalid GitHub repo URL");
  }

  const owner = match[1];
  const repo = match[2];
  const forkOwner = process.env.GITHUB_USERNAME;

  const octokit = getOctokit();

  console.log(`🍴 Forking: ${owner}/${repo}`);

  let forkUrl;

  try {
    // 🔥 Try to create fork
    const response = await octokit.repos.createFork({
      owner,
      repo,
    });

    forkUrl = response.data.clone_url;

    console.log("✅ Fork created:", forkUrl);
  } catch (err) {
    if (err.status === 422) {
      // already forked
      console.log("✅ Fork already exists");

      forkUrl = `https://github.com/${forkOwner}/${repo}.git`;
    } else {
      throw err;
    }
  }

  // ⏳ Small wait (GitHub async propagation)
  await new Promise((res) => setTimeout(res, 3000));

  return {
    forkUrl,
    owner,
    repo,
    forkOwner,
  };
};

// 📥 CLONE REPO
export const cloneRepo = async (repoUrl) => {
  console.log("🔗 Cloning:", repoUrl);

  const repoName = repoUrl.split("/").pop().replace(".git", "");
  const repoPath = `sandbox/${repoName}-${Date.now()}`;

  await git.clone(repoUrl, repoPath);

  return repoPath;
};

// 🚀 CREATE PR
// 🚀 CREATE PR
export const createPR = async (
  repoPath,
  message,
  originalOwner,
  repoName,
  forkOwner,
  branch,
) => {
  const octokit = getOctokit(); // ✅ FIX

  // get default branch dynamically
  const repoInfo = await octokit.repos.get({
    owner: originalOwner,
    repo: repoName,
  });

  const baseBranch = repoInfo.data.default_branch;

  const pr = await octokit.pulls.create({
    owner: originalOwner,
    repo: repoName,
    title: message,
    body: `🤖 AI Agent PR\n\nTask: ${message}`,
    head: `${forkOwner}:${branch}`,
    base: baseBranch,
  });

  console.log("🚀 PR Created:", pr.data.html_url);

  return pr.data.html_url;
};
