
const { getFaqAnswer } = require("./faqs");

function getAiStatus() {
  return process.env.GEMINI_API_KEY
    ? `Enabled (${process.env.GEMINI_MODEL || "gemini-2.5-flash"})`
    : "Disabled — FAQ mode still works";
}

async function answerQuestion({ question, serverName, faqs }) {
  if (!process.env.GEMINI_API_KEY) {
    const faq = getFaqAnswer(faqs, question);

    if (faq) return `📚 Server FAQ\n${faq}`;

    if (!faqs.length) {
      return "Bhai, abhi AI API enable nahi hai aur server FAQs bhi add nahi hue. Admin se /faq-add ke through FAQs add karwao.";
    }

    return "Bhai, mujhe saved FAQs mein iska reliable answer nahi mila. Staff se confirm kar lo.";
  }

  const faqContext = faqs.length
    ? faqs.map(item => `Q: ${item.question}\nA: ${item.answer}`).join("\n\n")
    : "No official FAQs configured.";

  const prompt = `You are ServerBrain, a helpful Discord community assistant for "${serverName}".

Reply naturally in the user's language: Hindi, Roman Hindi, Hinglish, or English.
Be friendly, concise, and useful.
Never invent server rules, dates, or official links.
If unsure, tell the user to ask staff.

Official FAQs:
${faqContext}

User question:
${question}`;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 500
        }
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data);
      return "Bhai, AI service abhi available nahi hai. Thodi der baad try kar.";
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    return answer
      ? answer.slice(0, 1900)
      : "Bhai, is baar answer nahi mila. Dobara pooch ke dekh.";

  } catch (error) {
    console.error("AI request failed:", error.message);
    return "Bhai, AI service se connection nahi ho pa raha. Baad mein try kar.";
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { answerQuestion, getAiStatus };
