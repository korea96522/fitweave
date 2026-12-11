import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { StudioProvider } from "@/components/StudioProvider";

export const metadata: Metadata = {
  title: "FitWeave — see the whole look, on you",
  description:
    "Compose a complete outfit on your own photo, one garment at a time, with Clothsy AI virtual try-on. Styling, layered try-on chains, size guidance and a wardrobe you actually wear.",
  applicationName: "FitWeave",
  openGraph: {
    title: "FitWeave — see the whole look, on you",
    description:
      "An AI styling studio built on the Clothsy AI try-on API: outfit composition, chained try-ons, fit guidance.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <StudioProvider>
          <Nav />
          {children}
          <footer className="mt-24 border-t border-line">
            <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-5 py-8 text-[11.5px] text-muted md:flex-row md:items-center md:justify-between md:px-8">
              <p>
                FitWeave · built for HackTheFashion Global &apos;26 with the Clothsy AI try-on API.
              </p>
              <p>
                Every try-on image is AI-generated and labelled in its metadata. Fit, colour and drape
                may differ from the real garment.
              </p>
            </div>
          </footer>
        </StudioProvider>
      </body>
    </html>
  );
}
