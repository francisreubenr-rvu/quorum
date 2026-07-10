import type { Metadata } from "next";
import { EB_Garamond } from "next/font/google";
import "./globals.css";

const ebGaramond = EB_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quorum — a board that argues back",
  description: "Multi-agent AI deliberation. The board tells you what you need to hear, not what you want to hear.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ebGaramond.variable} h-full antialiased`}
      style={{ ['--font-sans' as string]: "Georgia, 'Iowan Old Style', 'Times New Roman', serif" }}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
