import fetch from "node-fetch";

// 🔧 Safe JSON parser
const safeParseJSON = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    console.log("⚠️ Attempting advanced JSON recovery...");

    try {
      // 🔥 Extract JSON object using regex
      const match = text.match(/\{[\s\S]*\}/);

      if (!match) {
        throw new Error("No JSON object found");
      }

      let jsonStr = match[0];

      // Fix unescaped newlines
      jsonStr = jsonStr.replace(/\n/g, "\\n");

      // Fix unescaped quotes inside values (basic)
      jsonStr = jsonStr.replace(/:\s*"([^"]*)"/g, (m, p1) => {
        const safe = p1.replace(/"/g, '\\"');
        return `: "${safe}"`;
      });

      return JSON.parse(jsonStr);

    } catch (err) {
      console.log("❌ FINAL FAILED OUTPUT:\n", text);
      throw new Error("Invalid JSON from LLM");
    }
  }
};

// 🔁 Retry wrapper
const callLLM = async (prompt, retries = 2) => {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "meta-llama/llama-3-8b-instruct",
          messages: [{ role: "user", content: prompt }],
          temperature: 0
        })
      });

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error("No content from LLM");
      }

      return safeParseJSON(content);

    } catch (err) {
      console.log(`⚠️ LLM attempt ${i + 1} failed`);

      if (i === retries) {
        throw err;
      }

      console.log("🔁 Retrying with stricter instruction...");
    }
  }
};

export const generateCodeChange = async (task, files) => {
  const prompt = `
You are a senior software engineer.

Task: ${task}

Repository Files:
${files.join("\n")}

STRICT RULES:
- Return ONLY valid JSON
- Do NOT include explanation
- Do NOT include markdown
- ALWAYS close JSON properly
- Keys must be EXACT file paths from the repository
- Do NOT invent new file paths
- Values must be full updated file content

Example:
{
  "client/src/App.jsx": "full updated code here"
}
`;

  return await callLLM(prompt);
};