// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Field } from "@/components/ui/Field";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";

afterEach(cleanup);

describe("Field", () => {
  it("ties the label to the input", () => {
    render(<Field label="Full name" name="name" />);
    const input = screen.getByLabelText("Full name");
    expect(input).toHaveAttribute("name", "name");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("marks a required field in the label for sighted people only", () => {
    render(<Field label="Mobile number" required />);
    expect(screen.getByLabelText(/Mobile number/)).toBeRequired();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("links the hint and the error to the input and announces the error", () => {
    render(<Field label="Event date" hint="Day, month, year" error="Please choose a date." />);
    const input = screen.getByLabelText("Event date");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const describedBy = input.getAttribute("aria-describedby")!.split(" ");
    expect(describedBy).toHaveLength(2);
    expect(document.getElementById(describedBy[0]!)).toHaveTextContent("Day, month, year");
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Please choose a date.");
    expect(describedBy).toContain(error.id);
  });

  it("keeps text at 16px so phones do not zoom in", () => {
    render(<Field label="Name" />);
    expect(screen.getByLabelText("Name").className).toContain("text-base");
  });
});

describe("Chip and Button", () => {
  it("reports a pressed chip to assistive technology", () => {
    render(
      <>
        <Chip pressed>All</Chip>
        <Chip pressed={false}>Films</Chip>
        <Chip>Plain</Chip>
      </>,
    );
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Films" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Plain" })).not.toHaveAttribute("aria-pressed");
  });

  it("never submits a form by accident", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveAttribute("type", "button");
  });
});
