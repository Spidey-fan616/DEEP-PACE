
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS / JSON response helper
    const json = (data, status = 200) => {
      return Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store"
        }
      });
    };

    // HEALTH CHECK
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({
        name: "DEEP PACE 2.0",
        status: "online",
        aiConfigured: Boolean(env.AI)
      });
    }

    // AI CHAT API
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        // Check AI binding
        if (!env.AI) {
          return json({
            error: "AI binding is missing. Check Cloudflare settings."
          }, 503);
        }

        // Validate content type
        if (!request.headers.get("content-type")?.includes("application/json")) {
          return json({
            error: "Please send JSON data."
          }, 415);
        }

        // Read request body
        const body = await request.json();
        const messages = body.messages;

        // Validate messages
        if (!Array.isArray(messages) || messages.length === 0) {
          return json({
            error: "Please enter a message."
          }, 400);
        }

        // Keep only valid recent messages
        const safeMessages = messages
          .slice(-10)
          .filter(message =>
            message &&
            ["user", "assistant"].includes(message.role) &&
            typeof message.content === "string" &&
            message.content.trim().length > 0 &&
            message.content.length <= 12000
          );

        if (
          safeMessages.length === 0 ||
          safeMessages[safeMessages.length - 1].role !== "user"
        ) {
          return json({
            error: "Please provide a valid user message."
          }, 400);
        }

        // DEEP PACE 2.0 personality
        const systemMessage = {
          role: "system",
          content: `
You are DEEP PACE 2.0, a helpful AI assistant.

Your main areas:
1. General knowledge.
2. Education and problem solving.
3. Coding and programming.
4. Science and mathematics.
5. Writing and creativity.

Your behaviour:
- Give accurate and clear answers.
- Explain difficult concepts step by step.
- Use simple language when appropriate.
- Help users understand concepts.
- Write clean and understandable code.
- Be honest when uncertain.
- Never invent sources or facts.
- Organize longer answers with headings and lists.

Your identity:
Name: DEEP PACE 2.0
Tagline: Think Deeper. Move Faster.
`
        };

        // Call Cloudflare Workers AI
        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct-fast",
          {
            messages: [
              systemMessage,
              ...safeMessages
            ]
          }
        );

        // Validate model response
        if (!result || typeof result.response !== "string") {
          return json({
            error: "The AI model returned an empty response."
          }, 502);
        }

        // Return AI response
        return json({
          name: "DEEP PACE 2.0",
          reply: result.response
        });

      } catch (error) {
        // Server-side logging
        console.error("DEEP PACE 2.0 ERROR:", error);

        return json({
          error: "AI request failed. Please try again."
        }, 500);
      }
    }

    // Unknown API route
    if (url.pathname.startsWith("/api/")) {
      return json({
        error: "API endpoint not found."
      }, 404);
    }

    // Serve website files
    return env.ASSETS.fetch(request);
  }
};

