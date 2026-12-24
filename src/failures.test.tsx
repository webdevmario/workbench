import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { ErrorScreen } from "@/components/layout/ErrorScreen";
import { setCategories, setNotes, setPtoEntries, setPtoSettings, setTasks } from "@/services/storage";

const NOT_SAVING = /isn't letting Workbench save/;
const UNREADABLE = /couldn't be read/;

const refuseToSave = () =>
  vi.spyOn(localStorage, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });

const openPto = async () => {
  setPtoSettings({
    startYear: 2020,
    rolloverDays: 0,
    initials: "AB",
    supervisorName: "Pat",
    supervisorEmail: "pat@example.com",
    excludeRollover: true,
  });
  render(<App />);
  await userEvent.click(screen.getByRole("button", { name: "PTO" }));
};

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  // A save that works clears the "not saving" and "couldn't be read" notices for the next test.
  setCategories([]);
  setTasks([]);
  setNotes([]);
  setPtoEntries([]);
});

describe("when the browser won't save", () => {
  it("says so, keeps working, and clears once saving works again", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Tasks" }));
    expect(screen.queryByText(NOT_SAVING)).toBeNull();

    const refused = refuseToSave();

    await userEvent.type(screen.getByPlaceholderText("What needs to get done?"), "Call the vet{Enter}");
    expect(await screen.findByText(NOT_SAVING)).toBeVisible();
    expect(screen.getByText("Call the vet")).toBeVisible();

    refused.mockRestore();
    await userEvent.type(screen.getByPlaceholderText("What needs to get done?"), "Buy milk{Enter}");
    await waitFor(() => expect(screen.queryByText(NOT_SAVING)).toBeNull());
  });

  it("doesn't claim categories were saved", async () => {
    render(<App />);
    refuseToSave();
    await userEvent.click(screen.getByRole("button", { name: "Categories" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText(NOT_SAVING)).toBeVisible();
    expect(screen.queryByText("Categories saved")).toBeNull();
  });

  it("marks a note as saved, or not", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Notes" }));
    await userEvent.click(screen.getByRole("button", { name: "New Note" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), "Hello");
    expect(await screen.findByText("Saved")).toBeVisible();

    refuseToSave();
    await userEvent.type(screen.getByRole("textbox", { name: "Note" }), " again");
    expect(await screen.findByText("Not saved")).toBeVisible();
  });
});

describe("when saved data can't be read", () => {
  it.each([
    ["damaged", "[{oops"],
    ["the wrong shape", '{"a":1}'],
  ])("says so and keeps a copy when it's %s", async (_name, text) => {
    localStorage.setItem("wb_tasks", text);
    render(<App />);

    expect(await screen.findByText(UNREADABLE)).toBeVisible();
    expect(localStorage.getItem("wb_tasks_unreadable")).toBe(text);
  });

  it("leaves damaged notes alone until something new is saved", async () => {
    localStorage.setItem("wb_notes", "[{oops");
    render(<App />);

    expect(await screen.findByText(UNREADABLE)).toBeVisible();
    expect(localStorage.getItem("wb_notes")).toBe("[{oops");
  });
});

it("shows a way back when a screen breaks", () => {
  const Broken = () => {
    throw new Error("Broken");
  };

  vi.spyOn(console, "error").mockImplementation(() => {});
  render(
    <ErrorScreen>
      <Broken />
    </ErrorScreen>,
  );

  expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
  expect(screen.getByRole("button", { name: "Open it again" })).toBeVisible();
});

describe("adding a past PTO day", () => {
  const add = () => userEvent.click(screen.getByRole("button", { name: "Add Entry" }));

  it("asks for a date, and says when that day is already there", async () => {
    setPtoEntries([{ id: "1", date: "2026-03-16", type: "sick", notes: "", confirmedAt: "" }]);
    await openPto();
    await userEvent.click(screen.getByRole("button", { name: "Add Past Entry" }));
    await add();
    expect(screen.getByText("Please pick a date")).toBeVisible();

    await userEvent.type(screen.getByLabelText("Date"), "2026-03-16");
    await add();
    expect(screen.getByText("This date is already logged")).toBeVisible();
    expect(screen.queryByText("PTO entry added")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Add Past PTO Entry" })).toBeVisible();
  });
});
