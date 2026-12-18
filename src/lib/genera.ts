/** Tree groups the explorer can filter by, keyed by the dataset's genus_name. */
export interface Genus {
  key: string;
  label: string;
  /** Short note shown under the map. */
  note: string;
}

export const ALL = "ALL";

export const GENERA: Genus[] = [
  { key: "ACER", label: "Maple", note: "The most planted street tree in Vancouver." },
  {
    key: "PRUNUS",
    label: "Cherry & plum",
    note: "Behind Vancouver's famous spring blossoms, mostly flowering in March and April.",
  },
  { key: "QUERCUS", label: "Oak", note: "Long-lived trees that grow into large canopies." },
  { key: "FRAXINUS", label: "Ash", note: "Common on older residential streets." },
  { key: "CARPINUS", label: "Hornbeam", note: "Compact and tough, popular in newer plantings." },
  { key: "TILIA", label: "Linden", note: "Fragrant flowers in early summer." },
  { key: "THUJA", label: "Cedar (Thuja)", note: "Evergreen; includes western redcedar." },
  { key: "FAGUS", label: "Beech", note: "Includes the copper beech found in older neighbourhoods." },
  { key: "MAGNOLIA", label: "Magnolia", note: "Large early-spring flowers." },
  { key: "MALUS", label: "Crabapple", note: "Spring blossom and small fruit in fall." },
];

export const GENUS_KEYS = GENERA.map((g) => g.key);

export function genusLabel(key: string): string {
  if (key === ALL) return "All trees";
  return GENERA.find((g) => g.key === key)?.label ?? titleCase(key);
}

export function titleCase(s: string): string {
  return s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
