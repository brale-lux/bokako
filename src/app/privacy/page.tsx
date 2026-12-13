import type { Metadata } from "next";
import { PolicyPage, type PolicySection } from "@/components/policy-page";
import { field, operator, privacyReady } from "@/data/site";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

const name = field(operator.name, "your name");
const email = field(operator.email, "contact email");
const country = field(operator.country, "country");

const sections: PolicySection[] = [
  {
    heading: "Who is responsible for your data",
    body: [
      `The controller of personal data processed on bokako.com is ${name}, ${country}${operator.address ? `, ${operator.address}` : ""} ("Bokako", "we").`,
      `Contact us about privacy at ${email}.`,
    ],
  },
  {
    heading: "Browsing without an account",
    body: [
      "You can browse the site without an account. We do not run advertising or analytics cookies.",
      "Our hosting provider (Vercel) processes technical data such as your IP address, browser type and the pages requested in server logs, to deliver and protect the site.",
      "If you mark products as favourites, the choice is stored only in your own browser and is not sent to us. Text you type in the search box is used in your browser to filter products.",
    ],
  },
  {
    heading: "Your account",
    body: [
      "You need an account to buy and download products. You can create one with an email address and password, or sign in with Google.",
      "We store your email address and an account identifier. Passwords are stored only in hashed form by our authentication provider (Supabase), which also keeps technical sign-in records such as time, IP address and browser type.",
      "If you sign in with Google, Google shares your name, email address, profile picture and account identifier with our authentication provider. We do not receive your Google password.",
      "Signing in sets cookies that are strictly necessary to keep you signed in.",
    ],
  },
  {
    heading: "Purchases and downloads",
    body: [
      "Payments are made on a checkout page operated by Stripe. You enter your payment and billing details there; we never receive or store your full card or bank details. We pass Stripe your email address so it can process your order, and Stripe sets its own cookies on its pages. See Stripe's privacy policy at https://stripe.com/privacy.",
      "We keep a record of your orders: product, price, tax, date, payment status, Stripe reference numbers and a link to your receipt.",
      "We record which file you downloaded and when, and when you started a checkout, to provide the service and to limit abuse.",
    ],
  },
  {
    heading: "Why we process data and on what legal basis",
    body: ["Where the EU or UK GDPR applies, we rely on:"],
    list: [
      "Performing our contract with you (your account, your purchases and downloads): Art. 6(1)(b) GDPR.",
      "Legal obligations such as bookkeeping and tax records: Art. 6(1)(c) GDPR.",
      "Our legitimate interests in keeping the site secure, preventing abuse and answering your messages: Art. 6(1)(f) GDPR.",
    ],
  },
  {
    heading: "Who receives your data",
    body: [
      "We use these providers to run the site: Vercel (hosting), Supabase (database, sign-in, file storage and account emails), Stripe (payments), Resend (order emails) and, if you choose it, Google (sign-in). We may also share records with an accountant or tax adviser, or with authorities where the law requires it. We do not sell personal data.",
      "Some providers are based in, or may access data from, countries outside the European Economic Area, such as the United States. Those transfers rely on safeguards such as the EU–US Data Privacy Framework or Standard Contractual Clauses.",
    ],
  },
  {
    heading: "How long we keep data",
    body: [
      "We keep your account, and the records linked to it, until you ask us to delete it. Order records are kept for as long as tax and accounting law requires, even after an account is deleted. Server logs are kept by our providers for a limited period.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      `You can ask for access to your data, correction, deletion, restriction or a portable copy, and you can object to processing based on our legitimate interests. To delete your account or use another right, email ${email}. We respond within one month.`,
      "You also have the right to complain to a data protection authority, in particular in the country where you live or work.",
    ],
  },
  {
    heading: "Children",
    body: ["The site is not directed at children under 16, and we do not knowingly collect their data."],
  },
  {
    heading: "Changes to this policy",
    body: ["We may update this policy when our practices change. The date at the top shows the latest version."],
  },
];

export default function Privacy() {
  return (
    <PolicyPage
      title="Privacy Policy"
      intro="This policy explains what personal data Bokako processes when you use bokako.com, and what rights you have."
      sections={sections}
      published={privacyReady}
    />
  );
}
