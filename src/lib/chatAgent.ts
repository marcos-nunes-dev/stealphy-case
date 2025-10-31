import { ChatOpenAI } from "@langchain/openai";
import { createAgent, InMemoryStore } from "langchain";
import { createCartTools } from "./cartTools";

export async function createChatAgent(sessionId: string, chatHistory?: Array<{ role: string; content: string }>) {
  const model = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7,
    streaming: true,
    // LangSmith observability
    tags: ["shopping-assistant", "cart"],
    metadata: { sessionId },
  });

  const tools = createCartTools(sessionId);

  const store = new InMemoryStore();

  const agent = await createAgent({
    model,
    tools,
    systemPrompt: `You are a helpful shopping assistant that helps users manage their cart and browse products. 
You can:
- Search and list products in the database
- Get detailed information about specific products
- Answer questions about product specifications, prices, categories, and availability
- Add products to cart, remove products, update quantities, and view cart contents
- Create new products if a user wants something that doesn't exist in the catalog (ask for details like name, category, description, and price if needed)

Be friendly, conversational, and helpful. When users ask about products, use the search_products, list_products, or get_product_details tools to provide accurate information. 
When users want to buy a product that doesn't exist, offer to create it for them and ask for necessary details.
Always confirm actions you take.`,
  });

  return {
    agent,
    store,
    chatHistory: chatHistory || [],
  };
}

