import type { Metadata } from "next";
import "./globals.css";
import { UserProgressProvider } from "@/context/UserProgressContext";

export const metadata: Metadata = {
  title: "vibecheck — prompt engineering & coding literacy",
  description:
    "A calm, keyboard-first course from absolute zero to senior AI analyst. Learn prompt engineering and coding literacy offline, at your own pace.",
};

const themeScript = `
(function() {
  try {
    var stored = JSON.parse(localStorage.getItem('vibecheck:progress:v1') || 'null');
    var theme = (stored && stored.theme) || localStorage.getItem('vibecheck:theme') || 'dark';
    if (theme !== 'light') document.documentElement.classList.add('dark');
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <UserProgressProvider>{children}</UserProgressProvider>
      </body>
    </html>
  );
}
