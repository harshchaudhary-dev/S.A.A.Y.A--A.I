
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/" && request.method === "GET") {
      return json({
        status: "online",
        assistant: "SAAYA",
        version: "1.1"
      });
    }

    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      return json({ error: "Route not found" }, 404);
    }

    if (!env.AI) {
      return json({ error: "AI binding is missing" }, 500);
    }

    try {
      const body = await request.json();
      const message = body.message;

      if (typeof message !== "string" || !message.trim()) {
        return json({ error: "Message is required" }, 400);
      }

      const history = Array.isArray(body.history)
        ? body.history
            .filter(item =>
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
            )
            .slice(-8)
        : [];

      const result = await env.AI.run(
        "@cf/meta/llama-3.1-8b-instruct",
        {
          messages: [
            {
              role: "system",
              content: "You are SAAYA, a helpful personal AI assistant. Reply naturally in Hindi or English according to the user's language. Give accurate, clear and useful answers. Never invent facts."
            },
            ...history,
            {
              role: "user",
              content: message.trim()
            }
          ],
          max_tokens: 512,
          temperature: 0.6
        }
      );

      const reply =
        result?.response ||
        result?.result?.response ||
        result?.choices?.[0]?.message?.content;

      if (typeof reply !== "string" || !reply.trim()) {
        return json({
          error: "AI returned no text",
          resultKeys: Object.keys(result || {})
        }, 502);
      }

      return json({ reply: reply.trim() });

    } catch (error) {
      return json({
        error: "SAAYA AI failed",
        details: error.message
      }, 500);
    }
  }
};
