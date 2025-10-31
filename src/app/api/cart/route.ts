import { NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const sessionId = req.nextUrl.searchParams.get("sessionId");

    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: "sessionId is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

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

    if (!cart) {
      return new Response(
        JSON.stringify({ items: [] }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify(cart),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Cart API error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Internal server error",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId: string | undefined = body?.sessionId;
    const productName: string | undefined = body?.productName;
    const quantity: number = Math.max(1, Number(body?.quantity) || 1);

    if (!sessionId || !productName) {
      return new Response(
        JSON.stringify({ error: "sessionId and productName are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Ensure cart exists
    let cart = await prisma.cart.findUnique({ where: { sessionId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { sessionId } });
    }

    // Find product by name (partial, case-insensitive), only ACTIVE
    const product = await prisma.product.findFirst({
      where: {
        name: { contains: productName, mode: "insensitive" },
        status: "ACTIVE",
      },
    });

    if (!product) {
      return new Response(
        JSON.stringify({ error: `Product "${productName}" not found or not available.` }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    // Upsert cart item
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    });

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId: product.id, quantity },
      });
    }

    // Return updated cart summary
    const updated = await prisma.cart.findUnique({
      where: { sessionId },
      include: { items: { include: { product: true } } },
    });

    return new Response(
      JSON.stringify({ success: true, cart: updated }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Cart API POST error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const cartItemId: string | undefined = body?.cartItemId;
    const quantity: number | undefined = body?.quantity;

    if (!cartItemId || !quantity || quantity < 1) {
      return new Response(
        JSON.stringify({ error: "cartItemId and a positive quantity are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    await prisma.cartItem.update({ where: { id: cartItemId }, data: { quantity } });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const cartItemId: string | undefined = body?.cartItemId;

    if (!cartItemId) {
      return new Response(
        JSON.stringify({ error: "cartItemId is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    await prisma.cartItem.delete({ where: { id: cartItemId } });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

