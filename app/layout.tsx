import type { Metadata } from "next";
import "../styles/globals.css";
import Navigation from "@/components/Navigation";
import { db } from "@/lib/instantdb";

export const metadata: Metadata = {
  title: "Meme Generator",
  description: "Create and share hilarious memes",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-wrapper">
          <Navigation />
          {children}
        </div>
      </body>
    </html>
  );
}

