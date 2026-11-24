import { Hero } from "@/components/hero";
import { Catalog } from "@/components/catalog";
import { HowItWorks, About } from "@/components/info-sections";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 60;

export default async function Home() {
  const { products, categories } = await getCatalog();
  return (
    <>
      <Hero />
      <Catalog products={products} categories={categories} />
      <HowItWorks />
      <About />
    </>
  );
}
