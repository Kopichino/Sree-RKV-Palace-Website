import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/noto-sans-tamil/tamil-400.css";
import "@fontsource/noto-serif-tamil/tamil-400.css";
import "./globals.css";
import "./experience.css";
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
