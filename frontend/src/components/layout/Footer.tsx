import Image from "next/image";
import Link from "next/link";

const primaryLinks = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "About", href: "/#about" },
  { label: "All Tools", href: "/tools/" },
  { label: "हिंदी टूल्स", href: "/hi/" },
  { label: "Privacy", href: "/privacy-policy/" },
];

// Social profiles are configured via env so the footer never links to placeholder pages.
const socialLinks = [
  { label: "Facebook", href: process.env.NEXT_PUBLIC_FACEBOOK_URL, external: true },
  { label: "Instagram", href: process.env.NEXT_PUBLIC_INSTAGRAM_URL, external: true },
  { label: "X / Twitter", href: process.env.NEXT_PUBLIC_TWITTER_URL, external: true },
  { label: "Website", href: "https://senevon.in", external: true },
].filter((item): item is { label: string; href: string; external: boolean } => Boolean(item.href));

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="brand-footer">
      <div className="brand-footer__topline">
        {/* <a
          href="https://senevon.in"
          target="_blank"
          rel="noreferrer"
          className="brand-footer__site-link"
        >
          senevon.in
        </a> */}
      </div>

      <div className="brand-footer__content">
        <div className="brand-footer__hero">
          <div className="brand-footer__wordmark-wrap">
            <h2 className="brand-footer__wordmark">TOOLMITRA</h2>
          </div>
          {/* <p className="brand-footer__tagline">A product of Senevon INC</p> */}
        </div>

        <div className="brand-footer__nav-shell">
          <div className="brand-footer__nav-grid">
            <div className="brand-footer__column">
              <nav className="brand-footer__links" aria-label="Footer navigation">
                {primaryLinks.map((item) => (
                  <Link key={item.label} href={item.href} className="brand-footer__link">
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="brand-footer__column">
              <p className="brand-footer__heading">Social</p>
              <div className="brand-footer__social-wrap">
                <nav className="brand-footer__links" aria-label="Social links">
                  {socialLinks.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      className="brand-footer__link"
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noreferrer" : undefined}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </div>
            </div>
          </div>

          <div className="brand-footer__logo-lockup" aria-hidden>
            <Image
              src="/logo/logo-black.png"
              alt=""
              width={3264}
              height={3264}
              className="brand-footer__logo-mark"
            />
          </div>
        </div>
      </div>

      <div className="brand-footer__bottomline">
        All rights reserved @Toolmitra {year}
      </div>
    </footer>
  );
}
