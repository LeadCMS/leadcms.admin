import { useState } from "react";
import { KnownTagsAutocomplete } from "@components/known-tags-autocomplete";
import { renderWithProviders, screen, userEvent, waitFor } from "./test-utils";

function Harness() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <KnownTagsAutocomplete
      entityType="contacts"
      label="Tags"
      placeholder="Add tag"
      value={value}
      onChange={setValue}
    />
  );
}

test("loads known tags from the API when opened and lets the user pick one", async () => {
  const user = userEvent.setup();
  const { api } = renderWithProviders(<Harness />, {
    api: { "GET /api/contacts/tags": ["vip", "newsletter", "vip"] },
  });

  await user.click(screen.getByLabelText("Tags"));

  expect(await screen.findByRole("option", { name: "newsletter" })).toBeInTheDocument();
  expect(api.calls("GET", "/api/contacts/tags")).toHaveLength(1);

  await user.click(screen.getByRole("option", { name: "vip" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "vip" })).toBeInTheDocument());
});
