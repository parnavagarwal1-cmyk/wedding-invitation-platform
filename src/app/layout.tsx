import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Abhimanyu Thakur weds Naina Jaswal — Wedding Invitation",
  description:
    "With immense joy and love, join us from 23rd to 26th January 2027 in Hoshiarpur, Punjab.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
