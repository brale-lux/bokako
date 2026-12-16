import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice, getCategory, isPurchasable } from "@/data/products";
import { getCatalog, getProductBySlug } from "@/lib/catalog";
import { startCheckout } from "@/app/checkout/actions";
import { ProductCover } from "@/components/product-cover";
import { siteUrl } from "@/lib/site-url";
import { CONSENT_VERSION, consentText } from "@/lib/consent";
import { legalReady } from "@/data/site";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return {
    title: product.title,
    description: product.shortDescription,
    alternates: { canonical: `/products/${product.slug}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const price = formatPrice(product);
  const purchasable = isPurchasable(product);

  // Structured data only for genuinely purchasable products.
  const jsonLd = purchasable
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.title,
        description: product.shortDescription,
        ...(product.priceEUR != null && {
          offers: { "@type": "Offer", price: product.priceEUR, priceCurrency: "EUR", url: `${siteUrl()}/products/${product.slug}` },
        }),
      }
    : null;

  return (
    <article className="px-5 py-12 sm:px-10">
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      )}
      <div className="mx-auto max-w-[1100px]">
        <Link href="/#catalog" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          ← All products
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-card shadow-soft">
            <ProductCover product={product} priority />
          </div>

          <div>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold ring-1 ring-navy/10">
              {getCategory(product.category).label}
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight">{product.title}</h1>
            <p className="mt-4 leading-relaxed text-ink-soft">{product.fullDescription}</p>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="font-bold">Format</dt>
                <dd className="text-ink-soft">{product.fileFormat}</dd>
              </div>
              {price && (
                <div>
                  <dt className="font-bold">Price</dt>
                  <dd className="text-ink-soft">{price}</dd>
                </div>
              )}
            </dl>

            {product.demoVideoUrl && (
              <a
                href={product.demoVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-11 items-center font-bold underline underline-offset-4"
              >
                Watch the video on YouTube
              </a>
            )}

            <div className="mt-8">
              {purchasable && product.buyable ? (
                <form action={startCheckout.bind(null, product.id)}>
                  <label className="mb-4 flex max-w-md items-start gap-3 text-sm">
                    <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0 accent-navy" />
                    <span>{consentText(CONSENT_VERSION)}</span>
                  </label>
                  <button type="submit" className="min-h-12 rounded-full bg-lime px-8 font-bold shadow-glow transition hover:-translate-y-0.5">
                    Buy Now
                  </button>
                  <p className="mt-3 text-sm text-ink-soft">
                    Secure payment by Stripe. You&apos;ll need to sign in first.
                    {process.env.STRIPE_TAX_ENABLED === "true" && " Any applicable tax is shown at checkout."}
                    {legalReady && <> <Link href="/refunds" className="underline">Refund &amp; Download Policy</Link></>}
                  </p>
                </form>
              ) : purchasable ? (
                <a
                  href={product.checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center rounded-full bg-lime px-8 font-bold shadow-glow transition hover:-translate-y-0.5"
                >
                  Buy Now
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="min-h-12 cursor-not-allowed rounded-full bg-navy/10 px-8 font-bold text-navy/50"
                >
                  Coming soon
                </button>
              )}
            </div>
          </div>
        </div>

        <section aria-labelledby="features" className="mt-14">
          <h2 id="features" className="text-2xl font-extrabold">What&apos;s included</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {product.features.map((f) => (
              <li key={f} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">{f}</li>
            ))}
          </ul>
        </section>

        {(product.supportedExcel || product.taxNote || product.licenseTerms) && (
          <section aria-labelledby="details" className="mt-14">
            <h2 id="details" className="text-2xl font-extrabold">Details</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              {product.supportedExcel && (
                <div><dt className="font-bold">Supported Excel versions</dt><dd className="text-ink-soft">{product.supportedExcel}</dd></div>
              )}
              {product.taxNote && (
                <div><dt className="font-bold">Tax</dt><dd className="text-ink-soft">{product.taxNote}</dd></div>
              )}
              {product.licenseTerms && (
                <div><dt className="font-bold">License</dt><dd className="text-ink-soft">{product.licenseTerms}</dd></div>
              )}
            </dl>
          </section>
        )}

        {product.faqs && product.faqs.length > 0 && (
          <section aria-labelledby="faq" className="mt-14">
            <h2 id="faq" className="text-2xl font-extrabold">FAQ</h2>
            <div className="mt-4 space-y-3">
              {product.faqs.map((f) => (
                <details key={f.q} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-navy/5">
                  <summary className="min-h-11 cursor-pointer font-bold">{f.q}</summary>
                  <p className="mt-2 text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="shots" className="mt-14">
          <h2 id="shots" className="text-2xl font-extrabold">Screenshots</h2>
          {product.screenshots.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {product.screenshots.map((src, i) => (
                <Image key={src} src={src} alt={`${product.title} screenshot ${i + 1}`} width={1000} height={625} loading="lazy" className="rounded-2xl shadow-soft" />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-ink-soft">Screenshots will be added soon.</p>
          )}
        </section>
      </div>
    </article>
  );
}
