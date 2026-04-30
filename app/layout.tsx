import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "南山環境教育成果電視牆",
  description: "展示南山地區空氣品質、全台 PM2.5 與一週天氣的校園電視牆網站"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
