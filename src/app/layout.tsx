import type { Metadata } from "next";
import "./globals.css";
import Sprites from "../components/Sprites";
import Dialogs from "../components/Dialogs";
import Script from "next/script";

export const metadata: Metadata = {
  title: "ClassNotes Pro v3.1 - Managed Notes",
  description: "Enterprise-Grade Academic Note Management Solution",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
      </head>
      <body>
        <Sprites />
        <div id="cp-app">
          {children}
        </div>
        <Dialogs />
        <div className="cp-context-menu" id="cp-context-menu" style={{display: 'none'}}></div>
        <div id="cp-toast-container"></div>
        
        <Script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" strategy="beforeInteractive" />
        <Script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" strategy="beforeInteractive" />
        <Script src="https://cdn.jsdelivr.net/npm/markdown-it@14.1.0/dist/markdown-it.min.js" strategy="beforeInteractive" />
      </body>
    </html>
  );
}
