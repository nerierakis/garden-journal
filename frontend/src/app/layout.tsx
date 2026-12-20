import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "庭しごと帖",
  description: "植物ごとの育て方や作業の予定、日々の成長を記録する栽培日誌です。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
