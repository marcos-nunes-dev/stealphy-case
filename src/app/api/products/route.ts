import { NextRequest } from "next/server";
import { PrismaClient, ProductStatus } from "@prisma/client";

const prisma = new PrismaClient();

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") || "";
    const limit = Math.min(20, Number(req.nextUrl.searchParams.get("limit") || 10));

    const products = await prisma.product.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {},
      orderBy: { name: "asc" },
      take: limit,
    });

    return new Response(JSON.stringify({ products }), {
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name: string | undefined = body?.name;
    const category: string | undefined = body?.category;
    const description: string | undefined = body?.description;
    const price: number | undefined = typeof body?.price === "number" ? body.price : Number(body?.price);
    const status: ProductStatus = body?.status || "ACTIVE";

    if (!name || !category || !description || !price || Number.isNaN(price)) {
      return new Response(
        JSON.stringify({ error: "name, category, description and price are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const exists = await prisma.product.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    if (exists) {
      return new Response(JSON.stringify({ error: "Product already exists", product: exists }), {
        status: 409,
        headers: { "Content-Type": "application/json" },
      });
    }

    const product = await prisma.product.create({
      data: { name, category, description, price, status },
    });

    return new Response(JSON.stringify({ product }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}


