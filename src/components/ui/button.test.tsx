import { createRef } from "react";
import { render, screen, userEvent } from "@/utils/test-utils";
import { Button } from "./button";
import { buttonVariants } from "./button-variants";

describe("buttonVariants", () => {
  it("returns the default variant and size classes", () => {
    const classes = buttonVariants();
    expect(classes).toContain("bg-primary");
    expect(classes).toContain("h-10");
  });

  it("appends a custom className", () => {
    expect(buttonVariants({ className: "w-full" })).toContain("w-full");
  });
});

describe("Button", () => {
  it("renders a button with its label", () => {
    render(<Button>Click me</Button>);
    const button = screen.getByRole("button", { name: "Click me" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveClass("bg-primary", "h-10");
  });

  it("merges a custom className, letting it override conflicts", () => {
    render(<Button className="w-full h-12">Wide</Button>);
    const button = screen.getByRole("button", { name: "Wide" });
    expect(button).toHaveClass("w-full", "h-12");
    expect(button).not.toHaveClass("h-10");
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>
    );
    const button = screen.getByRole("button", { name: "Go" });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("passes native attributes through", () => {
    render(
      <Button type="submit" aria-label="Send form">
        Send
      </Button>
    );
    const button = screen.getByRole("button", { name: "Send form" });
    expect(button).toHaveAttribute("type", "submit");
  });

  it("forwards its ref to the button element", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>Ref</Button>);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  it("renders its child instead of a button when asChild is set", () => {
    render(
      <Button asChild className="w-full">
        <a href="/forecast">Forecast</a>
      </Button>
    );
    const link = screen.getByRole("link", { name: "Forecast" });
    expect(link).toHaveAttribute("href", "/forecast");
    expect(link).toHaveClass("bg-primary", "w-full");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Button micro-interactions", () => {
  it("uses the motion tokens for press feedback", () => {
    render(<Button>Press</Button>);
    expect(screen.getByRole("button", { name: "Press" })).toHaveClass(
      "duration-motion-fast",
      "ease-motion-standard",
      "active:scale-[0.97]"
    );
  });
});
