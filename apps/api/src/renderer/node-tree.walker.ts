import type { NodeTree, TreeNode } from "@api/scraper/dto/node-tree.dto";

export abstract class NodeTreeWalker<T> {
  protected abstract visitElement(node: TreeNode, children: T[]): T;
  protected abstract visitText(node: TreeNode): T;
  protected abstract visitRaw(node: TreeNode): T;

  walk(doc: NodeTree, node: TreeNode = doc.root): T {
    if (node.kind === "text") return this.visitText(node);
    if (node.rawHtml !== undefined) return this.visitRaw(node);
    const children = (node.children ?? []).map((c) => this.walk(doc, c));
    return this.visitElement(node, children);
  }

  protected empty(): T {
    return "" as unknown as T;
  }
}
