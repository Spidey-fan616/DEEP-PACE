
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const body = await request.json();
        const messages = body.messages;

        if (!Array.isArray(messages) || messages.length === 0) {
          return Response.json(
            { error: "Please provide a message." },
            { status: 400 }
          );
        }

        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct",
          {
            messages: [
              {
                role: "system",
                content: "You are DEEP PACE, a helpful, friendly and intelligent AI assistant. Explain clearly and accurately."
              },
              ...messages.slice(-10)
            ]
          }
        );

        return Response.json({
          reply: result.response
        });
      } catch (error) {
        return Response.json(
          { error: "AI request failed. Please try again." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
