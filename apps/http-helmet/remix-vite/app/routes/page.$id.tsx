import { useLoaderData } from "react-router"

export function loader({ params }: { params: { id?: string } }) {
  if (!params.id) throw Error("No id provided")
  return { id: params.id }
}

export default function Component() {
  let data = useLoaderData<typeof loader>()
  return <h1>Hello from Page {data.id}</h1>
}
