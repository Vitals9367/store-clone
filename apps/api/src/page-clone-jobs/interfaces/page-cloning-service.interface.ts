export interface IPageCloningService {
  clone(url: string): Promise<{ pageCloneId: string }>;
}
