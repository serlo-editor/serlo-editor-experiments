declare module "virtual:story-registry" {
  export const modules: { file: string; exports: Record<string, unknown> }[]
}
