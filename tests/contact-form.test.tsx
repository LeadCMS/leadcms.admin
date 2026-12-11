import { ContactForm } from "@features/contacts/form";
import { ConfigProvider } from "@providers/config-provider";
import { ModuleWrapperProvider } from "@providers/module-wrapper-provider";
import { SidebarProvider } from "@providers/sidebar-provider";
import { PointerEventsCheckLevel } from "@testing-library/user-event";
import { renderWithProviders, screen, userEvent, waitFor, within } from "./test-utils";

const contact = {
  id: 9,
  email: "ann@example.com",
  firstName: "Ann",
  birthday: "1990-03-01T00:00:00.000Z",
};

const renderForm = (formContact: Record<string, unknown>) => {
  // getComputedStyle is slow in jsdom with the styles of the whole contact form, and user-event
  // calls it on every click (pointer-events check), a query by role on every element it matches
  // (to skip hidden ones). Both checks are off past the visible year: the test took about 6 s
  // alone and hit the 15 s timeout under a full run
  const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
  const handleSave = jest.fn().mockResolvedValue(undefined);
  renderWithProviders(
    <ConfigProvider>
      <SidebarProvider>
        <ModuleWrapperProvider>
          <ContactForm contact={formContact} handleSave={handleSave} isEdit />
        </ModuleWrapperProvider>
      </SidebarProvider>
    </ConfigProvider>,
    {
      route: "/contacts/9/edit",
      api: {
        "GET /api/config": { entities: [] },
        "GET /api/countries": {},
        "GET /api/continents": {},
      },
    }
  );
  return { user, handleSave };
};

const setup = async () => {
  const { user, handleSave } = renderForm(contact);
  await user.click(await screen.findByText("Personal Information"));
  const year = await screen.findByRole("spinbutton", { name: /year/i });
  await waitFor(() => expect(year).toHaveTextContent("1990"));
  const field = year.closest('[role="group"]') as HTMLElement;
  const section = (name: RegExp) => within(field).getByRole("spinbutton", { name, hidden: true });
  const saveButton = screen.getByRole("button", { name: /^save$/i, hidden: true });
  const save = async () => {
    await user.click(saveButton);
    await waitFor(() => expect(handleSave).toHaveBeenCalledTimes(1));
    return new Date(handleSave.mock.calls[0][0].birthday ?? NaN);
  };
  return { user, section, save, saveButton, handleSave };
};

test("Contacts: a Birthday emptied section by section is saved as no date (#144)", async () => {
  const { user, section, saveButton, handleSave } = await setup();
  for (const name of [/month/i, /day/i, /year/i]) {
    await user.click(section(name));
    await user.keyboard("{Backspace}");
  }
  await user.click(saveButton);
  await waitFor(() => expect(handleSave).toHaveBeenCalledTimes(1));
  expect(handleSave.mock.calls[0][0].birthday).toBeNull();
});

test("Contacts: a Birthday in the year 1800 is not saved, the saved one stays (#144)", async () => {
  const { user, section, save } = await setup();
  await user.click(section(/year/i));
  await user.keyboard("1800");
  const saved = await save();
  expect(saved.getUTCFullYear()).toBe(1990);
});

test("Contacts: a Birthday with a deleted section keeps the saved date (#144)", async () => {
  const { user, section, save } = await setup();
  await user.click(section(/day/i));
  await user.keyboard("{Backspace}");
  const saved = await save();
  expect(saved.toISOString()).toBe(contact.birthday);
});

test("Contacts: a Timezone picked by a name sharing its offset stays shown (#188)", async () => {
  const { user } = renderForm({ ...contact, timezone: 180 });
  await user.click(await screen.findByText("Personal Information"));
  const input = await screen.findByRole("combobox", { name: "Timezone" });
  await user.clear(input);
  await user.type(input, "Moscow");
  await user.click(await screen.findByRole("option", { name: /Moscow/ }));
  await user.tab();
  expect((input as HTMLInputElement).value).toContain("Moscow");
});
