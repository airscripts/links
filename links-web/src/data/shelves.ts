import type { Sign } from "../world/signs";

export interface Entry {
  name: string;
  /** A few words that fit in one line of a phone. */
  text: string;
  /** Nothing for the email, whose address is in no page. */
  url?: string;
  /** Whether it is a profile of the owner, rather than something they made. */
  isProfile?: boolean;
}

/** One kind of links, with a page of its own to share. */
export interface Shelf {
  slug: string;
  name: string;
  text: string;
  sign: Sign;
  /** What the picture beside a shared link says to people who cannot see it. */
  picture: string;
  entries: readonly Entry[];
}

/** Five of them, so that with the website the home page has six tiles and no hole. */
export const shelves: readonly Shelf[] = [
  {
    slug: "projects",
    name: "Projects",
    text: "What I build in the open.",
    sign: "gears",
    picture: "Projects. What I build in the open. Pyro walks through a valley at sunrise.",
    entries: [
      { name: "Krabb", text: "An agent OS you host yourself", url: "https://krabb.sh" },
      {
        name: "Keela",
        text: "The language to ship AI agents",
        url: "https://github.com/krabblab/keela",
      },
      {
        name: "Awesome Steam Deck",
        text: "The best for your Steam Deck",
        url: "https://github.com/airscripts/awesome-steam-deck",
      },
      {
        name: "Agentskill",
        text: "Playbooks for coding agents",
        url: "https://github.com/airscripts/agentskill",
      },
      {
        name: "Gitfleet",
        text: "All repositories as one fleet",
        url: "https://gitfleet.airscript.it",
      },
      { name: "LGTM", text: "A dinosaur for code reviews", url: "https://lgtm.airscript.it" },
      { name: "Pyro Run", text: "Save the last egg", url: "https://www.airscript.it/game/" },
    ],
  },
  {
    slug: "social",
    name: "Social",
    text: "Where I hang out.",
    sign: "talk",
    picture: "Social. Where I hang out. Pyro walks through a valley at sunrise.",
    entries: [
      {
        name: "GitHub",
        text: "@airscripts",
        url: "https://github.com/airscripts",
        isProfile: true,
      },
      {
        name: "LinkedIn",
        text: "@airscript",
        url: "https://www.linkedin.com/in/airscript",
        isProfile: true,
      },
      { name: "X", text: "@airscript", url: "https://x.com/airscript", isProfile: true },
      {
        name: "Reddit",
        text: "u/airscripts",
        url: "https://www.reddit.com/user/airscripts",
        isProfile: true,
      },
      {
        name: "Hacker News",
        text: "Airscript",
        url: "https://news.ycombinator.com/user?id=Airscript",
        isProfile: true,
      },
    ],
  },
  {
    slug: "writing",
    name: "Writing",
    text: "What I learn, written down.",
    sign: "feather",
    picture: "Writing. What I learn, written down. Pyro walks through a valley at sunrise.",
    entries: [
      { name: "Blog", text: "blog.airscript.it", url: "https://blog.airscript.it" },
      { name: "dev.to", text: "@airscript", url: "https://dev.to/airscript", isProfile: true },
    ],
  },
  {
    slug: "contact",
    name: "Contact",
    text: "Ideas, advice, or a hello.",
    sign: "letter",
    picture: "Contact. Ideas, advice, or a hello. Pyro walks through a valley at sunrise.",
    entries: [
      { name: "Email", text: "Opens your mail app" },
      { name: "Telegram", text: "@airscript", url: "https://t.me/airscript", isProfile: true },
      {
        name: "LinkedIn",
        text: "@airscript",
        url: "https://www.linkedin.com/in/airscript",
        isProfile: true,
      },
    ],
  },
  {
    slug: "support",
    name: "Support",
    text: "Keep Pyro fed.",
    sign: "heart",
    picture: "Support. Keep Pyro fed. Pyro walks through a valley at sunrise.",
    entries: [
      {
        name: "GitHub Sponsors",
        text: "Once, or every month",
        url: "https://github.com/sponsors/airscripts",
      },
      { name: "Ko-fi", text: "Buy me a coffee", url: "https://ko-fi.com/airscript" },
    ],
  },
];
