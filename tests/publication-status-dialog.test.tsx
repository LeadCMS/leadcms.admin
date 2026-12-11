import { PublicationStatusDialog } from "@components/publication-status-dialog";
import { renderWithProviders, screen, userEvent } from "./test-utils";

// A planned date well after today, so the dialog opens on "Planned" with the date picker shown
const PLANNED = "2030-06-15T00:00:00.000Z";

const setup = () => {
  const onConfirm = jest.fn();
  const user = userEvent.setup();
  renderWithProviders(
    <PublicationStatusDialog
      open
      onClose={jest.fn()}
      onConfirm={onConfirm}
      currentPublishedAt={PLANNED}
    />
  );
  const typeYear = async (year: string) => {
    await user.click(screen.getByRole("spinbutton", { name: /year/i }));
    await user.keyboard(year);
  };
  const save = () => screen.getByRole("button", { name: "Save Content" });
  return { onConfirm, user, typeYear, save };
};

test("Publication status: a planned date after 2099 cannot be saved (#144)", async () => {
  const { typeYear, save } = setup();
  await typeYear("2150");
  expect(screen.getByRole("spinbutton", { name: /year/i })).toHaveTextContent("2150");
  expect(save()).toBeDisabled();
  expect(screen.getByText(/no later than/i)).toBeInTheDocument();
});

test("Publication status: a planned date in 2099 is saved (#144)", async () => {
  const { onConfirm, user, typeYear, save } = setup();
  await typeYear("2099");
  expect(save()).toBeEnabled();
  await user.click(save());
  expect(onConfirm).toHaveBeenCalledTimes(1);
  const [status, publishedAt] = onConfirm.mock.calls[0];
  expect(status).toBe("planned");
  expect(new Date(publishedAt).getFullYear()).toBe(2099);
});
