import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScoreMeter, StatusBadge, TemperatureBadge } from "@/components/Badges";
import { FilterBar } from "@/components/FilterBar";
import { LeadTable } from "@/components/LeadTable";
import LeadsError from "@/app/leads/error";
import { parseQuery } from "@/lib/query";
import { SEED_LEADS } from "@/lib/seed";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
// The real server action can't run in jsdom; the button only needs something to post to.
vi.mock("@/app/actions", () => ({ setHandled: vi.fn() }));

beforeEach(() => push.mockClear());

describe("badges", () => {
  it("shows temperature, or 'Not scored' when the AI hasn't run yet", () => {
    render(
      <>
        <TemperatureBadge temperature="Hot" />
        <TemperatureBadge temperature={null} />
      </>,
    );
    expect(screen.getByText("Hot")).toHaveClass("badge-hot");
    expect(screen.getByText("Not scored")).toBeInTheDocument();
  });

  it("labels contacted as Handled and new/classified as open", () => {
    render(
      <>
        <StatusBadge status="contacted" />
        <StatusBadge status="classified" />
      </>,
    );
    expect(screen.getByText("Handled")).toHaveClass("badge-done");
    expect(screen.getByText("To do")).toHaveClass("badge-open");
  });

  it("gives the score meter an accessible label and a dash when unscored", () => {
    const { container } = render(<ScoreMeter score={88} />);
    expect(screen.getByLabelText("Score 88 out of 100")).toBeInTheDocument();
    expect(container.querySelector(".score-fill")).toHaveStyle({ width: "88%" });
    render(<ScoreMeter score={null} />);
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});

describe("LeadTable", () => {
  it("renders a row per lead with a link to its detail page and the right button", () => {
    const leads = [SEED_LEADS[0], SEED_LEADS[5]]; // Maria (open), Hannah (contacted)
    render(<LeadTable leads={leads} />);
    const rows = screen.getAllByTestId("lead-row");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole("link", { name: "Maria Santos" })).toHaveAttribute("href", `/leads/${leads[0].id}`);
    expect(within(rows[0]).getByRole("button", { name: "Mark handled" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Reopen" })).toBeInTheDocument();
    expect(within(rows[0]).getByText(/approved budget/)).toBeInTheDocument();
  });

  it("flags leads that need checking by hand", () => {
    render(<LeadTable leads={[SEED_LEADS[29]]} />);
    expect(screen.getByText("Check by hand")).toBeInTheDocument();
  });

  it("shows an empty state with a way out", () => {
    render(<LeadTable leads={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("No leads match");
    expect(screen.getByRole("link", { name: "Clear filters" })).toHaveAttribute("href", "/leads");
  });
});

describe("FilterBar", () => {
  it("pushes a new URL when a filter changes, going back to page 1", async () => {
    render(<FilterBar query={parseQuery({ page: "3", sort: "oldest" })} />);
    await userEvent.selectOptions(screen.getByLabelText("Temperature"), "Hot");
    expect(push).toHaveBeenCalledWith("/leads?temperature=Hot&sort=oldest");
  });

  it("submits the search box on Enter", async () => {
    render(<FilterBar query={parseQuery({})} />);
    await userEvent.type(screen.getByLabelText("Search"), "  dental {enter}");
    expect(push).toHaveBeenCalledWith("/leads?q=dental");
  });

  it("reflects the current query in its controls", () => {
    render(<FilterBar query={parseQuery({ status: "handled", minScore: "75", q: "desk" })} />);
    expect(screen.getByLabelText("Status")).toHaveValue("handled");
    expect(screen.getByLabelText("Min score")).toHaveValue("75");
    expect(screen.getByLabelText("Search")).toHaveValue("desk");
  });
});

describe("error state", () => {
  it("explains the problem without technical detail and retries on click", async () => {
    const reset = vi.fn();
    render(<LeadsError error={new Error("Supabase returned 500: secret detail")} reset={reset} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load leads");
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalled();
  });
});
