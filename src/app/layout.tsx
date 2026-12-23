import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MerchPulse — E-commerce financial intelligence",
  description: "Your e-commerce finances, finally in focus.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
