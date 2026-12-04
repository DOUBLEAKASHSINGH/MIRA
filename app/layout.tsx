import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MIRA | Contemporary Indian Apparel",
  description:
    "Accessible contemporary clothing designed, tailored, and crafted in our own facility.",
  keywords: ["MIRA", "contemporary fashion", "Indian apparel", "tailored linen", "D2C"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-mira-bronze selection:text-white">
        {children}
      </body>
    </html>
  );
}
