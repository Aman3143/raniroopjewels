import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import {
  getPublishedProductBySlug,
  listRelatedPublishedProducts,
} from "@/lib/catalog/service";
import {
  buildProductJsonLd,
  buildProductMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { LiveProductDetailClient } from "@/components/product/LiveProductDetailClient";
import { LiveProductCard } from "@/components/catalog/LiveProductCard";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildProductMetadata(slug);
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  let product;
  try {
    product = await getPublishedProductBySlug(slug);
  } catch {
    notFound();
  }

  const related = await listRelatedPublishedProducts(
    product.id,
    product.category.id,
    4
  );

  const jsonLd = buildProductJsonLd(product);

  return (
    <section className="min-h-[75vh] bg-ivory py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Container>
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8 text-xs text-stone-500">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-obsidian">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/shop" className="hover:text-obsidian">
                Shop
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href={`/collections/${product.category.slug}`}
                className="hover:text-obsidian"
              >
                {product.category.name}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-obsidian">{product.title}</li>
          </ol>
        </nav>

        <LiveProductDetailClient product={product} />

        {/* Related Active Products */}
        {related.length > 0 && (
          <div className="mt-16 border-t border-stone-200 pt-12">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
                  Complete the Look
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-semibold text-obsidian sm:text-3xl">
                  You May Also Love
                </h2>
              </div>
              <Link
                href={`/collections/${product.category.slug}`}
                className="text-xs font-semibold text-obsidian underline hover:text-champagne"
              >
                View All {product.category.name}
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {related.map((item) => (
                <LiveProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
