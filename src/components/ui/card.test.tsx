import { createRef, type ComponentType, type RefAttributes, type HTMLAttributes } from "react";
import { render, screen } from "@/utils/test-utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

type Part = ComponentType<HTMLAttributes<HTMLElement> & RefAttributes<HTMLElement>>;

const parts: Array<{ name: string; Component: Part; tag: string; baseClass: string }> = [
  { name: "Card", Component: Card as Part, tag: "DIV", baseClass: "rounded-lg" },
  { name: "CardHeader", Component: CardHeader as Part, tag: "DIV", baseClass: "p-6" },
  { name: "CardTitle", Component: CardTitle as Part, tag: "H3", baseClass: "text-2xl" },
  { name: "CardDescription", Component: CardDescription as Part, tag: "P", baseClass: "text-muted-foreground" },
  { name: "CardContent", Component: CardContent as Part, tag: "DIV", baseClass: "pt-0" },
  { name: "CardFooter", Component: CardFooter as Part, tag: "DIV", baseClass: "flex" },
];

describe.each(parts)("$name", ({ name, Component, tag, baseClass }) => {
  it(`renders a ${tag.toLowerCase()} with its children and base classes`, () => {
    render(<Component data-testid={name}>content</Component>);
    const el = screen.getByTestId(name);
    expect(el.tagName).toBe(tag);
    expect(el).toHaveTextContent("content");
    expect(el).toHaveClass(baseClass);
  });

  it("merges a custom className", () => {
    render(<Component data-testid={name} className="custom-class" />);
    const el = screen.getByTestId(name);
    expect(el).toHaveClass("custom-class", baseClass);
  });

  it("forwards its ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Component ref={ref} />);
    expect(ref.current?.tagName).toBe(tag);
  });

  it("has a display name for React DevTools", () => {
    expect((Component as { displayName?: string }).displayName).toBe(name);
  });
});

describe("Card composition", () => {
  it("renders a full card with a heading", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Weather App</CardTitle>
          <CardDescription>Today</CardDescription>
        </CardHeader>
        <CardContent>21°C</CardContent>
        <CardFooter>Version 1.0.0</CardFooter>
      </Card>
    );
    expect(screen.getByRole("heading", { level: 3, name: "Weather App" })).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("21°C")).toBeInTheDocument();
    expect(screen.getByText("Version 1.0.0")).toBeInTheDocument();
  });
});

describe("CardTitle heading level", () => {
  it.each(["h1", "h2", "h4"] as const)("renders as %s when asked", (level) => {
    render(<CardTitle as={level}>Title</CardTitle>);
    expect(screen.getByRole("heading", { name: "Title", level: Number(level[1]) })).toBeInTheDocument();
  });
});
