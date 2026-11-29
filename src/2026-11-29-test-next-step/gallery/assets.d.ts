declare module "virtual:story-registry" {
  export const modules: { file: string; exports: Record<string, unknown> }[]
}

declare module "*.css"

declare module "*.module.css" {
  const styles: Record<string, string>
  export default styles
}
