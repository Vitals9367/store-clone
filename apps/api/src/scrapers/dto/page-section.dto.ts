export type SectionKind = "header" | "footer" | "navigation" | "content" | "system";

export interface PageSection {
  /** Full DOM id, e.g. "shopify-section-template--xxx__faq_Udk3h6" */
  id: string;
  /** Clean handle extracted from the id, e.g. "faq" */
  handle: string;
  /** Broad category */
  kind: SectionKind;
}
