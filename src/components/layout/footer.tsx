import { Globe, Mail, ChevronDown } from "lucide-react";

type LinkGroup = {
  title: string;
  columns: string[][];
};

const LINK_GROUPS: LinkGroup[] = [
  {
    title: "Our company",
    columns: [
      ["About FedEx", "Our portfolio", "Investor relations", "Careers"],
      ["FedEx blog", "Corporate responsibility", "Newsroom", "Contact us"],
    ],
  },
  {
    title: "More from FedEx",
    columns: [
      ["FedEx Compatible", "FedEx Developer Portal", "FedEx Logistics", "ShopRunner"],
    ],
  },
];

// Inline brand-mark SVGs (simple, monochrome, currentColor)
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const PinterestIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
  </svg>
);

const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.1z" />
  </svg>
);

const SOCIAL_ICONS = [
  { label: "Email", Icon: () => <Mail className="h-4 w-4" /> },
  { label: "Facebook", Icon: FacebookIcon },
  { label: "X", Icon: XIcon },
  { label: "Instagram", Icon: InstagramIcon },
  { label: "LinkedIn", Icon: LinkedInIcon },
  { label: "YouTube", Icon: YouTubeIcon },
  { label: "Pinterest", Icon: PinterestIcon },
  { label: "TikTok", Icon: TikTokIcon },
];

export function Footer() {
  return (
    <footer className="w-full mt-8">
      {/* Main section - white background */}
      <div className="bg-white border-t border-surface-border">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            {/* Our company (2 sub-columns) */}
            <div className="md:col-span-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mb-4">
                Our company
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {LINK_GROUPS[0].columns.map((col, i) => (
                  <ul key={i} className="space-y-3">
                    {col.map((link) => (
                      <li key={link}>
                        <button className="text-sm text-text-secondary hover:text-text-primary hover:underline text-left">
                          {link}
                        </button>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>

            {/* More from FedEx */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mb-4">
                More from FedEx
              </h3>
              <ul className="space-y-3">
                {LINK_GROUPS[1].columns[0].map((link) => (
                  <li key={link}>
                    <button className="text-sm text-text-secondary hover:text-text-primary hover:underline text-left">
                      {link}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Language */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mb-4">
                Language
              </h3>
              <button className="inline-flex items-center gap-2 text-sm text-text-primary mb-4">
                <Globe className="h-4 w-4" />
                United States
              </button>
              <div>
                <label className="text-sm text-text-primary font-medium block mb-1.5">
                  Language
                </label>
                <button className="w-full inline-flex items-center justify-between rounded-md border border-surface-border bg-white px-3 py-2 text-sm text-text-secondary">
                  English
                  <ChevronDown className="h-4 w-4 opacity-60" />
                </button>
              </div>
            </div>
          </div>

          {/* Follow FedEx row */}
          <div className="mt-10 pt-8 border-t border-surface-border flex flex-wrap items-center gap-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mr-2">
              Follow FedEx
            </span>
            <div className="flex items-center gap-2">
              {SOCIAL_ICONS.map(({ label, Icon }) => (
                <button
                  key={label}
                  aria-label={label}
                  className="h-9 w-9 rounded-full border border-text-secondary/40 flex items-center justify-center text-text-primary hover:border-fedex-purple hover:text-fedex-purple transition-colors"
                >
                  <Icon />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom purple strip */}
      <div className="bg-fedex-purple text-text-inverse">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-xs text-white/90">© FedEx 1995–2024</p>
          <div className="flex items-center gap-x-6 gap-y-2 flex-wrap justify-center">
            <button className="text-xs text-white/90 hover:text-white hover:underline">
              Site Map
            </button>
            <span className="text-white/30">|</span>
            <button className="text-xs text-white/90 hover:text-white hover:underline">
              Terms of Use
            </button>
            <span className="text-white/30">|</span>
            <button className="text-xs text-white/90 hover:text-white hover:underline">
              Privacy & Security
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
