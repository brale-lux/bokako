import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/policy-page";
import { field, legalReady, operator } from "@/data/site";

export const metadata: Metadata = { title: "Refund & Download Policy", alternates: { canonical: "/refunds" } };

const email = field(operator.email, "contact email");

const sections: PolicySection[] = [
  {
    heading: "How you receive your product",
    body: [
      "All Bokako products are digital downloads. After your payment is confirmed, sign in and open Downloads in your account. Nothing is shipped, and you can download the file again from your account later.",
      `If your purchase does not appear, email ${email} from the address on your account.`,
    ],
  },
  {
    heading: "What you need",
    body: [
      "The required version of Microsoft Excel is stated on each product page. Other spreadsheet programs may open the files, but some formulas, formatting or charts may not work as intended. Please check before buying.",
    ],
  },
  {
    heading: "No refunds on digital downloads",
    body: [
      "We do not give refunds or exchanges for downloadable products, including for a change of mind, a product bought by mistake, or because your own software does not meet the requirements stated on the product page. Please read the product page before buying.",
      "The only exceptions are the ones the law gives you, described below.",
    ],
  },
  {
    heading: "Right of withdrawal (EU and UK consumers)",
    body: [
      "Consumers normally have 14 days to withdraw from a purchase made online. For digital content, you lose that right once you have expressly agreed to receive the content immediately, acknowledged that you thereby lose the right of withdrawal, and we have confirmed this to you.",
      `If any of these did not happen, you keep the right: email ${email} within 14 days of buying.`,
    ],
  },
  {
    heading: "Faulty or not-as-described products",
    body: [
      `If a file will not open, is corrupted or does not work as described on its product page, email ${email} with your order details and a short description (a screenshot helps). We will first try to fix the problem or send a corrected file. If we cannot, you are entitled to a refund as required by law.`,
    ],
  },
  {
    heading: "When a refund is due",
    body: [
      "A refund that the law requires is paid through Stripe to the payment method you used. Your bank may take several business days to show the money. After a full refund, access to the download is removed and you must stop using the file.",
      "Nothing in this policy limits your statutory rights as a consumer.",
    ],
  },
  {
    heading: "Contact",
    body: [`${field(operator.name, "business name")}, ${field(operator.address, "postal address")}, ${email}.`],
  },
];

export default function Refunds() {
  return (
    <PolicyPage
      title="Refund & Download Policy"
      intro="How downloads work. Downloadable products are not refundable, except where the law gives you that right."
      sections={sections}
      published={legalReady}
    />
  );
}
