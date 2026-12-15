import "./globals.css";
import Providers from "./providers";
export const metadata = { title: "X Clone" };
// Sets up the root document, global styles, and shared client-side providers.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
