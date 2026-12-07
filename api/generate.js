
export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "Gemini API key is missing"
    });
  }

  const { name, job, skills } = req.body || {};

  if (!name || !job || !skills) {
    return res.status(400).json({
      error: "Please complete all fields"
    });
  }

  const prompt = `
You are a professional career assistant.
Create a professional career profile in English.

Use only the information provided.
Never invent experience or qualifications.

Name: ${name}
Profession: ${job}
Experience and skills: ${skills}

Include:
1. Professional summary.
2. Key skills.
3. Career objective.
4. Two improvement suggestions.
`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "AI generation failed"
      });
    }

    const result = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!result) {
      return res.status(502).json({
        error: "Empty AI response"
      });
    }

    return res.status(200).json({ result });

  } catch (error) {
    return res.status(500).json({
      error: "AI connection failed"
    });
  }
}
