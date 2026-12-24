import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Publications from "@/components/Publications";
import { makeDictionary, makePublication } from "@/__tests__/helpers/fixtures";

vi.mock("@/data/stats", async () => {
  const { makeStats } = await import("@/__tests__/helpers/fixtures");
  return { stats: makeStats() };
});

const t = makeDictionary();

describe("RichMyName highlighting", () => {
  it("highlights author name in the middle of the string", () => {
    const pub = makePublication({
      authors: "Alice, Test User, Bob",
      myname: "Test User",
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Some text"
      />,
    );
    const strong = screen.getByText("Test User");
    expect(strong.tagName).toBe("STRONG");
  });

  it("highlights author name at the beginning", () => {
    const pub = makePublication({
      authors: "Test User, Alice, Bob",
      myname: "Test User",
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Some text"
      />,
    );
    const strong = screen.getByText("Test User");
    expect(strong.tagName).toBe("STRONG");
  });

  it("highlights author name at the end", () => {
    const pub = makePublication({
      authors: "Alice, Bob, Test User",
      myname: "Test User",
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Some text"
      />,
    );
    const strong = screen.getByText("Test User");
    expect(strong.tagName).toBe("STRONG");
  });

  it("highlights multiple occurrences", () => {
    const pub = makePublication({
      authors: "Test User and Test User",
      myname: "Test User",
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Some text"
      />,
    );
    const strongs = screen.getAllByText("Test User");
    expect(strongs).toHaveLength(2);
    for (const el of strongs) {
      expect(el.tagName).toBe("STRONG");
    }
  });

  it("renders plain text when name is not found", () => {
    const pub = makePublication({
      authors: "Alice, Bob",
      myname: "Nobody",
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Some text"
      />,
    );
    expect(screen.getByText("Alice, Bob")).toBeInTheDocument();
    expect(screen.queryByText("Nobody")).not.toBeInTheDocument();
  });
});

describe("Publications component", () => {
  it("is the target of the header's citation link", () => {
    const { container } = render(<Publications t={t} publications={[]} domesticConferences="" />);
    expect(container.querySelector("section#publications")).toBeInTheDocument();
  });

  it("renders title, venue, and year", () => {
    const pub = makePublication({
      title: "My Paper",
      venue: "NeurIPS",
      year: 2024,
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Domestic text"
      />,
    );
    expect(screen.getByText("My Paper")).toBeInTheDocument();
    expect(screen.getByText(/NeurIPS, 2024\./)).toBeInTheDocument();
  });

  it("lists preprints under their own heading, shown only when there are any", () => {
    const paper = makePublication({ title: "Conference paper" });
    const preprint = makePublication({ title: "Preprint paper", preprint: true });
    const { rerender } = render(<Publications t={t} publications={[preprint, paper]} domesticConferences="" />);
    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Publications",
      "International",
      "Conference paper",
      "Preprints",
      "Preprint paper",
      "Domestic",
    ]);
    rerender(<Publications t={t} publications={[paper]} domesticConferences="" />);
    expect(screen.queryByText("Preprints")).not.toBeInTheDocument();
  });

  it("renders links with correct attributes", () => {
    const pub = makePublication({
      links: [{ label: "PDF", url: "https://example.com/paper.pdf" }],
    });
    render(
      <Publications
        t={t}
        publications={[pub]}
        domesticConferences="Domestic text"
      />,
    );
    const link = screen.getByText("PDF");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("href", "https://example.com/paper.pdf");
  });

  it("renders domestic conferences text", () => {
    render(
      <Publications
        t={t}
        publications={[]}
        domesticConferences="Domestic conf text here"
      />,
    );
    expect(screen.getByText("Domestic conf text here")).toBeInTheDocument();
  });

  it("links the citation count to the paper on Semantic Scholar when the title matches", () => {
    const pub = makePublication({ title: "A great paper" });
    render(<Publications t={t} publications={[pub]} domesticConferences="" />);
    expect(screen.getByText("12 citations")).toHaveAttribute("href", "https://www.semanticscholar.org/paper/great");
  });

  it("shows no citation count for papers missing from the stats", () => {
    render(<Publications t={t} publications={[makePublication({ title: "Other" })]} domesticConferences="" />);
    expect(screen.queryByText(/citations/)).not.toBeInTheDocument();
  });
});
