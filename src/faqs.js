
function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getFaqAnswer(faqs, question) {
  const query = normalize(question);
  if (!query) return null;

  let bestAnswer = null;
  let bestScore = 0;

  for (const faq of faqs) {
    const candidate = normalize(faq.question);

    if (!candidate) continue;
    if (query === candidate) return faq.answer;

    const queryWords = new Set(
      query.split(" ").filter(word => word.length > 2)
    );

    const faqWords = new Set(
      candidate.split(" ").filter(word => word.length > 2)
    );

    if (!queryWords.size || !faqWords.size) continue;

    let overlap = 0;
    for (const word of queryWords) {
      if (faqWords.has(word)) overlap++;
    }

    const score =
      overlap / Math.max(queryWords.size, faqWords.size);

    if (score > bestScore) {
      bestScore = score;
      bestAnswer = faq.answer;
    }
  }

  return bestScore >= 0.45 ? bestAnswer : null;
}

function formatFaqs(faqs) {
  return faqs
    .slice(0, 20)
    .map((faq, index) =>
      `**${index + 1}. ${faq.question}**\n${faq.answer}`
    )
    .join("\n\n");
}

module.exports = { getFaqAnswer, formatFaqs };
