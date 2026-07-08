import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/context/WalletContext";
import { Navbar } from "@/components/Navbar";
import { Toaster } from "@/components/ui/Toaster";

export const metadata: Metadata = {
  title: "Span — Infrastructure Evidence Protocol on GenLayer",
  description:
    "Submit road damage, bridge concerns, utility outages, public works updates, PDFs, images, and milestone claims. Span uses GenLayer consensus to classify risk, urgency, evidence quality, and next action.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <Navbar />
          <main className="min-h-screen pt-16">{children}</main>
          <Toaster />
        </WalletProvider>
      </body>
    </html>
  );
}
