import { PrismaClient } from "@prisma/client";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";

const prisma = new PrismaClient();

export function createCartTools(sessionId: string) {
  return [
    new DynamicStructuredTool({
      name: "add_to_cart",
      description: "Add a product to the cart. Searches for products by name and adds the specified quantity. If the product is already in the cart, it increases the quantity.",
      schema: z.object({
        productName: z.string().describe("The name of the product to add to the cart"),
        quantity: z.number().int().positive().default(1).describe("The quantity to add (default: 1)"),
      }),
      func: async ({ productName, quantity }) => {
        try {
          const product = await prisma.product.findFirst({
            where: {
              name: {
                contains: productName,
                mode: "insensitive",
              },
              status: "ACTIVE",
            },
          });

          if (!product) {
            return `Product "${productName}" not found or not available.`;
          }

          let cart = await prisma.cart.findUnique({
            where: { sessionId },
          });

          if (!cart) {
            cart = await prisma.cart.create({
              data: { sessionId },
            });
          }

          const existingItem = await prisma.cartItem.findUnique({
            where: {
              cartId_productId: {
                cartId: cart.id,
                productId: product.id,
              },
            },
          });

          if (existingItem) {
            await prisma.cartItem.update({
              where: { id: existingItem.id },
              data: { quantity: existingItem.quantity + quantity },
            });
            return `Increased quantity of "${product.name}" by ${quantity}. Current quantity: ${existingItem.quantity + quantity}.`;
          } else {
            await prisma.cartItem.create({
              data: {
                cartId: cart.id,
                productId: product.id,
                quantity,
              },
            });
            return `Added ${quantity} x "${product.name}" (${product.category}) to your cart. Price: $${product.price.toString()}.`;
          }
        } catch (error) {
          return `Error adding product to cart: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "remove_from_cart",
      description: "Remove a product from the cart or reduce its quantity. If quantity is specified and is less than current quantity, it reduces. If quantity matches or exceeds current, or no quantity specified, it removes the item completely.",
      schema: z.object({
        productName: z.string().describe("The name of the product to remove from the cart"),
        quantity: z.number().int().positive().optional().describe("Optional: quantity to remove. If not specified, removes the item completely."),
      }),
      func: async ({ productName, quantity }) => {
        try {
          const cart = await prisma.cart.findUnique({
            where: { sessionId },
            include: {
              items: {
                include: { product: true },
              },
            },
          });

          if (!cart || cart.items.length === 0) {
            return "Your cart is empty.";
          }

          const product = await prisma.product.findFirst({
            where: {
              name: {
                contains: productName,
                mode: "insensitive",
              },
            },
          });

          if (!product) {
            return `Product "${productName}" not found.`;
          }

          const cartItem = cart.items.find((item: { productId: string }) => item.productId === product.id);

          if (!cartItem) {
            return `"${product.name}" is not in your cart.`;
          }

          if (!quantity || quantity >= cartItem.quantity) {
            await prisma.cartItem.delete({
              where: { id: cartItem.id },
            });
            return `Removed "${product.name}" from your cart.`;
          } else {
            await prisma.cartItem.update({
              where: { id: cartItem.id },
              data: { quantity: cartItem.quantity - quantity },
            });
            return `Reduced quantity of "${product.name}" by ${quantity}. Current quantity: ${cartItem.quantity - quantity}.`;
          }
        } catch (error) {
          return `Error removing product from cart: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "update_cart_item",
      description: "Update the quantity of a product in the cart. Sets the quantity to the specified value.",
      schema: z.object({
        productName: z.string().describe("The name of the product to update"),
        quantity: z.number().int().positive().describe("The new quantity for this product"),
      }),
      func: async ({ productName, quantity }) => {
        try {
          const cart = await prisma.cart.findUnique({
            where: { sessionId },
            include: {
              items: {
                include: { product: true },
              },
            },
          });

          if (!cart || cart.items.length === 0) {
            return "Your cart is empty.";
          }

          const product = await prisma.product.findFirst({
            where: {
              name: {
                contains: productName,
                mode: "insensitive",
              },
            },
          });

          if (!product) {
            return `Product "${productName}" not found.`;
          }

          const cartItem = cart.items.find((item: { productId: string }) => item.productId === product.id);

          if (!cartItem) {
            return `"${product.name}" is not in your cart. Use add_to_cart to add it first.`;
          }

          await prisma.cartItem.update({
            where: { id: cartItem.id },
            data: { quantity },
          });

          return `Updated "${product.name}" quantity to ${quantity}.`;
        } catch (error) {
          return `Error updating cart item: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "get_cart",
      description: "Get the current cart contents with all items, quantities, and prices.",
      schema: z.object({}),
      func: async () => {
        try {
          const cart = await prisma.cart.findUnique({
            where: { sessionId },
            include: {
              items: {
                include: {
                  product: true,
                },
              },
            },
          });

          if (!cart || cart.items.length === 0) {
            return "Your cart is empty.";
          }

          const items = cart.items.map((item: { product: { name: string; price: { toString(): string } | number | string; category: string }; quantity: number }) => ({
            name: item.product.name,
            quantity: item.quantity,
            price: typeof item.product.price === "object" ? item.product.price.toString() : String(item.product.price),
            category: item.product.category,
          }));

          const total = cart.items.reduce(
            (sum: number, item: { product: { price: { toString(): string } | number | string }; quantity: number }) => {
              const price = typeof item.product.price === "object" ? Number(item.product.price.toString()) : Number(item.product.price);
              return sum + price * item.quantity;
            },
            0
          );

          return `Cart contents:\n${items.map((i: { quantity: number; name: string; category: string; price: string }) => `- ${i.quantity}x ${i.name} (${i.category}) - $${i.price} each`).join("\n")}\n\nTotal: $${total.toFixed(2)}`;
        } catch (error) {
          return `Error getting cart: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "search_products",
      description: "Search for available products by name or category. Useful for helping users find products to add to their cart.",
      schema: z.object({
        query: z.string().describe("Product name or category to search for"),
      }),
      func: async ({ query }) => {
        try {
          const products = await prisma.product.findMany({
            where: {
              OR: [
                {
                  name: {
                    contains: query,
                    mode: "insensitive",
                  },
                },
                {
                  category: {
                    contains: query,
                    mode: "insensitive",
                  },
                },
                {
                  description: {
                    contains: query,
                    mode: "insensitive",
                  },
                },
              ],
              status: "ACTIVE",
            },
            take: 20,
            orderBy: {
              name: "asc",
            },
          });

          if (products.length === 0) {
            return `No products found matching "${query}".`;
          }

          const productList = products.map(
            (p) => `- ${p.name} (${p.category}) - $${p.price.toString()} - ${p.description} [Status: ${p.status}]`
          );

          return `Found ${products.length} product(s):\n${productList.join("\n")}`;
        } catch (error) {
          return `Error searching products: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "list_products",
      description: "List all available products, optionally filtered by category. Useful for browsing products or answering questions about what products are available.",
      schema: z.object({
        category: z.string().optional().describe("Optional: filter by category"),
        limit: z.number().int().positive().max(50).default(20).describe("Maximum number of products to return (default: 20, max: 50)"),
      }),
      func: async ({ category, limit }) => {
        try {
          const products = await prisma.product.findMany({
            where: {
              ...(category
                ? {
                    category: {
                      contains: category,
                      mode: "insensitive",
                    },
                  }
                : {}),
              status: "ACTIVE",
            },
            take: limit,
            orderBy: {
              name: "asc",
            },
          });

          if (products.length === 0) {
            return category
              ? `No products found in category "${category}".`
              : "No products available.";
          }

          const productList = products.map(
            (p) => `- ${p.name} (${p.category}) - $${p.price.toString()} - ${p.description}`
          );

          return `${category ? `Products in category "${category}"` : "All available products"} (${products.length}):\n${productList.join("\n")}`;
        } catch (error) {
          return `Error listing products: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "get_product_details",
      description: "Get detailed information about a specific product by name. Useful for answering questions about product specifications, prices, or availability.",
      schema: z.object({
        productName: z.string().describe("The exact or partial name of the product"),
      }),
      func: async ({ productName }) => {
        try {
          const product = await prisma.product.findFirst({
            where: {
              name: {
                contains: productName,
                mode: "insensitive",
              },
            },
          });

          if (!product) {
            return `Product "${productName}" not found.`;
          }

          return `Product Details:\nName: ${product.name}\nCategory: ${product.category}\nPrice: $${product.price.toString()}\nStatus: ${product.status}\nDescription: ${product.description}`;
        } catch (error) {
          return `Error getting product details: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "create_product",
      description: "Create a new product in the database. Use this when a user wants to buy a product that doesn't exist in the catalog. You should ask the user for necessary information (name, category, description, price) if not provided, or make reasonable assumptions based on the context.",
      schema: z.object({
        name: z.string().describe("The name of the product"),
        category: z.string().describe("The category of the product (e.g., Laptops, Smartphones, Audio, Peripherals, Monitors, Storage, Wearables, Accessories, Networking)"),
        description: z.string().describe("A description of the product"),
        price: z.number().positive().describe("The price of the product in USD"),
        status: z.enum(["ACTIVE", "INACTIVE", "OUT_OF_STOCK"]).default("ACTIVE").describe("The status of the product (default: ACTIVE)"),
      }),
      func: async ({ name, category, description, price, status }) => {
        try {
          const existingProduct = await prisma.product.findFirst({
            where: {
              name: {
                equals: name,
                mode: "insensitive",
              },
            },
          });

          if (existingProduct) {
            return `Product "${name}" already exists. Use add_to_cart to add it to the cart.`;
          }

          const product = await prisma.product.create({
            data: {
              name,
              category,
              description,
              price,
              status: status || "ACTIVE",
            },
          });

          return `Created new product: "${product.name}" (${product.category}) - $${product.price.toString()}. Status: ${product.status}. You can now add it to the cart.`;
        } catch (error) {
          return `Error creating product: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),

    new DynamicStructuredTool({
      name: "count_products",
      description: "Return the number of products in the database. Optionally filter by category or status.",
      schema: z.object({
        category: z.string().optional().describe("Optional: filter by category (partial match, case-insensitive)"),
        status: z.enum(["ACTIVE", "INACTIVE", "OUT_OF_STOCK"]).optional().describe("Optional: product status filter"),
      }),
      func: async ({ category, status }) => {
        try {
          const count = await prisma.product.count({
            where: {
              ...(category
                ? {
                    category: {
                      contains: category,
                      mode: "insensitive",
                    },
                  }
                : {}),
              ...(status ? { status } : {}),
            },
          });
          if (category && status) return `There are ${count} product(s) in category "${category}" with status ${status}.`;
          if (category) return `There are ${count} product(s) in category "${category}".`;
          if (status) return `There are ${count} product(s) with status ${status}.`;
          return `There are ${count} product(s) in the database.`;
        } catch (error) {
          return `Error counting products: ${error instanceof Error ? error.message : "Unknown error"}`;
        }
      },
    }),
  ];
}

