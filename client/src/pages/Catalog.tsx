import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { ChevronLeft } from "lucide-react";

export default function Catalog() {
  const [location] = useLocation();
  const params = new URLSearchParams(location.split("?")[1]);
  const categorySlug = params.get("category");

  const { data: categories } = trpc.categories.list.useQuery();
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);

  const selectedCategory = useMemo(() => {
    return categories?.find((c) => c.slug === categorySlug);
  }, [categories, categorySlug]);

  const { data: products } = trpc.products.list.useQuery({
    categoryId: selectedCategory?.id,
    limit,
    offset,
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border">
        <div className="container py-8">
          <Link href="/">
            <a className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
              <ChevronLeft className="w-4 h-4" />
              Back to Home
            </a>
          </Link>
          <h1 className="text-4xl font-bold">
            {selectedCategory ? selectedCategory.name : "All Products"}
          </h1>
        </div>
      </div>

      <div className="container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-20">
              <h3 className="font-semibold mb-4">Categories</h3>
              <div className="space-y-2">
                <Link href="/catalog">
                  <a className={`block text-sm py-2 px-3 rounded transition-colors ${
                    !categorySlug
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-card"
                  }`}>
                    All Products
                  </a>
                </Link>
                {categories?.map((cat) => (
                  <Link key={cat.id} href={`/catalog?category=${cat.slug}`}>
                    <a className={`block text-sm py-2 px-3 rounded transition-colors ${
                      categorySlug === cat.slug
                        ? "bg-accent text-accent-foreground"
                        : "hover:bg-card"
                    }`}>
                      {cat.name}
                    </a>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products?.map((product) => {
                const images = product.images ? JSON.parse(product.images) : [];
                return (
                  <Link key={product.id} href={`/product/${product.slug}`}>
                    <a className="group">
                      <div className="relative overflow-hidden bg-card rounded-lg aspect-square mb-4 border border-border">
                        {images[0] ? (
                          <img
                            src={images[0]}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                            No image
                          </div>
                        )}
                      </div>
                      <h3 className="text-base font-semibold mb-2 group-hover:text-accent transition-colors line-clamp-2">
                        {product.name}
                      </h3>
                      {product.price && (
                        <p className="text-sm text-muted-foreground">{product.price}</p>
                      )}
                      {product.sku && (
                        <p className="text-xs text-muted-foreground/60 mt-1">SKU: {product.sku}</p>
                      )}
                    </a>
                  </Link>
                );
              })}
            </div>

            {products && products.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No products found</p>
              </div>
            )}

            {/* Load More */}
            {products && products.length >= limit && (
              <div className="flex justify-center mt-12">
                <Button
                  variant="outline"
                  onClick={() => setOffset(offset + limit)}
                >
                  Load More
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
