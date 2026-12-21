export type Section =
  | "Overview"
  | "Product catalogue"
  | "Room calculator"
  | "System selector"
  | "Compare models"
  | "Compatibility"
  | "Model code management"
  | "Data review"
  | "Workbook import"
  | "Evidence management";

export const navigation: readonly { section: Section; icon: string }[] = [
  { section: "Overview", icon: "⌂" },
  { section: "Product catalogue", icon: "▦" },
  { section: "Room calculator", icon: "▣" },
  { section: "System selector", icon: "⚙" },
  { section: "Compare models", icon: "⇄" },
  { section: "Compatibility", icon: "⌁" },
  { section: "Model code management", icon: "⌗" },
  { section: "Data review", icon: "◉" },
  { section: "Workbook import", icon: "⇧" },
  { section: "Evidence management", icon: "⌕" },
];
