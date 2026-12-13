import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/policy-page";
import { field, legalReady, operator } from "@/data/site";

export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };

const name = field(operator.name, "business name");
const email = field(operator.email, "contact email");
const country = field(operator.country, "country");

const sections: PolicySection[] = [
  {
    heading: "Who we are",
    body: [
      `bokako.com is operated by ${name}, ${field(operator.address, "postal address")}, ${country}, ${field(operator.registration, "business or VAT number")} ("Bokako", "we"). Contact: ${email}.`,
      "By using this site or buying a product you agree to these terms.",
    ],
  },
  {
    heading: "What we sell",
    body: [
      "Bokako sells digital products: Excel templates and calculators that you download as files. No physical goods are shipped. Each product page describes the product, its file format and what you need to use it. Products marked as coming soon cannot be bought.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You need an account to buy and download. Give a correct email address, keep your sign-in details to yourself and tell us if you think someone else is using your account. We may suspend an account that is used to break these terms.",
    ],
  },
  {
    heading: "Ordering and payment",
    body: [
      "You pay on a checkout page operated by Stripe. Prices are shown in euro. The total, including any tax, is shown before you pay. The contract is concluded when your payment is confirmed. Downloadable products are not refundable, except as set out in our Refund & Download Policy.",
    ],
  },
  {
    heading: "Delivery",
    body: [
      "After your payment is confirmed, the file is available under Downloads in your account, normally within a few minutes. With delayed payment methods it becomes available once the payment has succeeded. Download links expire shortly after they are created, and the number of downloads per hour is limited to prevent abuse. We may offer updated versions of a product in your account.",
    ],
  },
  {
    heading: "Licence to use the products",
    body: ["When you buy a product you receive a non-exclusive, non-transferable, non-sublicensable licence:"],
    list: [
      "You may use it on your own devices for your personal or internal business purposes.",
      "You may edit the file to fit your own data.",
      "You may not resell, share, publish, upload or distribute the product or any copy of it, in whole or in part, including in modified form, or offer it as a template of your own.",
      "You may not remove copyright or branding notices.",
    ],
  },
  {
    heading: "Intellectual property",
    body: [
      "All content on this site and in the products, including text, formulas, design and the Bokako name and logo, belongs to Bokako or its licensors. Buying a product does not transfer ownership of any of it.",
    ],
  },
  {
    heading: "No professional advice",
    body: [
      "Our templates and calculators are general planning aids. Results depend on the data and assumptions you enter and on your version of Excel. They are estimates, not guarantees.",
      "Nothing on this site or in our products is financial, investment, tax, legal, engineering, health or medical advice, or a recommendation to enter into any contract, purchase, installation or bet. The Betting Tracker only records and analyses your own data and does not predict outcomes or encourage gambling.",
    ],
  },
  {
    heading: "Warranty and liability",
    body: [
      "We take care to build accurate products, but we cannot promise that they are error-free or suitable for your particular purpose. To the extent permitted by law, we are not liable for indirect or consequential loss, loss of profit, or decisions you make based on the results, and our total liability for any claim relating to a product is limited to the price you paid for it.",
      "Nothing in these terms excludes or limits liability that cannot be excluded by law, including liability for intent or gross negligence, injury to life, body or health, and your statutory rights as a consumer, including the legal guarantee for faulty or not-as-described digital content.",
    ],
  },
  {
    heading: "Acceptable use of the site",
    body: ["Do not try to disrupt the site, gain unauthorised access, scrape it at scale or use it unlawfully."],
  },
  {
    heading: "Changes",
    body: ["We may update these terms. The version published when you buy applies to that purchase."],
  },
  {
    heading: "Governing law and disputes",
    body: [
      `These terms are governed by the laws of ${country}, without depriving consumers of the mandatory consumer protection provisions of the country where they live. The courts of ${country} have jurisdiction, subject to any mandatory consumer right to sue or be sued where you live.`,
      `If something goes wrong, contact us first at ${email}.`,
    ],
  },
];

export default function Terms() {
  return (
    <PolicyPage
      title="Terms"
      intro="These terms govern your use of bokako.com and your purchases of Bokako digital products."
      sections={sections}
      published={legalReady}
    />
  );
}
