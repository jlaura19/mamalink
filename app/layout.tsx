import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MamaLink for CHPs",
  description: "MamaLink community health promoter worklist",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
