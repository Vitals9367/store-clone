import type { PageDocument, ElementOrTextNode } from "@api/cloner/models/PageDocument";

/**
 * Visitor traversal over a flat NodeId-keyed Node Tree (Visitor pattern).
 * Subclass and override visitElement / visitText / visitRaw.
 */
export abstract class NodeTreeWalker<T> {
  protected doc!: PageDocument;

  protected abstract visitElement(node: ElementOrTextNode, children: T[]): T;
  protected abstract visitText(node: ElementOrTextNode): T;
  protected abstract visitRaw(node: ElementOrTextNode): T;

  walk(doc: PageDocument, nodeId: string): T {
    this.doc = doc;
    return this.walkNode(nodeId);
  }

  private walkNode(id: string): T {
    const node = this.doc.nodes[id];
    if (!node) return this.empty();
    if (node.kind === "text") return this.visitText(node);
    if (node.rawHtml) return this.visitRaw(node);
    const children = (node.children ?? []).map((c) => this.walkNode(c));
    return this.visitElement(node, children);
  }

  protected empty(): T {
    return "" as unknown as T;
  }
}
