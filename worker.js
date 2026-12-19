
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // AI CHAT API
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        // Check AI binding
        if (!env.AI) {
          return Response.json(
            { error: "AI binding is missing. Check Cloudflare settings." },
            { status: 500 }
          );
        }

        // Read request body
        const body = await request.json();
        const messages = body.messages;

        // Validate messages
        if (!Array.isArray(messages) || messages.length === 0) {
          return Response.json(
            { error: "Please enter a message." },
            { status: 400 }
          );
        }

        // Keep only the latest 10 messages
        const safeMessages = messages
          .slice(-10)
          .filter(message =>
            message &&
            ["user", "assistant"].includes(message.role) &&
            typeof message.content === "string"
          );

        if (safeMessages.length === 0) {
          return Response.json(
            { error: "No valid messages were provided." },
            { status: 400 }
          );
        }

        // Call Cloudflare Workers AI
        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct-fast",
          {
            messages: [
              {
                role: "system",
                content:
                  "You are DEEP PACE, a smart, friendly and helpful AI assistant. Give accurate, clear and easy-to-understand answers. Explain difficult topics step by step."
              },
              ...safeMessages
            ]
          }
        );

        // Return AI response
        if (!result || typeof result.response !== "string") {
          return Response.json(
            { error: "The AI model returned an empty response." },
            { status: 502 }
          );
        }

        return Response.json({
          reply: result.response
        });

      } catch (error) {
        // Log actual error in Cloudflare logs
        console.error("DEEP PACE AI ERROR:", error);

        return Response.json(
          {
            error: "AI request failed.",
            details: String(error?.message || error)
          },
          { status: 500 }
        );
      }
    }

    // Serve website files
    return env.ASSETS.fetch(request);
  }
};

