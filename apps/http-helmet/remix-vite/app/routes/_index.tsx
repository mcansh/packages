import type { MetaFunction } from "@remix-run/node";

export const meta: MetaFunction = () => {
  return [
    { title: "New Remix App" },
    { name: "description", content: "Welcome to Remix!" },
  ];
};

export default function Index() {
  return (
    <main>
      <h1>Remix Vite</h1>
      <p>This example demos @mcansh/http-helmet.</p>
    </main>
  );
}
