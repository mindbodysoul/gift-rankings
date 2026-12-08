export interface NavItem {
  label: string;
  href: string; // relative to BASE_URL, no leading slash
}

// Product-first nav for now (matches today's content). The master brief wants
// to test recipient-first/hybrid taxonomies later — swapping this array is all
// that changes when that happens; BaseLayout.astro just renders whatever's here.
export const primaryNav: NavItem[] = [
  { label: "Coffee Machines", href: "reviews/best-coffee-machines-uk" },
  { label: "Air Fryers", href: "reviews/best-air-fryers-uk" },
  { label: "Headphones", href: "reviews/best-headphones-uk" },
  { label: "Pizza Ovens", href: "reviews/best-pizza-ovens-uk" },
  { label: "Watches", href: "reviews/best-automatic-watches-uk" },
  { label: "Cookware", href: "reviews/best-cookware-sets-uk" },
  { label: "Hair Styling", href: "reviews/best-hair-styling-tools-uk" },
  { label: "Laptops", href: "reviews/best-laptops-uk" },
  { label: "Home Gym", href: "reviews/best-home-gym-equipment-uk" },
];
