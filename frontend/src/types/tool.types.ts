import { ComponentType } from "react";

export type ToolCategory =
  | "Image Tools"
  | "Document Tools"
  | "Video Tools"
  | "Developer Tools"
  | "SEO Tools"
  | "Text Tools"
  | "Calculators";

export interface Tool {
  name: string;
  slug: string;
  description: string;
  category: ToolCategory;
  component: ComponentType<any>;
  icon?: string;
  isPremium?: boolean;
  /** "server" when files are uploaded to the backend; default is in-browser processing */
  processing?: "server";
}
