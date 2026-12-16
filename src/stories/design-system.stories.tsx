import type { Meta, StoryObj } from "@storybook/nextjs-vite";

/**
 * Shows the semantic theme tokens used by shared application components.
 */
function TokenShowcase() {
  const tokens = [
    { name: "Canvas", className: "bg-bg" },
    { name: "Surface", className: "bg-surface" },
    { name: "Raised surface", className: "bg-surface-raised" },
    { name: "Brand", className: "bg-brand" },
    { name: "Danger", className: "bg-danger" },
  ];

  return (
    <main className="space-y-6 p-8">
      <header>
        <h1 className="text-3xl font-extrabold">Design system</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Locally owned Tailwind CSS 4 tokens and Radix interaction primitives.
          Use the Theme toolbar to compare dark and light color schemes.
        </p>
      </header>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tokens.map((token) => (
          <article
            key={token.name}
            className="flex items-center gap-3 rounded-card border border-line bg-surface-raised p-4 shadow-card"
          >
            <span
              aria-hidden="true"
              className={`size-10 rounded-control border border-line ${token.className}`}
            />
            <span>
              <span className="block font-bold">{token.name}</span>
              <span className="text-sm text-muted">{token.className}</span>
            </span>
          </article>
        ))}
      </section>
      <p className="text-sm text-muted">
        Shared buttons provide primary, solid, outline, and destructive
        variants. Confirmation flows use Radix Alert Dialog for accessible
        naming, keyboard interaction, and focus management.
      </p>
    </main>
  );
}

const meta = {
  title: "Design System/Tokens",
  component: TokenShowcase,
  parameters: {
    docs: {
      description: {
        component:
          "Semantic colors, radius, and shadow tokens are maintained in src/app/globals.css.",
      },
    },
  },
} satisfies Meta<typeof TokenShowcase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Overview: Story = {};
