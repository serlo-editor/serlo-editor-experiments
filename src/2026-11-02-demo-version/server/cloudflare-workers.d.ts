// Load the worker module without merging HTMLRewriter's Element into the editor's DOM types.
declare module "cloudflare:workers" {
  import { CloudflareWorkersModule } from "@cloudflare/workers-types"
  export = CloudflareWorkersModule
}
