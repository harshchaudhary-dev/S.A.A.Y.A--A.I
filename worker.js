const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const { message, history = [] } = await request.json();

        if (!message || typeof message !== "string") {
          return Response.json(
            { error: "Message is required." },
            { status: 400, headers: corsHeaders }
          );
        }

        const messages = [
          {
            role: "system",
            content: "You are SAAYA, an intelligent, friendly personal AI assistant. Respond naturally in the language used by the user, especially Hindi and English. Use clear, helpful and accurate answers. Never claim to know something you do not know. Keep responses conversational."
          },
          ...history.slice(-10),
          {
            role: "user",
            content: message
          }
        ];

        const result = await env.AI.run(
          "@cf/openai/gpt-oss-20b",
          { messages }
        );

        const reply =
          result?.choices?.[0]?.message?.content ||
          result?.response ||
          "I could not generate a response.";

        return Response.json(
          { reply },
          { headers: corsHeaders }
        );
      } catch (error) {
        return Response.json(
          { error: "SAAYA AI request failed." },
          { status: 500, headers: corsHeaders }
        );
      }
    }

    return Response.json(
      { status: "online", assistant: "SAAYA" },
      { headers: corsHeaders }
    );
  }
};
