import type { Metadata } from "next";
import React from "react";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with us.",
};

export default function ContactPage(): React.JSX.Element {
  return <ContactForm />;
}
