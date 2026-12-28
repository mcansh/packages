import { index, route } from "@react-router/dev/routes"
import type { RouteConfig } from "@react-router/dev/routes"

export default [
  index("routes/_index.tsx"),
  route("page/:id", "routes/page.$id.tsx"),
] satisfies RouteConfig
