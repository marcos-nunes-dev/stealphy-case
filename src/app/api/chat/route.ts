import { NextRequest } from "next/server";
import { createChatAgent } from "@/lib/chatAgent";
import { HumanMessage, AIMessage } from "@langchain/core/messages";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const { message, sessionId, chatHistory } = await req.json();

    if (!message || !sessionId) {
      return new Response(
        JSON.stringify({ error: "message and sessionId are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const { agent, chatHistory: previousHistory } = await createChatAgent(sessionId, chatHistory);
    
    const messages = [
      ...(previousHistory.map(msg => 
        msg.role === "user" 
          ? new HumanMessage(msg.content)
          : new AIMessage(msg.content)
      )),
      new HumanMessage(message),
    ];

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          const result = await agent.invoke({ messages });
          let content = "";
          if (Array.isArray(result?.messages) && result.messages.length > 0) {
            const last = result.messages[result.messages.length - 1] as { content?: unknown };
            if (typeof last?.content === "string") {
              content = last.content;
            }
          }
          const data = JSON.stringify({ type: "content", content });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`));
          controller.close();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          const data = JSON.stringify({ type: "error", error: errorMessage });
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Internal server error" 
      }),
      { 
        status: 500, 
        headers: { "Content-Type": "application/json" } 
      }
    );
  }
}
