
export async function onRequestPost({ request, env }) {
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" }
    });

  if (!env.GEMINI_API_KEY) {
    return json({ error: "AI service not configured." }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }

  const name = String(body.name || "").trim().slice(0, 100);
  const job = String(body.job || "").trim().slice(0, 120);
  const skills = String(body.skills || "").trim().slice(0, 2500);

  if (!name || !job || !skills) {
    return json({ error: "Please complete all fields." }, 400);
  }

  const prompt = `
You are a professional career assistant.
Create a polished career profile in English.

Use only the facts provided.
Never invent qualifications, employers or experience.
If the candidate has no experience, highlight transferable skills,
motivation and willingness to learn honestly.

Include:
1. Professional summary.
2. Key skills.
3. Career objective.
4. Two improvement suggestions.

Name: ${name}
Profession: ${job}
Experience and skills: ${skills}
`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", response.status);
      return json({ error: "AI generation failed. Try again later." }, 502);
    }

    const result = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!result) {
      return json({ error: "Empty AI response." }, 502);
    }

    return json({ result });

  } catch (error) {
    console.error(error);
    return json({ error: "AI connection failed." }, 502);
  }
}
