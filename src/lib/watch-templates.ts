export interface WatchTemplateInput {
  name: string;
  category: string;
  keywords: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
}

export interface WatchTemplate {
  id: string;
  title: string;
  description: string;
  icon: "smartphone" | "car" | "home" | "gamepad" | "laptop" | "settings";
  watch?: WatchTemplateInput;
  href?: string;
}

export const WATCH_TEMPLATES: WatchTemplate[] = [
  {
    id: "phone",
    title: "Mobil do 400 €",
    description: "iPhone a smartfóny",
    icon: "smartphone",
    watch: {
      name: "Mobil do 400 €",
      category: "mo",
      keywords: ["iphone"],
      maxPrice: 400,
    },
  },
  {
    id: "car",
    title: "Auto do 8 000 €",
    description: "Ojazdené autá",
    icon: "car",
    watch: {
      name: "Auto do 8 000 €",
      category: "au",
      keywords: [],
      maxPrice: 8000,
    },
  },
  {
    id: "rent",
    title: "Prenájom bytu",
    description: "Reality — prenájom",
    icon: "home",
    watch: {
      name: "Prenájom bytu",
      category: "re",
      keywords: ["prenájom", "byt"],
    },
  },
  {
    id: "console",
    title: "Herná konzola",
    description: "PS5, Xbox, Nintendo",
    icon: "gamepad",
    watch: {
      name: "Herná konzola",
      category: "pc",
      keywords: ["ps5", "xbox", "nintendo"],
    },
  },
  {
    id: "laptop",
    title: "Notebook do 600 €",
    description: "Laptop na školu alebo prácu",
    icon: "laptop",
    watch: {
      name: "Notebook do 600 €",
      category: "pc",
      keywords: ["notebook", "laptop"],
      maxPrice: 600,
    },
  },
  {
    id: "custom",
    title: "Vlastné nastavenie",
    description: "Pokročilé filtre a kategórie",
    icon: "settings",
    href: "/watches/new",
  },
];
