export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type CartItem = {
  id: string;
  title: string;
  quantity: number;
};


