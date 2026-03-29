import fs from "fs";
import path from "path";

export const getRepoFiles = (dir, baseDir = dir) => {
  let results = [];

  const list = fs.readdirSync(dir);

  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat && stat.isDirectory()) {
      // skip node_modules, .git
      if (file === "node_modules" || file === ".git") return;

      results = results.concat(getRepoFiles(filePath, baseDir));
    } else {
      results.push(path.relative(baseDir, filePath));
    }
  });

  return results;
};